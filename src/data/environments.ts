import { COLOR_TOKENS } from '@/config/tokens';
import type { EnvironmentConfig, EnvironmentOverrides } from '@/data/schema';

export const ENVIRONMENT_PRESETS: Record<string, EnvironmentConfig> = {
  'obsidian-void': {
    id: 'obsidian-void',
    name: 'Obsidian Void',
    backdrop: {
      variant: 'obsidian-void',
      primaryColor: COLOR_TOKENS.deepBlack,
      secondaryColor: '#0A1628',
      accentIntensity: 1.4,
      architectureDensity: 0.2,
    },
    floor: {
      preset: 'obsidian-mirror',
      roughness: 0.16,
      metalness: 0.72,
      reflectivity: 0.8,
      lightStrips: true,
      stripColor: COLOR_TOKENS.electricBlue,
    },
    lighting: {
      hdriPreset: 'night-studio-01',
      hdriIntensity: 0.85,
      keyLight: { position: [5, 7, 5], color: '#E8F2FF', intensity: 3.2 },
      rimLight: { position: [-6, 3.5, -5], color: COLOR_TOKENS.electricBlue, intensity: 4.5 },
      fillLight: { color: '#1B2D48', intensity: 0.9 },
      accentLights: [
        { position: [0, 0.35, 3.2], color: COLOR_TOKENS.electricBlue, intensity: 6, distance: 12 },
      ],
    },
    atmosphere: {
      fogColor: COLOR_TOKENS.deepBlack,
      fogNear: 9,
      fogFar: 32,
      particleDensity: 0.35,
      volumetricBeams: true,
    },
    camera: {
      defaultPose: { position: [4.6, 1.45, 5.4], target: [0, 0.55, 0], fov: 36 },
      focusPose: { position: [3.2, 1.05, 3.8], target: [0, 0.5, 0], fov: 32 },
    },
  },

  'brutalist-concrete': {
    id: 'brutalist-concrete',
    name: 'Brutalist Monolith',
    backdrop: {
      variant: 'brutalist-concrete',
      primaryColor: '#0B0E14',
      secondaryColor: '#1B2230',
      accentIntensity: 0.9,
      architectureDensity: 0.75,
    },
    floor: {
      preset: 'brushed-concrete',
      roughness: 0.52,
      metalness: 0.2,
      reflectivity: 0.35,
      lightStrips: false,
      stripColor: COLOR_TOKENS.metallicSilver,
    },
    lighting: {
      hdriPreset: 'concrete-skylight-02',
      hdriIntensity: 0.95,
      keyLight: { position: [2, 9, 4], color: '#F4F7FB', intensity: 3.6 },
      rimLight: { position: [-5, 4, -6], color: '#78B8FF', intensity: 3.2 },
      fillLight: { color: '#263244', intensity: 1.1 },
      accentLights: [
        { position: [-3.5, 3.2, 0], color: COLOR_TOKENS.electricBlueBright, intensity: 5, distance: 14 },
      ],
    },
    atmosphere: {
      fogColor: '#080B10',
      fogNear: 12,
      fogFar: 38,
      particleDensity: 0.2,
      volumetricBeams: true,
    },
    camera: {
      defaultPose: { position: [5.0, 1.55, 5.1], target: [0, 0.58, 0], fov: 35 },
      focusPose: { position: [3.4, 1.15, 3.6], target: [0, 0.52, 0], fov: 30 },
    },
  },

  'carbon-atelier': {
    id: 'carbon-atelier',
    name: 'Carbon Atelier',
    backdrop: {
      variant: 'carbon-atelier',
      primaryColor: '#06080D',
      secondaryColor: '#101826',
      accentIntensity: 1.2,
      architectureDensity: 0.6,
    },
    floor: {
      preset: 'carbon-grid',
      roughness: 0.28,
      metalness: 0.55,
      reflectivity: 0.6,
      lightStrips: true,
      stripColor: COLOR_TOKENS.electricBlue,
    },
    lighting: {
      hdriPreset: 'softbox-atelier-03',
      hdriIntensity: 1.1,
      keyLight: { position: [0, 8, 2], color: '#FFFFFF', intensity: 3.4 },
      rimLight: { position: [6, 2.5, -5], color: COLOR_TOKENS.electricBlue, intensity: 4.0 },
      fillLight: { color: '#1F2C40', intensity: 1.0 },
      accentLights: [
        { position: [3.5, 1.2, -3.5], color: COLOR_TOKENS.electricBlue, intensity: 7, distance: 12 },
      ],
    },
    atmosphere: {
      fogColor: '#05070B',
      fogNear: 10,
      fogFar: 30,
      particleDensity: 0.15,
      volumetricBeams: false,
    },
    camera: {
      defaultPose: { position: [4.8, 1.4, 5.2], target: [0, 0.52, 0], fov: 35 },
      focusPose: { position: [3.1, 1.0, 3.5], target: [0, 0.48, 0], fov: 31 },
    },
  },

  'neon-tunnel': {
    id: 'neon-tunnel',
    name: 'Blue Velocity Tunnel',
    backdrop: {
      variant: 'neon-tunnel',
      primaryColor: '#04070E',
      secondaryColor: '#081A33',
      accentIntensity: 1.8,
      architectureDensity: 0.85,
    },
    floor: {
      preset: 'wet-asphalt',
      roughness: 0.14,
      metalness: 0.65,
      reflectivity: 0.85,
      lightStrips: true,
      stripColor: COLOR_TOKENS.electricBlueBright,
    },
    lighting: {
      hdriPreset: 'tunnel-ribs-04',
      hdriIntensity: 0.75,
      keyLight: { position: [3, 6, 6], color: '#DCEEFF', intensity: 2.8 },
      rimLight: { position: [-4, 3, -6], color: COLOR_TOKENS.electricBlueBright, intensity: 5.5 },
      fillLight: { color: '#0F2544', intensity: 0.9 },
      accentLights: [
        { position: [0, 3.4, -4], color: COLOR_TOKENS.electricBlue, intensity: 10, distance: 16 },
        { position: [0, 3.4, 4], color: COLOR_TOKENS.electricBlueBright, intensity: 8, distance: 16 },
      ],
    },
    atmosphere: {
      fogColor: '#040812',
      fogNear: 8,
      fogFar: 28,
      particleDensity: 0.45,
      volumetricBeams: true,
    },
    camera: {
      defaultPose: { position: [4.5, 1.25, 5.5], target: [0, 0.5, 0], fov: 38 },
      focusPose: { position: [3.0, 0.95, 3.7], target: [0, 0.46, 0], fov: 33 },
    },
  },

  'salt-flat-horizon': {
    id: 'salt-flat-horizon',
    name: 'Nocturnal Salt Horizon',
    backdrop: {
      variant: 'salt-flat-horizon',
      primaryColor: '#050811',
      secondaryColor: '#162844',
      accentIntensity: 0.8,
      architectureDensity: 0.1,
    },
    floor: {
      preset: 'salt-flat',
      roughness: 0.4,
      metalness: 0.3,
      reflectivity: 0.5,
      lightStrips: false,
      stripColor: COLOR_TOKENS.metallicSilver,
    },
    lighting: {
      hdriPreset: 'blue-hour-horizon-05',
      hdriIntensity: 1.05,
      keyLight: { position: [-6, 4.5, 6], color: '#C9E0FF', intensity: 3.1 },
      rimLight: { position: [6, 2.2, -6], color: '#58A6FF', intensity: 3.8 },
      fillLight: { color: '#1A2D4A', intensity: 1.1 },
      accentLights: [],
    },
    atmosphere: {
      fogColor: '#09111F',
      fogNear: 14,
      fogFar: 48,
      particleDensity: 0.25,
      volumetricBeams: false,
    },
    camera: {
      defaultPose: { position: [5.4, 1.35, 5.6], target: [0, 0.52, 0], fov: 34 },
      focusPose: { position: [3.5, 1.0, 3.8], target: [0, 0.48, 0], fov: 30 },
    },
  },

  'track-pit-lane': {
    id: 'track-pit-lane',
    name: 'Endurance Pit Box',
    backdrop: {
      variant: 'track-pit-lane',
      primaryColor: '#06080C',
      secondaryColor: '#161E2B',
      accentIntensity: 1.3,
      architectureDensity: 0.8,
    },
    floor: {
      preset: 'wet-asphalt',
      roughness: 0.32,
      metalness: 0.35,
      reflectivity: 0.55,
      lightStrips: true,
      stripColor: COLOR_TOKENS.electricBlue,
    },
    lighting: {
      hdriPreset: 'pit-gantry-06',
      hdriIntensity: 1.0,
      keyLight: { position: [0, 7.5, 3], color: '#F0F6FF', intensity: 3.8 },
      rimLight: { position: [-5, 3, -5], color: COLOR_TOKENS.electricBlue, intensity: 4.2 },
      fillLight: { color: '#1E2A3A', intensity: 1.0 },
      accentLights: [
        { position: [2.8, 2.8, -2.5], color: COLOR_TOKENS.electricBlueBright, intensity: 7, distance: 12 },
      ],
    },
    atmosphere: {
      fogColor: '#06090F',
      fogNear: 10,
      fogFar: 32,
      particleDensity: 0.25,
      volumetricBeams: true,
    },
    camera: {
      defaultPose: { position: [4.9, 1.35, 5.3], target: [0, 0.48, 0], fov: 36 },
      focusPose: { position: [3.3, 0.98, 3.6], target: [0, 0.45, 0], fov: 32 },
    },
  },

  'sculpted-pedestal': {
    id: 'sculpted-pedestal',
    name: 'Sculpted Cyclorama',
    backdrop: {
      variant: 'sculpted-pedestal',
      primaryColor: '#05070B',
      secondaryColor: '#131A26',
      accentIntensity: 1.0,
      architectureDensity: 0.45,
    },
    floor: {
      preset: 'obsidian-mirror',
      roughness: 0.2,
      metalness: 0.6,
      reflectivity: 0.72,
      lightStrips: true,
      stripColor: COLOR_TOKENS.metallicSilver,
    },
    lighting: {
      hdriPreset: 'museum-dome-07',
      hdriIntensity: 1.15,
      keyLight: { position: [4, 8, 5], color: '#F8FBFF', intensity: 3.4 },
      rimLight: { position: [-6, 4, -4], color: '#6FB4FF', intensity: 3.6 },
      fillLight: { color: '#202B3D', intensity: 1.15 },
      accentLights: [
        { position: [0, 4.5, 0], color: '#FFFFFF', intensity: 5, distance: 12 },
      ],
    },
    atmosphere: {
      fogColor: '#06080E',
      fogNear: 12,
      fogFar: 36,
      particleDensity: 0.15,
      volumetricBeams: false,
    },
    camera: {
      defaultPose: { position: [4.7, 1.5, 5.1], target: [0, 0.55, 0], fov: 35 },
      focusPose: { position: [3.15, 1.08, 3.55], target: [0, 0.5, 0], fov: 31 },
    },
  },

  'subterranean-vault': {
    id: 'subterranean-vault',
    name: 'Subterranean Vault',
    backdrop: {
      variant: 'subterranean-vault',
      primaryColor: '#030508',
      secondaryColor: '#0E1726',
      accentIntensity: 1.5,
      architectureDensity: 0.9,
    },
    floor: {
      preset: 'brushed-concrete',
      roughness: 0.36,
      metalness: 0.4,
      reflectivity: 0.48,
      lightStrips: true,
      stripColor: COLOR_TOKENS.electricBlue,
    },
    lighting: {
      hdriPreset: 'vault-spotlight-08',
      hdriIntensity: 0.7,
      keyLight: { position: [1, 8.5, 3], color: '#EAF3FF', intensity: 3.5 },
      rimLight: { position: [-6, 3, -5], color: COLOR_TOKENS.electricBlue, intensity: 4.8 },
      fillLight: { color: '#142033', intensity: 0.85 },
      accentLights: [
        { position: [-4, 2.5, 3], color: COLOR_TOKENS.electricBlueGlow, intensity: 8, distance: 14 },
      ],
    },
    atmosphere: {
      fogColor: '#04060B',
      fogNear: 8,
      fogFar: 29,
      particleDensity: 0.4,
      volumetricBeams: true,
    },
    camera: {
      defaultPose: { position: [4.8, 1.4, 5.4], target: [0, 0.52, 0], fov: 36 },
      focusPose: { position: [3.2, 1.02, 3.65], target: [0, 0.48, 0], fov: 31 },
    },
  },
};

