import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDetailRouteVehicles, getVehicleBySlug } from '@/data/cars';
import { CATEGORY_BY_SLUG } from '@/data/categories';
import { getPocVehicleBySlug, POC_VEHICLES } from '@/data/pocVehicles';
import { FocusFade } from '@/components/ui/FocusFade';

interface CarDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  const productionSlugs = getDetailRouteVehicles().map((vehicle) => ({
    slug: vehicle.slug,
  }));
  const pocSlugs = Object.keys(POC_VEHICLES).map((slug) => ({ slug }));
  return [...pocSlugs, ...productionSlugs];
}

export async function generateMetadata({
  params,
}: CarDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = getPocVehicleBySlug(slug) ?? getVehicleBySlug(slug);
  if (!vehicle || !vehicle.placement.hasDetailRoute) {
    return { title: 'Vehicle Not Found' };
  }

  return {
    title: `${vehicle.manufacturer} ${vehicle.name}`,
    description: vehicle.editorial.tagline,
  };
}

export default async function CarDetailPage({ params }: CarDetailPageProps) {
  const { slug } = await params;
  const vehicle = getPocVehicleBySlug(slug) ?? getVehicleBySlug(slug);

  if (!vehicle || !vehicle.placement.hasDetailRoute) {
    notFound();
  }

  const category = CATEGORY_BY_SLUG[vehicle.category];

  return (
    <main className="pointer-events-none flex min-h-dvh flex-col justify-end px-6 pb-20 pt-24 md:px-14 md:pb-14">
      <FocusFade>
        <section className="max-w-xl space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-electric-blue">
            {category.name} · {vehicle.environmentPresetId}
          </p>
          <h1 className="font-display text-3xl font-semibold md:text-5xl">
            {vehicle.manufacturer} {vehicle.name}
          </h1>
          <p className="text-xs text-metallic-silver md:text-sm">
            Hover vehicle to pause lateral motion · Click vehicle to focus &amp; hide UI.
          </p>
          <div className="pointer-events-auto flex flex-wrap gap-3 pt-2">
            <Link
              href={slug === 'test-a' ? '/cars/test-b' : '/cars/test-a'}
              className="border border-white/20 bg-obsidian/70 px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] text-metallic-silver hover:border-electric-blue hover:text-pure-white"
            >
              Switch to {slug === 'test-a' ? 'Test B' : 'Test A'}
            </Link>
            <Link
              href="/explore"
              className="border border-white/15 bg-obsidian/70 px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] text-silver-muted hover:text-pure-white"
            >
              Back to Explore
            </Link>
          </div>
        </section>
      </FocusFade>
    </main>
  );
}
