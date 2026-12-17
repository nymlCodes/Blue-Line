'use client';

import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useSceneStore } from '@/stores/sceneStore';

export function FocusFade({ children }: { children: ReactNode }) {
  const focusMode = useSceneStore((s) => s.focusMode);

  useEffect(() => {
    if (!focusMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        useSceneStore.getState().setFocusMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusMode]);

  return (
    <div
      className={`transition-opacity duration-300 ${
        focusMode ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {children}
    </div>
  );
}
