import * as THREE from 'three';
import {
  collectSceneResources,
  disposeMasterResources,
  disposeMaterialsOnly,
  type CollectedResources,
} from '@/lib/three/dispose';
import { fetchAndParseGlb } from '@/lib/three/loaders';

interface CachedVehicleEntry {
  url: string;
  rootScene: THREE.Group;
  resources: CollectedResources;
  refCount: number;
  lastUsedAt: number;
  byteEstimate?: number;
}

interface InFlightDownload {
  promise: Promise<CachedVehicleEntry>;
  abortController: AbortController;
  waiters: number;
}

export interface AcquiredVehicleHandle {
  url: string;
  scene: THREE.Group;
  instanceMaterials: Set<THREE.Material>;
  sharedGeometryCount: number;
  sharedTextureCount: number;
  release: () => void;
}

export interface CacheEntrySnapshot {
  url: string;
  refCount: number;
  geometries: number;
  textures: number;
  baseMaterials: number;
}

export interface AssetManagerSnapshot {
  entries: CacheEntrySnapshot[];
  activeDownloads: string[];
  maxIdleCached: number;
  totalHits: number;
  totalMisses: number;
  totalAborts: number;
  totalEvictions: number;
  lastEvictedUrls: string[];
}

type SnapshotListener = () => void;

/**
 * Single authoritative asset-loading, cloning, reference-counting, and LRU
 * disposal manager for BLUE LINE. Replaces Drei's useGLTF completely to prevent
 * competing ownership or accidental disposal of shared geometry/texture buffers.
 */
class VehicleAssetManager {
  private readonly cache = new Map<string, CachedVehicleEntry>();
  private readonly inFlight = new Map<string, InFlightDownload>();
  private readonly listeners = new Set<SnapshotListener>();

  private maxIdleCached = 2;
  private evictionFrameId: number | null = null;

  private totalHits = 0;
  private totalMisses = 0;
  private totalAborts = 0;
  private totalEvictions = 0;
  private lastEvictedUrls: string[] = [];

  private cachedSnapshot: AssetManagerSnapshot | null = null;

