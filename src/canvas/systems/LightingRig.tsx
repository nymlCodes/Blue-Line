'use client';

import { Lightformer } from '@react-three/drei';
import { createPortal, useThree } from '@react-three/fiber';
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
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
  keyColor: string;
  rimColor: string;
  fillColor: string;
}

export interface PmremLifecycleStats {
  generations: number;
  disposals: number;
  activeTargets: number;
  lastEnvKey: string | null;
}

declare global {
  interface Window {
    __BLUE_LINE_PMREM_STATS__?: PmremLifecycleStats;
  }
}

const pmremGeneratorsByRenderer = new WeakMap<
  THREE.WebGLRenderer,
  THREE.PMREMGenerator
>();

const pmremStats: PmremLifecycleStats = {
  generations: 0,
  disposals: 0,
  activeTargets: 0,
  lastEnvKey: null,
};

function publishPmremStats(): void {
  if (typeof window !== 'undefined') {
    window.__BLUE_LINE_PMREM_STATS__ = { ...pmremStats };
  }
}

export function getPmremLifecycleStats(): PmremLifecycleStats {
  return { ...pmremStats };
}

function getSharedPmremGenerator(gl: THREE.WebGLRenderer): THREE.PMREMGenerator {
  let generator = pmremGeneratorsByRenderer.get(gl);
  if (!generator) {
    generator = new THREE.PMREMGenerator(gl);
    generator.compileEquirectangularShader();
    pmremGeneratorsByRenderer.set(gl, generator);

    const onContextLost = () => {
      generator?.dispose();
      pmremGeneratorsByRenderer.delete(gl);
    };
    gl.domElement.addEventListener('webglcontextlost', onContextLost, {
      once: true,
    });
  }
  return generator;
}

/**
 * Procedural studio IBL using Drei Lightformers inside a virtual scene and an
 * explicitly owned PMREMGenerator.
 *
 * Key properties:
 * - Bakes strictly when preset/color key changes (never on hover, focus, tier,
 *   intensity, or ordinary React re-renders).
 * - Supplies a true PMREM texture (`isPMREMTexture === true`) so Three.js
 *   WebGLEnvironments skips its internal `pmremMaps` WeakMap and never leaks
 *   secondary render targets on preset/route switches.
 * - Explicitly disposes every replaced or unmounted PMREM WebGLRenderTarget.
 */
const ProceduralStudioEnvironment = memo(function ProceduralStudioEnvironment({
  hdriPreset,
  intensity,
  keyColor,
  rimColor,
  fillColor,
}: ProceduralEnvProps) {
  const getThree = useThree((state) => state.get);
  const [virtualScene] = useState(() => new THREE.Scene());

  const envKey = `${hdriPreset}|${keyColor}|${rimColor}|${fillColor}`;

  const lightformers = useMemo(() => {
    const isTunnel = hdriPreset.includes('tunnel');
    const isHorizon = hdriPreset.includes('horizon');
    const isMuseum =
      hdriPreset.includes('museum') || hdriPreset.includes('atelier');
    const isSkylight =
      hdriPreset.includes('skylight') || hdriPreset.includes('pit');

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

  useLayoutEffect(() => {
    const { gl, scene } = getThree();
    const generator = getSharedPmremGenerator(gl);
    const pmremTarget = generator.fromScene(virtualScene, 0.04, 0.1, 100);
    const prevEnv = scene.environment;

    scene.environment = pmremTarget.texture;
    pmremStats.generations += 1;
    pmremStats.activeTargets += 1;
    pmremStats.lastEnvKey = envKey;
    publishPmremStats();

    return () => {
      if (scene.environment === pmremTarget.texture) {
        scene.environment = prevEnv;
      }
      pmremTarget.dispose();
      pmremStats.disposals += 1;
      pmremStats.activeTargets = Math.max(0, pmremStats.activeTargets - 1);
      publishPmremStats();
    };
  }, [getThree, virtualScene, envKey]);

  useLayoutEffect(() => {
    const { scene } = getThree();
    const prevIntensity = scene.environmentIntensity;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environmentIntensity = prevIntensity;
    };
  }, [getThree, intensity]);

  return createPortal(lightformers, virtualScene);
});

/**
 * Reusable configuration-driven studio lighting rig (key, rim, fill, accents +
 * explicitly managed procedural IBL).
 */
export function LightingRig({
  config,
  tier,
  shadowsEnabled,
  shadowMapSize,
}: LightingRigProps) {
  const { lighting, floor } = config;
  const keyLightRef = useRef<THREE.DirectionalLight>(null);

  // Release the key light's shadow-map render target immediately when switching
  // down to low quality (shadowsEnabled = false) so VRAM is not retained.
  useEffect(() => {
    const light = keyLightRef.current;
    if (!light || shadowsEnabled) return;

    if (light.shadow.map) {
      if (light.shadow.map.depthTexture) {
        light.shadow.map.depthTexture.dispose();
        light.shadow.map.depthTexture = null;
      }
      light.shadow.dispose();
      light.shadow.map = null;
      light.shadow.mapPass = null;
    }
  }, [shadowsEnabled]);

  // Keep signature compatible with tier parameter (reserved for future tier-specific light polish)
  void tier;

  return (
    <group name={`lighting-${lighting.hdriPreset}`}>
      <ProceduralStudioEnvironment
        hdriPreset={lighting.hdriPreset}
        intensity={lighting.hdriIntensity}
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
        ref={keyLightRef}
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
