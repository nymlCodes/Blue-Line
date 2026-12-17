import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { AssetManager } from '@/lib/three/assetCache';

/**
 * Node-side integration test for the authoritative AssetManager.
 * Serves real binary Meshopt-compressed GLB bytes from public/assets/poc/ via
 * a controlled fetch shim so cloning, ref-counting, material isolation, shared
 * geometry/texture protection, AbortController cancellation, and LRU eviction
 * are verified against actual GLB binaries.
 */
function installPocFetchShim(delayMsByUrl: Record<string, number> = {}) {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.startsWith('blob:') || url.startsWith('data:')) {
      return originalFetch(input, init);
    }
    const signal = init?.signal;

    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const delayMs = delayMsByUrl[url] ?? 0;
    if (delayMs > 0) {
      await new Promise<void>((res, rej) => {
        const timer = setTimeout(res, delayMs);
        signal?.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            rej(new DOMException('Aborted during fetch', 'AbortError'));
          },
          { once: true }
        );
      });
    }

    const filePath = resolve(process.cwd(), 'public', url.replace(/^\//, ''));
    const bytes = readFileSync(filePath);
    const arrayBuffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength
    );

    return new Response(arrayBuffer, {
      status: 200,
      headers: { 'Content-Type': 'model/gltf-binary' },
    });
  }) as typeof fetch;

  return () => {
    globalThis.fetch = originalFetch;
  };
}

// Minimal browser globals so THREE.ImageLoader / KTX2Loader don't crash in Node
function installMinimalDomShims() {
  if (typeof globalThis.self === 'undefined') {
    (globalThis as unknown as { self: unknown }).self = globalThis;
  }
  if (typeof globalThis.window === 'undefined') {
    (globalThis as unknown as { window: unknown }).window = globalThis;
  }
  if (typeof globalThis.requestAnimationFrame === 'undefined') {
    (globalThis as unknown as { requestAnimationFrame: (cb: FrameRequestCallback) => number }).requestAnimationFrame =
      (cb) => setTimeout(() => cb(performance.now()), 16) as unknown as number;
  }
  if (typeof globalThis.createImageBitmap === 'undefined') {
    (globalThis as unknown as { createImageBitmap: unknown }).createImageBitmap = async () => ({
      width: 64,
      height: 64,
      close: () => {},
    });
  }
  if (typeof globalThis.URL.createObjectURL === 'undefined') {
    globalThis.URL.createObjectURL = () => 'blob:poc-mock';
    globalThis.URL.revokeObjectURL = () => {};
  }
}