/**
 * Merges a base environment preset with per-vehicle art-direction overrides.
 * Single canonical resolver consumed by CarDetailScene and previews.
 */
export function resolveVehicleEnvironment(
  presetId: string,
  overrides?: EnvironmentOverrides
): EnvironmentConfig {
  const base = ENVIRONMENT_PRESETS[presetId] ?? ENVIRONMENT_PRESETS['obsidian-void']!;
  if (!overrides) return base;

  return {
    ...base,
    backdrop: { ...base.backdrop, ...overrides.backdrop },
    floor: { ...base.floor, ...overrides.floor },
    lighting: {
      ...base.lighting,
      hdriPreset: overrides.lighting?.hdriPreset ?? base.lighting.hdriPreset,
      hdriIntensity: overrides.lighting?.hdriIntensity ?? base.lighting.hdriIntensity,
      keyLight: { ...base.lighting.keyLight, ...overrides.lighting?.keyLight },
      rimLight: { ...base.lighting.rimLight, ...overrides.lighting?.rimLight },
      fillLight: { ...base.lighting.fillLight, ...overrides.lighting?.fillLight },
      accentLights: overrides.lighting?.accentLights ?? base.lighting.accentLights,
    },
    atmosphere: { ...base.atmosphere, ...overrides.atmosphere },
    camera: {
      defaultPose: { ...base.camera.defaultPose, ...overrides.camera?.defaultPose },
      focusPose: { ...base.camera.focusPose, ...overrides.camera?.focusPose },
    },
  };
}
