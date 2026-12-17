#!/usr/bin/env node
/**
 * TEMPORARY PoC FIXTURE GENERATOR (Phase 1A only).
 * Generates three lightweight, valid Meshopt-compressed GLB test vehicles
 * conforming to docs/3D-ASSET-STANDARD.md so Phase 1A can validate real GLB
 * loading, cloning, ref-counting, shared texture/geometry protection, and disposal
 * before licensed hero/collection 3D models are acquired.
 */

import { mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/**
 * Generates a valid RGBA PNG texture buffer (64x64) with subtle metallic weave lines.
 */
function createWeavePng(rBase, gBase, bBase) {
  const w = 64;
  const h = 64;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y += 1) {
    const rowStart = y * (w * 4 + 1);
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < w; x += 1) {
      const checker = ((x >> 2) + (y >> 2)) & 1;
      const delta = checker ? 14 : -8;
      const px = rowStart + 1 + x * 4;
      raw[px] = Math.max(0, Math.min(255, rBase + delta));
      raw[px + 1] = Math.max(0, Math.min(255, gBase + delta));
      raw[px + 2] = Math.max(0, Math.min(255, bBase + delta));
      raw[px + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Uint8Array.from(
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      pngChunk('IHDR', ihdr),
      pngChunk('IDAT', deflateSync(raw)),
      pngChunk('IEND', Buffer.alloc(0)),
    ])
  );
}

function createBoxPrimitive(doc, buffer, sx, sy, sz, cx = 0, cy = 0, cz = 0) {
  const hx = sx / 2;
  const hy = sy / 2;
  const hz = sz / 2;

  const faces = [
    // +Z front
    { n: [0, 0, 1], c: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
    // -Z back
    { n: [0, 0, -1], c: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
    // +X right
    { n: [1, 0, 0], c: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
    // -X left
    { n: [-1, 0, 0], c: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
    // +Y top
    { n: [0, 1, 0], c: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
    // -Y bottom
    { n: [0, -1, 0], c: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] },
  ];

  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  faces.forEach((face, fi) => {
    const base = fi * 4;
    face.c.forEach(([x, y, z], vi) => {
      positions.push(x + cx, y + cy, z + cz);
      normals.push(...face.n);
      uvs.push(vi === 1 || vi === 2 ? 1 : 0, vi >= 2 ? 1 : 0);
    });
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  const posAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(positions)).setBuffer(buffer);
  const normAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(normals)).setBuffer(buffer);
  const uvAcc = doc.createAccessor().setType('VEC2').setArray(new Float32Array(uvs)).setBuffer(buffer);
  const idxAcc = doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(indices)).setBuffer(buffer);

  return doc
    .createPrimitive()
    .setAttribute('POSITION', posAcc)
    .setAttribute('NORMAL', normAcc)
    .setAttribute('TEXCOORD_0', uvAcc)
    .setIndices(idxAcc);
}

function createCylinderPrimitive(doc, buffer, radius, width, segments = 20) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const halfW = width / 2;
  // Side ring
  for (let i = 0; i <= segments; i += 1) {
    const theta = (i / segments) * Math.PI * 2;
    const y = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    const ny = Math.cos(theta);
    const nz = Math.sin(theta);

    positions.push(-halfW, y, z, halfW, y, z);
    normals.push(0, ny, nz, 0, ny, nz);
    uvs.push(i / segments, 0, i / segments, 1);
  }
  for (let i = 0; i < segments; i += 1) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, d, a, d, c);
  }

  // Left and right caps
  [-1, 1].forEach((side) => {
    const centerIdx = positions.length / 3;
    const x = side * halfW;
    positions.push(x, 0, 0);
    normals.push(side, 0, 0);
    uvs.push(0.5, 0.5);
    for (let i = 0; i <= segments; i += 1) {
      const theta = (i / segments) * Math.PI * 2;
      const y = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;
      positions.push(x, y, z);
      normals.push(side, 0, 0);
      uvs.push(0.5 + Math.cos(theta) * 0.5, 0.5 + Math.sin(theta) * 0.5);
    }
    for (let i = 0; i < segments; i += 1) {
      const p1 = centerIdx + 1 + i;
      const p2 = centerIdx + 1 + i + 1;
      if (side > 0) indices.push(centerIdx, p1, p2);
      else indices.push(centerIdx, p2, p1);
    }
  });

  const posAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(positions)).setBuffer(buffer);
  const normAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(normals)).setBuffer(buffer);
  const uvAcc = doc.createAccessor().setType('VEC2').setArray(new Float32Array(uvs)).setBuffer(buffer);
  const idxAcc = doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(indices)).setBuffer(buffer);

  return doc
    .createPrimitive()
    .setAttribute('POSITION', posAcc)
    .setAttribute('NORMAL', normAcc)
    .setAttribute('TEXCOORD_0', uvAcc)
    .setIndices(idxAcc);
}

