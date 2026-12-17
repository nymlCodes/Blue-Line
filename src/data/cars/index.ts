import { BRAND_IDENTITY } from '@/config/tokens';
import { HERO_VEHICLES } from '@/data/cars/hero';
import { HYPERCARS } from '@/data/cars/hypercars';
import { LEGENDARY_PERFORMANCE } from '@/data/cars/legendary-performance';
import { LUXURY_PERFORMANCE } from '@/data/cars/luxury-performance';
import { MODERN_SPORTS } from '@/data/cars/modern-sports';
import { SUPERCARS } from '@/data/cars/supercars';
import { TRACK_RACING } from '@/data/cars/track-racing';
import type { CategorySlug, VehicleSpec } from '@/data/schema';

export const ALL_VEHICLES: readonly VehicleSpec[] = [
  ...HERO_VEHICLES,
  ...HYPERCARS,
  ...SUPERCARS,
  ...LEGENDARY_PERFORMANCE,
  ...MODERN_SPORTS,
  ...LUXURY_PERFORMANCE,
  ...TRACK_RACING,
] as const;

export const HERO_VEHICLE: VehicleSpec = (() => {
  const hero = ALL_VEHICLES.find(
    (v) => v.placement.isHero && v.slug === BRAND_IDENTITY.heroVehicleSlug
  );
  if (!hero) {
    throw new Error(`Missing hero vehicle: ${BRAND_IDENTITY.heroVehicleSlug}`);
  }
  return hero;
})();

export const COLLECTION_VEHICLES: readonly VehicleSpec[] = ALL_VEHICLES.filter(
  (v) => v.placement.inExplore
);

const VEHICLE_BY_SLUG = new Map<string, VehicleSpec>(
  ALL_VEHICLES.map((v) => [v.slug, v])
);

export function getVehicleBySlug(slug: string): VehicleSpec | undefined {
  return VEHICLE_BY_SLUG.get(slug);
}

export function getDetailRouteVehicles(): readonly VehicleSpec[] {
  return ALL_VEHICLES.filter((v) => v.placement.hasDetailRoute);
}

export function getCollectionByCategory(
  category?: CategorySlug | 'all'
): readonly VehicleSpec[] {
  if (!category || category === 'all') return COLLECTION_VEHICLES;
  return COLLECTION_VEHICLES.filter((v) => v.category === category);
}

export function filterCollectionVehicles(options: {
  category?: CategorySlug | 'all';
  query?: string;
}): readonly VehicleSpec[] {
  const base = getCollectionByCategory(options.category);
  const q = options.query?.trim().toLowerCase();
  if (!q) return base;

  const tokens = q.split(/\s+/).filter(Boolean);
  return base.filter((vehicle) => {
    const haystack = [
      vehicle.name,
      vehicle.manufacturer,
      vehicle.category,
      String(vehicle.year),
      ...vehicle.editorial.searchTags,
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}
