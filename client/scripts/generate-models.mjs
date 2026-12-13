import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Document, NodeIO } from '@gltf-transform/core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/models');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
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

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 6 });

  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function makeProceduralPNG(size, pixelFn) {
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b, a = 255] = pixelFn(x / size, y / size, x, y);
      const idx = (y * size + x) * 4;
      rgba[idx] = Math.max(0, Math.min(255, Math.round(r)));
      rgba[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      rgba[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      rgba[idx + 3] = Math.max(0, Math.min(255, Math.round(a)));
    }
  }
  return encodePNG(size, size, rgba);
}

function hash2D(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Generates a tangent-space normal map PNG from a scalar height function h(u, v) in [0, 1].
 */
function makeNormalMapPNG(size, heightFn, strength = 1.6) {
  const step = 1 / size;
  return makeProceduralPNG(size, (u, v) => {
    const hL = heightFn(u - step, v);
    const hR = heightFn(u + step, v);
    const hD = heightFn(u, v - step);
    const hU = heightFn(u, v + step);
    const dx = (hL - hR) * strength;
    const dy = (hD - hU) * strength;
    const len = Math.hypot(dx, dy, 1);
    return [
      ((dx / len) * 0.5 + 0.5) * 255,
      ((dy / len) * 0.5 + 0.5) * 255,
      ((1 / len) * 0.5 + 0.5) * 255,
    ];
  });
}

function createTextureBuffers() {
  const S = 128;

  const walnutHeight = (u, v) => {
    const wave = Math.sin(u * 28 + Math.sin(v * 6.5) * 1.6) * 0.5 + 0.5;
    const fine = Math.sin(u * 105 + v * 5) * 0.5 + 0.5;
    return wave * 0.62 + fine * 0.28;
  };

  const walnutPng = makeProceduralPNG(S, (u, v) => {
    const n = hash2D(Math.floor(u * 64), Math.floor(v * 64)) * 0.1;
    const mix = walnutHeight(u, v) + n;
    return [72 + mix * 48, 47 + mix * 31, 32 + mix * 21];
  });
  const walnutNormalPng = makeNormalMapPNG(S, walnutHeight, 1.4);

  const leatherHeight = (u, v) => {
    const cellX = Math.floor(u * 48);
    const cellY = Math.floor(v * 48);
    return hash2D(cellX, cellY) * 0.5 + Math.sin(u * 96) * Math.cos(v * 96) * 0.25;
  };
  const leatherPng = makeProceduralPNG(S, (_u, _v, x, y) => {
    const grain = hash2D(x * 0.8, y * 0.8) * 6 - 3;
    const base = 234 + grain;
    return [base, base - 9, base - 21];
  });
  const leatherNormalPng = makeNormalMapPNG(S, leatherHeight, 0.7);

  const fabricHeight = (u, v) =>
    Math.sin(u * 120) * 0.35 + Math.sin(v * 120) * 0.35 + hash2D(Math.floor(u * 64), Math.floor(v * 64)) * 0.2;
  const shellFabricPng = makeProceduralPNG(S, (_u, _v, x, y) => {
    const weave = (x + y) % 2 === 0 ? 4 : -4;
    const n = hash2D(x, y) * 5;
    return [144 + weave + n, 128 + weave + n, 114 + weave + n];
  });
  const fabricNormalPng = makeNormalMapPNG(S, fabricHeight, 1.1);

  const bronzePng = makeProceduralPNG(S, (_u, _v, x, y) => {
    const brush = Math.sin(y * 1.4) * 6 + hash2D(x * 0.25, y) * 7;
    return [174 + brush, 134 + brush * 0.85, 92 + brush * 0.6];
  });

  const stonePng = makeProceduralPNG(S, (u, v) => {
    const vein1 = Math.abs(Math.sin((u * 3.2 + v * 2.1) * Math.PI + Math.sin(u * 8 + v * 6) * 0.7));
    const trace = Math.pow(1 - Math.min(1, vein1), 10) * 18;
    const n = hash2D(Math.floor(u * 48), Math.floor(v * 48)) * 7;
    return [238 - trace + n * 0.4, 231 - trace + n * 0.35, 220 - trace + n * 0.3];
  });

  const foliagePng = makeProceduralPNG(S, (u, v) => {
    const rib = Math.abs(u - 0.5) < 0.035 ? 20 : 0;
    const grad = Math.sin(v * Math.PI) * 24;
    const n = hash2D(Math.floor(u * 32), Math.floor(v * 32)) * 10;
    return [44 + rib + n * 0.4, 84 + grad + rib + n, 48 + n * 0.4];
  });

  return {
    walnutPng,
    walnutNormalPng,
    leatherPng,
    leatherNormalPng,
    shellFabricPng,
    fabricNormalPng,
    bronzePng,
    stonePng,
    foliagePng,
  };
}

const TEXTURES = createTextureBuffers();

function ensureSmooth(geometry, weldTolerance = 1e-3) {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry;
  const welded = mergeVertices(nonIndexed, weldTolerance);
  welded.computeVertexNormals();
  return welded;
}

class GLBBuilder {
  constructor(name) {
    this.doc = new Document();
    this.doc.getRoot().setName(name);
    this.buffer = this.doc.createBuffer('main');
    this.scene = this.doc.createScene('Scene');
    this.materials = new Map();
    this.textures = new Map();
  }

  getTexture(key) {
    if (this.textures.has(key)) return this.textures.get(key);
    const png = TEXTURES[key];
    if (!png) return null;
    const tex = this.doc
      .createTexture(key)
      .setMimeType('image/png')
      .setImage(new Uint8Array(png));
    this.textures.set(key, tex);
    return tex;
  }

  material(key, opts) {
    if (this.materials.has(key)) return this.materials.get(key);
    const mat = this.doc
      .createMaterial(key)
      .setBaseColorFactor(opts.color || [1, 1, 1, 1])
      .setMetallicFactor(opts.metallic ?? 0.0)
      .setRoughnessFactor(opts.roughness ?? 0.5);

    if (opts.emissive) mat.setEmissiveFactor(opts.emissive);
    if (opts.alphaMode) mat.setAlphaMode(opts.alphaMode);
    if (opts.doubleSided) mat.setDoubleSided(true);
    if (opts.texture) {
      const tex = this.getTexture(opts.texture);
      if (tex) mat.setBaseColorTexture(tex);
    }
    if (opts.normalTexture) {
      const ntex = this.getTexture(opts.normalTexture);
      if (ntex) {
        mat.setNormalTexture(ntex);
        mat.setNormalScale(opts.normalScale ?? 0.6);
      }
    }

    this.materials.set(key, mat);
    return mat;
  }

  addPart({
    name,
    geometry,
    material,
    position = [0, 0, 0],
    rotation = [0, 0, 0],
    scale = [1, 1, 1],
    parent = null,
  }) {
    const posAttr = geometry.getAttribute('position');
    const normAttr = geometry.getAttribute('normal');
    const uvAttr = geometry.getAttribute('uv');

    const prim = this.doc.createPrimitive().setMaterial(material);

    prim.setAttribute(
      'POSITION',
      this.doc
        .createAccessor(`${name}_pos`)
        .setType('VEC3')
        .setArray(new Float32Array(posAttr.array))
        .setBuffer(this.buffer)
    );

    if (normAttr) {
      prim.setAttribute(
        'NORMAL',
        this.doc
          .createAccessor(`${name}_norm`)
          .setType('VEC3')
          .setArray(new Float32Array(normAttr.array))
          .setBuffer(this.buffer)
      );
    }

    if (uvAttr) {
      prim.setAttribute(
        'TEXCOORD_0',
        this.doc
          .createAccessor(`${name}_uv`)
          .setType('VEC2')
          .setArray(new Float32Array(uvAttr.array))
          .setBuffer(this.buffer)
      );
    }

    if (geometry.index) {
      const idxArr = geometry.index.array;
      const typed = posAttr.count > 65535 ? new Uint32Array(idxArr) : new Uint16Array(idxArr);
      prim.setIndices(
        this.doc.createAccessor(`${name}_idx`).setType('SCALAR').setArray(typed).setBuffer(this.buffer)
      );
    }

    const mesh = this.doc.createMesh(name).addPrimitive(prim);
    const quat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(rotation[0], rotation[1], rotation[2], 'XYZ')
    );

    const node = this.doc
      .createNode(name)
      .setMesh(mesh)
      .setTranslation(position)
      .setRotation([quat.x, quat.y, quat.z, quat.w])
      .setScale(scale);

    if (parent) parent.addChild(node);
    else this.scene.addChild(node);

    return node;
  }

  async save(filename) {
    const io = new NodeIO();
    const glb = await io.writeBinary(this.doc);
    fs.writeFileSync(path.join(OUT_DIR, filename), glb);
    console.log(`[GLB] Generated ${filename} (${(glb.byteLength / 1024).toFixed(1)} KB)`);
  }
}

