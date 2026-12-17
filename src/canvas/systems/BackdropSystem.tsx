'use client';

import { useMemo } from 'react';
import type { QualityTier } from '@/config/quality';
import type { EnvironmentConfig } from '@/data/schema';

interface BackdropSystemProps {
  config: EnvironmentConfig;
  tier: QualityTier;
}

interface BoxElement {
  key: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  args: [number, number, number];
  color: string;
  emissive?: boolean;
  roughness?: number;
  metalness?: number;
}

interface CylinderElement {
  key: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  args: [number, number, number, number, number?, boolean?];
  color: string;
  emissive?: boolean;
  roughness?: number;
  metalness?: number;
  doubleSide?: boolean;
}

interface TorusElement {
  key: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  args: [number, number, number, number, number];
  color: string;
  emissive?: boolean;
}

interface BackdropLayout {
  boxes: BoxElement[];
  cylinders: CylinderElement[];
  toruses: TorusElement[];
}

function buildBackdropLayout(
  config: EnvironmentConfig,
  tier: QualityTier
): BackdropLayout {
  const { backdrop, floor } = config;
  const { variant, primaryColor, secondaryColor, architectureDensity } = backdrop;
  const accentColor = floor.stripColor;
  const tierFactor = tier === 'low' ? 0.5 : tier === 'balanced' ? 0.75 : 1;
  const density = Math.max(0.2, Math.min(1, architectureDensity * tierFactor));

  const boxes: BoxElement[] = [];
  const cylinders: CylinderElement[] = [];
  const toruses: TorusElement[] = [];

  switch (variant) {
    case 'obsidian-void': {
      // Twin dark obsidian monolith wings + glowing rear horizon arc
      for (const side of [-1, 1] as const) {
        boxes.push({
          key: `ov-wing-${side}`,
          position: [side * 6.2, 2.2, -5.5],
          rotation: [0, side * -0.35, 0],
          args: [0.22, 4.4, 4.5],
          color: secondaryColor,
          roughness: 0.35,
          metalness: 0.7,
        });
        boxes.push({
          key: `ov-slit-${side}`,
          position: [side * 5.95, 2.1, -5.2],
          rotation: [0, side * -0.35, 0],
          args: [0.03, 3.4, 0.04],
          color: accentColor,
          emissive: true,
        });
      }
      toruses.push({
        key: 'ov-halo',
        position: [0, 0.25, -8.5],
        rotation: [0, 0, 0],
        args: [6.8, 0.03, 8, 48, Math.PI],
        color: accentColor,
        emissive: true,
      });
      break;
    }

    case 'brutalist-concrete': {
      // Angled concrete shear walls + overhead skylight coffer beams
      for (const side of [-1, 1] as const) {
        boxes.push({
          key: `bc-wall-${side}`,
          position: [side * 6.5, 2.8, -1.5],
          rotation: [0, side * -0.18, 0],
          args: [0.9, 5.6, 14],
          color: secondaryColor,
          roughness: 0.82,
          metalness: 0.12,
        });
      }
      boxes.push({
        key: 'bc-rear',
        position: [0, 2.8, -9.2],
        args: [14, 5.6, 0.9],
        color: primaryColor,
        roughness: 0.85,
        metalness: 0.1,
      });
      const beamCount = Math.max(2, Math.round(4 * density));
      for (let i = 0; i < beamCount; i += 1) {
        const z = -5.5 + i * 3.2;
        boxes.push({
          key: `bc-beam-${i}`,
          position: [0, 5.2, z],
          args: [12.5, 0.45, 0.55],
          color: secondaryColor,
          roughness: 0.78,
          metalness: 0.15,
        });
      }
      break;
    }

    case 'carbon-atelier': {
      // Semi-circular dark vertical louver fins + overhead softbox perimeter
      const finCount = Math.max(6, Math.round(14 * density));
      const radius = 8.4;
      for (let i = 0; i < finCount; i += 1) {
        const t = finCount === 1 ? 0.5 : i / (finCount - 1);
        const angle = -Math.PI * 0.78 + t * Math.PI * 1.56;
        const x = Math.sin(angle) * radius;
        const z = -Math.cos(angle) * radius - 0.5;
        boxes.push({
          key: `ca-fin-${i}`,
          position: [x, 2.3, z],
          rotation: [0, -angle, 0],
          args: [0.14, 4.6, 0.65],
          color: secondaryColor,
          roughness: 0.38,
          metalness: 0.65,
        });
      }
      // Overhead softbox rig frame
      for (const side of [-1, 1] as const) {
        boxes.push({
          key: `ca-rig-x-${side}`,
          position: [side * 2.2, 4.8, 0],
          args: [0.08, 0.08, 6.2],
          color: accentColor,
          emissive: true,
        });
      }
      break;
    }

    case 'neon-tunnel': {
      // Perspective velocity rib arches + luminous inner rings
      const ribCount = Math.max(3, Math.round(6 * density));
      for (let i = 0; i < ribCount; i += 1) {
        const z = -7.5 + i * 3.0;
        toruses.push({
          key: `nt-rib-${i}`,
          position: [0, 0.05, z],
          rotation: [0, 0, 0],
          args: [4.8, 0.09, 8, 36, Math.PI],
          color: secondaryColor,
        });
        toruses.push({
          key: `nt-glow-${i}`,
          position: [0, 0.05, z],
          rotation: [0, 0, 0],
          args: [4.68, 0.025, 8, 36, Math.PI],
          color: accentColor,
          emissive: true,
        });
      }
      break;
    }

    case 'salt-flat-horizon': {
      // Minimal nocturnal horizon band + subtle distant elevation silhouette
      cylinders.push({
        key: 'sf-horizon-band',
        position: [0, 1.4, 0],
        args: [28, 28, 3.2, 48, 1, true],
        color: secondaryColor,
        roughness: 0.9,
        metalness: 0.05,
        doubleSide: true,
      });
      toruses.push({
        key: 'sf-rim-line',
        position: [0, 0.08, 0],
        rotation: [Math.PI / 2, 0, 0],
        args: [26, 0.03, 6, 64, Math.PI * 2],
        color: accentColor,
        emissive: true,
      });
      break;
    }

    case 'track-pit-lane': {
      // Pit-box gantry truss, low pit walls, and overhead telemetry light bars
      for (const side of [-1, 1] as const) {
        boxes.push({
          key: `tp-wall-${side}`,
          position: [side * 5.2, 0.55, 0],
          args: [0.35, 1.1, 14],
          color: secondaryColor,
          roughness: 0.45,
          metalness: 0.45,
        });
        boxes.push({
          key: `tp-pillar-${side}`,
          position: [side * 5.2, 2.4, -2.8],
          args: [0.28, 4.8, 0.28],
          color: primaryColor,
          roughness: 0.4,
          metalness: 0.65,
        });
        boxes.push({
          key: `tp-pillar-f-${side}`,
          position: [side * 5.2, 2.4, 2.8],
          args: [0.28, 4.8, 0.28],
          color: primaryColor,
          roughness: 0.4,
          metalness: 0.65,
        });
      }
      // Overhead pit gantry crossbars + light bars
      for (const z of [-2.8, 2.8]) {
        boxes.push({
          key: `tp-gantry-${z}`,
          position: [0, 4.65, z],
          args: [10.7, 0.28, 0.3],
          color: secondaryColor,
          roughness: 0.4,
          metalness: 0.6,
        });
        boxes.push({
          key: `tp-lightbar-${z}`,
          position: [0, 4.46, z],
          args: [7.5, 0.05, 0.08],
          color: accentColor,
          emissive: true,
        });
      }
      break;
    }

    case 'sculpted-pedestal': {
      // Museum-grade stepped circular plinth + curved rear cyclorama shell
      cylinders.push({
        key: 'sp-plinth-base',
        position: [0, 0.025, 0],
        args: [3.65, 3.85, 0.05, 48],
        color: secondaryColor,
        roughness: 0.28,
        metalness: 0.68,
      });
      toruses.push({
        key: 'sp-plinth-trim',
        position: [0, 0.052, 0],
        rotation: [Math.PI / 2, 0, 0],
        args: [3.66, 0.018, 8, 64, Math.PI * 2],
        color: accentColor,
        emissive: true,
      });
      cylinders.push({
        key: 'sp-cyclorama',
        position: [0, 3.0, -1.5],
        rotation: [0, Math.PI * 0.65, 0],
        args: [11, 11, 6.2, 40, 1, true],
        color: primaryColor,
        roughness: 0.65,
        metalness: 0.2,
        doubleSide: true,
      });
      break;
    }

    case 'subterranean-vault': {
      // Symmetrical structural colonnade + overhead vault beams + accent strips
      const pairCount = Math.max(2, Math.round(4 * density));
      for (let i = 0; i < pairCount; i += 1) {
        const z = -6.0 + i * 3.8;
        for (const side of [-1, 1] as const) {
          boxes.push({
            key: `sv-col-${i}-${side}`,
            position: [side * 5.6, 2.7, z],
            args: [0.65, 5.4, 0.65],
            color: secondaryColor,
            roughness: 0.55,
            metalness: 0.35,
          });
          boxes.push({
            key: `sv-strip-${i}-${side}`,
            position: [side * 5.25, 2.1, z],
            args: [0.03, 3.2, 0.04],
            color: accentColor,
            emissive: true,
          });
        }
        boxes.push({
          key: `sv-beam-${i}`,
          position: [0, 5.15, z],
          args: [11.8, 0.38, 0.5],
          color: primaryColor,
          roughness: 0.6,
          metalness: 0.3,
        });
      }
      break;
    }
  }

  return { boxes, cylinders, toruses };
}

