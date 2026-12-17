import { COLOR_TOKENS } from '@/config/tokens';
import { defineVehicle } from '@/data/cars/_factory';
import type { VehicleSpec } from '@/data/schema';

/**
 * Homepage Hero vehicle — Bugatti Veyron 16.4 Grand Sport (Black & Electric Blue).
 * Shares the exact VehicleSpec schema and AssetManager pipeline with the collection,
 * while remaining excluded from the initial 36-car Explore catalog.
 */
export const HERO_VEHICLES: readonly VehicleSpec[] = [
  defineVehicle({
    slug: 'bugatti-veyron-grand-sport',
    name: 'Veyron 16.4 Grand Sport',
    manufacturer: 'Bugatti',
    year: 2012,
    category: 'hypercars',
    placement: {
      isHero: true,
      inExplore: false,
      hasDetailRoute: false,
    },
    tagline: 'Quad-turbocharged W16 authority sculpted in obsidian carbon and electric blue.',
    narrative:
      'Born in Molsheim to shatter the 400 km/h barrier in open-top serenity, the Veyron 16.4 Grand Sport pairs an eight-liter quad-turbocharged W16 heart with sculptural two-tone bodywork.',
    accentColor: COLOR_TOKENS.electricBlue,
    searchTags: ['bugatti', 'veyron', 'grand sport', 'w16', 'hero', 'hypercar'],
    specs: {
      horsepower: 987,
      torqueNm: 1250,
      zeroToSixtySec: 2.5,
      topSpeedKmh: 407,
      drivetrain: 'AWD',
      weightKg: 1990,
      engine: '8.0L Quad-Turbo W16',
      transmission: '7-Speed DSG',
    },
    wheelRadiusM: 0.355,
    paintOverrides: [
      {
        targetMaterial: 'Body_Primary',
        color: '#06080D',
        metalness: 0.85,
        roughness: 0.14,
        clearcoat: 1.0,
      },
      {
        targetMaterial: 'Body_Accent',
        color: COLOR_TOKENS.electricBlue,
        metalness: 0.78,
        roughness: 0.16,
        clearcoat: 1.0,
      },
    ],
    lateralDirection: 'ltr',
    lateralSpeedMps: 0.55,
    lateralSpanM: 4.0,
    environmentPresetId: 'obsidian-void',
    environmentOverrides: {
      lighting: {
        rimLight: { position: [-6, 3.2, -5], color: COLOR_TOKENS.electricBlueBright, intensity: 5.2 },
      },
    },
  }),
];