function commonMaterials(b) {
  return {
    walnut: b.material('SatinWalnut', {
      color: [0.96, 0.92, 0.88, 1],
      roughness: 0.42,
      metallic: 0.04,
      texture: 'walnutPng',
      normalTexture: 'walnutNormalPng',
      normalScale: 0.45,
    }),
    darkWalnut: b.material('DarkHotelWalnut', {
      color: [0.68, 0.62, 0.58, 1],
      roughness: 0.34,
      metallic: 0.05,
      texture: 'walnutPng',
      normalTexture: 'walnutNormalPng',
      normalScale: 0.4,
    }),
    creamLeather: b.material('ChampagneLeather', {
      color: [1, 1, 1, 1],
      roughness: 0.52,
      metallic: 0.02,
      texture: 'leatherPng',
      normalTexture: 'leatherNormalPng',
      normalScale: 0.35,
    }),
    taupeShell: b.material('TaupeShellFabric', {
      color: [1, 1, 1, 1],
      roughness: 0.78,
      metallic: 0.02,
      texture: 'shellFabricPng',
      normalTexture: 'fabricNormalPng',
      normalScale: 0.55,
    }),
    bronze: b.material('MutedBronze', {
      color: [1, 0.96, 0.9, 1],
      roughness: 0.26,
      metallic: 0.88,
      texture: 'bronzePng',
    }),
    stone: b.material('CreamStone', {
      color: [1, 1, 1, 1],
      roughness: 0.24,
      metallic: 0.04,
      texture: 'stonePng',
    }),
    porcelain: b.material('IvoryPorcelain', {
      color: [0.96, 0.94, 0.9, 1],
      roughness: 0.16,
      metallic: 0.04,
    }),
    linen: b.material('ChampagneLinen', {
      color: [0.89, 0.85, 0.78, 1],
      roughness: 0.9,
      metallic: 0,
      normalTexture: 'fabricNormalPng',
      normalScale: 0.35,
    }),
    glass: b.material('CrystalGlass', {
      color: [0.92, 0.95, 0.97, 0.38],
      roughness: 0.05,
      metallic: 0.12,
      alphaMode: 'BLEND',
    }),
    navyPanel: b.material('NavyArchitectural', {
      color: [0.1, 0.16, 0.27, 1],
      roughness: 0.44,
      metallic: 0.08,
    }),
    coralGlass: b.material('CoralCenterGlass', {
      color: [0.88, 0.43, 0.33, 0.72],
      roughness: 0.08,
      metallic: 0.1,
      alphaMode: 'BLEND',
    }),
    amberGlass: b.material('AmberCenterGlass', {
      color: [0.76, 0.54, 0.24, 0.62],
      roughness: 0.08,
      metallic: 0.15,
      alphaMode: 'BLEND',
    }),
    tealGlass: b.material('SmokedGlassBowl', {
      color: [0.46, 0.62, 0.62, 0.55],
      roughness: 0.08,
      metallic: 0.1,
      alphaMode: 'BLEND',
    }),
    candleWax: b.material('CandleWax', {
      color: [0.96, 0.93, 0.86, 1],
      roughness: 0.62,
      metallic: 0,
    }),
    flame: b.material('FlameGlow', {
      color: [1, 0.82, 0.45, 1],
      emissive: [0.95, 0.65, 0.24],
      roughness: 0.25,
      metallic: 0,
    }),
    foliage: b.material('OliveFoliage', {
      color: [0.92, 0.98, 0.9, 1],
      roughness: 0.58,
      metallic: 0.02,
      texture: 'foliagePng',
      doubleSided: true,
    }),
    ceramicPot: b.material('CeramicPlanter', {
      color: [0.36, 0.31, 0.28, 1],
      roughness: 0.65,
      metallic: 0.06,
    }),
    frostedShade: b.material('WarmLampShade', {
      color: [0.98, 0.95, 0.88, 1],
      emissive: [0.92, 0.76, 0.52],
      roughness: 0.3,
      metallic: 0,
    }),
    wineBottle: b.material('WineBottle', {
      color: [0.16, 0.09, 0.08, 1],
      roughness: 0.14,
      metallic: 0.12,
    }),
  };
}

