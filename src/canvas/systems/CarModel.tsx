'use client';

import type { ThreeEvent } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import type { VehicleSpec } from '@/data/schema';
import { useLateralGlide } from '@/hooks/useLateralGlide';
import { useVehicleRig } from '@/hooks/useVehicleRig';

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
 * Shared vehicle renderer consuming AssetManager via useVehicleRig and
 * bounded lateral motion via useLateralGlide.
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

  useLateralGlide({
    groupRef,
    active: Boolean(scene),
    enabled: Boolean(lateralMotion?.enabled),
    direction: lateralMotion?.direction ?? 'ltr',
    speedMps: lateralMotion?.speedMps ?? 0.65,
    spanM: lateralMotion?.spanM ?? 4.2,
    wheelRadiusM: rig.wheelRadiusM,
    paused: Boolean(lateralMotion?.paused),
    baseX: position[0],
    rotateWheels,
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