async function run() {
  installMinimalDomShims();
  const restoreFetch = installPocFetchShim({
    '/assets/poc/test-a.glb': 40,
    '/assets/poc/test-b.glb': 40,
    '/assets/poc/poc-hero.glb': 10,
  });

  try {
    AssetManager.setMaxIdleCached(1);

    // 1. Acquire test-a twice -> 1 miss + 1 hit, refCount = 2, shared geometries/textures intact
    const handleA1 = await AssetManager.acquireVehicle('/assets/poc/test-a.glb');
    const handleA2 = await AssetManager.acquireVehicle('/assets/poc/test-a.glb');

    let snap = AssetManager.getSnapshot();
    const entryA = snap.entries.find((e) => e.url === '/assets/poc/test-a.glb');
    assert.ok(entryA, 'test-a should be cached');
    assert.equal(entryA.refCount, 2, 'refCount should be 2 for two active clones');
    assert.equal(snap.totalMisses, 1);
    assert.equal(snap.totalHits, 1);
    assert.ok(handleA1.sharedGeometryCount > 0, 'GLB should contain geometries');
    assert.ok(handleA1.sharedTextureCount > 0, 'GLB should contain embedded texture');

    // Verify geometry & texture sharing vs material isolation
    const meshesA1: THREE.Mesh[] = [];
    const meshesA2: THREE.Mesh[] = [];
    handleA1.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) meshesA1.push(o);
    });
    handleA2.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) meshesA2.push(o);
    });
    assert.equal(meshesA1.length, meshesA2.length);
    assert.equal(
      meshesA1[0]!.geometry,
      meshesA2[0]!.geometry,
      'Clones must share BufferGeometry read-only'
    );
    assert.notEqual(
      meshesA1[0]!.material,
      meshesA2[0]!.material,
      'Clones must isolate Material instances'
    );

    // Mutate A2 material color and ensure A1 is untouched
    const matA1 = meshesA1[0]!.material as THREE.MeshStandardMaterial;
    const matA2 = meshesA2[0]!.material as THREE.MeshStandardMaterial;
    const originalA1Hex = matA1.color.getHexString();
    matA2.color.set('#FF0055');
    assert.equal(
      matA1.color.getHexString(),
      originalA1Hex,
      'Mutating clone 2 material must not mutate clone 1'
    );

    // Track dispose calls on shared geometry & texture to verify protection
    let sharedGeomDisposed = false;
    let sharedTexDisposed = false;
    const origGeomDispose = meshesA1[0]!.geometry.dispose.bind(meshesA1[0]!.geometry);
    meshesA1[0]!.geometry.dispose = () => {
      sharedGeomDisposed = true;
      origGeomDispose();
    };
    if (matA1.map) {
      const origTexDispose = matA1.map.dispose.bind(matA1.map);
      matA1.map.dispose = () => {
        sharedTexDisposed = true;
        origTexDispose();
      };
    }

    // 2. Release A2 while A1 is still mounted -> shared geometry/texture MUST NOT dispose
    handleA2.release();
    assert.equal(sharedGeomDisposed, false, 'Shared geometry must not dispose while refCount > 0');
    assert.equal(sharedTexDisposed, false, 'Shared texture must not dispose while refCount > 0');

    snap = AssetManager.getSnapshot();
    assert.equal(
      snap.entries.find((e) => e.url === '/assets/poc/test-a.glb')?.refCount,
      1
    );

    // Release A1 -> refCount drops to 0, still retained up to maxIdleCached=1
    handleA1.release();
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(sharedGeomDisposed, false, 'Idle entry within LRU cap=1 should stay cached');

    // 3. Acquire poc-hero and test-b, then release both -> LRU eviction must evict oldest idle (test-a)
    const handleHero = await AssetManager.acquireVehicle('/assets/poc/poc-hero.glb');
    const handleB = await AssetManager.acquireVehicle('/assets/poc/test-b.glb');
    handleHero.release();
    handleB.release();

    await new Promise((r) => setTimeout(r, 40));
    snap = AssetManager.getSnapshot();
    assert.equal(sharedGeomDisposed, true, 'LRU eviction must dispose evicted geometry');
    assert.equal(sharedTexDisposed, true, 'LRU eviction must dispose evicted texture');
    assert.equal(
      snap.entries.filter((e) => e.refCount === 0).length,
      1,
      'Idle cache entries must be capped to maxIdleCached=1'
    );

    // 4. Mid-load cancellation via AbortController
    const abortController = new AbortController();
    const pendingPromise = AssetManager.acquireVehicle(
      '/assets/poc/test-a.glb',
      abortController.signal
    );
    setTimeout(() => abortController.abort(), 10);

    let aborted = false;
    try {
      await pendingPromise;
    } catch (err) {
      aborted = err instanceof DOMException && err.name === 'AbortError';
    }
    assert.equal(aborted, true, 'Aborted acquireVehicle must reject with AbortError');
    snap = AssetManager.getSnapshot();
    assert.equal(snap.totalAborts, 1, 'totalAborts should increment on cancellation');
    assert.equal(
      snap.entries.some((e) => e.url === '/assets/poc/test-a.glb'),
      false,
      'Aborted download must not leave unrequested entry in cache'
    );

    // 5. Evict all idle -> cache completely empty
    AssetManager.evictAllIdle();
    snap = AssetManager.getSnapshot();
    assert.equal(snap.entries.length, 0, 'evictAllIdle must clear all unreferenced entries');

    console.log('AssetManager Node Integration Verification PASSED');
    console.log('  Hits:', snap.totalHits, 'Misses:', snap.totalMisses, 'Aborts:', snap.totalAborts, 'Evictions:', snap.totalEvictions);
  } finally {
    restoreFetch();
  }
}

run().catch((err) => {
  console.error('AssetManager Verification FAILED:', err);
  process.exit(1);
});