function createCurvedBackrestGeometry({
  bottomHalfW = 0.225,
  topHalfW = 0.155,
  height = 0.415,
  depth = 0.044,
  curveRadius = 0.54,
  bevelSize = 0.015,
}) {
  const shape = new THREE.Shape();
  shape.moveTo(-bottomHalfW, 0);
  shape.lineTo(-bottomHalfW, height * 0.36);
  shape.bezierCurveTo(-bottomHalfW, height * 0.76, -topHalfW * 1.1, height, 0, height);
  shape.bezierCurveTo(topHalfW * 1.1, height, bottomHalfW, height * 0.76, bottomHalfW, height * 0.36);
  shape.lineTo(bottomHalfW, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 6,
    steps: 2,
    bevelSize,
    bevelThickness: bevelSize,
    curveSegments: 36,
  });

  geo.translate(0, 0, -depth / 2);

  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const angle = x / curveRadius;
    const r = curveRadius + z;
    pos.setX(i, Math.sin(angle) * r);
    pos.setZ(i, Math.cos(angle) * r - curveRadius);
  }
  pos.needsUpdate = true;

  // Weld coincident vertices & recompute silky-smooth curved normals (no polygonal faceting!)
  return ensureSmooth(geo, 1e-3);
}

// 1. PHOTOREALISTIC HOTEL DINING CHAIR
async function buildChair() {
  const b = new GLBBuilder('Chair');
  const m = commonMaterials(b);

  const legGeo = new THREE.CylinderGeometry(0.023, 0.0115, 0.41, 24);
  const tipGeo = new THREE.CylinderGeometry(0.012, 0.01, 0.068, 20);
  const legs = [
    [-0.205, 0.195, 0.075, -0.075],
    [0.205, 0.195, -0.075, -0.075],
    [-0.195, -0.205, 0.065, 0.085],
    [0.195, -0.205, -0.065, 0.085],
  ];

  legs.forEach(([lx, lz, rz, rx], i) => {
    b.addPart({
      name: `WalnutLeg_${i}`,
      geometry: legGeo,
      material: m.walnut,
      position: [lx, 0.23, lz],
      rotation: [rx, 0, rz],
    });
    b.addPart({
      name: `BronzeTip_${i}`,
      geometry: tipGeo,
      material: m.bronze,
      position: [lx * 1.11, 0.034, lz * 1.11],
      rotation: [rx, 0, rz],
    });
  });

  const cradlePts = [
    new THREE.Vector3(-0.21, 0.405, 0.19),
    new THREE.Vector3(-0.18, 0.39, 0.21),
    new THREE.Vector3(0, 0.392, 0.22),
    new THREE.Vector3(0.18, 0.39, 0.21),
    new THREE.Vector3(0.21, 0.405, 0.19),
    new THREE.Vector3(0.21, 0.405, -0.19),
    new THREE.Vector3(0, 0.398, -0.21),
    new THREE.Vector3(-0.21, 0.405, -0.19),
    new THREE.Vector3(-0.21, 0.405, 0.19),
  ];
  const cradleCurve = new THREE.CatmullRomCurve3(cradlePts, true);
  const cradleGeo = new THREE.TubeGeometry(cradleCurve, 64, 0.0075, 12, true);
  b.addPart({ name: 'BronzeCradleFrame', geometry: cradleGeo, material: m.bronze });

  const seatGeo = ensureSmooth(new RoundedBoxGeometry(0.47, 0.082, 0.45, 7, 0.036));
  b.addPart({ name: 'ChairCushion', geometry: seatGeo, material: m.creamLeather, position: [0, 0.458, 0.01] });

  const weltGeo = ensureSmooth(new RoundedBoxGeometry(0.476, 0.011, 0.456, 5, 0.005));
  b.addPart({ name: 'SeatWelt', geometry: weltGeo, material: m.taupeShell, position: [0, 0.456, 0.01] });

  const backInnerGeo = createCurvedBackrestGeometry({
    bottomHalfW: 0.222,
    topHalfW: 0.145,
    height: 0.415,
    depth: 0.044,
    curveRadius: 0.52,
    bevelSize: 0.015,
  });
  b.addPart({
    name: 'ChairBackInner',
    geometry: backInnerGeo,
    material: m.creamLeather,
    position: [0, 0.475, -0.175],
    rotation: [-0.09, 0, 0],
  });

  const backOuterGeo = createCurvedBackrestGeometry({
    bottomHalfW: 0.244,
    topHalfW: 0.165,
    height: 0.34,
    depth: 0.032,
    curveRadius: 0.48,
    bevelSize: 0.012,
  });
  b.addPart({
    name: 'ChairBackShell',
    geometry: backOuterGeo,
    material: m.taupeShell,
    position: [0, 0.465, -0.198],
    rotation: [-0.09, 0, 0],
  });

  const ringGeo = new THREE.RingGeometry(0.28, 0.308, 48);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = b.material('StatusRingMat', {
    color: [0.27, 0.51, 0.37, 0.8],
    emissive: [0.12, 0.28, 0.18],
    roughness: 0.4,
    metallic: 0.1,
    alphaMode: 'BLEND',
  });
  b.addPart({ name: 'StatusRing', geometry: ringGeo, material: ringMat, position: [0, 0.008, 0] });

  await b.save('chair.glb');
}