  subscribe = (listener: SnapshotListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private notify(): void {
    this.cachedSnapshot = null;
    for (const listener of this.listeners) {
      listener();
    }
  }

  setMaxIdleCached(limit: number): void {
    const normalized = Math.max(0, Math.floor(limit));
    if (this.maxIdleCached === normalized) return;
    this.maxIdleCached = normalized;
    this.scheduleEviction();
    this.notify();
  }

  getMaxIdleCached(): number {
    return this.maxIdleCached;
  }

  getSnapshot = (): AssetManagerSnapshot => {
    if (this.cachedSnapshot) return this.cachedSnapshot;

    const entries: CacheEntrySnapshot[] = [];
    for (const entry of this.cache.values()) {
      entries.push({
        url: entry.url,
        refCount: entry.refCount,
        geometries: entry.resources.geometries.size,
        textures: entry.resources.textures.size,
        baseMaterials: entry.resources.materials.size,
      });
    }

    this.cachedSnapshot = {
      entries,
      activeDownloads: Array.from(this.inFlight.keys()),
      maxIdleCached: this.maxIdleCached,
      totalHits: this.totalHits,
      totalMisses: this.totalMisses,
      totalAborts: this.totalAborts,
      totalEvictions: this.totalEvictions,
      lastEvictedUrls: [...this.lastEvictedUrls],
    };
    return this.cachedSnapshot;
  };

  async acquireVehicle(
    url: string,
    callerSignal?: AbortSignal
  ): Promise<AcquiredVehicleHandle> {
    if (callerSignal?.aborted) {
      this.totalAborts += 1;
      this.notify();
      throw new DOMException('Aborted before acquire', 'AbortError');
    }

    let entry = this.cache.get(url);
    if (entry) {
      this.totalHits += 1;
      entry.lastUsedAt = performance.now();
    } else {
      this.totalMisses += 1;
      this.notify();
      entry = await this.loadAndCacheMaster(url, callerSignal);
    }

    if (callerSignal?.aborted) {
      this.totalAborts += 1;
      this.scheduleEviction();
      this.notify();
      throw new DOMException('Aborted before instantiation', 'AbortError');
    }

    entry.refCount += 1;
    entry.lastUsedAt = performance.now();

    const { clone, instanceMaterials } = this.instantiateClone(entry.rootScene);
    let released = false;

    this.notify();

    return {
      url,
      scene: clone,
      instanceMaterials,
      sharedGeometryCount: entry.resources.geometries.size,
      sharedTextureCount: entry.resources.textures.size,
      release: () => {
        if (released) return;
        released = true;

        // Dispose only per-instance cloned materials; shared geometries & textures stay intact.
        disposeMaterialsOnly(instanceMaterials);
        instanceMaterials.clear();

        const current = this.cache.get(url);
        if (current) {
          current.refCount = Math.max(0, current.refCount - 1);
          current.lastUsedAt = performance.now();
        }

        this.scheduleEviction();
        this.notify();
      },
    };
  }

  private async loadAndCacheMaster(
    url: string,
    callerSignal?: AbortSignal
  ): Promise<CachedVehicleEntry> {
    let flight = this.inFlight.get(url);
    if (!flight) {
      const abortController = new AbortController();
      const promise = (async () => {
        const gltf = await fetchAndParseGlb(url, abortController.signal);
        const rootScene = gltf.scene;
        const resources = collectSceneResources(rootScene);
        const entry: CachedVehicleEntry = {
          url,
          rootScene,
          resources,
          refCount: 0,
          lastUsedAt: performance.now(),
        };
        this.cache.set(url, entry);
        return entry;
      })().finally(() => {
        this.inFlight.delete(url);
        this.notify();
      });

      flight = { promise, abortController, waiters: 0 };
      this.inFlight.set(url, flight);
      this.notify();
    }

    flight.waiters += 1;

    return new Promise<CachedVehicleEntry>((resolve, reject) => {
      let settled = false;

      const onAbort = () => {
        if (settled) return;
        settled = true;
        this.totalAborts += 1;
        flight.waiters = Math.max(0, flight.waiters - 1);
        if (flight.waiters === 0) {
          flight.abortController.abort();
        }
        this.notify();
        reject(new DOMException('Vehicle load aborted', 'AbortError'));
      };

      callerSignal?.addEventListener('abort', onAbort, { once: true });

      flight.promise.then(
        (entry) => {
          callerSignal?.removeEventListener('abort', onAbort);
          if (settled) return;
          settled = true;
          flight.waiters = Math.max(0, flight.waiters - 1);
          resolve(entry);
        },
        (err) => {
          callerSignal?.removeEventListener('abort', onAbort);
          if (settled) return;
          settled = true;
          flight.waiters = Math.max(0, flight.waiters - 1);
          reject(err);
        }
      );
    });
  }

  /**
   * Clones hierarchy and materials for safe per-instance overrides, while keeping
   * BufferGeometry and Texture objects shared read-only with the cached master.
   */
  private instantiateClone(rootScene: THREE.Group): {
    clone: THREE.Group;
    instanceMaterials: Set<THREE.Material>;
  } {
    const clone = rootScene.clone(true);
    const instanceMaterials = new Set<THREE.Material>();

    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (Array.isArray(obj.material)) {
          const clonedList = obj.material.map((mat) => {
            const clonedMat = mat.clone();
            instanceMaterials.add(clonedMat);
            return clonedMat;
          });
          obj.material = clonedList;
        } else if (obj.material instanceof THREE.Material) {
          const clonedMat = obj.material.clone();
          instanceMaterials.add(clonedMat);
          obj.material = clonedMat;
        }
      }
    });

    return { clone, instanceMaterials };
  }

  /**
   * Defers LRU eviction until the next animation frame so any unmounting R3F meshes
   * finish tearing down cleanly before shared GPU buffers are freed.
   */
  private scheduleEviction(): void {
    if (typeof window === 'undefined') return;
    if (this.evictionFrameId !== null) return;

    this.evictionFrameId = window.requestAnimationFrame(() => {
      this.evictionFrameId = null;
      this.evictToBudget(this.maxIdleCached);
    });
  }

  evictToBudget(maxIdle: number): string[] {
    const idleEntries = Array.from(this.cache.values())
      .filter((entry) => entry.refCount === 0)
      .sort((a, b) => a.lastUsedAt - b.lastUsedAt);

    const excess = idleEntries.length - Math.max(0, maxIdle);
    if (excess <= 0) return [];

    const evicted: string[] = [];
    for (let i = 0; i < excess; i += 1) {
      const target = idleEntries[i];
      if (!target) continue;
      this.cache.delete(target.url);
      disposeMasterResources(target.resources);
      evicted.push(target.url);
    }

    if (evicted.length > 0) {
      this.totalEvictions += evicted.length;
      this.lastEvictedUrls = evicted;
      this.notify();
    }

    return evicted;
  }

  /**
   * Explicit cache flush for low-memory / PoC deterministic cleanup checks.
   * Only unreferenced (refCount === 0) entries are ever evicted.
   */
  evictAllIdle(): string[] {
    return this.evictToBudget(0);
  }
}

export const AssetManager = new VehicleAssetManager();
