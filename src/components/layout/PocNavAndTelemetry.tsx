'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSyncExternalStore, type MouseEvent } from 'react';
import { QUALITY_PRESETS, type QualityTier } from '@/config/quality';
import { BRAND_IDENTITY, Z_INDEX_TOKENS } from '@/config/tokens';
import { useSceneNavigation } from '@/hooks/useSceneNavigation';
import { AssetManager } from '@/lib/three/assetCache';
import { useQualityStore } from '@/stores/qualityStore';
import { useSceneStore } from '@/stores/sceneStore';

const POC_ROUTES = [
  { href: '/', label: 'Home (PoC)' },
  { href: '/explore', label: 'Explore (PoC)' },
  { href: '/cars/test-a', label: 'Test A' },
  { href: '/cars/test-b', label: 'Test B' },
] as const;

export function PocNavAndTelemetry() {
  const pathname = usePathname();
  const router = useRouter();
  const { transitionPhase, navigateTo } = useSceneNavigation();

  const routeMode = useSceneStore((s) => s.routeMode);
  const activeSlug = useSceneStore((s) => s.activeSlug);
  const webglStatus = useSceneStore((s) => s.webglStatus);
  const canvasMountCount = useSceneStore((s) => s.canvasMountCount);
  const canvasDomId = useSceneStore((s) => s.canvasDomId);
  const hoveredVehicle = useSceneStore((s) => s.hoveredVehicle);
  const focusMode = useSceneStore((s) => s.focusMode);
  const debugHudOpen = useSceneStore((s) => s.debugHudOpen);
  const cloneTestEnabled = useSceneStore((s) => s.cloneTestEnabled);
  const rendererMemory = useSceneStore((s) => s.rendererMemory);

  const tier = useQualityStore((s) => s.tier);
  const isMobile = useQualityStore((s) => s.isMobile);
  const fps = useQualityStore((s) => s.fps);
  const frameMs = useQualityStore((s) => s.frameMs);

  const assetSnapshot = useSyncExternalStore(
    AssetManager.subscribe,
    AssetManager.getSnapshot,
    AssetManager.getSnapshot
  );

  const handleNavClick = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      navigateTo(href);
    }
  };

  const handleRapidCancelTest = () => {
    router.push('/cars/test-a');
    window.setTimeout(() => {
      router.push('/cars/test-b');
    }, 10);
  };

  if (focusMode) {
    return (
      <div
        className="pointer-events-none fixed inset-x-0 bottom-6 flex justify-center px-4"
        style={{ zIndex: Z_INDEX_TOKENS.hudOverlay }}
      >
        <button
          type="button"
          onClick={() => useSceneStore.getState().setFocusMode(false)}
          className="pointer-events-auto border border-white/15 bg-obsidian/80 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-metallic-silver backdrop-blur-md hover:border-electric-blue hover:text-pure-white"
        >
          Focus Mode Active · Click Background or Here to Exit
        </button>
      </div>
    );
  }

  return (
    <>
      <nav
        className="pointer-events-none fixed inset-x-0 top-0 flex flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-8"
        style={{ zIndex: Z_INDEX_TOKENS.topBar }}
      >
        <div className="pointer-events-auto flex items-center gap-3">
          <Link
            href="/"
            onClick={(e) => handleNavClick(e, '/')}
            className="font-display text-sm tracking-[0.28em] text-pure-white"
          >
            {BRAND_IDENTITY.name}
          </Link>
          <span className="border border-electric-blue/40 bg-electric-blue/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-electric-blue">
            Phase 1A PoC
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {POC_ROUTES.map((route) => {
            const active = pathname === route.href;
            return (
              <Link
                key={route.href}
                href={route.href}
                onClick={(e) => handleNavClick(e, route.href)}
                className={`border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? 'border-electric-blue bg-electric-blue/20 text-pure-white'
                    : 'border-white/15 bg-obsidian/70 text-metallic-silver hover:border-electric-blue/60 hover:text-pure-white'
                }`}
              >
                {route.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => useSceneStore.getState().setDebugHudOpen(!debugHudOpen)}
            className="border border-white/15 bg-obsidian/80 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-silver-muted hover:text-pure-white"
          >
            {debugHudOpen ? 'Hide HUD' : 'Show HUD'}
          </button>
        </div>
      </nav>

      {debugHudOpen && (
        <aside
          data-testid="poc-telemetry-hud"
          className="pointer-events-auto fixed bottom-3 right-3 w-[calc(100vw-1.5rem)] max-w-sm border border-white/15 bg-obsidian/85 p-3 font-mono text-[11px] text-metallic-silver backdrop-blur-md md:bottom-5 md:right-5"
          style={{ zIndex: Z_INDEX_TOKENS.hudOverlay }}
        >
          <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
            <span className="uppercase tracking-[0.18em] text-electric-blue">
              PoC Telemetry
            </span>
            <span data-testid="canvas-mount-count" className="text-pure-white">
              Mounts: {canvasMountCount} · {fps} FPS ({frameMs}ms)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
            <div>
              Route: <span className="text-pure-white">{routeMode}</span>
              {activeSlug ? ` (${activeSlug})` : ''} ·{' '}
              <span data-testid="transition-phase" className="text-electric-blue">
                {transitionPhase}
              </span>
            </div>
            <div>
              Canvas ID:{' '}
              <span data-testid="canvas-dom-id" className="text-pure-white">
                {webglStatus === 'unsupported' || webglStatus === 'error'
                  ? `fallback (${webglStatus})`
                  : canvasDomId ?? 'mounting'}
              </span>
            </div>
            <div>
              GL Mem:{' '}
              <span data-testid="gl-memory" className="text-pure-white">
                {rendererMemory.geometries}G / {rendererMemory.textures}T /{' '}
                {rendererMemory.programs}P
              </span>
            </div>
            <div>
              Render:{' '}
              <span className="text-pure-white">
                {rendererMemory.calls} calls · {rendererMemory.triangles} tris
              </span>
            </div>
            <div>
              Heap:{' '}
              <span className="text-pure-white">
                {rendererMemory.jsHeapMb !== null ? `${rendererMemory.jsHeapMb} MB` : 'n/a'}
              </span>
            </div>
            <div>
              Device:{' '}
              <span className="text-pure-white">
                {isMobile ? 'Mobile' : 'Desktop'} · {QUALITY_PRESETS[tier].label}
              </span>
            </div>
            <div>
              Cache Stats:{' '}
              <span data-testid="cache-stats" className="text-pure-white">
                H:{assetSnapshot.totalHits} M:{assetSnapshot.totalMisses} A:
                {assetSnapshot.totalAborts} E:{assetSnapshot.totalEvictions}
              </span>
            </div>
            <div>
              Idle Cap:{' '}
              <span className="text-pure-white">
                {assetSnapshot.maxIdleCached} · Hover:{hoveredVehicle ? 'Yes' : 'No'}
              </span>
            </div>
          </div>

          <div className="mt-2 border-t border-white/10 pt-2">
            <div className="mb-1 text-[10px] uppercase tracking-[0.16em] text-silver-muted">
              Asset Cache Entries ({assetSnapshot.entries.length})
            </div>
            {assetSnapshot.entries.length === 0 ? (
              <div className="text-[10px] text-silver-muted">Empty (0 in cache)</div>
            ) : (
              <ul className="space-y-0.5 text-[10px]" data-testid="cache-entries">
                {assetSnapshot.entries.map((entry) => (
                  <li key={entry.url} className="flex justify-between gap-2">
                    <span className="truncate text-pure-white">
                      {entry.url.replace('/assets/poc/', '')}
                    </span>
                    <span>
                      ref={entry.refCount} · {entry.geometries}G/{entry.textures}T
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-white/10 pt-2">
            <button
              type="button"
              onClick={handleRapidCancelTest}
              className="border border-white/15 px-2 py-1 text-[10px] uppercase hover:border-electric-blue hover:text-pure-white"
            >
              Rapid A→B
            </button>
            {routeMode === 'car-detail' && (
              <button
                type="button"
                onClick={() =>
                  useSceneStore.getState().setCloneTestEnabled(!cloneTestEnabled)
                }
                className={`border px-2 py-1 text-[10px] uppercase ${
                  cloneTestEnabled
                    ? 'border-electric-blue bg-electric-blue/20 text-pure-white'
                    : 'border-white/15 hover:border-electric-blue hover:text-pure-white'
                }`}
              >
                {cloneTestEnabled ? 'Clone x2: ON' : 'Clone x2 Test'}
              </button>
            )}
            <button
              type="button"
              onClick={() => AssetManager.evictAllIdle()}
              className="border border-white/15 px-2 py-1 text-[10px] uppercase hover:border-electric-blue hover:text-pure-white"
            >
              Evict Idle
            </button>
            {(['high', 'balanced', 'low'] as QualityTier[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => useQualityStore.getState().setTier(t, true)}
                className={`border px-1.5 py-1 text-[10px] uppercase ${
                  tier === t
                    ? 'border-electric-blue text-electric-blue'
                    : 'border-white/15 text-silver-muted hover:text-pure-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </aside>
      )}
    </>
  );
}
