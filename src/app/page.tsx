import Link from 'next/link';
import { BRAND_IDENTITY } from '@/config/tokens';
import { HERO_VEHICLE } from '@/data/cars';

export default function HomePage() {
  return (
    <main className="pointer-events-none flex min-h-dvh flex-col justify-end px-6 pb-20 pt-24 md:px-14 md:pb-14">
      <section className="max-w-xl space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-electric-blue">
          {BRAND_IDENTITY.tagline} · PoC Home Route
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight md:text-5xl">
          {HERO_VEHICLE.manufacturer} {HERO_VEHICLE.name}
        </h1>
        <p className="text-xs text-metallic-silver md:text-sm">
          Phase 1A PoC fixture loaded via persistent WebGL Canvas &amp; single AssetManager.
        </p>
        <div className="pointer-events-auto flex flex-wrap gap-3 pt-2">
          <Link
            href="/explore"
            className="border border-electric-blue bg-electric-blue/15 px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] text-pure-white hover:bg-electric-blue/30"
          >
            Go to Explore PoC
          </Link>
          <Link
            href="/cars/test-a"
            className="border border-white/15 bg-obsidian/70 px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] text-metallic-silver hover:border-electric-blue hover:text-pure-white"
          >
            Load Test A
          </Link>
        </div>
      </section>
    </main>
  );
}
