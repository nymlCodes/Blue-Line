'use client';

import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { CameraRig } from '@/canvas/systems/CameraRig';
import { CarModel } from '@/canvas/systems/CarModel';
import { EnvironmentStage } from '@/canvas/systems/EnvironmentStage';
import { QUALITY_PRESETS } from '@/config/quality';
import { getVehicleBySlug } from '@/data/cars';
import { ENVIRONMENT_PRESETS, resolveVehicleEnvironment } from '@/data/environments';
import { getPocVehicleBySlug } from '@/data/pocVehicles';
import { useVehicleInteraction } from '@/hooks/useVehicleInteraction';
import { useQualityStore } from '@/stores/qualityStore';
import { useSceneStore } from '@/stores/sceneStore';

interface PocCarDetailSceneProps {
  slug: string;
}

/**
 * Minimal Phase 1A/1B Car Detail scene using shared vehicle rig & interaction hooks.
 */
export function PocCarDetailScene({ slug }: PocCarDetailSceneProps) {
  const searchParams = useSearchParams();
  const tier = useQualityStore((s) => s.tier);
  const cloneTestEnabled = useSceneStore((s) => s.cloneTestEnabled);
  const { isPaused, focusMode, onPointerOver, onPointerOut, onClick } =
    useVehicleInteraction(!cloneTestEnabled);

  const preset = QUALITY_PRESETS[tier];
  const vehicle = useMemo(
    () => getPocVehicleBySlug(slug) ?? getVehicleBySlug(slug),
    [slug]
  );

  const envQuery = searchParams?.get('env');
  const resolvedPresetId =
    envQuery && ENVIRONMENT_PRESETS[envQuery]
      ? envQuery
      : (vehicle?.environmentPresetId ?? 'obsidian-void');

  const envConfig = useMemo(
    () =>
      resolveVehicleEnvironment(
        resolvedPresetId,
        envQuery && ENVIRONMENT_PRESETS[envQuery] ? undefined : vehicle?.environmentOverrides
      ),
    [resolvedPresetId, envQuery, vehicle]
  );

  if (!vehicle) {
    return null;
  }

  const activePose = focusMode
    ? envConfig.camera.focusPose
    : envConfig.camera.defaultPose;
  const activeUrl =
    preset.preferredLod === 'lod1' ? vehicle.assets.lod1Url : vehicle.assets.lod0Url;

  return (
    <group>
      <CameraRig pose={activePose} />
      <EnvironmentStage
        config={envConfig}
        shadowsEnabled={preset.shadowsEnabled}
        shadowMapSize={preset.shadowMapSize}
      />

      <CarModel
        url={activeUrl}
        rig={vehicle.rig}
        position={[0, 0, cloneTestEnabled ? -1.1 : 0]}
        lateralMotion={{
          enabled: !cloneTestEnabled,
          direction: vehicle.motion.lateralDirection,
          speedMps: vehicle.motion.lateralSpeedMps,
          spanM: vehicle.motion.lateralSpanM,
          paused: isPaused,
        }}
        onPointerOver={onPointerOver}
        onPointerOut={onPointerOut}
        onClick={onClick}
      />

      {cloneTestEnabled && (
        <CarModel
          url={activeUrl}
          rig={vehicle.rig}
          position={[0, 0, 1.35]}
          overrideAccentHex="#C8D1DC"
        />
      )}
    </group>
  );
}
