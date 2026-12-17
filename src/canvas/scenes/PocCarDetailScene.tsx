'use client';

import { useMemo } from 'react';
import { CameraRig } from '@/canvas/systems/CameraRig';
import { CarModel } from '@/canvas/systems/CarModel';
import { EnvironmentStage } from '@/canvas/systems/EnvironmentStage';
import { QUALITY_PRESETS } from '@/config/quality';
import { getVehicleBySlug } from '@/data/cars';
import { resolveVehicleEnvironment } from '@/data/environments';
import { getPocVehicleBySlug } from '@/data/pocVehicles';
import { useQualityStore } from '@/stores/qualityStore';
import { useSceneStore } from '@/stores/sceneStore';

interface PocCarDetailSceneProps {
  slug: string;
}

/**
 * Minimal Phase 1A PoC Car Detail scene.
 * Validates per-vehicle environment switching, hover-pause, click-to-focus,
 * and optional dual-clone material isolation via cloneTestEnabled.
 */
export function PocCarDetailScene({ slug }: PocCarDetailSceneProps) {
  const tier = useQualityStore((s) => s.tier);
  const prefersReducedMotion = useQualityStore((s) => s.prefersReducedMotion);
  const hoveredVehicle = useSceneStore((s) => s.hoveredVehicle);
  const focusMode = useSceneStore((s) => s.focusMode);
  const cloneTestEnabled = useSceneStore((s) => s.cloneTestEnabled);
  const setHoveredVehicle = useSceneStore((s) => s.setHoveredVehicle);
  const setFocusMode = useSceneStore((s) => s.setFocusMode);

  const preset = QUALITY_PRESETS[tier];
  const vehicle = useMemo(
    () => getPocVehicleBySlug(slug) ?? getVehicleBySlug(slug),
    [slug]
  );

  const envConfig = useMemo(
    () =>
      resolveVehicleEnvironment(
        vehicle?.environmentPresetId ?? 'obsidian-void',
        vehicle?.environmentOverrides
      ),
    [vehicle]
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
          enabled: !prefersReducedMotion && !cloneTestEnabled,
          direction: vehicle.motion.lateralDirection,
          speedMps: vehicle.motion.lateralSpeedMps,
          spanM: vehicle.motion.lateralSpanM,
          paused: hoveredVehicle,
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredVehicle(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHoveredVehicle(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          setFocusMode(!useSceneStore.getState().focusMode);
        }}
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