function addHotelTableSetting(b, m, x, z, rotY) {
  const plate = new THREE.CylinderGeometry(0.14, 0.11, 0.016, 28);
  const rim = new THREE.TorusGeometry(0.135, 0.006, 8, 28);
  rim.rotateX(Math.PI / 2);
  const napkin = new RoundedBoxGeometry(0.09, 0.014, 0.16, 2, 0.004);

  const gobletPts = [
    new THREE.Vector2(0.03, 0),
    new THREE.Vector2(0.03, 0.004),
    new THREE.Vector2(0.005, 0.01),
    new THREE.Vector2(0.004, 0.082),
    new THREE.Vector2(0.034, 0.112),
    new THREE.Vector2(0.036, 0.16),
    new THREE.Vector2(0.029, 0.18),
  ];
  const goblet = new THREE.LatheGeometry(gobletPts, 22);

  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const localToWorld = (lx, ly, lz) => [x + lx * cos + lz * sin, ly, z - lx * sin + lz * cos];

  b.addPart({ name: 'Plate', geometry: plate, material: m.porcelain, position: localToWorld(0, 0.76, 0) });
  b.addPart({ name: 'PlateRim', geometry: rim, material: m.bronze, position: localToWorld(0, 0.767, 0) });
  b.addPart({ name: 'Napkin', geometry: napkin, material: m.linen, position: localToWorld(-0.185, 0.76, 0.01), rotation: [0, rotY, 0] });
  b.addPart({ name: 'Goblet', geometry: goblet, material: m.glass, position: localToWorld(0.145, 0.755, -0.09) });
}

