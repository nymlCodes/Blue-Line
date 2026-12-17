import { z } from 'zod';

export const HexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Expected 6-digit hex color (e.g. #0088FF)');

export const Vec3Schema = z.tuple([z.number(), z.number(), z.number()]);

export const CategorySlugSchema = z.enum([
  'hypercars',
  'supercars',
  'legendary-performance',
  'modern-sports',
  'luxury-performance',
  'track-racing',
]);

export type CategorySlug = z.infer<typeof CategorySlugSchema>;

export const CategorySchema = z.object({
  slug: CategorySlugSchema,
  name: z.string().min(2),
  shortLabel: z.string().min(2),
  tagline: z.string().min(4),
  description: z.string().min(10),
  order: z.number().int().min(1),
  accentHex: HexColorSchema,
});

export type CategoryDefinition = z.infer<typeof CategorySchema>;

export const CameraPoseSchema = z.object({
  position: Vec3Schema,
  target: Vec3Schema,
  fov: z.number().min(18).max(75),
});

export type CameraPose = z.infer<typeof CameraPoseSchema>;

export const BackdropVariantSchema = z.enum([
  'obsidian-void',
  'brutalist-concrete',
  'carbon-atelier',
  'neon-tunnel',
  'salt-flat-horizon',
  'track-pit-lane',
  'sculpted-pedestal',
  'subterranean-vault',
]);

export const FloorPresetSchema = z.enum([
  'wet-asphalt',
  'brushed-concrete',
  'obsidian-mirror',
  'salt-flat',
  'carbon-grid',
]);

const DirectionalLightConfigSchema = z.object({
  position: Vec3Schema,
  color: HexColorSchema,
  intensity: z.number().min(0).max(20),
});

const AccentLightConfigSchema = z.object({
  position: Vec3Schema,
  color: HexColorSchema,
  intensity: z.number().min(0).max(50),
  distance: z.number().positive(),
});

export const EnvironmentConfigSchema = z.object({
  id: z.string().min(2),
  name: z.string().min(2),
  backdrop: z.object({
    variant: BackdropVariantSchema,
    primaryColor: HexColorSchema,
    secondaryColor: HexColorSchema,
    accentIntensity: z.number().min(0).max(5),
    architectureDensity: z.number().min(0).max(1),
  }),
  floor: z.object({
    preset: FloorPresetSchema,
    roughness: z.number().min(0).max(1),
    metalness: z.number().min(0).max(1),
    reflectivity: z.number().min(0).max(1),
    lightStrips: z.boolean(),
    stripColor: HexColorSchema,
  }),
  lighting: z.object({
    hdriPreset: z.string().min(2),
    hdriIntensity: z.number().min(0).max(5),
    keyLight: DirectionalLightConfigSchema,
    rimLight: DirectionalLightConfigSchema,
    fillLight: z.object({
      color: HexColorSchema,
      intensity: z.number().min(0).max(10),
    }),
    accentLights: z.array(AccentLightConfigSchema).max(4),
  }),
  atmosphere: z.object({
    fogColor: HexColorSchema,
    fogNear: z.number().min(0),
    fogFar: z.number().positive(),
    particleDensity: z.number().min(0).max(1),
    volumetricBeams: z.boolean(),
  }),
  camera: z.object({
    defaultPose: CameraPoseSchema,
    focusPose: CameraPoseSchema,
  }),
});

export type EnvironmentConfig = z.infer<typeof EnvironmentConfigSchema>;

export const EnvironmentOverridesSchema = z.object({
  backdrop: EnvironmentConfigSchema.shape.backdrop.partial().optional(),
  floor: EnvironmentConfigSchema.shape.floor.partial().optional(),
  lighting: z
    .object({
      hdriPreset: z.string().min(2).optional(),
      hdriIntensity: z.number().min(0).max(5).optional(),
      keyLight: DirectionalLightConfigSchema.partial().optional(),
      rimLight: DirectionalLightConfigSchema.partial().optional(),
      fillLight: EnvironmentConfigSchema.shape.lighting.shape.fillLight.partial().optional(),
      accentLights: z.array(AccentLightConfigSchema).max(4).optional(),
    })
    .optional(),
  atmosphere: EnvironmentConfigSchema.shape.atmosphere.partial().optional(),
  camera: z
    .object({
      defaultPose: CameraPoseSchema.partial().optional(),
      focusPose: CameraPoseSchema.partial().optional(),
    })
    .optional(),
});

export type EnvironmentOverrides = z.infer<typeof EnvironmentOverridesSchema>;

export const PaintOverrideSchema = z.object({
  targetMaterial: z.string().min(1),
  color: HexColorSchema,
  metalness: z.number().min(0).max(1).optional(),
  roughness: z.number().min(0).max(1).optional(),
  clearcoat: z.number().min(0).max(1).optional(),
});

export const VehicleSpecSchema = z.object({
  id: z.string().min(2),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase kebab-case'),
  name: z.string().min(2),
  manufacturer: z.string().min(2),
  year: z.number().int().min(1950).max(2030),
  category: CategorySlugSchema,
  placement: z.object({
    isHero: z.boolean(),
    inExplore: z.boolean(),
    hasDetailRoute: z.boolean(),
  }),
  editorial: z.object({
    tagline: z.string().min(4),
    narrative: z.string().min(20),
    accentColor: HexColorSchema,
    featuredOrder: z.number().int().positive().optional(),
    searchTags: z.array(z.string().min(1)).min(2),
  }),
  specs: z.object({
    horsepower: z.number().positive(),
    torqueNm: z.number().positive(),
    zeroToSixtySec: z.number().positive(),
    topSpeedKmh: z.number().positive(),
    drivetrain: z.enum(['AWD', 'RWD', 'FWD']),
    weightKg: z.number().positive(),
    engine: z.string().min(2),
    transmission: z.string().min(2),
  }),
  assets: z.object({
    lod0Url: z.string().min(4),
    lod1Url: z.string().min(4),
    posterImage: z.string().min(4),
    ogImage: z.string().min(4).optional(),
  }),
  rig: z.object({
    scale: z.number().positive().default(1),
    wheelRadiusM: z.number().min(0.2).max(0.6),
    wheelNodes: z
      .object({
        fl: z.string().default('Wheel_FL'),
        fr: z.string().default('Wheel_FR'),
        rl: z.string().default('Wheel_RL'),
        rr: z.string().default('Wheel_RR'),
      })
      .default({
        fl: 'Wheel_FL',
        fr: 'Wheel_FR',
        rl: 'Wheel_RL',
        rr: 'Wheel_RR',
      }),
    paintOverrides: z.array(PaintOverrideSchema).optional(),
  }),
  motion: z.object({
    lateralDirection: z.enum(['ltr', 'rtl']),
    lateralSpeedMps: z.number().min(0.1).max(2.5),
    lateralSpanM: z.number().min(1).max(8),
  }),
  environmentPresetId: z.string().min(2),
  environmentOverrides: EnvironmentOverridesSchema.optional(),
});

export type VehicleSpec = z.infer<typeof VehicleSpecSchema>;
export type VehicleInput = z.input<typeof VehicleSpecSchema>;
