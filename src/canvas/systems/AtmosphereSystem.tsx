'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { QualityTier } from '@/config/quality';
import type { EnvironmentConfig } from '@/data/schema';

interface AtmosphereSystemProps {
  config: EnvironmentConfig;
  tier: QualityTier;
  prefersReducedMotion: boolean;
}

const PARTICLE_BUDGET_BY_TIER: Record<QualityTier, number> = {
  high: 160,
  balanced: 70,
  low: 0,
};

function createParticleGeometry(count: number): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);

  let seed = 9173;
  const nextRand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (nextRand() - 0.5) * 16;
    positions[i * 3 + 1] = 0.2 + nextRand() * 4.6;
    positions[i * 3 + 2] = (nextRand() - 0.5) * 16;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return geometry;
}

/**
 * Configuration-driven atmospheric fog, GPU-friendly studio dust particles, and
 * optional subtle volumetric light cones gated by quality tier & reduced motion.
 */
export function AtmosphereSystem({
  config,
  tier,
  prefersReducedMotion,
}: AtmosphereSystemProps) {
  const { atmosphere, lighting, floor } = config;
  const pointsRef = useRef<THREE.Points>(null);

  const particleCount = useMemo(() => {
    const budget = PARTICLE_BUDGET_BY_TIER[tier];
    if (budget === 0 || atmosphere.particleDensity <= 0) return 0;
    return Math.max(8, Math.round(budget * atmosphere.particleDensity));
  }, [tier, atmosphere.particleDensity]);

  const particleGeometry = useMemo(() => {
    if (particleCount === 0) return null;
    return createParticleGeometry(particleCount);
  }, [particleCount]);

  useEffect(() => {
    return () => {
      particleGeometry?.dispose();
    };
  }, [particleGeometry]);

  useFrame((_, delta) => {
    const points = pointsRef.current;
    if (!points || prefersReducedMotion) return;
    const dt = Math.min(delta, 0.05);
    points.rotation.y += dt * 0.02;
  });

  const showVolumetrics = atmosphere.volumetricBeams && tier !== 'low';

  return (
    <group name="atmosphere-system">
      <color attach="background" args={[atmosphere.fogColor]} />
      <fog
        attach="fog"
        args={[atmosphere.fogColor, atmosphere.fogNear, atmosphere.fogFar]}
      />

      {particleGeometry && (
        <points ref={pointsRef} geometry={particleGeometry}>
          <pointsMaterial
            color={floor.stripColor}
            size={0.045}
            sizeAttenuation
            transparent
            opacity={0.42}
            depthWrite={false}
          />
        </points>
      )}

      {showVolumetrics && (
        <group>
          <mesh position={[-3.2, 3.6, -3.5]} rotation={[0.2, 0, -0.32]}>
            <coneGeometry args={[2.6, 8.2, 24, 1, true]} />
            <meshBasicMaterial
              color={lighting.rimLight.color}
              transparent
              opacity={tier === 'high' ? 0.045 : 0.03}
              depthWrite={false}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <mesh position={[3.2, 3.8, -3.0]} rotation={[0.18, 0, 0.3]}>
            <coneGeometry args={[2.2, 8.0, 24, 1, true]} />
            <meshBasicMaterial
              color={floor.stripColor}
              transparent
              opacity={tier === 'high' ? 0.035 : 0.022}
              depthWrite={false}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
