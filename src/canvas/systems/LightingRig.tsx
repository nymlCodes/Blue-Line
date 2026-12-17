'use client';

import { Environment, Lightformer } from '@react-three/drei';
import { memo, useMemo } from 'react';
import type { QualityTier } from '@/config/quality';
import type { EnvironmentConfig } from '@/data/schema';

interface LightingRigProps {
  config: EnvironmentConfig;
  tier: QualityTier;
  shadowsEnabled: boolean;
  shadowMapSize: number;
}

interface ProceduralEnvProps {
  hdriPreset: string;
  intensity: number;
  resolution: number;
  keyColor: string;
  rimColor: string;
  fillColor: string;
}

/**
 * Memoized procedural studio IBL using Drei Environment + Lightformers.
 * Memoizing children strictly on preset/colors prevents EnvironmentPortal from
 * re-baking all 6 cubemap faces on unrelated parent renders (e.g. hover/focus).
 */
const ProceduralStudioEnvironment = memo(function ProceduralStudioEnvironment({
  hdriPreset,
  intensity,
  resolution,
  keyColor,
  rimColor,
  fillColor,
}: ProceduralEnvProps) {
  const lightformers = useMemo(() => {
    const isTunnel = hdriPreset.includes('tunnel');
    const isHorizon = hdriPreset.includes('horizon');
    const isMuseum = hdriPreset.includes('museum') || hdriPreset.includes('atelier');
    const isSkylight = hdriPreset.includes('skylight') || hdriPreset.includes('pit');

    return (
      <group>
        {/* Overhead key softbox / skylight */}
        <Lightformer
          form={isMuseum ? 'ring' : 'rect'}
          intensity={isSkylight ? 2.8 : 2.1}
          color={keyColor}
          position={[0, 8, isHorizon ? -4 : 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={isMuseum ? [8, 8, 1] : [12, 4, 1]}
        />

        {/* Secondary longitudinal studio strip */}
        <Lightformer
          form="rect"
          intensity={isTunnel ? 3.2 : 1.8}
          color={rimColor}
          position={[-8, 3, -4]}
          rotation={[0, Math.PI / 2.6, 0]}
          scale={[10, 1.4, 1]}
        />

        {/* Right cool metallic rim panel */}
        <Lightformer
          form="rect"
          intensity={isHorizon ? 2.0 : 1.5}
          color={keyColor}
          position={[8, 2.8, 3]}
          rotation={[0, -Math.PI / 2.4, 0]}
          scale={[9, 1.2, 1]}
        />

        {/* Rear low horizon / accent bounce */}
        <Lightformer
          form={isTunnel ? 'ring' : 'rect'}
          intensity={isTunnel ? 2.6 : 1.4}
          color={rimColor}
          position={[0, isHorizon ? 1.2 : 2.2, -10]}
          rotation={[0, 0, 0]}
          scale={isTunnel ? [7, 7, 1] : [14, 1.8, 1]}
        />

        {/* Subtle cool fill bounce */}
        <Lightformer
          form="rect"
          intensity={0.7}
          color={fillColor}
          position={[0, -4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[16, 16, 1]}
        />
      </group>
    );
  }, [hdriPreset, keyColor, rimColor, fillColor]);

  return (
    <Environment
      frames={1}
      resolution={resolution}
      environmentIntensity={intensity}
    >
      {lightformers}
    </Environment>
  );
});

/**
 * Reusable configuration-driven studio lighting rig (key, rim, fill, accents +
 * lightweight procedural IBL).
 */
export function LightingRig({
  config,
  tier,
  shadowsEnabled,
  shadowMapSize,
}: LightingRigProps) {
  const { lighting, floor } = config;
  const envResolution = tier === 'high' ? 128 : 64;

  return (
    <group name={`lighting-${lighting.hdriPreset}`}>
      <ProceduralStudioEnvironment
        hdriPreset={lighting.hdriPreset}
        intensity={lighting.hdriIntensity}
        resolution={envResolution}
        keyColor={lighting.keyLight.color}
        rimColor={lighting.rimLight.color}
        fillColor={lighting.fillLight.color}
      />

      <ambientLight
        intensity={0.32 * lighting.hdriIntensity}
        color={lighting.fillLight.color}
      />
      <hemisphereLight
        args={[
          lighting.keyLight.color,
          floor.stripColor,
          lighting.fillLight.intensity * 0.42,
        ]}
      />

      <directionalLight
        position={lighting.keyLight.position}
        color={lighting.keyLight.color}
        intensity={lighting.keyLight.intensity}
        castShadow={shadowsEnabled}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0004}
      />

      <directionalLight
        position={lighting.rimLight.position}
        color={lighting.rimLight.color}
        intensity={lighting.rimLight.intensity}
      />

      {lighting.accentLights.map((accent, idx) => (
        <pointLight
          key={`${idx}-${accent.color}`}
          position={accent.position}
          color={accent.color}
          intensity={accent.intensity}
          distance={accent.distance}
          decay={2}
        />
      ))}
    </group>
  );
}
