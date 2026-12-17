'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { QualityTier } from '@/config/quality';
import type { EnvironmentConfig, FloorPresetSchema } from '@/data/schema';
import type { z } from 'zod';

type FloorPreset = z.infer<typeof FloorPresetSchema>;

interface FloorSystemProps {
  config: EnvironmentConfig;
  tier: QualityTier;
  shadowsEnabled: boolean;
}

function createFloorSurfaceTexture(preset: FloorPreset): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Deterministic pseudo-random generator for reproducible surface grain
  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (preset === 'carbon-grid') {
    ctx.fillStyle = '#555555';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#999999';
    ctx.lineWidth = 2;
    const step = 32;
    for (let i = 0; i <= size; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
    ctx.fillStyle = '#383838';
    for (let y = 0; y < size; y += 8) {
      for (let x = (y / 8) % 2 === 0 ? 0 : 4; x < size; x += 8) {
        ctx.fillRect(x, y, 4, 4);
      }
    }
  } else if (preset === 'brushed-concrete') {
    ctx.fillStyle = '#9a9a9a';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 420; i += 1) {
      const y = nextRand() * size;
      const v = Math.floor(115 + nextRand() * 65);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1 + nextRand() * 2);
    }
    // Expansion slab seams
    ctx.strokeStyle = '#404040';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
  } else if (preset === 'wet-asphalt') {
    ctx.fillStyle = '#858585';
    ctx.fillRect(0, 0, size, size);
    // Subtle dark wet sheen patches (lower value = smoother / glossier)
    for (let i = 0; i < 18; i += 1) {
      const cx = nextRand() * size;
      const cy = nextRand() * size;
      const r = 18 + nextRand() * 44;
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
      grad.addColorStop(0, 'rgba(35,35,35,0.75)');
      grad.addColorStop(1, 'rgba(130,130,130,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 900; i += 1) {
      const v = Math.floor(100 + nextRand() * 90);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(nextRand() * size, nextRand() * size, 1.5, 1.5);
    }
  } else if (preset === 'salt-flat') {
    ctx.fillStyle = '#888888';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#b4b4b4';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 24; i += 1) {
      const x = nextRand() * size;
      const y = nextRand() * size;
      const r = 16 + nextRand() * 24;
      ctx.beginPath();
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * Math.PI * 2;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  } else {
    // obsidian-mirror: near-uniform low-roughness sheen with micro-polish gradient
    ctx.fillStyle = '#383838';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 120; i += 1) {
      const v = Math.floor(46 + nextRand() * 24);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(nextRand() * size, nextRand() * size, 12, 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(16, 16);
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.1,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Reusable configuration-driven FloorSystem supporting all 5 floor presets,
 * electric-blue light strips, and quality-tier-aware ground shading without
 * expensive real-time planar FBO reflectors on balanced/low tiers.
 */
export function FloorSystem({ config, tier, shadowsEnabled }: FloorSystemProps) {
  const { backdrop, floor } = config;
  const preset = floor.preset;

  const surfaceTexture = useMemo(() => {
    if (tier === 'low') return null;
    return createFloorSurfaceTexture(preset);
  }, [preset, tier]);

  useEffect(() => {
    return () => {
      surfaceTexture?.dispose();
    };
  }, [surfaceTexture]);

  const contactTexture = useMemo(() => {
    if (shadowsEnabled) return null;
    return createContactShadowTexture();
  }, [shadowsEnabled]);

  useEffect(() => {
    return () => {
      contactTexture?.dispose();
    };
  }, [contactTexture]);

  const isGlossy = preset === 'obsidian-mirror' || preset === 'wet-asphalt';
  const floorColor =
    preset === 'salt-flat'
      ? backdrop.secondaryColor
      : preset === 'brushed-concrete'
        ? '#121720'
        : backdrop.primaryColor;

  return (
    <group name={`floor-${preset}`}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow={shadowsEnabled}
      >
        <planeGeometry args={[72, 72]} />
        {tier === 'high' ? (
          <meshPhysicalMaterial
            color={floorColor}
            roughness={floor.roughness}
            metalness={floor.metalness}
            clearcoat={isGlossy ? 0.65 : 0.15}
            clearcoatRoughness={Math.max(0.06, floor.roughness * 0.85)}
            envMapIntensity={0.75 + floor.reflectivity * 0.85}
            roughnessMap={surfaceTexture}
            bumpMap={surfaceTexture}
            bumpScale={preset === 'obsidian-mirror' ? 0.004 : 0.014}
          />
        ) : (
          <meshStandardMaterial
            color={floorColor}
            roughness={floor.roughness}
            metalness={floor.metalness}
            envMapIntensity={tier === 'balanced' ? 0.55 + floor.reflectivity * 0.55 : 0.45}
            roughnessMap={surfaceTexture}
          />
        )}
      </mesh>

      {/* Lightweight grounded contact shadow decal when dynamic shadow maps are disabled */}
      {!shadowsEnabled && contactTexture && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
          <planeGeometry args={[3.4, 5.8]} />
          <meshBasicMaterial
            map={contactTexture}
            transparent
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Configurable Electric Blue / Accent Floor Light Strips */}
      {floor.lightStrips && (
        <group position={[0, 0.004, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.85]}>
            <planeGeometry args={[14, 0.035]} />
            <meshBasicMaterial color={floor.stripColor} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1.85]}>
            <planeGeometry args={[14, 0.035]} />
            <meshBasicMaterial color={floor.stripColor} />
          </mesh>
          {tier !== 'low' && (
            <>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-7.0, 0, 0]}>
                <planeGeometry args={[0.025, 3.74]} />
                <meshBasicMaterial color={floor.stripColor} transparent opacity={0.55} />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[7.0, 0, 0]}>
                <planeGeometry args={[0.025, 3.74]} />
                <meshBasicMaterial color={floor.stripColor} transparent opacity={0.55} />
              </mesh>
            </>
          )}
        </group>
      )}
    </group>
  );
}
