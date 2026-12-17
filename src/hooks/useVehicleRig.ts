'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { VehicleSpec } from '@/data/schema';
import {
  AssetManager,
  type AcquiredVehicleHandle,
} from '@/lib/three/assetCache';

export interface VehicleRigResult {
  scene: THREE.Group | null;
  loading: boolean;
  error: string | null;
  boundsSize: THREE.Vector3;
  boundsCenter: THREE.Vector3;
  rotateWheels: (deltaRad: number) => void;
}

interface RigAsyncState {
  url: string;
  scene: THREE.Group | null;
  boundsSize: THREE.Vector3;
  boundsCenter: THREE.Vector3;
  error: string | null;
}

const DEFAULT_BOUNDS_SIZE = new THREE.Vector3(2, 1.2, 4.4);
const DEFAULT_BOUNDS_CENTER = new THREE.Vector3(0, 0.6, 0);

function applyPaintOverrides(
  materials: Iterable<THREE.Material>,
  overrides: VehicleSpec['rig']['paintOverrides'],
  overrideColorHex?: string
): void {
  const list = overrides ?? [];
  for (const mat of materials) {
    if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

    const match = list.find((o) => o.targetMaterial === mat.name);
    if (match) {
      mat.color.set(
        overrideColorHex && mat.name === 'Body_Accent'
          ? overrideColorHex
          : match.color
      );
      if (match.metalness !== undefined) mat.metalness = match.metalness;
      if (match.roughness !== undefined) mat.roughness = match.roughness;
      if (
        match.clearcoat !== undefined &&
        mat instanceof THREE.MeshPhysicalMaterial
      ) {
        mat.clearcoat = match.clearcoat;
      }
    } else if (overrideColorHex && mat.name === 'Body_Accent') {
      mat.color.set(overrideColorHex);
    }
  }
}

/**
 * Acquires a vehicle clone from the single authoritative AssetManager, applies
 * per-instance paint overrides safely onto cloned materials, resolves wheel nodes,
 * and guarantees release() + AbortController cancellation on unmount or URL change.
 */
export function useVehicleRig(
  url: string,
  rig: VehicleSpec['rig'],
  overrideColorHex?: string
): VehicleRigResult {
  const [asyncState, setAsyncState] = useState<RigAsyncState>({
    url: '',
    scene: null,
    boundsSize: DEFAULT_BOUNDS_SIZE,
    boundsCenter: DEFAULT_BOUNDS_CENTER,
    error: null,
  });

  const activeHandleRef = useRef<AcquiredVehicleHandle | null>(null);
  const wheelsRef = useRef<THREE.Object3D[]>([]);
  const rigRef = useRef(rig);
  const overrideColorRef = useRef(overrideColorHex);

  const rotateWheels = useCallback((deltaRad: number) => {
    for (const wheel of wheelsRef.current) {
      wheel.rotation.x += deltaRad;
    }
  }, []);

  useEffect(() => {
    rigRef.current = rig;
    overrideColorRef.current = overrideColorHex;
    if (activeHandleRef.current) {
      applyPaintOverrides(
        activeHandleRef.current.instanceMaterials,
        rig.paintOverrides,
        overrideColorHex
      );
    }
  }, [rig, overrideColorHex]);

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    if (activeHandleRef.current) {
      activeHandleRef.current.release();
      activeHandleRef.current = null;
      wheelsRef.current = [];
    }

    let cancelled = false;

    const startAcquire = (retriesLeft: number) => {
      if (cancelled || !mounted || controller.signal.aborted) return;

      AssetManager.acquireVehicle(url, controller.signal)
        .then((acquired) => {
          if (cancelled || !mounted || controller.signal.aborted) {
            acquired.release();
            return;
          }

          const currentRig = rigRef.current;
          applyPaintOverrides(
            acquired.instanceMaterials,
            currentRig.paintOverrides,
            overrideColorRef.current
          );

          const wheelNames = [
            currentRig.wheelNodes.fl,
            currentRig.wheelNodes.fr,
            currentRig.wheelNodes.rl,
            currentRig.wheelNodes.rr,
          ];
          const resolvedWheels: THREE.Object3D[] = [];
          for (const name of wheelNames) {
            const node = acquired.scene.getObjectByName(name);
            if (node) resolvedWheels.push(node);
          }

          const box = new THREE.Box3().setFromObject(acquired.scene);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          activeHandleRef.current = acquired;
          wheelsRef.current = resolvedWheels;

          setAsyncState({
            url,
            scene: acquired.scene,
            boundsSize: size,
            boundsCenter: center,
            error: null,
          });
        })
        .catch((err: unknown) => {
          if (cancelled || !mounted || controller.signal.aborted) return;
          if (err instanceof DOMException && err.name === 'AbortError') {
            if (retriesLeft > 0) {
              queueMicrotask(() => startAcquire(retriesLeft - 1));
            }
            return;
          }
          setAsyncState({
            url,
            scene: null,
            boundsSize: DEFAULT_BOUNDS_SIZE,
            boundsCenter: DEFAULT_BOUNDS_CENTER,
            error:
              err instanceof Error ? err.message : 'Failed to load vehicle GLB',
          });
        });
    };

    // Defer by 1 microtask so React Strict Mode synchronous mount->cleanup->remount
    // skips the discarded first mount without triggering an abort on AssetManager.
    queueMicrotask(() => startAcquire(1));

    return () => {
      cancelled = true;
      mounted = false;
      controller.abort();
      if (activeHandleRef.current) {
        activeHandleRef.current.release();
        activeHandleRef.current = null;
      }
      wheelsRef.current = [];
    };
  }, [url]);

  const isCurrentUrl = asyncState.url === url;

  return {
    scene: isCurrentUrl ? asyncState.scene : null,
    loading: !isCurrentUrl || (asyncState.scene === null && asyncState.error === null),
    error: isCurrentUrl ? asyncState.error : null,
    boundsSize: isCurrentUrl ? asyncState.boundsSize : DEFAULT_BOUNDS_SIZE,
    boundsCenter: isCurrentUrl ? asyncState.boundsCenter : DEFAULT_BOUNDS_CENTER,
    rotateWheels,
  };
}
