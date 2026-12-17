/**
 * Centralized adaptive quality tier presets.
 * Initial engineering targets — calibrated dynamically by QualityManager.
 */

export type QualityTier = 'high' | 'balanced' | 'low';

export interface QualityPreset {
  tier: QualityTier;
  label: string;
  dprRange: [number, number];
  preferredLod: 'lod0' | 'lod1';
  maxTextureSize: 2048 | 1024;
  shadowsEnabled: boolean;
  shadowMapSize: 2048 | 1024 | 512;
  postProcessingEnabled: boolean;
  maxIdleCachedVehicles: number;
  targetFpsFloor: number;
}

export const QUALITY_PRESETS: Record<QualityTier, QualityPreset> = {
  high: {
    tier: 'high',
    label: 'Cinematic',
    dprRange: [1, 2],
    preferredLod: 'lod0',
    maxTextureSize: 2048,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    postProcessingEnabled: true,
    maxIdleCachedVehicles: 2,
    targetFpsFloor: 45,
  },
  balanced: {
    tier: 'balanced',
    label: 'Balanced',
    dprRange: [1, 1.5],
    preferredLod: 'lod0',
    maxTextureSize: 1024,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    postProcessingEnabled: false,
    maxIdleCachedVehicles: 1,
    targetFpsFloor: 35,
  },
  low: {
    tier: 'low',
    label: 'Performance',
    dprRange: [1, 1],
    preferredLod: 'lod1',
    maxTextureSize: 1024,
    shadowsEnabled: false,
    shadowMapSize: 512,
    postProcessingEnabled: false,
    maxIdleCachedVehicles: 0,
    targetFpsFloor: 28,
  },
};

export const ASSET_BUDGETS = {
  heroGlbMaxMb: 14,
  collectionGlbMaxMb: 9,
  mobileLod1MaxMb: 4,
  maxDrawCallsLod0: 45,
  maxDrawCallsLod1: 25,
  maxTrianglesLod0: 150_000,
  maxTrianglesLod1: 60_000,
  explorePlateMaxKb: 150,
} as const;
