import * as THREE from 'three';

/**
 * Computes wheel angular delta in radians from linear travel distance.
 */
export function displacementToWheelRadians(
  distanceDeltaM: number,
  wheelRadiusM: number
): number {
  if (wheelRadiusM <= 0) return 0;
  return distanceDeltaM / wheelRadiusM;
}

/**
 * Frame-rate-independent exponential damping helper.
 */
export function dampValue(
  current: number,
  target: number,
  lambda: number,
  delta: number
): number {
  return THREE.MathUtils.damp(current, target, lambda, delta);
}