function addSculpturalCenterpiece(b, m, x, z, y = 0.755) {
  const bowl = new THREE.CylinderGeometry(0.17, 0.075, 0.06, 32);
  const orb = new THREE.SphereGeometry(0.075, 24, 18);
  const holder = new THREE.CylinderGeometry(0.035, 0.045, 0.032, 20);
  const wax = new THREE.CylinderGeometry(0.022, 0.022, 0.085, 18);
  const flame = new THREE.ConeGeometry(0.009, 0.024, 12);

  b.addPart({ name: 'SculptBowl', geometry: bowl, material: m.tealGlass, position: [x, y + 0.03, z] });
  b.addPart({ name: 'SculptOrb', geometry: orb, material: m.coralGlass, position: [x, y + 0.095, z], scale: [0.85, 1.25, 0.85] });
  b.addPart({ name: 'CandleHolder', geometry: holder, material: m.bronze, position: [x + 0.22, y + 0.016, z + 0.05] });
  b.addPart({ name: 'CandleWax', geometry: wax, material: m.candleWax, position: [x + 0.22, y + 0.07, z + 0.05] });
  b.addPart({ name: 'CandleFlame', geometry: flame, material: m.flame, position: [x + 0.22, y + 0.125, z + 0.05] });
}

async function buildTable2() {
  const b = new GLBBuilder('Table2');
  const m = commonMaterials(b);

  const plinth = new THREE.CylinderGeometry(0.27, 0.31, 0.045, 36);
  const brassTrim = new THREE.TorusGeometry(0.28, 0.012, 12, 36);
  brassTrim.rotateX(Math.PI / 2);
  const col = new THREE.CylinderGeometry(0.07, 0.105, 0.67, 28);
  const top = new THREE.CylinderGeometry(0.56, 0.545, 0.044, 48);
  const rim = new THREE.TorusGeometry(0.555, 0.01, 12, 48);
  rim.rotateX(Math.PI / 2);

  b.addPart({ name: 'BasePlinth', geometry: plinth, material: m.darkWalnut, position: [0, 0.022, 0] });
  b.addPart({ name: 'BaseBronzeTrim', geometry: brassTrim, material: m.bronze, position: [0, 0.045, 0] });
  b.addPart({ name: 'Pedestal', geometry: col, material: m.walnut, position: [0, 0.38, 0] });
  b.addPart({ name: 'TableTop', geometry: top, material: m.darkWalnut, position: [0, 0.735, 0] });
  b.addPart({ name: 'TableBronzeInlay', geometry: rim, material: m.bronze, position: [0, 0.728, 0] });

  addHotelTableSetting(b, m, -0.32, 0, Math.PI / 2);
  addHotelTableSetting(b, m, 0.32, 0, -Math.PI / 2);
  addSculpturalCenterpiece(b, m, 0, 0);

  await b.save('table-2.glb');
}

async function buildTable4() {
  const b = new GLBBuilder('Table4');
  const m = commonMaterials(b);

  const legGeo = new THREE.CylinderGeometry(0.03, 0.018, 0.71, 20);
  const tipGeo = new THREE.CylinderGeometry(0.02, 0.017, 0.07, 18);
  [
    [-0.48, -0.48],
    [0.48, -0.48],
    [0.48, 0.48],
    [-0.48, 0.48],
  ].forEach(([lx, lz], i) => {
    b.addPart({ name: `Leg_${i}`, geometry: legGeo, material: m.walnut, position: [lx, 0.355, lz] });
    b.addPart({ name: `LegTip_${i}`, geometry: tipGeo, material: m.bronze, position: [lx, 0.035, lz] });
  });

  const apron = ensureSmooth(new RoundedBoxGeometry(1.14, 0.055, 1.14, 4, 0.02));
  const top = ensureSmooth(new RoundedBoxGeometry(1.24, 0.046, 1.24, 6, 0.022));

  b.addPart({ name: 'Apron', geometry: apron, material: m.walnut, position: [0, 0.695, 0] });
  b.addPart({ name: 'TableTop', geometry: top, material: m.darkWalnut, position: [0, 0.736, 0] });

  addHotelTableSetting(b, m, 0, -0.42, 0);
  addHotelTableSetting(b, m, 0.42, 0, -Math.PI / 2);
  addHotelTableSetting(b, m, 0, 0.42, Math.PI);
  addHotelTableSetting(b, m, -0.42, 0, Math.PI / 2);
  addSculpturalCenterpiece(b, m, -0.05, 0);

  await b.save('table-4.glb');
}

