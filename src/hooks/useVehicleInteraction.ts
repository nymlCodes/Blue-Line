'use client';

import type { ThreeEvent } from '@react-three/fiber';
import { useCallback, useEffect } from 'react';
import { useSceneStore } from '@/stores/sceneStore';

export interface VehicleInteractionHandlers {
  hovered: boolean;
  motionPaused: boolean;
  isPaused: boolean;
  focusMode: boolean;
  onPointerOver: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut: (e: ThreeEvent<PointerEvent>) => void;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
  toggleMotionPause: () => void;
  toggleFocusMode: () => void;
  exitFocusMode: () => void;
}

/**
 * Shared vehicle interaction hook for hover-pause, leave-resume, click-to-focus,
 * cursor feedback, and touch-friendly manual toggles.
 */
export function useVehicleInteraction(enabled = true): VehicleInteractionHandlers {
  const hovered = useSceneStore((s) => s.hoveredVehicle);
  const motionPaused = useSceneStore((s) => s.motionPaused);
  const focusMode = useSceneStore((s) => s.focusMode);

  useEffect(() => {
    if (!enabled || !hovered) {
      if (typeof document !== 'undefined' && document.body.style.cursor === 'pointer') {
        document.body.style.cursor = '';
      }
      return;
    }

    if (typeof document !== 'undefined') {
      document.body.style.cursor = 'pointer';
    }

    return () => {
      if (typeof document !== 'undefined' && document.body.style.cursor === 'pointer') {
        document.body.style.cursor = '';
      }
    };
  }, [enabled, hovered]);

  useEffect(() => {
    return () => {
      useSceneStore.getState().setHoveredVehicle(false);
    };
  }, []);

  const onPointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!enabled) return;
      e.stopPropagation();
      useSceneStore.getState().setHoveredVehicle(true);
    },
    [enabled]
  );

  const onPointerOut = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!enabled) return;
      e.stopPropagation();
      useSceneStore.getState().setHoveredVehicle(false);
    },
    [enabled]
  );

  const onClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (!enabled) return;
      e.stopPropagation();
      const state = useSceneStore.getState();
      state.setFocusMode(!state.focusMode);
    },
    [enabled]
  );

  const toggleMotionPause = useCallback(() => {
    const state = useSceneStore.getState();
    state.setMotionPaused(!state.motionPaused);
  }, []);

  const toggleFocusMode = useCallback(() => {
    const state = useSceneStore.getState();
    state.setFocusMode(!state.focusMode);
  }, []);

  const exitFocusMode = useCallback(() => {
    useSceneStore.getState().setFocusMode(false);
  }, []);

  return {
    hovered,
    motionPaused,
    isPaused: hovered || motionPaused,
    focusMode,
    onPointerOver,
    onPointerOut,
    onClick,
    toggleMotionPause,
    toggleFocusMode,
    exitFocusMode,
  };
}
