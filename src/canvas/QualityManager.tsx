'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { QUALITY_PRESETS } from '@/config/quality';
import { configureLoaderWithRenderer } from '@/lib/three/loaders';
import { useQualityStore } from '@/stores/qualityStore';
import { useSceneStore } from '@/stores/sceneStore';

/**
 * Monitors WebGL renderer memory, draw calls, JS heap, and rolling frame time.
 * Configures KTX2Loader once with the active WebGLRenderer.
 */
export function QualityManager() {
  const { gl } = useThree();
  const sampleTimerRef = useRef(0);
  const frameCountRef = useRef(0);
  const slowStreakRef = useRef(0);

  useEffect(() => {
    configureLoaderWithRenderer(gl);
  }, [gl]);

  useFrame((_, delta) => {
    frameCountRef.current += 1;
    sampleTimerRef.current += delta;

    if (sampleTimerRef.current < 0.5) return;

    const elapsed = sampleTimerRef.current;
    const frames = frameCountRef.current;
    const fps = Math.round(frames / elapsed);
    const frameMs = Number(((elapsed / frames) * 1000).toFixed(1));

    sampleTimerRef.current = 0;
    frameCountRef.current = 0;

    const qualityState = useQualityStore.getState();
    qualityState.updateMetrics(fps, frameMs);

    const preset = QUALITY_PRESETS[qualityState.tier];
    if (fps > 0 && fps < preset.targetFpsFloor) {
      slowStreakRef.current += 1;
      if (slowStreakRef.current >= 4) {
        slowStreakRef.current = 0;
        qualityState.stepDownQuality();
      }
    } else {
      slowStreakRef.current = 0;
    }

    const perfWithMemory = performance as Performance & {
      memory?: { usedJSHeapSize: number };
    };
    const jsHeapMb = perfWithMemory.memory
      ? Number((perfWithMemory.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1))
      : null;

    useSceneStore.getState().updateRendererMemory({
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      programs: gl.info.programs?.length ?? 0,
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      jsHeapMb,
    });
  });

  return null;
}
