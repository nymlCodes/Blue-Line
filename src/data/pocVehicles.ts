import { COLOR_TOKENS } from '@/config/tokens';
import type { VehicleSpec } from '@/data/schema';
import { VehicleSpecSchema } from '@/data/schema';

/**
 * TEMPORARY Phase 1A PoC test fixtures.
 * Uses the exact shared VehicleSpec schema and AssetManager pipeline without
 * modifying the 36-car production catalog or building production scenes.
 */
const POC_TEST_A = VehicleSpecSchema.parse({
  id: 'test-a',
  slug: 'test-a',
  name: 'PoC Vehicle Alpha',
  manufacturer: 'BLUE LINE Lab',
  year: 2026,
  category: 'hypercars',
  placement: {
    isHero: false,
    inExplore: false,
    hasDetailRoute: true,
  },
  editorial: {
    tagline: 'Temporary Phase 1A PoC fixture A — Obsidian Void stage.',
    narrative:
      'Lightweight Meshopt-compressed test vehicle validating GLB cloning, shared geometry/texture protection, and material isolation.',
    accentColor: COLOR_TOKENS.electricBlue,
    searchTags: ['poc', 'test-a', 'fixture'],
  },
  specs: {
    horsepower: 900,
    torqueNm: 1000,
    zeroToSixtySec: 2.5,
    topSpeedKmh: 380,
    drivetrain: 'AWD',
    weightKg: 1450,
    engine: 'PoC Reference Drive A',
    transmission: 'PoC 7-Speed',
  },
  assets: {
    lod0Url: '/assets/poc/test-a.glb',
    lod1Url: '/assets/poc/test-a.glb',
    posterImage: '/assets/poc/test-a.webp',
  },
  rig: {
    scale: 1,
    wheelRadiusM: 0.34,
    wheelNodes: { fl: 'Wheel_FL', fr: 'Wheel_FR', rl: 'Wheel_RL', rr: 'Wheel_RR' },
    paintOverrides: [
      {
        targetMaterial: 'Body_Primary',
        color: '#1E2836',
        metalness: 0.85,
        roughness: 0.18,
      },
      {
        targetMaterial: 'Body_Accent',
        color: COLOR_TOKENS.electricBlue,
        metalness: 0.78,
        roughness: 0.2,
      },
    ],
  },
  motion: {
    lateralDirection: 'ltr',
    lateralSpeedMps: 0.55,
    lateralSpanM: 3.0,
  },
  environmentPresetId: 'obsidian-void',
});

const POC_TEST_B = VehicleSpecSchema.parse({
  id: 'test-b',
  slug: 'test-b',
  name: 'PoC Vehicle Beta',
  manufacturer: 'BLUE LINE Lab',
  year: 2026,
  category: 'track-racing',
  placement: {
    isHero: false,
    inExplore: false,
    hasDetailRoute: true,
  },
  editorial: {
    tagline: 'Temporary Phase 1A PoC fixture B — Velocity Tunnel stage.',
    narrative:
      'Second distinct Meshopt-compressed test vehicle validating route transition swaps, AbortController load cancellation, and LRU cache eviction.',
    accentColor: COLOR_TOKENS.electricBlueBright,
    searchTags: ['poc', 'test-b', 'fixture'],
  },
  specs: {
    horsepower: 1120,
    torqueNm: 1180,
    zeroToSixtySec: 2.2,
    topSpeedKmh: 410,
    drivetrain: 'RWD',
    weightKg: 1220,
    engine: 'PoC Reference Drive B',
    transmission: 'PoC 6-Speed Sequential',
  },
  assets: {
    lod0Url: '/assets/poc/test-b.glb',
    lod1Url: '/assets/poc/test-b.glb',
    posterImage: '/assets/poc/test-b.webp',
  },
  rig: {
    scale: 1,
    wheelRadiusM: 0.35,
    wheelNodes: { fl: 'Wheel_FL', fr: 'Wheel_FR', rl: 'Wheel_RL', rr: 'Wheel_RR' },
    paintOverrides: [
      {
        targetMaterial: 'Body_Primary',
        color: '#0B121F',
        metalness: 0.88,
        roughness: 0.16,
      },
      {
        targetMaterial: 'Body_Accent',
        color: COLOR_TOKENS.electricBlueBright,
        metalness: 0.72,
        roughness: 0.18,
      },
    ],
  },
  motion: {
    lateralDirection: 'rtl',
    lateralSpeedMps: 0.65,
    lateralSpanM: 3.2,
  },
  environmentPresetId: 'neon-tunnel',
});

export const POC_HERO_GLB_URL = '/assets/poc/poc-hero.glb';

export const POC_VEHICLES: Record<string, VehicleSpec> = {
  'test-a': POC_TEST_A,
  'test-b': POC_TEST_B,
};

export function getPocVehicleBySlug(slug: string): VehicleSpec | undefined {
  return POC_VEHICLES[slug];
}
