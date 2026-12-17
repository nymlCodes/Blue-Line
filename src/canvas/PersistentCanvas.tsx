'use client';

import { Canvas } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { QualityManager } from '@/canvas/QualityManager';
import { SceneDirector } from '@/canvas/SceneDirector';
import { WebGLErrorBoundary } from '@/canvas/WebGLErrorBoundary';
import { WebGLFallback } from '@/canvas/WebGLFallback';
import { QUALITY_PRESETS } from '@/config/quality';
import { Z_INDEX_TOKENS } from '@/config/tokens';
import { probeWebGLSupport } from '@/lib/gpuTier';
import { useQualityStore } from '@/stores/qualityStore';
import { useSceneStore } from '@/stores/sceneStore';

declare global {
  interface Window {
    __BLUE_LINE_CANVAS_EL__?: HTMLCanvasElement | null;
  }
}

export default function PersistentCanvas() {
  const tier = useQualityStore((s) => s.tier);
  const initializeCapabilities = useQualityStore((s) => s.initializeCapabilities);
  const contextLost = useSceneStore((s) => s.contextLost);
  const preset = QUALITY_PRESETS[tier];
  const cleanupRef = useRef<(() => void) | null>(null);

  // Check WebGL availability synchronously on client mount before R3F touches <Canvas>
  const [webglAvailable] = useState<boolean>(() => probeWebGLSupport().supported);

  useEffect(() => {
    initializeCapabilities();
    if (!webglAvailable) {
      useSceneStore
        .getState()
        .setWebGLFallback('unsupported', 'WebGL context unavailable');
    }
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, [initializeCapabilities, webglAvailable]);

  return (
    <div
      className={`fixed inset-0 bg-deep-black ${
        webglAvailable ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      style={{ zIndex: Z_INDEX_TOKENS.canvas }}
      data-testid="persistent-canvas-wrapper"
    >
      {!webglAvailable ? (
        <WebGLFallback reason="unsupported" />
      ) : (
        <WebGLErrorBoundary
          onError={(err) => {
            useSceneStore.getState().setWebGLFallback('error', err.message);
          }}
        >
          <Canvas
            shadows={preset.shadowsEnabled}
            dpr={preset.dprRange}
            camera={{ position: [4.6, 1.45, 5.4], fov: 36, near: 0.1, far: 120 }}
            gl={{
              antialias: tier !== 'low',
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.05,
            }}
            onPointerMissed={() => {
              if (useSceneStore.getState().focusMode) {
                useSceneStore.getState().setFocusMode(false);
              }
            }}
            onCreated={({ gl }) => {
              const canvasEl = gl.domElement;
              const domId = `bl-canvas-${Math.random().toString(36).slice(2, 8)}`;
              canvasEl.id = domId;
              canvasEl.setAttribute('data-testid', 'persistent-webgl-canvas');

              window.__BLUE_LINE_CANVAS_EL__ = canvasEl;
              useSceneStore.getState().registerCanvasMount(domId);

              const onContextLost = (e: Event) => {
                e.preventDefault();
                useSceneStore.getState().setContextLost(true);
              };
              const onContextRestored = () => {
                useSceneStore.getState().setContextLost(false);
              };

              canvasEl.addEventListener('webglcontextlost', onContextLost);
              canvasEl.addEventListener('webglcontextrestored', onContextRestored);

              cleanupRef.current = () => {
                canvasEl.removeEventListener('webglcontextlost', onContextLost);
                canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
                if (window.__BLUE_LINE_CANVAS_EL__ === canvasEl) {
                  window.__BLUE_LINE_CANVAS_EL__ = null;
                }
              };
            }}
          >
            <QualityManager />
            <SceneDirector />
          </Canvas>
        </WebGLErrorBoundary>
      )}

      {webglAvailable && contextLost && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-deep-black/90 text-center">
          <div className="space-y-2 border border-white/10 bg-obsidian px-6 py-4">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-electric-blue">
              WebGL Context Paused
            </p>
            <p className="text-sm text-metallic-silver">
              Waiting for GPU context restoration…
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
