'use client';

import { useParams, usePathname } from 'next/navigation';
import { PocCarDetailScene } from '@/canvas/scenes/PocCarDetailScene';
import { PocExploreScene } from '@/canvas/scenes/PocExploreScene';
import { PocHomeScene } from '@/canvas/scenes/PocHomeScene';
import { resolveRouteFromLocation } from '@/stores/sceneStore';

/**
 * Route-aware scene orchestrator mounted inside the single PersistentCanvas.
 * Switches active 3D scene trees cleanly without unmounting WebGL.
 */
export function SceneDirector() {
  const pathname = usePathname();
  const params = useParams<{ slug?: string | string[] }>();
  const { routeMode, slug } = resolveRouteFromLocation(pathname, params?.slug);

  if (routeMode === 'explore') {
    return <PocExploreScene />;
  }

  if (routeMode === 'car-detail' && slug) {
    return <PocCarDetailScene slug={slug} />;
  }

  return <PocHomeScene />;
}
