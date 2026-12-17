'use client';

import { AtmosphereSystem } from '@/canvas/systems/AtmosphereSystem';
import { BackdropSystem } from '@/canvas/systems/BackdropSystem';
import { FloorSystem } from '@/canvas/systems/FloorSystem';
import { LightingRig } from '@/canvas/systems/LightingRig';
import type { QualityTier } from '@/config/quality';
import type { EnvironmentConfig } from '@/data/schema';
import { useQualityStore } from '@/stores/qualityStore';

interface EnvironmentStageProps {
  config: EnvironmentConfig;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  tier?: QualityTier;
}

/**
 * Configuration-driven environment composition layer uniting BackdropSystem,
 * FloorSystem, LightingRig, and AtmosphereSystem without scene duplication.
 */
export function EnvironmentStage({
  config,
  shadowsEnabled,
  shadowMapSize,
  tier: explicitTier,
}: EnvironmentStageProps) {
  const storeTier = useQualityStore((s) => s.tier);
  const prefersReducedMotion = useQualityStore((s) => s.prefersReducedMotion);
  const tier = explicitTier ?? storeTier;

  return (
    <group name={`environment-stage-${config.id}`}>
      <AtmosphereSystem
        config={config}
        tier={tier}
        prefersReducedMotion={prefersReducedMotion}
      />
      <LightingRig
        config={config}
        tier={tier}
        shadowsEnabled={shadowsEnabled}
        shadowMapSize={shadowMapSize}
      />
      <FloorSystem
        config={config}
        tier={tier}
        shadowsEnabled={shadowsEnabled}
      />
      <BackdropSystem config={config} tier={tier} />
    </group>
  );
}
