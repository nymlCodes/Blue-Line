'use client';

import { useMemo } from 'react';
import { CameraRig } from '@/canvas/systems/CameraRig';
import { EnvironmentStage } from '@/canvas/systems/EnvironmentStage';
import { QUALITY_PRESETS } from '@/config/quality';
import { resolveVehicleEnvironment } from '@/data/environments';
import { useQualityStore } from '@/stores/qualityStore';

/**
 * Minimal Phase 1A PoC Explore backdrop.
 * Mounts zero vehicle GLBs so refCount drops to 0 and LRU eviction can be verified.
 */
export function PocExploreScene() {
  const tier = useQualityStore((s) => s.tier);
  const preset = QUALITY_PRESETS[tier];
  const envConfig = useMemo(
    () => resolveVehicleEnvironment('salt-flat-horizon'),
    []
  );

  return (
    <group>
      <CameraRig
        pose={{
          position: [0, 2.2, 8.5],
          target: [0, 0.4, 0],
          fov: 40,
        }}
      />
      <EnvironmentStage
        config={envConfig}
        shadowsEnabled={preset.shadowsEnabled}
        shadowMapSize={preset.shadowMapSize}
      />
      <gridHelper args={[24, 24, '#0088FF', '#122036']} position={[0, 0.01, 0]} />
    </group>
  );
}