async function buildTable6() {
  const b = new GLBBuilder('Table6');
  const m = commonMaterials(b);

  const pedBase = ensureSmooth(new RoundedBoxGeometry(0.45, 0.055, 0.74, 4, 0.02));
  const pedCol = new THREE.CylinderGeometry(0.095, 0.135, 0.66, 28);
  const stretcher = new THREE.CylinderGeometry(0.018, 0.018, 1.4, 16);
  stretcher.rotateZ(Math.PI / 2);

  [-0.7, 0.7].forEach((px, i) => {
    b.addPart({ name: `PedBase_${i}`, geometry: pedBase, material: m.walnut, position: [px, 0.028, 0] });
    b.addPart({ name: `PedCol_${i}`, geometry: pedCol, material: m.walnut, position: [px, 0.37, 0] });
  });
  b.addPart({ name: 'Stretcher', geometry: stretcher, material: m.bronze, position: [0, 0.24, 0] });

  const apron = ensureSmooth(new RoundedBoxGeometry(2.24, 0.058, 1.16, 4, 0.02));
  const top = ensureSmooth(new RoundedBoxGeometry(2.36, 0.048, 1.26, 6, 0.024));

  b.addPart({ name: 'Apron', geometry: apron, material: m.walnut, position: [0, 0.695, 0] });
  b.addPart({ name: 'TableTop', geometry: top, material: m.darkWalnut, position: [0, 0.736, 0] });

  addHotelTableSetting(b, m, -0.75, -0.43, 0);
  addHotelTableSetting(b, m, 0.75, -0.43, 0);
  addHotelTableSetting(b, m, 0.96, 0, -Math.PI / 2);
  addHotelTableSetting(b, m, 0.75, 0.43, Math.PI);
  addHotelTableSetting(b, m, -0.75, 0.43, Math.PI);
  addHotelTableSetting(b, m, -0.96, 0, Math.PI / 2);

  addSculpturalCenterpiece(b, m, -0.1, 0);

  await b.save('table-6.glb');
}

// 5. REALISTIC BOTANICAL OLIVE/FICUS TREE (Curved branches + sculpted oval leaves, NO spheres!)
function createLeafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.06, 0.04, 0.075, 0.14, 0, 0.22);
  shape.bezierCurveTo(-0.075, 0.14, -0.06, 0.04, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 6);
  // Subtle natural bend along leaf length
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setZ(i, -Math.sin((y / 0.22) * Math.PI) * 0.022);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

async function buildPlant() {
  const b = new GLBBuilder('Plant');
  const m = commonMaterials(b);

  const potPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.21, 0),
    new THREE.Vector2(0.31, 0.26),
    new THREE.Vector2(0.29, 0.54),
    new THREE.Vector2(0.25, 0.58),
  ];
  const urn = new THREE.LatheGeometry(potPts, 28);
  const soil = new THREE.CylinderGeometry(0.24, 0.24, 0.04, 20);

  b.addPart({ name: 'CeramicUrn', geometry: urn, material: m.ceramicPot, position: [0, 0, 0] });
  b.addPart({ name: 'Soil', geometry: soil, material: m.darkWalnut, position: [0, 0.55, 0] });

  // Natural curved wooden trunk & sub-branches
  const mainTrunk = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.54, 0),
      new THREE.Vector3(0.03, 0.95, -0.02),
      new THREE.Vector3(-0.02, 1.35, 0.02),
      new THREE.Vector3(0.01, 1.72, 0),
    ]),
    20,
    0.032,
    10,
    false
  );
  b.addPart({ name: 'MainTrunk', geometry: mainTrunk, material: m.walnut });

  const leafGeo = createLeafGeometry();
  const branchConfigs = [
    [0.02, 1.12, 0.0, 0.28, 1.48, 0.22],
    [-0.01, 1.24, 0.02, -0.32, 1.62, -0.18],
    [0.01, 1.38, -0.01, 0.24, 1.76, -0.26],
    [-0.02, 1.45, 0.01, -0.22, 1.84, 0.25],
    [0.0, 1.6, 0.0, 0.08, 2.02, 0.06],
    [0.0, 1.56, 0.0, -0.14, 1.96, -0.12],
  ];

  branchConfigs.forEach(([sx, sy, sz, ex, ey, ez], bi) => {
    const branch = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, sy, sz),
        new THREE.Vector3((sx + ex) * 0.55, (sy + ey) * 0.52, (sz + ez) * 0.55),
        new THREE.Vector3(ex, ey, ez),
      ]),
      12,
      0.014,
      8,
      false
    );
    b.addPart({ name: `Branch_${bi}`, geometry: branch, material: m.walnut });

    // Cluster of 11 individual angled botanical leaves around each branch upper half
    for (let li = 0; li < 11; li++) {
      const t = 0.35 + (li / 10) * 0.65;
      const lx = sx + (ex - sx) * t + Math.sin(li * 2.1 + bi) * 0.06;
      const ly = sy + (ey - sy) * t + Math.cos(li * 1.7) * 0.04;
      const lz = sz + (ez - sz) * t + Math.cos(li * 2.3 + bi) * 0.06;
      const yaw = (li * 1.3 + bi * 0.9) % (Math.PI * 2);
      const pitch = 0.45 + (li % 3) * 0.28;
      const scaleVal = 0.8 + (li % 3) * 0.18;

      b.addPart({
        name: `Leaf_${bi}_${li}`,
        geometry: leafGeo,
        material: m.foliage,
        position: [lx, ly, lz],
        rotation: [pitch, yaw, (li % 2 === 0 ? 1 : -1) * 0.25],
        scale: [scaleVal, scaleVal, scaleVal],
      });
    }
  });

  await b.save('plant.glb');
}

