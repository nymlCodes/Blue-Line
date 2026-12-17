'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { MOTION_TOKENS } from '@/config/tokens';
import { dampValue, displacementToWheelRadians } from '@/lib/three/math';
import { useQualityStore } from '@/stores/qualityStore';

export interface UseLateralGlideOptions {
  groupRef: RefObject<THREE.Group | null>;
  active: boolean;
  enabled: boolean;
  direction: 'ltr' | 'rtl';
  speedMps: number;
  spanM: number;
  wheelRadiusM: number;
  paused: boolean;
  baseX?: number;
  rotateWheels?: (deltaRad: number) => void;
}

/**
 * Drives smooth bounded lateral movement and wheel rotation inside R3F's
 * useFrame loop using refs only (zero React state updates per frame).
 */
export function useLateralGlide({
  groupRef,
  active,
  enabled,
  direction,
  speedMps,
  spanM,
  wheelRadiusM,
  paused,
  baseX = 0,
  rotateWheels,
}: UseLateralGlideOptions): void {
  const prefersReducedMotion = useQualityStore((s) => s.prefersReducedMotion);
  const speedMultiplierRef = useRef(paused ? 0 : 1);
  const phaseOffsetRef = useRef(0);

  const shouldMove = active && enabled && !prefersReducedMotion;

  useEffect(() => {
    phaseOffsetRef.current = 0;
    speedMultiplierRef.current = paused ? 0 : 1;
    if (groupRef.current) {
      groupRef.current.position.x = baseX;
    }
  }, [shouldMove, baseX, groupRef, paused]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group || !active) return;

    if (!shouldMove) {
      group.position.x = baseX;
      return;
    }

    const dt = Math.min(delta, 0.05);
    const targetMultiplier = paused ? 0 : 1;
    speedMultiplierRef.current = dampValue(
      speedMultiplierRef.current,
      targetMultiplier,
      MOTION_TOKENS.damping.hoverPause,
      dt
    );

    const dir = direction === 'ltr' ? 1 : -1;
    const distDelta = dir * speedMps * speedMultiplierRef.current * dt;
    phaseOffsetRef.current += distDelta;

    const halfSpan = spanM / 2;
    if (phaseOffsetRef.current > halfSpan) {
      phaseOffsetRef.current = -halfSpan;
    } else if (phaseOffsetRef.current < -halfSpan) {
      phaseOffsetRef.current = halfSpan;
    }

    group.position.x = baseX + phaseOffsetRef.current;

    if (rotateWheels && Math.abs(distDelta) > 0) {
      const wheelDeltaRad = displacementToWheelRadians(
        Math.abs(distDelta),
        wheelRadiusM
      );
      rotateWheels(wheelDeltaRad);
    }
  });
}
