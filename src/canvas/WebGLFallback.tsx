'use client';

import { BRAND_IDENTITY } from '@/config/tokens';

interface WebGLFallbackProps {
  reason: 'unsupported' | 'error';
  detail?: string | null;
}

/**
 * Minimal dark-cinematic fallback backdrop rendered at z-0 when WebGL is
 * unavailable or Canvas initialization fails. Keeps navigation and page
 * content fully accessible without throwing or creating extra Canvas nodes.
 */
export function WebGLFallback({ reason, detail }: WebGLFallbackProps) {
  const heading =
    reason === 'unsupported'
      ? 'WebGL Unavailable · Static Studio Mode'
      : '3D Renderer Fallback · Static Studio Mode';

  return (
    <div
      data-testid="webgl-fallback"
      data-fallback-reason={reason}
      className="pointer-events-none absolute inset-0 overflow-hidden bg-deep-black"
      aria-live="polite"
    >
      {/* Subtle Electric Blue atmospheric radial studio glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 48% at 50% 42%, rgba(0, 136, 255, 0.16) 0%, rgba(9, 13, 22, 0.55) 48%, rgba(4, 6, 10, 1) 100%)',
        }}
      />

      {/* Minimal Angular Motion horizon hairlines */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2">
        <div className="mx-auto h-px w-4/5 max-w-4xl bg-gradient-to-r from-transparent via-electric-blue/50 to-transparent" />
        <div className="mx-auto mt-16 h-px w-3/5 max-w-2xl bg-gradient-to-r from-transparent via-metallic-silver/20 to-transparent" />
      </div>

      {/* Centered unobtrusive studio notice */}
      <div className="absolute inset-x-0 top-24 flex justify-center px-6 md:top-28">
        <div className="border border-white/10 bg-obsidian/80 px-4 py-2.5 text-center backdrop-blur-md">
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-electric-blue">
            {BRAND_IDENTITY.name} · {heading}
          </p>
          <p className="mt-1 text-xs text-metallic-silver">
            {detail ??
              'Hardware-accelerated 3D is disabled in this browser. Navigation and specifications remain active.'}
          </p>
        </div>
      </div>
    </div>
  );
}
