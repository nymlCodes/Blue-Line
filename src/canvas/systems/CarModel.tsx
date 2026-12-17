'use client';

import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import type { VehicleSpec } from '@/data/schema';
import { useVehicleRig } from '@/hooks/useVehicleRig';
import { dampValue, displacementToWheelRadians } from '@/lib/three/math';

interface CarModelProps {
  url: string;
  rig: VehicleSpec['rig'];
  position?: [number, number, number];
  lateralMotion?: {
    enabled: boolean;
    direction: 'ltr' | 'rtl';
    speedMps: number;
    spanM: number;
    paused: boolean;
  };
  overrideAccentHex?: string;
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
}

/**
 * Shared vehicle renderer consuming AssetManager via useVehicleRig.
 * Uses a single invisible bounding hitbox mesh for clean raycasting without
 * triggering per-submesh pointer flicker.
 */
export function CarModel({
  url,
  rig,
  position = [0, 0, 0],
  lateralMotion,
  overrideAccentHex,
  onPointerOver,
  onPointerOut,
  onClick,
}: CarModelProps) {
  const { scene, boundsSize, boundsCenter, rotateWheels } = useVehicleRig(
    url,
    rig,
    overrideAccentHex
  );
  const groupRef = useRef<THREE.Group>(null);
  const speedMultiplierRef = useRef(1);
  const phaseOffsetRef = useRef(0);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group || !scene) return;

    const dt = Math.min(delta, 0.05);

    if (lateralMotion?.enabled) {
      const targetMult = lateralMotion.paused ? 0 : 1;
      speedMultiplierRef.current = dampValue(
        speedMultiplierRef.current,
        targetMult,
        5.0,
        dt
      );

      const dir = lateralMotion.direction === 'ltr' ? 1 : -1;
      const distDelta =
        dir * lateralMotion.speedMps * speedMultiplierRef.current * dt;
      phaseOffsetRef.current += distDelta;

      const halfSpan = lateralMotion.spanM / 2;
      if (phaseOffsetRef.current > halfSpan) {
        phaseOffsetRef.current = -halfSpan;
      } else if (phaseOffsetRef.current < -halfSpan) {
        phaseOffsetRef.current = halfSpan;
      }

      group.position.x = position[0] + phaseOffsetRef.current;

      const wheelDeltaRad = displacementToWheelRadians(
        Math.abs(distDelta),
        rig.wheelRadiusM
      );
      rotateWheels(wheelDeltaRad);
    } else {
      group.position.x = position[0];
    }
  });

  if (!scene) {
    return null;
  }

  return (
    <group ref={groupRef} position={position} scale={rig.scale}>
      <primitive object={scene} />
      <mesh
        position={[boundsCenter.x, boundsCenter.y, boundsCenter.z]}
        onPointerOver={onPointerOver}
        onPointerOut={onPointerOut}
        onClick={onClick}
      >
        <boxGeometry args={[boundsSize.x, boundsSize.y, boundsSize.z]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