async function buildChandelier() {
  const b = new GLBBuilder('Chandelier');
  const m = commonMaterials(b);

  const canopy = new THREE.CylinderGeometry(0.16, 0.2, 0.05, 24);
  const rod = new THREE.CylinderGeometry(0.012, 0.012, 0.9, 12);
  const ringOuter = new THREE.TorusGeometry(0.76, 0.018, 12, 44);
  ringOuter.rotateX(Math.PI / 2);

  b.addPart({ name: 'CeilingRose', geometry: canopy, material: m.bronze, position: [0, 0.9, 0] });
  b.addPart({ name: 'DropRod', geometry: rod, material: m.bronze, position: [0, 0.45, 0] });
  b.addPart({ name: 'OuterHalo', geometry: ringOuter, material: m.bronze, position: [0, 0, 0] });

  const globeGeo = new THREE.SphereGeometry(0.075, 20, 16);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    b.addPart({
      name: `Globe_${i}`,
      geometry: globeGeo,
      material: m.frostedShade,
      position: [Math.cos(ang) * 0.76, -0.04, Math.sin(ang) * 0.76],
    });
  }

  await b.save('chandelier.glb');
}

async function buildReception() {
  const b = new GLBBuilder('Reception');
  const m = commonMaterials(b);

  const body = ensureSmooth(new RoundedBoxGeometry(2.5, 0.96, 0.78, 4, 0.02));
  const kickplate = ensureSmooth(new RoundedBoxGeometry(2.54, 0.07, 0.82, 3, 0.01));
  const topSlab = ensureSmooth(new RoundedBoxGeometry(2.64, 0.06, 0.9, 5, 0.02));

  b.addPart({ name: 'CounterBody', geometry: body, material: m.navyPanel, position: [0, 0.48, 0] });
  b.addPart({ name: 'Kickplate', geometry: kickplate, material: m.bronze, position: [0, 0.035, 0] });
  b.addPart({ name: 'StoneTop', geometry: topSlab, material: m.stone, position: [0, 0.99, 0] });

  const slat = new THREE.CylinderGeometry(0.018, 0.018, 0.84, 12);
  for (let x = -1.12; x <= 1.12; x += 0.14) {
    b.addPart({ name: `Flute_${x.toFixed(2)}`, geometry: slat, material: m.bronze, position: [x, 0.5, 0.395] });
  }

  const lampBase = new THREE.CylinderGeometry(0.08, 0.1, 0.03, 20);
  const lampStem = new THREE.CylinderGeometry(0.014, 0.016, 0.32, 14);
  const lampShade = new THREE.ConeGeometry(0.15, 0.13, 24);
  b.addPart({ name: 'LampBase', geometry: lampBase, material: m.bronze, position: [-0.88, 1.035, 0.05] });
  b.addPart({ name: 'LampStem', geometry: lampStem, material: m.bronze, position: [-0.88, 1.2, 0.05] });
  b.addPart({ name: 'LampShade', geometry: lampShade, material: m.frostedShade, position: [-0.88, 1.36, 0.05] });

  await b.save('reception.glb');
}

async function buildServingStation() {
  const b = new GLBBuilder('ServingStation');
  const m = commonMaterials(b);

  const base = ensureSmooth(new RoundedBoxGeometry(4.4, 0.9, 0.95, 4, 0.02));
  const kick = ensureSmooth(new RoundedBoxGeometry(4.44, 0.08, 0.99, 3, 0.01));
  const slab = ensureSmooth(new RoundedBoxGeometry(4.6, 0.06, 1.08, 5, 0.02));

  b.addPart({ name: 'StationBase', geometry: base, material: m.navyPanel, position: [0, 0.45, 0] });
  b.addPart({ name: 'StationKick', geometry: kick, material: m.bronze, position: [0, 0.04, 0] });
  b.addPart({ name: 'StationStone', geometry: slab, material: m.stone, position: [0, 0.93, 0] });

  const post = new THREE.CylinderGeometry(0.024, 0.024, 1.22, 16);
  const bar = new THREE.CylinderGeometry(0.02, 0.02, 4.1, 16);
  bar.rotateZ(Math.PI / 2);

  b.addPart({ name: 'GantryPostL', geometry: post, material: m.bronze, position: [-1.95, 1.54, 0] });
  b.addPart({ name: 'GantryPostR', geometry: post, material: m.bronze, position: [1.95, 1.54, 0] });
  b.addPart({ name: 'GantryBar', geometry: bar, material: m.bronze, position: [0, 2.13, 0] });

  const shadeGeo = new THREE.ConeGeometry(0.17, 0.18, 24);
  const bulbGeo = new THREE.SphereGeometry(0.055, 14, 12);
  const dishBase = new THREE.CylinderGeometry(0.23, 0.19, 0.075, 24);
  const dishDome = new THREE.SphereGeometry(0.22, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2);

  [-1.2, 0, 1.2].forEach((px, i) => {
    b.addPart({ name: `HeatShade_${i}`, geometry: shadeGeo, material: m.bronze, position: [px, 1.95, 0] });
    b.addPart({ name: `HeatBulb_${i}`, geometry: bulbGeo, material: m.frostedShade, position: [px, 1.87, 0] });
    b.addPart({ name: `ChafingBase_${i}`, geometry: dishBase, material: m.bronze, position: [px, 1.0, 0] });
    b.addPart({ name: `ChafingDome_${i}`, geometry: dishDome, material: m.bronze, position: [px, 1.035, 0] });
  });

  const plateStack = new THREE.CylinderGeometry(0.15, 0.14, 0.16, 24);
  b.addPart({ name: 'PlateStack', geometry: plateStack, material: m.porcelain, position: [1.85, 1.04, 0.1] });

  await b.save('serving-station.glb');
}

