'use client';

import type { EnvironmentConfig } from '@/data/schema';

interface EnvironmentStageProps {
  config: EnvironmentConfig;
  shadowsEnabled: boolean;
  shadowMapSize: number;
}

/**
 * Minimal configuration-driven environment stage for Phase 1A PoC.
 * Driven strictly by EnvironmentConfig so zero scene boilerplate is duplicated.
 */
export function EnvironmentStage({
  config,
  shadowsEnabled,
  shadowMapSize,
}: EnvironmentStageProps) {
  const { backdrop, floor, lighting, atmosphere } = config;

  return (
    <group>
      <color attach="background" args={[atmosphere.fogColor]} />
      <fog
        attach="fog"
        args={[atmosphere.fogColor, atmosphere.fogNear, atmosphere.fogFar]}
      />

      {/* Base Studio Illumination */}
      <ambientLight intensity={0.35 * lighting.hdriIntensity} color={lighting.fillLight.color} />
      <hemisphereLight
        args={[lighting.keyLight.color, floor.stripColor, lighting.fillLight.intensity * 0.45]}
      />

      <directionalLight
        position={lighting.keyLight.position}
        color={lighting.keyLight.color}
        intensity={lighting.keyLight.intensity}
        castShadow={shadowsEnabled}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
      />

      <directionalLight
        position={lighting.rimLight.position}
        color={lighting.rimLight.color}
        intensity={lighting.rimLight.intensity}
      />

      {lighting.accentLights.map((accent, idx) => (
        <pointLight
          key={idx}
          position={accent.position}
          color={accent.color}
          intensity={accent.intensity}
          distance={accent.distance}
        />
      ))}

      {/* Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow={shadowsEnabled}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial
          color={backdrop.primaryColor}
          roughness={floor.roughness}
          metalness={floor.metalness}
        />
      </mesh>

      {/* Architectural Floor Light Strips (config-driven) */}
      {floor.lightStrips && (
        <group position={[0, 0.004, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.8]}>
            <planeGeometry args={[12, 0.035]} />
            <meshBasicMaterial color={floor.stripColor} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1.8]}>
            <planeGeometry args={[12, 0.035]} />
            <meshBasicMaterial color={floor.stripColor} />
          </mesh>
        </group>
      )}

      {/* Minimal Backdrop Silhouette Indicator */}
      {backdrop.variant === 'neon-tunnel' && (
        <group>
          {[-4, 0, 4].map((zPos) => (
            <mesh key={zPos} position={[0, 2.2, zPos]}>
              <torusGeometry args={[4.4, 0.035, 8, 48, Math.PI]} />
              <meshBasicMaterial color={floor.stripColor} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
