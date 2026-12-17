'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';
import { MOTION_TOKENS } from '@/config/tokens';
import { resetScroll } from '@/lib/scroll/lenisGsap';
import { useQualityStore } from '@/stores/qualityStore';
import { useSceneStore, type TransitionPhase } from '@/stores/sceneStore';

// Module-level pending navigation timer so concurrent callers share one lifecycle
let exitTimerId: number | null = null;
let enterTimerId: number | null = null;

function clearTransitionTimers(): void {
  if (typeof window === 'undefined') return;
  if (exitTimerId !== null) {
    window.clearTimeout(exitTimerId);
    exitTimerId = null;
  }
  if (enterTimerId !== null) {
    window.clearTimeout(enterTimerId);
    enterTimerId = null;
  }
}

/**
 * Coordinates the 'entering' -> 'idle' settle phase and scroll reset whenever
 * Next.js completes a client-side pathname change (via navigateTo or browser Back/Forward).
 * Call once from the root layout shell.
 */
export function useRouteTransitionLifecycle(): void {
  const pathname = usePathname();
  const prevPathnameRef = useRef<string | null>(null);

  useEffect(() => {
    if (prevPathnameRef.current === null) {
      prevPathnameRef.current = pathname;
      return;
    }

    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    clearTransitionTimers();
    resetScroll(true);

    const reducedMotion = useQualityStore.getState().prefersReducedMotion;
    const store = useSceneStore.getState();

    if (reducedMotion) {
      store.setTransitionPhase('idle', null);
      return;
    }

    store.setTransitionPhase('entering', pathname);
    const enterMs = Math.round(MOTION_TOKENS.durations.fast * 1000);
    enterTimerId = window.setTimeout(() => {
      enterTimerId = null;
      useSceneStore.getState().setTransitionPhase('idle', null);
    }, enterMs);

    return () => {
      clearTransitionTimers();
    };
  }, [pathname]);
}

export interface SceneNavigationResult {
  transitionPhase: TransitionPhase;
  isTransitioning: boolean;
  navigateTo: (href: string) => void;
  cancelNavigation: () => void;
}

/**
 * Reusable client-side navigation hook driving the exiting -> entering -> idle
 * transition phase independently of any production vehicle scene.
 */
export function useSceneNavigation(): SceneNavigationResult {
  const router = useRouter();
  const pathname = usePathname();
  const transitionPhase = useSceneStore((s) => s.transitionPhase);

  const cancelNavigation = useCallback(() => {
    clearTransitionTimers();
    useSceneStore.getState().setTransitionPhase('idle', null);
  }, []);

  const navigateTo = useCallback(
    (href: string) => {
      const normalizedTarget = href.split('?')[0] ?? href;
      if (normalizedTarget === pathname && !href.includes('?')) {
        clearTransitionTimers();
        const store = useSceneStore.getState();
        if (store.transitionPhase !== 'idle' || store.transitionTarget !== null) {
          store.setTransitionPhase('idle', null);
        }
        store.setFocusMode(false);
        return;
      }

      clearTransitionTimers();

      const reducedMotion = useQualityStore.getState().prefersReducedMotion;
      const exitMs = reducedMotion
        ? 0
        : Math.round(MOTION_TOKENS.durations.routeTransition * 1000);

      useSceneStore.getState().setTransitionPhase('exiting', href);

      if (exitMs === 0) {
        router.push(href);
        return;
      }

      exitTimerId = window.setTimeout(() => {
        exitTimerId = null;
        router.push(href);
      }, exitMs);
    },
    [pathname, router]
  );

  return {
    transitionPhase,
    isTransitioning: transitionPhase !== 'idle',
    navigateTo,
    cancelNavigation,
  };
}
