import { create } from 'zustand';
import { QUALITY_PRESETS, type QualityPreset, type QualityTier } from '@/config/quality';
import { detectHardwareCapabilities } from '@/lib/gpuTier';
import { AssetManager } from '@/lib/three/assetCache';

interface QualityState {
  tier: QualityTier;
  userOverrideTier: QualityTier | null;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  rendererLabel: string;
  adaptiveDowngraded: boolean;
  fps: number;
  frameMs: number;
  initialized: boolean;
  initializeCapabilities: () => void;
  setTier: (tier: QualityTier, isManual?: boolean) => void;
  stepDownQuality: () => void;
  updateMetrics: (fps: number, frameMs: number) => void;
}

export const useQualityStore = create<QualityState>((set, get) => ({
  tier: 'balanced',
  userOverrideTier: null,
  isMobile: false,
  prefersReducedMotion: false,
  rendererLabel: 'pending',
  adaptiveDowngraded: false,
  fps: 60,
  frameMs: 16.7,
  initialized: false,

  initializeCapabilities: () => {
    if (get().initialized) return;
    const caps = detectHardwareCapabilities();
    const activeTier = get().userOverrideTier ?? caps.initialTier;
    AssetManager.setMaxIdleCached(QUALITY_PRESETS[activeTier].maxIdleCachedVehicles);
    set({
      tier: activeTier,
      isMobile: caps.isMobile,
      prefersReducedMotion: caps.prefersReducedMotion,
      rendererLabel: caps.rendererLabel,
      initialized: true,
    });
  },

  setTier: (tier, isManual = true) => {
    AssetManager.setMaxIdleCached(QUALITY_PRESETS[tier].maxIdleCachedVehicles);
    set({
      tier,
      userOverrideTier: isManual ? tier : get().userOverrideTier,
      adaptiveDowngraded: isManual ? false : get().adaptiveDowngraded,
    });
  },

  stepDownQuality: () => {
    const { tier, userOverrideTier } = get();
    if (userOverrideTier) return;
    if (tier === 'high') {
      AssetManager.setMaxIdleCached(QUALITY_PRESETS.balanced.maxIdleCachedVehicles);
      set({ tier: 'balanced', adaptiveDowngraded: true });
    } else if (tier === 'balanced') {
      AssetManager.setMaxIdleCached(QUALITY_PRESETS.low.maxIdleCachedVehicles);
      set({ tier: 'low', adaptiveDowngraded: true });
    }
  },

  updateMetrics: (fps, frameMs) => {
    set({ fps, frameMs });
  },
}));

export function getActiveQualityPreset(tier: QualityTier): QualityPreset {
  return QUALITY_PRESETS[tier];
}
