import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Explore (PoC)',
  description: 'Phase 1A Persistent Canvas PoC exploration route.',
};

export default function ExplorePage() {
  return (
    <main className="pointer-events-none flex min-h-dvh flex-col justify-end px-6 pb-20 pt-24 md:px-14 md:pb-14">
      <section className="max-w-xl space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.26em] text-electric-blue">
          PoC Explore Route · 0 Active Vehicle Refs
        </p>
        <h1 className="font-display text-3xl font-semibold md:text-5xl">
          Canvas Persistence Stage
        </h1>
        <p className="text-xs text-metallic-silver md:text-sm">
          Navigating here drops active vehicle reference counts to zero while preserving the WebGL Canvas. Select a PoC vehicle fixture below.
        </p>
        <div className="pointer-events-auto flex flex-wrap gap-3 pt-2">
          <Link
            href="/cars/test-a"
            className="border border-electric-blue bg-electric-blue/15 px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] text-pure-white hover:bg-electric-blue/30"
          >
            Enter Test A
          </Link>
          <Link
            href="/cars/test-b"
            className="border border-white/20 bg-obsidian/70 px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] text-metallic-silver hover:border-electric-blue hover:text-pure-white"
          >
            Enter Test B
          </Link>
        </div>
      </section>
    </main>
  );
}
