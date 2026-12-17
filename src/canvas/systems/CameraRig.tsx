'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { MOTION_TOKENS } from '@/config/tokens';
import type { CameraPose } from '@/data/schema';
import { dampValue } from '@/lib/three/math';

interface CameraRigProps {
  pose: CameraPose;
}

/**
 * Shared damped camera controller interpolating smoothly between route & focus poses.
 */
export function CameraRig({ pose }: CameraRigProps) {
  const targetRef = useRef(new THREE.Vector3(...pose.target));
  const goalPosRef = useRef(new THREE.Vector3(...pose.position));
  const goalTargetRef = useRef(new THREE.Vector3(...pose.target));
  const goalFovRef = useRef(pose.fov);

  useEffect(() => {
    goalPosRef.current.set(...pose.position);
    goalTargetRef.current.set(...pose.target);
    goalFovRef.current = pose.fov;
  }, [pose]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const lambda = MOTION_TOKENS.damping.camera;
    const cam = state.camera;

    cam.position.x = dampValue(cam.position.x, goalPosRef.current.x, lambda, dt);
    cam.position.y = dampValue(cam.position.y, goalPosRef.current.y, lambda, dt);
    cam.position.z = dampValue(cam.position.z, goalPosRef.current.z, lambda, dt);

    targetRef.current.x = dampValue(targetRef.current.x, goalTargetRef.current.x, lambda, dt);
    targetRef.current.y = dampValue(targetRef.current.y, goalTargetRef.current.y, lambda, dt);
    targetRef.current.z = dampValue(targetRef.current.z, goalTargetRef.current.z, lambda, dt);

    if (cam instanceof THREE.PerspectiveCamera) {
      const nextFov = dampValue(cam.fov, goalFovRef.current, lambda, dt);
      if (Math.abs(nextFov - cam.fov) > 0.01) {
        cam.fov = nextFov;
        cam.updateProjectionMatrix();
      }
    }

    cam.lookAt(targetRef.current);
  });

  return null;
}
