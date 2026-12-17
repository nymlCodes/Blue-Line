'use client';

import { useMemo } from 'react';
import { CameraRig } from '@/canvas/systems/CameraRig';
import { CarModel } from '@/canvas/systems/CarModel';
import { EnvironmentStage } from '@/canvas/systems/EnvironmentStage';
import { QUALITY_PRESETS } from '@/config/quality';
import { HERO_VEHICLE } from '@/data/cars';
import { resolveVehicleEnvironment } from '@/data/environments';
import { POC_HERO_GLB_URL } from '@/data/pocVehicles';
import { useQualityStore } from '@/stores/qualityStore';

/**
 * Minimal Phase 1A PoC Home scene (no scroll choreography or production hero build).
 */
export function PocHomeScene() {
  const tier = useQualityStore((s) => s.tier);
  const preset = QUALITY_PRESETS[tier];
  const envConfig = useMemo(
    () =>
      resolveVehicleEnvironment(
        HERO_VEHICLE.environmentPresetId,
        HERO_VEHICLE.environmentOverrides
      ),
    []
  );

  return (
    <group>
      <CameraRig pose={envConfig.camera.defaultPose} />
      <EnvironmentStage
        config={envConfig}
        shadowsEnabled={preset.shadowsEnabled}
        shadowMapSize={preset.shadowMapSize}
      />
      <CarModel url={POC_HERO_GLB_URL} rig={HERO_VEHICLE.rig} />
    </group>
  );
}