async function buildVehicleGlb(io, outPath, spec) {
  const doc = new Document();
  const buffer = doc.createBuffer();

  const texture = doc
    .createTexture(`${spec.name}_weave`)
    .setMimeType('image/png')
    .setImage(createWeavePng(...spec.textureRgb));

  const bodyPrimaryMat = doc
    .createMaterial('Body_Primary')
    .setBaseColorTexture(texture)
    .setBaseColorFactor(spec.primaryFactor)
    .setMetallicFactor(0.82)
    .setRoughnessFactor(0.22);

  const bodyAccentMat = doc
    .createMaterial('Body_Accent')
    .setBaseColorFactor(spec.accentFactor)
    .setMetallicFactor(0.75)
    .setRoughnessFactor(0.2);

  const glassMat = doc
    .createMaterial('Cabin_Glass')
    .setBaseColorFactor([0.05, 0.08, 0.14, 0.92])
    .setMetallicFactor(0.9)
    .setRoughnessFactor(0.08);

  const tireMat = doc
    .createMaterial('Tire_Rubber')
    .setBaseColorFactor([0.06, 0.06, 0.07, 1])
    .setMetallicFactor(0.1)
    .setRoughnessFactor(0.78);

  const headlightMat = doc
    .createMaterial('Headlights')
    .setBaseColorFactor([0.85, 0.95, 1, 1])
    .setEmissiveFactor([0.35, 0.72, 1.0]);

  const root = doc.createNode(spec.name);
  const chassisNode = doc.createNode('Chassis');

  const lowerBody = doc
    .createMesh('LowerBody')
    .addPrimitive(
      createBoxPrimitive(doc, buffer, spec.width, 0.44, spec.length, 0, 0.46, 0).setMaterial(
        bodyPrimaryMat
      )
    );
  const cabin = doc
    .createMesh('Cabin')
    .addPrimitive(
      createBoxPrimitive(
        doc,
        buffer,
        spec.width * 0.76,
        0.34,
        spec.length * 0.44,
        0,
        0.84,
        -0.15
      ).setMaterial(glassMat)
    );
  const accentStrip = doc
    .createMesh('AccentAero')
    .addPrimitive(
      createBoxPrimitive(
        doc,
        buffer,
        spec.width * 0.96,
        0.09,
        spec.length * 0.96,
        0,
        0.24,
        0.05
      ).setMaterial(bodyAccentMat)
    );
  const headlights = doc
    .createMesh('FrontLights')
    .addPrimitive(
      createBoxPrimitive(
        doc,
        buffer,
        spec.width * 0.82,
        0.07,
        0.06,
        0,
        0.5,
        spec.length / 2 + 0.01
      ).setMaterial(headlightMat)
    );

  chassisNode.addChild(doc.createNode('LowerBodyNode').setMesh(lowerBody));
  chassisNode.addChild(doc.createNode('CabinNode').setMesh(cabin));
  chassisNode.addChild(doc.createNode('AccentAeroNode').setMesh(accentStrip));
  chassisNode.addChild(doc.createNode('FrontLightsNode').setMesh(headlights));

  if (spec.hasWing) {
    const wing = doc
      .createMesh('RearWing')
      .addPrimitive(
        createBoxPrimitive(
          doc,
          buffer,
          spec.width * 0.98,
          0.05,
          0.32,
          0,
          1.02,
          -spec.length / 2 + 0.22
        ).setMaterial(bodyAccentMat)
      );
    chassisNode.addChild(doc.createNode('RearWingNode').setMesh(wing));
  }

  root.addChild(chassisNode);

  // 4 Standardized wheel nodes with Y = wheelRadius so min.y rests cleanly on Y = 0
  const r = spec.wheelRadius;
  const wheelMesh = doc
    .createMesh('WheelMesh')
    .addPrimitive(createCylinderPrimitive(doc, buffer, r, 0.28).setMaterial(tireMat));

  const halfTrack = spec.width / 2 - 0.08;
  const frontZ = spec.length * 0.31;
  const rearZ = -spec.length * 0.31;

  const wheelDefs = [
    ['Wheel_FL', [-halfTrack, r, frontZ]],
    ['Wheel_FR', [halfTrack, r, frontZ]],
    ['Wheel_RL', [-halfTrack, r, rearZ]],
    ['Wheel_RR', [halfTrack, r, rearZ]],
  ];

  for (const [nodeName, translation] of wheelDefs) {
    root.addChild(
      doc.createNode(nodeName).setMesh(wheelMesh).setTranslation(translation)
    );
  }

  doc.createScene('Scene').addChild(root);

  await doc.transform(
    dedup(),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' })
  );

  await io.write(outPath, doc);
}

async function main() {
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  const outDir = resolve(process.cwd(), 'public/assets/poc');
  mkdirSync(outDir, { recursive: true });

  const specs = [
    {
      file: 'poc-hero.glb',
      name: 'PocHeroVehicle',
      width: 1.98,
      length: 4.46,
      wheelRadius: 0.35,
      hasWing: false,
      textureRgb: [22, 34, 58],
      primaryFactor: [0.06, 0.08, 0.12, 1],
      accentFactor: [0.0, 0.53, 1.0, 1],
    },
    {
      file: 'test-a.glb',
      name: 'TestVehicleA',
      width: 1.94,
      length: 4.38,
      wheelRadius: 0.34,
      hasWing: false,
      textureRgb: [35, 42, 54],
      primaryFactor: [0.14, 0.18, 0.24, 1],
      accentFactor: [0.22, 0.66, 1.0, 1],
    },
    {
      file: 'test-b.glb',
      name: 'TestVehicleB',
      width: 2.04,
      length: 4.62,
      wheelRadius: 0.35,
      hasWing: true,
      textureRgb: [18, 48, 86],
      primaryFactor: [0.08, 0.12, 0.18, 1],
      accentFactor: [0.0, 0.8, 1.0, 1],
    },
  ];

  for (const spec of specs) {
    const outPath = join(outDir, spec.file);
    await buildVehicleGlb(io, outPath, spec);
    console.log(`Generated ${outPath}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
