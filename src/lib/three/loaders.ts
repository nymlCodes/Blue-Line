import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

let singletonLoader: GLTFLoader | null = null;
let ktx2Loader: KTX2Loader | null = null;
let dracoLoader: DRACOLoader | null = null;
let ktx2Configured = false;

/**
 * Returns the single authoritative GLTFLoader shared across BLUE LINE.
 * Configured with Meshopt, Draco, and KTX2 (Basis Universal) decoders.
 */
export function getVehicleGltfLoader(): GLTFLoader {
  if (singletonLoader) {
    return singletonLoader;
  }

  const loader = new GLTFLoader();

  dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/decoders/draco/');
  loader.setDRACOLoader(dracoLoader);

  ktx2Loader = new KTX2Loader();
  ktx2Loader.setTranscoderPath('/decoders/basis/');
  loader.setKTX2Loader(ktx2Loader);

  loader.setMeshoptDecoder(MeshoptDecoder);

  singletonLoader = loader;
  return loader;
}

/**
 * Binds the active WebGLRenderer to KTX2Loader so hardware texture support is detected once.
 */
export function configureLoaderWithRenderer(gl: THREE.WebGLRenderer): void {
  getVehicleGltfLoader();
  if (ktx2Loader && !ktx2Configured) {
    ktx2Loader.detectSupport(gl);
    ktx2Configured = true;
  }
}

/**
 * Fetches a GLB with real AbortSignal cancellation over HTTP, then parses via the
 * singleton GLTFLoader.
 */
export async function fetchAndParseGlb(
  url: string,
  signal?: AbortSignal
): Promise<GLTF> {
  if (signal?.aborted) {
    throw new DOMException('Aborted before fetch', 'AbortError');
  }

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch GLB (${response.status}): ${url}`);
  }

  const buffer = await response.arrayBuffer();
  if (signal?.aborted) {
    throw new DOMException('Aborted after download', 'AbortError');
  }

  await MeshoptDecoder.ready;
  const loader = getVehicleGltfLoader();
  const basePath = url.slice(0, url.lastIndexOf('/') + 1);
  const gltf = await loader.parseAsync(buffer, basePath);

  if (signal?.aborted) {
    throw new DOMException('Aborted after parse', 'AbortError');
  }

  return gltf;
}