/**
 * Reusable configuration-driven architectural backdrop renderer supporting all
 * 8 BackdropVariants from shared geometric primitives.
 */
export function BackdropSystem({ config, tier }: BackdropSystemProps) {
  const layout = useMemo(() => buildBackdropLayout(config, tier), [config, tier]);

  return (
    <group name={`backdrop-${config.backdrop.variant}`}>
      {layout.boxes.map((box) => (
        <mesh
          key={box.key}
          position={box.position}
          rotation={box.rotation ?? [0, 0, 0]}
        >
          <boxGeometry args={box.args} />
          {box.emissive ? (
            <meshBasicMaterial color={box.color} />
          ) : (
            <meshStandardMaterial
              color={box.color}
              roughness={box.roughness ?? 0.5}
              metalness={box.metalness ?? 0.3}
            />
          )}
        </mesh>
      ))}

      {layout.cylinders.map((cyl) => (
        <mesh
          key={cyl.key}
          position={cyl.position}
          rotation={cyl.rotation ?? [0, 0, 0]}
        >
          <cylinderGeometry args={cyl.args} />
          {cyl.emissive ? (
            <meshBasicMaterial color={cyl.color} />
          ) : (
            <meshStandardMaterial
              color={cyl.color}
              roughness={cyl.roughness ?? 0.5}
              metalness={cyl.metalness ?? 0.3}
              side={cyl.doubleSide ? 2 : 0}
            />
          )}
        </mesh>
      ))}

      {layout.toruses.map((torus) => (
        <mesh
          key={torus.key}
          position={torus.position}
          rotation={torus.rotation ?? [0, 0, 0]}
        >
          <torusGeometry args={torus.args} />
          {torus.emissive ? (
            <meshBasicMaterial color={torus.color} />
          ) : (
            <meshStandardMaterial
              color={torus.color}
              roughness={0.35}
              metalness={0.65}
            />
          )}
        </mesh>
      ))}
    </group>
  );
}
