#!/usr/bin/env node
/**
 * BLUE LINE — 3D Vehicle GLB Normalization & Compression Pipeline
 *
 * Usage:
 *   node scripts/optimize-models.mjs --input raw-assets/veyron.glb --out public/assets/models
 *   node scripts/optimize-models.mjs --input raw-assets/ --out public/assets/models --lod both
 *
 * Performs:
 *  - Validation of standardized wheel node names (Wheel_FL, Wheel_FR, Wheel_RL, Wheel_RR)
 *  - Ground-center origin alignment (min.y = 0, centered X/Z)
 *  - Geometry cleanup (dedup, prune, weld, resample)
 *  - LOD0 (full detail, max 2048px textures) and LOD1 (simplified, max 1024px textures)
 *  - Meshopt compression (EXT_meshopt_compression)
 *  - Budget verification against BLUE LINE size targets
 */

import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import {
  center,
  dedup,
  meshopt,
  prune,
  resample,
  simplify,
  textureCompress,
  weld,
} from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const REQUIRED_WHEEL_NODES = ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR'];
const LOD_SPECS = {
  lod0: { maxTexturePx: 2048, simplifyRatio: 1.0, maxMb: 14 },
  lod1: { maxTexturePx: 1024, simplifyRatio: 0.45, maxMb: 4 },
};

function parseArgs(argv) {
  const args = { input: '', out: 'public/assets/models', lod: 'both' };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--input' && argv[i + 1]) args.input = argv[++i];
    else if (argv[i] === '--out' && argv[i + 1]) args.out = argv[++i];
    else if (argv[i] === '--lod' && argv[i + 1]) args.lod = argv[++i];
  }
  return args;
}

function collectGlbFiles(inputPath) {
  const abs = resolve(process.cwd(), inputPath);
  if (!existsSync(abs)) {
    throw new Error(`Input path does not exist: ${abs}`);
  }
  const stats = statSync(abs);
  if (stats.isFile()) {
    return [abs];
  }
  return readdirSync(abs)
    .filter((f) => ['.glb', '.gltf'].includes(extname(f).toLowerCase()))
    .map((f) => join(abs, f));
}

function validateWheelNodes(doc, fileName) {
  const nodeNames = new Set(doc.getRoot().listNodes().map((n) => n.getName()));
  const missing = REQUIRED_WHEEL_NODES.filter((req) => !nodeNames.has(req));
  if (missing.length > 0) {
    console.warn(
      `[WARN] ${fileName}: Missing standardized wheel node(s): ${missing.join(', ')}`
    );
  }
}

async function processFile(io, filePath, outRoot, lodKey) {
  const spec = LOD_SPECS[lodKey];
  const fileName = basename(filePath, extname(filePath)) + '.glb';
  const outDir = resolve(process.cwd(), outRoot, lodKey);
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, fileName);

  const doc = await io.read(filePath);
  validateWheelNodes(doc, fileName);

  const transforms = [
    dedup(),
    prune(),
    center({ pivot: 'below' }),
    weld({ tolerance: 0.0001 }),
    resample(),
    textureCompress({
      resize: [spec.maxTexturePx, spec.maxTexturePx],
    }),
  ];

  if (spec.simplifyRatio < 1.0) {
    transforms.push(
      simplify({
        simplifier: MeshoptSimplifier,
        ratio: spec.simplifyRatio,
        error: 0.002,
      })
    );
  }

  transforms.push(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));

  await doc.transform(...transforms);
  await io.write(outPath, doc);

  const sizeMb = statSync(outPath).size / (1024 * 1024);
  const status = sizeMb <= spec.maxMb ? 'OK' : `EXCEEDS ${spec.maxMb} MB BUDGET`;
  console.log(`  [${lodKey.toUpperCase()}] ${fileName} -> ${sizeMb.toFixed(2)} MB (${status})`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.input) {
    console.log(
      'Usage: node scripts/optimize-models.mjs --input <file-or-dir> [--out public/assets/models] [--lod lod0|lod1|both]'
    );
    process.exit(0);
  }

  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });
  const files = collectGlbFiles(args.input);
  if (files.length === 0) {
    console.log('No .glb/.gltf files found in input directory.');
    process.exit(0);
  }

  const lodTargets = args.lod === 'both' ? ['lod0', 'lod1'] : [args.lod];
  for (const file of files) {
    console.log(`\nOptimizing: ${basename(file)}`);
    for (const lod of lodTargets) {
      if (!LOD_SPECS[lod]) {
        throw new Error(`Unsupported LOD "${lod}". Use lod0, lod1, or both.`);
      }
      await processFile(io, file, args.out, lod);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
