'use client';

import { useParams, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { useRouteTransitionLifecycle } from '@/hooks/useSceneNavigation';
import {
  acquireScrollBridge,
  startScroll,
  stopScroll,
} from '@/lib/scroll/lenisGsap';
import { resolveRouteFromLocation, useSceneStore } from '@/stores/sceneStore';

/**
 * Single root lifecycle bridge synchronizing route state, Lenis + GSAP ticker,
 * scroll lock policy, and route transition settle state (active even in WebGL fallback).
 */
export function RuntimeLifecycleBridge() {
  const pathname = usePathname();
  const params = useParams<{ slug?: string | string[] }>();
  const { routeMode: derivedMode, slug } = resolveRouteFromLocation(
    pathname,
    params?.slug
  );

  const routeMode = useSceneStore((s) => s.routeMode);
  const focusMode = useSceneStore((s) => s.focusMode);

  useRouteTransitionLifecycle();

  useEffect(() => {
    useSceneStore.getState().setRouteState(derivedMode, slug);
  }, [derivedMode, slug]);

  useEffect(() => {
    const release = acquireScrollBridge();
    return () => {
      release();
    };
  }, []);

  useEffect(() => {
    if (routeMode === 'car-detail' || focusMode) {
      stopScroll();
    } else {
      startScroll();
    }
  }, [routeMode, focusMode]);

  return null;
}
