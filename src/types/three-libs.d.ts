declare module 'three/examples/jsm/libs/meshopt_decoder.module.js' {
  import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
  type MeshoptDecoderType = NonNullable<Parameters<GLTFLoader['setMeshoptDecoder']>[0]>;
  export const MeshoptDecoder: MeshoptDecoderType;
}