async function buildWineDisplay() {
  const b = new GLBBuilder('WineDisplay');
  const m = commonMaterials(b);

  const backPanel = ensureSmooth(new RoundedBoxGeometry(2.6, 2.75, 0.08, 2, 0.01));
  const sideFrame = ensureSmooth(new RoundedBoxGeometry(0.08, 2.75, 0.42, 2, 0.01));
  const shelf = ensureSmooth(new RoundedBoxGeometry(2.52, 0.04, 0.4, 2, 0.01));

  b.addPart({ name: 'BackPanel', geometry: backPanel, material: m.navyPanel, position: [0, 1.375, -0.17] });
  b.addPart({ name: 'SideL', geometry: sideFrame, material: m.navyPanel, position: [-1.26, 1.375, 0] });
  b.addPart({ name: 'SideR', geometry: sideFrame, material: m.navyPanel, position: [1.26, 1.375, 0] });

  const bottlePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.04, 0),
    new THREE.Vector2(0.04, 0.19),
    new THREE.Vector2(0.016, 0.25),
    new THREE.Vector2(0.015, 0.32),
  ];
  const bottleGeo = new THREE.LatheGeometry(bottlePts, 14);

  for (let row = 0; row < 4; row++) {
    const sy = 0.45 + row * 0.56;
    b.addPart({ name: `Shelf_${row}`, geometry: shelf, material: m.bronze, position: [0, sy, 0] });
    for (let col = -0.95; col <= 0.95; col += 0.27) {
      b.addPart({ name: `Bottle_${row}_${col.toFixed(1)}`, geometry: bottleGeo, material: m.wineBottle, position: [col, sy + 0.025, 0.02] });
    }
  }

  await b.save('wine-display.glb');
}

async function buildSconce() {
  const b = new GLBBuilder('Sconce');
  const m = commonMaterials(b);

  const backplate = ensureSmooth(new RoundedBoxGeometry(0.12, 0.3, 0.025, 2, 0.01));
  const shade = new THREE.CylinderGeometry(0.05, 0.038, 0.28, 18);
  const cap = new THREE.CylinderGeometry(0.055, 0.055, 0.025, 18);

  b.addPart({ name: 'Backplate', geometry: backplate, material: m.bronze, position: [0, 0, 0] });
  b.addPart({ name: 'AlabasterShade', geometry: shade, material: m.frostedShade, position: [0, 0.04, 0.07] });
  b.addPart({ name: 'BronzeCap', geometry: cap, material: m.bronze, position: [0, -0.1, 0.07] });

  await b.save('sconce.glb');
}

async function buildColumn() {
  const b = new GLBBuilder('Column');
  const m = commonMaterials(b);

  const core = new THREE.BoxGeometry(0.66, 4.65, 0.66);
  const plinth = new THREE.BoxGeometry(0.76, 0.2, 0.76);
  b.addPart({ name: 'Core', geometry: core, material: m.darkWalnut, position: [0, 2.325, 0] });
  b.addPart({ name: 'Plinth', geometry: plinth, material: m.bronze, position: [0, 0.1, 0] });

  const slat = new THREE.BoxGeometry(0.06, 4.4, 0.04);
  for (let offset = -0.26; offset <= 0.26; offset += 0.13) {
    b.addPart({ name: `SlatF_${offset.toFixed(2)}`, geometry: slat, material: m.walnut, position: [offset, 2.35, 0.34] });
    b.addPart({ name: `SlatB_${offset.toFixed(2)}`, geometry: slat, material: m.walnut, position: [offset, 2.35, -0.34] });
  }

  await b.save('column.glb');
}

async function buildCurtain() {
  const b = new GLBBuilder('ChampagneCurtain');
  const m = commonMaterials(b);

  for (let i = 0; i < 6; i++) {
    const t = i / 5 - 0.5;
    const pleat = new THREE.CylinderGeometry(0.06, 0.095, 4.35, 16);
    b.addPart({
      name: `Pleat_${i}`,
      geometry: pleat,
      material: m.linen,
      position: [t * 0.62, 2.2, Math.sin(i * 1.4) * 0.05],
      rotation: [0, 0, -t * 0.05],
    });
  }

  await b.save('curtain-champagne.glb');
}

async function main() {
  console.log('Generating high-realism hotel GLB models with welded smooth normals & normal maps...');
  await Promise.all([
    buildChair(),
    buildTable2(),
    buildTable4(),
    buildTable6(),
    buildPlant(),
    buildChandelier(),
    buildReception(),
    buildServingStation(),
    buildWineDisplay(),
    buildSconce(),
    buildColumn(),
    buildCurtain(),
  ]);
  console.log('All GLB models regenerated successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
