import * as THREE from 'three';

const TEXTURE_SLOTS = [
  'map',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'displacementMap',
  'emissiveMap',
  'envMap',
  'lightMap',
  'metalnessMap',
  'normalMap',
  'roughnessMap',
  'clearcoatMap',
  'clearcoatNormalMap',
  'clearcoatRoughnessMap',
  'sheenColorMap',
  'sheenRoughnessMap',
  'specularColorMap',
  'specularIntensityMap',
  'thicknessMap',
  'transmissionMap',
] as const;

export interface CollectedResources {
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  textures: Set<THREE.Texture>;
}

function collectMaterialTextures(
  material: THREE.Material,
  out: Set<THREE.Texture>
): void {
  const record = material as unknown as Record<string, unknown>;
  for (const slot of TEXTURE_SLOTS) {
    const candidate = record[slot];
    if (candidate instanceof THREE.Texture) {
      out.add(candidate);
    }
  }
}

export function collectSceneResources(root: THREE.Object3D): CollectedResources {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry instanceof THREE.BufferGeometry) {
        geometries.add(obj.geometry);
      }
      const matList = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of matList) {
        if (mat instanceof THREE.Material) {
          materials.add(mat);
          collectMaterialTextures(mat, textures);
        }
      }
    }
  });

  return { geometries, materials, textures };
}

/**
 * Disposes only instance-cloned materials.
 * Shared BufferGeometries and Textures remain untouched for other instances/cache hits.
 */
export function disposeMaterialsOnly(materials: Iterable<THREE.Material>): void {
  for (const material of materials) {
    material.dispose();
  }
}

/**
 * Disposes all GPU resources belonging to an evicted master cache entry (refCount === 0).
 */
export function disposeMasterResources(resources: CollectedResources): void {
  for (const geometry of resources.geometries) {
    geometry.dispose();
  }
  for (const material of resources.materials) {
    material.dispose();
  }
  for (const texture of resources.textures) {
    texture.dispose();
  }
}
