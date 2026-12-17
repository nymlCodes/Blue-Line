'use client';

import dynamic from 'next/dynamic';

const PersistentCanvas = dynamic(() => import('@/canvas/PersistentCanvas'), {
  ssr: false,
});

/**
 * Client-only shell mounted once in RootLayout so the WebGL Canvas persists
 * across client-side route transitions without SSR errors.
 */
export function PersistentCanvasShell() {
  return <PersistentCanvas />;
}
