'use client';

import { useParams, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { PocCarDetailScene } from '@/canvas/scenes/PocCarDetailScene';
import { PocExploreScene } from '@/canvas/scenes/PocExploreScene';
import { PocHomeScene } from '@/canvas/scenes/PocHomeScene';
import { useSceneStore, type RouteMode } from '@/stores/sceneStore';

/**
 * Route-aware scene orchestrator mounted inside the single PersistentCanvas.
 * Switches active 3D scene trees cleanly without unmounting WebGL.
 */
export function SceneDirector() {
  const pathname = usePathname();
  const params = useParams<{ slug?: string | string[] }>();

  const rawSlug = params?.slug;
  const slug = Array.isArray(rawSlug) ? rawSlug[0] ?? null : rawSlug ?? null;

  let routeMode: RouteMode = 'home';
  if (pathname?.startsWith('/explore')) {
    routeMode = 'explore';
  } else if (pathname?.startsWith('/cars/') && slug) {
    routeMode = 'car-detail';
  }

  useEffect(() => {
    useSceneStore.getState().setRouteState(routeMode, slug);
  }, [routeMode, slug]);

  if (routeMode === 'explore') {
    return <PocExploreScene />;
  }

  if (routeMode === 'car-detail' && slug) {
    return <PocCarDetailScene slug={slug} />;
  }

  return <PocHomeScene />;
}
