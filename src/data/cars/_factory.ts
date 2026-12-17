import { COLOR_TOKENS } from '@/config/tokens';
import type { CategorySlug, VehicleInput, VehicleSpec } from '@/data/schema';
import { VehicleSpecSchema } from '@/data/schema';

const ASSET_BASE_URL =
  process.env.NEXT_PUBLIC_ASSET_BASE_URL?.replace(/\/$/, '') ?? '';

export function buildVehicleAssetUrls(slug: string): VehicleSpec['assets'] {
  return {
    lod0Url: `${ASSET_BASE_URL}/assets/models/lod0/${slug}.glb`,
    lod1Url: `${ASSET_BASE_URL}/assets/models/lod1/${slug}.glb`,
    posterImage: `${ASSET_BASE_URL}/assets/plates/${slug}.webp`,
    ogImage: `${ASSET_BASE_URL}/assets/og/${slug}.jpg`,
  };
}

export interface CompactVehicleInput {
  slug: string;
  name: string;
  manufacturer: string;
  year: number;
  category: CategorySlug;
  placement?: Partial<VehicleSpec['placement']>;
  tagline: string;
  narrative: string;
  accentColor?: string;
  featuredOrder?: number;
  searchTags?: string[];
  specs: VehicleSpec['specs'];
  wheelRadiusM?: number;
  paintOverrides?: VehicleSpec['rig']['paintOverrides'];
  lateralDirection?: 'ltr' | 'rtl';
  lateralSpeedMps?: number;
  lateralSpanM?: number;
  environmentPresetId: string;
  environmentOverrides?: VehicleSpec['environmentOverrides'];
}

/**
 * Single DRY factory for defining validated vehicle catalog entries.
 * Eliminates repeated asset path generation, default rig bindings, and placement boilerplate.
 */
export function defineVehicle(input: CompactVehicleInput): VehicleSpec {
  const fullInput: VehicleInput = {
    id: input.slug,
    slug: input.slug,
    name: input.name,
    manufacturer: input.manufacturer,
    year: input.year,
    category: input.category,
    placement: {
      isHero: input.placement?.isHero ?? false,
      inExplore: input.placement?.inExplore ?? true,
      hasDetailRoute: input.placement?.hasDetailRoute ?? true,
    },
    editorial: {
      tagline: input.tagline,
      narrative: input.narrative,
      accentColor: input.accentColor ?? COLOR_TOKENS.electricBlue,
      featuredOrder: input.featuredOrder,
      searchTags: input.searchTags ?? [
        input.manufacturer.toLowerCase(),
        input.name.toLowerCase(),
        input.category,
      ],
    },
    specs: input.specs,
    assets: buildVehicleAssetUrls(input.slug),
    rig: {
      scale: 1,
      wheelRadiusM: input.wheelRadiusM ?? 0.35,
      wheelNodes: {
        fl: 'Wheel_FL',
        fr: 'Wheel_FR',
        rl: 'Wheel_RL',
        rr: 'Wheel_RR',
      },
      paintOverrides: input.paintOverrides,
    },
    motion: {
      lateralDirection: input.lateralDirection ?? 'ltr',
      lateralSpeedMps: input.lateralSpeedMps ?? 0.65,
      lateralSpanM: input.lateralSpanM ?? 4.2,
    },
    environmentPresetId: input.environmentPresetId,
    environmentOverrides: input.environmentOverrides,
  };

  return VehicleSpecSchema.parse(fullInput);
}
