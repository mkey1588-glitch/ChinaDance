import * as THREE from 'three';
import type { Bip01Rig } from './retargetBip01';

const SKIRT_COLS = 52;
const SKIRT_RINGS = 11;
const STREAMER_SEGS = 14;

export interface DancerCostumeRig {
  /** World-space dynamic costume group (gauze skirt + waist sash + Verlet silk streamers). */
  worldGroup: THREE.Group;
  /** Head-attached classical chignon hair bun + celadon-jade hairpin group. */
  hairGroup: THREE.Group | null;
  update: (rig: Bip01Rig, dt: number, elapsedSec: number) => void;
  setTheme: (isDark: boolean) => void;
  dispose: () => void;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Generates procedural fine-combed ink-espresso hair strand color & bump textures
 * matching Rocketbox Female_Adult_03's enhanced scalp hair seamlessly.
 */
function createHairStrandTextures(): {
  colorMap: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') return { colorMap: null, bumpMap: null };
  const w = 256;
  const h = 256;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d');
  if (!cCtx || !bCtx) return { colorMap: null, bumpMap: null };

  const cImg = cCtx.createImageData(w, h);
  const bImg = bCtx.createImageData(w, h);
  const cd = cImg.data;
  const bd = bImg.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    // Soft anisotropic luster band mid-coil
    const sheenBand = Math.exp(-Math.pow((v - 0.45) / 0.26, 2)) * 14;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const strand =
        0.5 +
        0.26 * Math.sin(u * Math.PI * 56 + Math.sin(v * Math.PI * 6) * 0.9) +
        0.16 * Math.sin(u * Math.PI * 112 + v * 12.0) +
        0.08 * Math.sin(u * Math.PI * 196);
      const base = 22 + strand * 16 + sheenBand * (0.45 + 0.55 * strand);
      const idx = (y * w + x) * 4;
      cd[idx] = Math.min(255, Math.round(base * 1.05));
      cd[idx + 1] = Math.min(255, Math.round(base * 0.96));
      cd[idx + 2] = Math.min(255, Math.round(base * 0.94));
      cd[idx + 3] = 255;

      const bVal = Math.max(0, Math.min(255, Math.round(90 + strand * 140)));
      bd[idx] = bVal;
      bd[idx + 1] = bVal;
      bd[idx + 2] = bVal;
      bd[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const colorMap = new THREE.CanvasTexture(cCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(2, 1);
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1);
  bumpMap.needsUpdate = true;

  return { colorMap, bumpMap };
}

/**
 * Generates painterly Chinese water-ink & celadon silk chiffon color + alpha textures
 * for the dual-layer practice gauze skirt (月白 → 青瓷雾蓝 → 远山烟黛青渐染薄纱).
 */
function createGauzeSkirtTextures(isOuter: boolean): {
  colorMap: THREE.CanvasTexture | null;
  alphaMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') return { colorMap: null, alphaMap: null };
  const w = 512;
  const h = 256;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d');

  const aCanvas = document.createElement('canvas');
  aCanvas.width = w;
  aCanvas.height = h;
  const aCtx = aCanvas.getContext('2d');
  if (!cCtx || !aCtx) return { colorMap: null, alphaMap: null };

  const cImg = cCtx.createImageData(w, h);
  const aImg = aCtx.createImageData(w, h);
  const cd = cImg.data;
  const ad = aImg.data;

  for (let y = 0; y < h; y++) {
    // flipY=false -> y=0 is waist (v=0), y=h-1 is hem (v=1)
    const v = y / (h - 1);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const theta = u * Math.PI * 2;

      // Delicate hand-dyed water-ink mist modulation along circumference (水墨晕染)
      const mistWave =
        0.5 +
        0.28 * Math.sin(theta * 3 + v * 2.4) +
        0.15 * Math.cos(theta * 7 - v * 3.1) +
        0.07 * Math.sin(theta * 15 + v * 5.0);
      // Subtle silk organza woven vertical sheen & fine diagonal crease
      const weave = 0.96 + 0.04 * Math.sin(u * Math.PI * 160) * Math.cos(v * Math.PI * 48);

      let r: number;
      let g: number;
      let b: number;
      let alpha: number;

      if (isOuter) {
        // Outer translucent silk chiffon veil:
        // Soft luminous 月白 -> painterly 青瓷水墨蓝 -> 远山烟黛青 with wispy feathered scalloped hem!
        const tMid = smoothstep(0.06, 0.54, v);
        const tDeep = smoothstep(0.45, 0.94, v + (mistWave - 0.5) * 0.22);
        const hemAccent = smoothstep(0.84, 0.94, v) * (1 - smoothstep(0.94, 0.99, v));

        // Base 月白 #F0F5F4 -> 青瓷雾蓝 #9CC0CD -> 烟黛青 #446B80
        r = 240 * (1 - tMid) + 156 * tMid;
        g = 245 * (1 - tMid) + 192 * tMid;
        b = 244 * (1 - tMid) + 205 * tMid;

        r = r * (1 - tDeep) + 64 * tDeep;
        g = g * (1 - tDeep) + 104 * tDeep;
        b = b * (1 - tDeep) + 126 * tDeep;

        // Whisper-soft warm霞红 mist along trailing silk edge
        r = r * (1 - hemAccent * 0.26) + 196 * (hemAccent * 0.26);
        g = g * (1 - hemAccent * 0.2) + 108 * (hemAccent * 0.2);
        b = b * (1 - hemAccent * 0.18) + 120 * (hemAccent * 0.18);

        // Airy chiffon translucency: soft waist -> ethereal sheer mid-drape -> gossamer dissolved hem!
        const waistFade = smoothstep(0.0, 0.04, v);
        const foldGlow = 0.08 * Math.sin(theta * 9 + 0.4) * v;
        const midOpacity = 0.64 * (1 - v * 0.48) + 0.08 * mistWave + foldGlow;
        const endFeather = 1 - smoothstep(0.86, 1.0, v);
        alpha = waistFade * Math.max(0, Math.min(0.76, midOpacity)) * endFeather;
      } else {
        // Inner soft silk mist lining: luminous 月白 -> 浅烟青 fading softly mid-thigh (masks hip stretch cleanly!)
        const tGrad = smoothstep(0.06, 0.92, v + (mistWave - 0.5) * 0.12);
        r = 242 * (1 - tGrad) + 140 * tGrad;
        g = 246 * (1 - tGrad) + 174 * tGrad;
        b = 245 * (1 - tGrad) + 188 * tGrad;

        const waistFade = smoothstep(0.0, 0.03, v);
        const endFeather = 1 - smoothstep(0.74, 1.0, v);
        alpha = waistFade * (0.76 - 0.36 * v) * endFeather;
      }

      const idx = (y * w + x) * 4;
      cd[idx] = Math.max(0, Math.min(255, Math.round(r * weave)));
      cd[idx + 1] = Math.max(0, Math.min(255, Math.round(g * weave)));
      cd[idx + 2] = Math.max(0, Math.min(255, Math.round(b * weave)));
      cd[idx + 3] = 255;

      const aByte = Math.max(0, Math.min(255, Math.round(alpha * 255)));
      ad[idx] = aByte;
      ad[idx + 1] = aByte;
      ad[idx + 2] = aByte;
      ad[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  aCtx.putImageData(aImg, 0, 0);

  const colorMap = new THREE.CanvasTexture(cCanvas);
  colorMap.flipY = false;
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;
  colorMap.anisotropy = 4;
  colorMap.needsUpdate = true;

  const alphaMap = new THREE.CanvasTexture(aCanvas);
  alphaMap.flipY = false;
  alphaMap.colorSpace = THREE.NoColorSpace;
  alphaMap.wrapS = THREE.RepeatWrapping;
  alphaMap.wrapT = THREE.ClampToEdgeWrapping;
  alphaMap.anisotropy = 4;
  alphaMap.needsUpdate = true;

  return { colorMap, alphaMap };
}

/**
 * Generates an Imperial Vermilion brocade silk waist sash texture with fine warm antique-gold
 * top/bottom woven trim (宫墙绛朱红织金高腰束带).
 */
function createWaistSashTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    const isOuterTrim = v < 0.13 || v > 0.87;
    const isInnerLine = (v >= 0.16 && v <= 0.21) || (v >= 0.79 && v <= 0.84);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const silkWeave = 0.94 + 0.06 * Math.sin(u * Math.PI * 96 + v * 10);
      const cloudPattern = 0.94 + 0.06 * Math.sin(u * Math.PI * 16) * Math.sin(v * Math.PI * 3);
      let r: number;
      let g: number;
      let b: number;
      if (isOuterTrim) {
        // Warm champagne antique-gold woven border
        r = 214 * silkWeave;
        g = 172 * silkWeave;
        b = 112 * silkWeave;
      } else if (isInnerLine) {
        // Deep wine-crimson recessed piping
        r = 118 * silkWeave;
        g = 18 * silkWeave;
        b = 34 * silkWeave;
      } else {
        // Luminous 宫墙绛朱红 silk center with subtle brocade cloud sheen
        r = 172 * silkWeave * cloudPattern;
        g = 28 * silkWeave * cloudPattern;
        b = 46 * silkWeave * cloudPattern;
      }
      const idx = (y * w + x) * 4;
      d[idx] = Math.max(0, Math.min(255, Math.round(r)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a high-detail sculpted Classical Chinese Dancer High-Mid Chignon Hair Bun
 * with intertwined braided coil, subtle silk hair-tie, and celadon-jade hairpin + pearl finial,
 * attached directly to Bip01_Head using exact bind-pose world-to-head transform.
 */
function buildClassicalHairBun(
  headBone: THREE.Bone,
  headBindWorldMatInv: THREE.Matrix4,
  isDark: boolean,
  ownedDisposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const hairGroup = new THREE.Group();
  hairGroup.name = 'ClassicalDancerChignon';

  // Decompose exact bind-pose world -> Bip01_Head local transform (handles cm scale & bone axes accurately!)
  headBindWorldMatInv.decompose(hairGroup.position, hairGroup.quaternion, hairGroup.scale);

  const { colorMap: hairColor, bumpMap: hairBump } = createHairStrandTextures();
  if (hairColor) ownedDisposables.push(hairColor);
  if (hairBump) ownedDisposables.push(hairBump);

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(isDark ? '#F0EAE4' : '#E5DFDA'),
    ...(hairColor ? { map: hairColor } : {}),
    ...(hairBump ? { bumpMap: hairBump, bumpScale: 0.0028 } : {}),
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.32,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#4B3A33'),
    envMapIntensity: isDark ? 0.45 : 0.35,
  });
  ownedDisposables.push(hairMat);

  // All sub-parts positioned directly in bind-pose world meters (head crown y=1.731, back z=-0.158)
  // Classic Beijing Dance Academy high-mid classical chignon: gracefully crowns the front silhouette
  // while showing a sculpted back-crown chignon & slender swan neck in side/back views!
  const chignonPivot = new THREE.Group();
  chignonPivot.position.set(0, 1.724, -0.126);
  chignonPivot.rotation.set(-0.34, 0, 0);
  hairGroup.add(chignonPivot);

  // 1. Sleek pulled-back crown hair base seamlessly blending into back cranium
  const baseGeom = new THREE.SphereGeometry(0.058, 28, 20);
  baseGeom.scale(1.12, 0.92, 0.78);
  ownedDisposables.push(baseGeom);
  const baseMesh = new THREE.Mesh(baseGeom, hairMat);
  baseMesh.position.set(0, -0.024, 0.022);
  baseMesh.castShadow = true;
  chignonPivot.add(baseMesh);

  // 2. Sculpted grooved main chignon bun core (softly fluted coiled silhouette)
  const bunGeom = new THREE.SphereGeometry(0.052, 36, 26);
  const bPos = bunGeom.getAttribute('position');
  for (let i = 0; i < bPos.count; i++) {
    let x = bPos.getX(i);
    let y = bPos.getY(i);
    let z = bPos.getZ(i);
    const ang = Math.atan2(y, x);
    const rad = Math.hypot(x, y);
    const coilRipple = 1 + 0.045 * Math.sin(ang * 5 + z * 45) + 0.025 * Math.cos(ang * 10 - z * 30);
    x *= 1.15 * coilRipple;
    y *= 0.98 * coilRipple;
    z *= 0.8 + 0.06 * Math.cos(rad * 28);
    bPos.setXYZ(i, x, y, z);
  }
  bunGeom.computeVertexNormals();
  ownedDisposables.push(bunGeom);
  const bunMesh = new THREE.Mesh(bunGeom, hairMat);
  bunMesh.position.set(0, 0.014, -0.012);
  bunMesh.castShadow = true;
  chignonPivot.add(bunMesh);

  // 3. Intertwined braided hair coil encircling the chignon base (古典绕盘发辫)
  const braidGeom = new THREE.TorusGeometry(0.047, 0.014, 16, 48);
  const brPos = braidGeom.getAttribute('position');
  const brUv = braidGeom.getAttribute('uv');
  for (let i = 0; i < brPos.count; i++) {
    const u = brUv.getX(i) * Math.PI * 2;
    const v = brUv.getY(i) * Math.PI * 2;
    const twist = 1 + 0.13 * Math.sin(u * 10 + v * 2);
    const cx = Math.cos(u) * 0.047;
    const cy = Math.sin(u) * 0.047;
    const dx = brPos.getX(i) - cx;
    const dy = brPos.getY(i) - cy;
    const dz = brPos.getZ(i);
    brPos.setXYZ(i, (cx + dx * twist) * 1.1, (cy + dy * twist) * 0.95, dz * twist * 0.92);
  }
  braidGeom.computeVertexNormals();
  ownedDisposables.push(braidGeom);
  const braidMesh = new THREE.Mesh(braidGeom, hairMat);
  braidMesh.position.set(0, 0.01, -0.001);
  braidMesh.castShadow = true;
  chignonPivot.add(braidMesh);

  // 4. Delicate pale celadon-ivory silk hair-tie circling bun root
  const tieMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D9E5E3'),
    roughness: 0.42,
    sheen: 0.45,
    sheenColor: new THREE.Color('#FFFFFF'),
  });
  const tieGeom = new THREE.TorusGeometry(0.052, 0.0042, 12, 36);
  tieGeom.scale(1.1, 0.95, 0.9);
  ownedDisposables.push(tieMat, tieGeom);
  const tieMesh = new THREE.Mesh(tieGeom, tieMat);
  tieMesh.position.set(0, 0.002, 0.009);
  chignonPivot.add(tieMesh);

  // 5. Museum-grade Celadon-Jade Hairpin (羊脂青白玉发簪) + Champagne Gold Collar + Pearl Finial
  const pinGroup = new THREE.Group();
  pinGroup.position.set(0, 0.016, -0.012);
  pinGroup.rotation.set(0.06, 0.12, -1.14); // elegant oblique diagonal piercing chignon (pearl subtly crowning upper-left!)
  chignonPivot.add(pinGroup);

  const jadeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#CFE4DB'),
    roughness: 0.16,
    metalness: 0.0,
    clearcoat: 0.78,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.65,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#DDBB7A'),
    roughness: 0.24,
    metalness: 0.82,
    envMapIntensity: 0.9,
  });
  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFF9F0'),
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    sheen: 0.35,
    sheenColor: new THREE.Color('#FFEFE0'),
  });
  const rubyBeadMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#B82438'),
    roughness: 0.18,
    clearcoat: 0.8,
  });

  const shaftGeom = new THREE.CylinderGeometry(0.0023, 0.0011, 0.158, 12);
  const collarGeom = new THREE.TorusGeometry(0.0042, 0.0014, 10, 18);
  const pearlGeom = new THREE.SphereGeometry(0.0068, 18, 14);
  const miniBeadGeom = new THREE.SphereGeometry(0.0033, 12, 10);
  ownedDisposables.push(
    jadeMat,
    goldMat,
    pearlMat,
    rubyBeadMat,
    shaftGeom,
    collarGeom,
    pearlGeom,
    miniBeadGeom,
  );

  const shaftMesh = new THREE.Mesh(shaftGeom, jadeMat);
  pinGroup.add(shaftMesh);

  const collarMesh = new THREE.Mesh(collarGeom, goldMat);
  collarMesh.rotation.x = Math.PI / 2;
  collarMesh.position.y = 0.074;
  pinGroup.add(collarMesh);

  const pearlMesh = new THREE.Mesh(pearlGeom, pearlMat);
  pearlMesh.position.y = 0.083;
  pinGroup.add(pearlMesh);

  const accentBead = new THREE.Mesh(miniBeadGeom, rubyBeadMat);
  accentBead.position.set(0.004, 0.075, 0.003);
  pinGroup.add(accentBead);

  headBone.add(hairGroup);
  return hairGroup;
}

interface SkirtLayerSpec {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshPhysicalMaterial;
  baseLenFront: number;
  baseLenSide: number;
  baseLenBack: number;
  flareMax: number;
  pleatCount: number;
  pleatAmp: number;
  waistRadiusPad: number;
  /** Working ring coordinates (SKIRT_COLS * (SKIRT_RINGS + 1) * 3) */
  workCoords: Float32Array;
  smoothCoords: Float32Array;
}

function createSkirtLayer(
  spec: {
    name: string;
    isOuter: boolean;
    baseLenFront: number;
    baseLenSide: number;
    baseLenBack: number;
    flareMax: number;
    pleatCount: number;
    pleatAmp: number;
    waistRadiusPad: number;
    renderOrder: number;
    isDark: boolean;
  },
  ownedDisposables: Array<{ dispose: () => void }>,
): SkirtLayerSpec {
  const cols = SKIRT_COLS;
  const rings = SKIRT_RINGS;
  const vertCount = (cols + 1) * (rings + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const v = r / rings;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const vi = r * (cols + 1) + c;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = v;
      if (r < rings && c < cols) {
        const a = vi;
        const b = vi + 1;
        const d = vi + (cols + 1);
        const e = d + 1;
        indices.push(a, d, b, b, d, e);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  const { colorMap, alphaMap } = createGauzeSkirtTextures(spec.isOuter);
  if (colorMap) ownedDisposables.push(colorMap);
  if (alphaMap) ownedDisposables.push(alphaMap);

  const material = new THREE.MeshPhysicalMaterial({
    name: spec.name,
    ...(colorMap ? { map: colorMap } : {}),
    ...(alphaMap ? { alphaMap } : {}),
    color: new THREE.Color(spec.isDark ? '#F6FAFC' : '#FFFFFF'),
    transparent: true,
    opacity: spec.isOuter ? (spec.isDark ? 0.86 : 0.92) : spec.isDark ? 0.84 : 0.88,
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.55,
    sheenRoughness: 0.44,
    sheenColor: new THREE.Color(spec.isDark ? '#EBF5FA' : '#F4F9FB'),
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: spec.isDark ? 0.46 : 0.36,
  });

  ownedDisposables.push(geometry, material);

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = spec.name;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = spec.renderOrder;

  return {
    mesh,
    geometry,
    material,
    baseLenFront: spec.baseLenFront,
    baseLenSide: spec.baseLenSide,
    baseLenBack: spec.baseLenBack,
    flareMax: spec.flareMax,
    pleatCount: spec.pleatCount,
    pleatAmp: spec.pleatAmp,
    waistRadiusPad: spec.waistRadiusPad,
    workCoords: new Float32Array(cols * (rings + 1) * 3),
    smoothCoords: new Float32Array(cols * (rings + 1) * 3),
  };
}

interface StreamerSpec {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshPhysicalMaterial;
  points: THREE.Vector3[];
  prevPoints: THREE.Vector3[];
  restLen: number;
  halfWidth: number;
  anchorOffsetLocal: THREE.Vector3;
}

function createWaistStreamer(
  name: string,
  totalLen: number,
  halfWidth: number,
  anchorOffsetLocal: THREE.Vector3,
  sashTex: THREE.CanvasTexture | null,
  ownedDisposables: Array<{ dispose: () => void }>,
): StreamerSpec {
  const geom = new THREE.BufferGeometry();
  const vCount = STREAMER_SEGS * 2;
  const pos = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);
  const idx: number[] = [];

  for (let i = 0; i < STREAMER_SEGS; i++) {
    const frac = i / (STREAMER_SEGS - 1);
    uvs[i * 4] = 0;
    uvs[i * 4 + 1] = frac;
    uvs[i * 4 + 2] = 1;
    uvs[i * 4 + 3] = frac;
    if (i < STREAMER_SEGS - 1) {
      const a = i * 2;
      const b = a + 1;
      const d = a + 2;
      const e = a + 3;
      idx.push(a, b, d, b, e, d);
    }
  }
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(idx);

  const mat = new THREE.MeshPhysicalMaterial({
    name,
    ...(sashTex ? { map: sashTex } : {}),
    color: new THREE.Color('#D6344C'),
    roughness: 0.42,
    sheen: 0.5,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#FFD9DE'),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthWrite: true,
  });
  ownedDisposables.push(geom, mat);

  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;

  return {
    mesh,
    geometry: geom,
    material: mat,
    points: Array.from({ length: STREAMER_SEGS }, () => new THREE.Vector3(0, 1.0, 0)),
    prevPoints: Array.from({ length: STREAMER_SEGS }, () => new THREE.Vector3(0, 1.0, 0)),
    restLen: totalLen / (STREAMER_SEGS - 1),
    halfWidth,
    anchorOffsetLocal,
  };
}

// Reusable scratch vectors & quaternions for zero-allocation per-frame cloth + collision updates
const _pSpine = new THREE.Vector3();
const _pSpine1 = new THREE.Vector3();
const _pPelvis = new THREE.Vector3();
const _pWaist = new THREE.Vector3();
const _pLThigh = new THREE.Vector3();
const _pRThigh = new THREE.Vector3();
const _pLCalf = new THREE.Vector3();
const _pRCalf = new THREE.Vector3();
const _pLFoot = new THREE.Vector3();
const _pRFoot = new THREE.Vector3();
const _qPelvisW = new THREE.Quaternion();
const _qSpine1W = new THREE.Quaternion();
const _qPelvisCanon = new THREE.Quaternion();
const _qSpine1Canon = new THREE.Quaternion();
const _qWaist = new THREE.Quaternion();
const _qTmp = new THREE.Quaternion();
const _vFwd = new THREE.Vector3();
const _vLocal = new THREE.Vector3();
const _vWorldDir = new THREE.Vector3();
const _vVert = new THREE.Vector3();
const _vPush = new THREE.Vector3();
const _vAnchor = new THREE.Vector3();
const _vTan = new THREE.Vector3();
const _vSide = new THREE.Vector3();
const _vCamSide = new THREE.Vector3(1, 0, 0);
const _vUp = new THREE.Vector3(0, 1, 0);

/**
 * Pushes point `p` cleanly outside a tapered bone capsule [a -> b] with radius [rA -> rB].
 */
function pushOutTaperedCapsule(
  p: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3,
  rA: number,
  rB: number,
): void {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abz = b.z - a.z;
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq < 1e-6) return;
  const apx = p.x - a.x;
  const apy = p.y - a.y;
  const apz = p.z - a.z;
  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / lenSq));
  const cx = a.x + abx * t;
  const cy = a.y + aby * t;
  const cz = a.z + abz * t;
  const dx = p.x - cx;
  const dy = p.y - cy;
  const dz = p.z - cz;
  const distSq = dx * dx + dy * dy + dz * dz;
  const r = rA + (rB - rA) * t;
  if (distSq < r * r) {
    const dist = Math.sqrt(distSq);
    if (dist > 1e-5) {
      const push = (r - dist) / dist;
      p.x += dx * push;
      p.y += dy * push;
      p.z += dz * push;
    } else {
      p.z += r;
    }
  }
}

/**
 * Creates the full 3D Classical Chinese Dance Couture Costume Rig attached to a calibrated Bip01Rig:
 * 1. Sculpted Classical Chinese Dancer High-Mid Chignon Hair Bun + Braided Coil + Celadon-Jade Hairpin (on Bip01_Head)
 * 2. Sculpted High-Waist Imperial Vermilion Brocade Silk Sash + Small Side Knot + 2 Live Verlet Silk Streamers
 * 3. Real-Time Hybrid Cloth Dual-Layer Translucent Practice Gauze Skirt (飘逸水墨渐染薄纱练功裙)
 *    with smooth inertial sway, spin flare, and explicit thigh/calf capsule collision push-out.
 *
 * IMPORTANT: Call right after `calibrateBip01Rig` while the scene is still in neutral bind pose
 * (or pass the bind-pose `headBindWorldMatInv`) so head bun coordinates map with sub-mm accuracy!
 */
export function createDancerCostumeRig(rig: Bip01Rig, isDark: boolean): DancerCostumeRig {
  const ownedDisposables: Array<{ dispose: () => void }> = [];
  const worldGroup = new THREE.Group();
  worldGroup.name = 'ClassicalDancerCostumeWorld';

  // 1. Classical Chignon Hair Bun & Jade Hairpin on Bip01_Head
  let hairGroup: THREE.Group | null = null;
  if (rig.headBone) {
    hairGroup = buildClassicalHairBun(
      rig.headBone,
      rig.headBindWorldMatrixInv,
      isDark,
      ownedDisposables,
    );
  }

  // 2. Sculpted High-Waist Imperial Vermilion Silk Sash Belt (follows live waist every frame)
  const sashGroup = new THREE.Group();
  sashGroup.name = 'ClassicalWaistSash';
  worldGroup.add(sashGroup);

  const sashTex = createWaistSashTexture();
  if (sashTex) ownedDisposables.push(sashTex);

  const sashMat = new THREE.MeshPhysicalMaterial({
    name: 'ClassicalWaistSashMat',
    ...(sashTex ? { map: sashTex } : {}),
    color: new THREE.Color('#F6E8E8'),
    roughness: 0.4,
    metalness: 0.04,
    sheen: 0.55,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color('#FFE0D4'),
    envMapIntensity: isDark ? 0.5 : 0.38,
  });
  ownedDisposables.push(sashMat);

  // Build smooth contoured elliptical waist sash band (snug waist pinch, slight lower hip flare)
  const sashCols = 44;
  const sashRows = 4;
  const sashPos = new Float32Array((sashCols + 1) * (sashRows + 1) * 3);
  const sashUv = new Float32Array((sashCols + 1) * (sashRows + 1) * 2);
  const sashIdx: number[] = [];
  const sashH = 0.056;
  for (let r = 0; r <= sashRows; r++) {
    const v = r / sashRows; // 0 = top, 1 = bottom
    const y = (0.5 - v) * sashH;
    const contour = 1 + 0.062 * (v - 0.35) + 0.018 * Math.sin(v * Math.PI);
    for (let c = 0; c <= sashCols; c++) {
      const u = c / sashCols;
      const th = u * Math.PI * 2;
      const sx = Math.sin(th);
      const cz = Math.cos(th);
      // Match Rocketbox natural waist cross-section accurately (wider X, slightly fuller back Z)
      const rx = 0.136 * contour;
      const rz = (cz >= 0 ? 0.098 : 0.119) * contour;
      const vi = r * (sashCols + 1) + c;
      sashPos[vi * 3] = sx * rx;
      sashPos[vi * 3 + 1] = y;
      sashPos[vi * 3 + 2] = cz * rz;
      sashUv[vi * 2] = u * 2;
      sashUv[vi * 2 + 1] = v;
      if (r < sashRows && c < sashCols) {
        const a = vi;
        const b = vi + 1;
        const d = vi + (sashCols + 1);
        const e = d + 1;
        sashIdx.push(a, d, b, b, d, e);
      }
    }
  }
  const sashGeom = new THREE.BufferGeometry();
  sashGeom.setAttribute('position', new THREE.BufferAttribute(sashPos, 3));
  sashGeom.setAttribute('uv', new THREE.BufferAttribute(sashUv, 2));
  sashGeom.setIndex(sashIdx);
  sashGeom.computeVertexNormals();
  ownedDisposables.push(sashGeom);
  const sashMesh = new THREE.Mesh(sashGeom, sashMat);
  sashMesh.castShadow = true;
  sashMesh.receiveShadow = true;
  sashGroup.add(sashMesh);

  // Neat sculpted flat silk knot accent at front-left waist (angle ~ 36 deg from +Z)
  const knotGeom = new THREE.SphereGeometry(0.018, 16, 12);
  knotGeom.scale(1.3, 0.92, 0.62);
  ownedDisposables.push(knotGeom);
  const knotMesh = new THREE.Mesh(knotGeom, sashMat);
  knotMesh.position.set(0.082, -0.002, 0.085);
  knotMesh.rotation.y = 0.62;
  sashGroup.add(knotMesh);

  // 3. Dual-Layer Translucent Flowing Practice Gauze Skirt (softly draped undulating vertical chiffon folds!)
  // Smaller static flare (NO lampshade cone!) + richer organic vertical pleats & wavy lotus-petal hem!
  const innerSkirt = createSkirtLayer(
    {
      name: 'ClassicalGauzeSkirtInner',
      isOuter: false,
      baseLenFront: 0.36,
      baseLenSide: 0.43,
      baseLenBack: 0.48,
      flareMax: 0.105,
      pleatCount: 10,
      pleatAmp: 0.016,
      waistRadiusPad: 0.002,
      renderOrder: 1,
      isDark,
    },
    ownedDisposables,
  );
  const outerSkirt = createSkirtLayer(
    {
      name: 'ClassicalGauzeSkirtOuter',
      isOuter: true,
      baseLenFront: 0.46,
      baseLenSide: 0.57,
      baseLenBack: 0.67,
      flareMax: 0.158,
      pleatCount: 11,
      pleatAmp: 0.028,
      waistRadiusPad: 0.007,
      renderOrder: 2,
      isDark,
    },
    ownedDisposables,
  );
  worldGroup.add(innerSkirt.mesh);
  worldGroup.add(outerSkirt.mesh);

  // 4. Two Graceful Ribbon-Wide Verlet-Simulated Trailing Vermilion Silk Waist Streamers
  const streamerA = createWaistStreamer(
    'WaistStreamerA',
    0.48,
    0.021,
    new THREE.Vector3(0.082, -0.014, 0.088),
    sashTex,
    ownedDisposables,
  );
  const streamerB = createWaistStreamer(
    'WaistStreamerB',
    0.58,
    0.017,
    new THREE.Vector3(0.098, -0.016, 0.078),
    sashTex,
    ownedDisposables,
  );
  worldGroup.add(streamerA.mesh);
  worldGroup.add(streamerB.mesh);

  // Precomputed bind-world quaternion inverses for pelvis & spine1 so waist canon frame stays exact
  const qPelvisBindInv = (rig.bindWorldQuats.Bip01_Pelvis ?? new THREE.Quaternion()).clone().invert();
  const qSpine1BindInv = (rig.bindWorldQuats.Bip01_Spine1 ?? new THREE.Quaternion()).clone().invert();

  // Dynamic cloth physics state
  let initialized = false;
  const prevWaistPos = new THREE.Vector3();
  let prevWaistYaw = 0;
  const swayVec = new THREE.Vector3();
  let spinFlare = 0;

  const updateSkirtLayer = (
    layer: SkirtLayerSpec,
    waistPos: THREE.Vector3,
    waistQuat: THREE.Quaternion,
    scale: number,
    elapsedSec: number,
    hasLegs: boolean,
  ) => {
    const cols = SKIRT_COLS;
    const rings = SKIRT_RINGS;
    const work = layer.workCoords;
    const smooth = layer.smoothCoords;

    // 1. Evaluate desired draped skirt surface with natural pleats, inertial lag, spin flare & soft breeze
    for (let r = 0; r <= rings; r++) {
      const frac = r / rings;
      const flareEase = Math.pow(frac, 1.16);
      const pleatEase = Math.pow(frac, 1.28);
      const gravBlend = smoothstep(0.06, 0.68, frac);
      const swayEase = Math.pow(frac, 1.48);

      for (let c = 0; c < cols; c++) {
        const theta = (c / cols) * Math.PI * 2;
        const sx = Math.sin(theta);
        const cz = Math.cos(theta); // +1 = front (+Z), -1 = back (-Z)

        // Classical Chinese dance asymmetrical wrap-petal hem with organic soft scallop wave (never a rigid ruler line!)
        const frontSlit = Math.pow(Math.max(0, Math.cos(theta - 0.36)), 2.0);
        const backSweep = Math.pow(Math.max(0, -cz), 1.45);
        const petalWave =
          (0.028 * Math.sin(theta * 5 + 0.6) + 0.014 * Math.cos(theta * 9 - 0.3)) *
          Math.pow(frac, 1.4);
        const lenSide = layer.baseLenSide;
        const localLen =
          (lenSide +
            (layer.baseLenBack - lenSide) * backSweep -
            (lenSide - layer.baseLenFront) * frontSlit +
            petalWave) *
          scale;

        // Waist elliptical contour (sits flush right under the silk waist sash)
        const rxWaist = (0.132 + layer.waistRadiusPad) * scale;
        const rzWaist = ((cz >= 0 ? 0.095 : 0.117) + layer.waistRadiusPad) * scale;

        // Soft flowing organza vertical drape folds + gentle living breeze ripple
        const breeze =
          Math.sin(elapsedSec * 2.15 - theta * 2.0 - frac * 3.4) * 0.011 * pleatEase +
          Math.cos(elapsedSec * 1.45 + theta * 3.0 - frac * 2.2) * 0.006 * pleatEase;
        const pleat =
          (Math.sin(theta * layer.pleatCount + 0.4) * layer.pleatAmp +
            Math.sin(theta * (layer.pleatCount + 4) - 0.9) * layer.pleatAmp * 0.45) *
          pleatEase *
          scale;

        // S-curve tulip silhouette: gently hugs hips near top, then softens vertically downward (NO rigid cone!)
        const softBell = Math.sin(frac * Math.PI * 0.62) * 0.85 + frac * 0.15;
        const radFlare = (layer.flareMax + spinFlare) * softBell * scale + pleat + breeze * scale;
        const rx = rxWaist + radFlare;
        const rz = rzWaist + radFlare;

        // Waist-frame position
        const drop = frac * localLen;
        _vLocal.set(sx * rx, -0.016 * scale - drop, cz * rz);
        _vWorldDir.copy(_vLocal).applyQuaternion(waistQuat);

        // Gravity-draped world position (blend waist ring smoothly toward world-vertical gravity drape)
        const wxWaist = waistPos.x + _vWorldDir.x;
        const wyWaist = waistPos.y + _vWorldDir.y;
        const wzWaist = waistPos.z + _vWorldDir.z;

        // Rotate horizontal offset only by waist yaw for gravity drape so bending forward lets skirt hang organically
        _vLocal.set(sx * rx, 0, cz * rz).applyQuaternion(waistQuat);
        const gx = waistPos.x + _vLocal.x;
        const gy = waistPos.y - 0.016 * scale - drop;
        const gz = waistPos.z + _vLocal.z;

        _vVert.set(
          wxWaist + (gx - wxWaist) * gravBlend + swayVec.x * swayEase,
          wyWaist + (gy - wyWaist) * gravBlend + swayVec.y * swayEase * 0.35,
          wzWaist + (gz - wzWaist) * gravBlend + swayVec.z * swayEase,
        );

        // Push outside pelvis + thighs + knees + calves so skirt drapes cleanly OVER knees even in deep jx-dun plié!
        if (r >= 1 && hasLegs) {
          const pad = (layer.waistRadiusPad + 0.016) * scale;
          const preX = _vVert.x;
          const preZ = _vVert.z;
          // Hip/pelvis core capsule
          pushOutTaperedCapsule(
            _vVert,
            _pSpine,
            _pPelvis,
            0.128 * scale + pad,
            0.152 * scale + pad,
          );
          // Left & right thigh capsules (generous knee clearance prevents side knee pokethrough in jx-dun!)
          pushOutTaperedCapsule(
            _vVert,
            _pLThigh,
            _pLCalf,
            0.106 * scale + pad,
            0.088 * scale + pad,
          );
          pushOutTaperedCapsule(
            _vVert,
            _pRThigh,
            _pRCalf,
            0.106 * scale + pad,
            0.088 * scale + pad,
          );
          // Left & right calf capsules
          pushOutTaperedCapsule(
            _vVert,
            _pLCalf,
            _pLFoot,
            0.08 * scale + pad,
            0.054 * scale + pad,
          );
          pushOutTaperedCapsule(
            _vVert,
            _pRCalf,
            _pRFoot,
            0.08 * scale + pad,
            0.054 * scale + pad,
          );
          // Natural fabric-length conservation: when wide knees push chiffon outward, hem lifts softly up over knees!
          const radialPush = Math.hypot(_vVert.x - preX, _vVert.z - preZ);
          if (radialPush > 0.005) {
            _vVert.y += Math.min(0.11 * scale, radialPush * 0.42);
          }
        }

        // Prevent floor penetration during deep squats / floor work
        if (_vVert.y < 0.028) {
          _vVert.y = 0.028;
        }

        const wi = (r * cols + c) * 3;
        work[wi] = _vVert.x;
        work[wi + 1] = _vVert.y;
        work[wi + 2] = _vVert.z;
      }
    }

    // 2. Two-pass tangential smoothing along rings so leg-collision push-out drapes like fluid silk chiffon
    for (let pass = 0; pass < 2; pass++) {
      for (let r = 1; r <= rings; r++) {
        const rowOff = r * cols;
        for (let c = 0; c < cols; c++) {
          const cPrev = (c - 1 + cols) % cols;
          const cNext = (c + 1) % cols;
          const i0 = (rowOff + cPrev) * 3;
          const i1 = (rowOff + c) * 3;
          const i2 = (rowOff + cNext) * 3;

          const sx = work[i0] * 0.22 + work[i1] * 0.56 + work[i2] * 0.22;
          const sy = work[i0 + 1] * 0.22 + work[i1 + 1] * 0.56 + work[i2 + 1] * 0.22;
          const sz = work[i0 + 2] * 0.22 + work[i1 + 2] * 0.56 + work[i2 + 2] * 0.22;

          _vPush.set(sx, sy, sz);
          if (hasLegs && pass === 1) {
            const pad = (layer.waistRadiusPad + 0.012) * scale;
            pushOutTaperedCapsule(_vPush, _pLThigh, _pLCalf, 0.104 * scale + pad, 0.084 * scale + pad);
            pushOutTaperedCapsule(_vPush, _pRThigh, _pRCalf, 0.104 * scale + pad, 0.084 * scale + pad);
            pushOutTaperedCapsule(_vPush, _pLCalf, _pLFoot, 0.078 * scale + pad, 0.052 * scale + pad);
            pushOutTaperedCapsule(_vPush, _pRCalf, _pRFoot, 0.078 * scale + pad, 0.052 * scale + pad);
          }
          if (_vPush.y < 0.028) _vPush.y = 0.028;

          smooth[i1] = _vPush.x;
          smooth[i1 + 1] = _vPush.y;
          smooth[i1 + 2] = _vPush.z;
        }
      }
      // Copy smoothed rows 1..rings back into work
      work.set(smooth.subarray(cols * 3), cols * 3);
    }

    // 3. Copy into BufferGeometry (wrapping seam column c=cols cleanly onto c=0)
    const posAttr = layer.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let r = 0; r <= rings; r++) {
      for (let c = 0; c <= cols; c++) {
        const srcC = c === cols ? 0 : c;
        const si = (r * cols + srcC) * 3;
        const di = (r * (cols + 1) + c) * 3;
        arr[di] = work[si];
        arr[di + 1] = work[si + 1];
        arr[di + 2] = work[si + 2];
      }
    }
    posAttr.needsUpdate = true;
    layer.geometry.computeVertexNormals();
    layer.geometry.computeBoundingSphere();
  };

  const updateStreamer = (
    st: StreamerSpec,
    waistPos: THREE.Vector3,
    waistQuat: THREE.Quaternion,
    scale: number,
    dt: number,
    elapsedSec: number,
    phaseOffset: number,
    hasLegs: boolean,
    snap: boolean,
  ) => {
    _vAnchor.copy(st.anchorOffsetLocal).multiplyScalar(scale).applyQuaternion(waistQuat).add(waistPos);
    const pts = st.points;
    const prev = st.prevPoints;
    const rest = st.restLen * scale;

    if (snap || _vAnchor.distanceToSquared(pts[0]) > 0.14) {
      for (let i = 0; i < STREAMER_SEGS; i++) {
        const y = Math.max(0.03, _vAnchor.y - i * rest * 0.96);
        const outX = _vAnchor.x + i * rest * 0.14;
        const outZ = _vAnchor.z + i * rest * 0.22;
        pts[i].set(outX, y, outZ);
        prev[i].set(outX, y, outZ);
      }
    } else {
      const safeDt = Math.min(Math.max(dt, 1 / 240), 0.04);
      const dtSq = safeDt * safeDt;
      const damp = Math.pow(0.87, safeDt * 60);
      pts[0].copy(_vAnchor);
      prev[0].copy(_vAnchor);

      for (let i = 1; i < STREAMER_SEGS; i++) {
        const frac = i / (STREAMER_SEGS - 1);
        const cur = pts[i];
        const prv = prev[i];
        const vx = (cur.x - prv.x) * damp;
        const vy = (cur.y - prv.y) * damp;
        const vz = (cur.z - prv.z) * damp;
        prv.copy(cur);

        const breezeX = Math.sin(elapsedSec * 2.4 + phaseOffset - i * 0.42) * 0.36 * frac;
        const breezeZ = Math.cos(elapsedSec * 1.9 + phaseOffset - i * 0.35) * 0.28 * frac + 0.16 * frac;
        cur.x += vx + breezeX * dtSq;
        cur.y += vy - 2.6 * dtSq;
        cur.z += vz + breezeZ * dtSq;
      }

      for (let iter = 0; iter < 3; iter++) {
        pts[0].copy(_vAnchor);
        for (let i = 1; i < STREAMER_SEGS; i++) {
          const a = pts[i - 1];
          const b = pts[i];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dz = b.z - a.z;
          const d = Math.hypot(dx, dy, dz);
          if (d > 1e-5) {
            const s = rest / d;
            b.set(a.x + dx * s, a.y + dy * s, a.z + dz * s);
          } else {
            b.set(a.x, a.y - rest, a.z + 0.004);
          }
          if (hasLegs) {
            const pad = 0.026 * scale;
            pushOutTaperedCapsule(b, _pLThigh, _pLCalf, 0.112 * scale + pad, 0.08 * scale + pad);
            pushOutTaperedCapsule(b, _pRThigh, _pRCalf, 0.112 * scale + pad, 0.08 * scale + pad);
          }
          if (b.y < 0.03) b.y = 0.03;
        }
      }
    }

    const posAttr = st.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < STREAMER_SEGS; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[Math.min(STREAMER_SEGS - 1, i + 1)];
      _vTan.subVectors(p1, p0);
      if (_vTan.lengthSq() < 1e-6) _vTan.set(0, -1, 0);
      else _vTan.normalize();
      _vSide.crossVectors(_vTan, _vCamSide);
      if (_vSide.lengthSq() < 1e-4) _vSide.crossVectors(_vTan, _vUp);
      _vSide.normalize();
      // Gently orient streamer ribbon face outward relative to waist
      const frac = i / (STREAMER_SEGS - 1);
      const hw = st.halfWidth * scale * (0.76 + 0.32 * Math.sin(frac * Math.PI * 0.85)) * (1 - frac * 0.25);
      const p = pts[i];
      const bi = i * 6;
      arr[bi] = p.x - _vSide.x * hw;
      arr[bi + 1] = p.y - _vSide.y * hw;
      arr[bi + 2] = p.z - _vSide.z * hw;
      arr[bi + 3] = p.x + _vSide.x * hw;
      arr[bi + 4] = p.y + _vSide.y * hw;
      arr[bi + 5] = p.z + _vSide.z * hw;
    }
    posAttr.needsUpdate = true;
    st.geometry.computeVertexNormals();
    st.geometry.computeBoundingSphere();
  };

  const update = (curRig: Bip01Rig, dt: number, elapsedSec: number) => {
    const bPelvis = curRig.bones.Bip01_Pelvis;
    const bSpine = curRig.bones.Bip01_Spine;
    const bSpine1 = curRig.bones.Bip01_Spine1;
    if (!bPelvis || !bSpine || !bSpine1) return;

    bPelvis.getWorldPosition(_pPelvis);
    bSpine.getWorldPosition(_pSpine);
    bSpine1.getWorldPosition(_pSpine1);

    // Natural narrowest waist center (right between Bip01_Spine and Bip01_Spine1, Y ~ 1.095m in standing)
    _pWaist.copy(_pSpine).lerp(_pSpine1, 0.44);

    // Compute canonical waist orientation (identity in neutral standing I-pose!)
    bPelvis.getWorldQuaternion(_qPelvisW);
    bSpine1.getWorldQuaternion(_qSpine1W);
    _qPelvisCanon.copy(_qPelvisW).multiply(qPelvisBindInv);
    _qSpine1Canon.copy(_qSpine1W).multiply(qSpine1BindInv);
    _qWaist.copy(_qPelvisCanon).slerp(_qSpine1Canon, 0.36);

    // Measure live waist yaw for rotational spin-flare physics
    _vFwd.set(0, 0, 1).applyQuaternion(_qWaist);
    const curYaw = Math.atan2(_vFwd.x, _vFwd.z);

    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    const jumped = !initialized || _pWaist.distanceToSquared(prevWaistPos) > 0.07;

    if (jumped || safeDt <= 1e-6) {
      swayVec.set(0, 0, 0);
      spinFlare = 0;
      prevWaistPos.copy(_pWaist);
      prevWaistYaw = curYaw;
      initialized = true;
    } else {
      const invDt = 1 / Math.max(safeDt, 0.008);
      const vx = (_pWaist.x - prevWaistPos.x) * invDt;
      const vy = (_pWaist.y - prevWaistPos.y) * invDt;
      const vz = (_pWaist.z - prevWaistPos.z) * invDt;

      let dYaw = curYaw - prevWaistYaw;
      if (dYaw > Math.PI) dYaw -= Math.PI * 2;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      const yawSpeed = Math.abs(dYaw) * invDt;

      prevWaistPos.copy(_pWaist);
      prevWaistYaw = curYaw;

      const swayAlpha = 1 - Math.exp(-7.5 * safeDt);
      const targetSwayX = Math.max(-0.14, Math.min(0.14, -vx * 0.14));
      const targetSwayY = Math.max(-0.04, Math.min(0.08, -vy * 0.08));
      const targetSwayZ = Math.max(-0.14, Math.min(0.14, -vz * 0.14));
      swayVec.x += (targetSwayX - swayVec.x) * swayAlpha;
      swayVec.y += (targetSwayY - swayVec.y) * swayAlpha;
      swayVec.z += (targetSwayZ - swayVec.z) * swayAlpha;

      const targetSpin = Math.min(0.14, yawSpeed * 0.028);
      spinFlare += (targetSpin - spinFlare) * (1 - Math.exp(-5.5 * safeDt));
    }

    const scale = curRig.avatarScale;

    // Position sculpted high-waist silk sash seamlessly on waist
    sashGroup.position.copy(_pWaist);
    sashGroup.quaternion.copy(_qWaist);
    sashGroup.scale.setScalar(scale);

    // Gather live leg bone world positions for cloth collision push-out
    const bLThigh = curRig.bones.Bip01_L_Thigh;
    const bRThigh = curRig.bones.Bip01_R_Thigh;
    const bLCalf = curRig.bones.Bip01_L_Calf;
    const bRCalf = curRig.bones.Bip01_R_Calf;
    const bLFoot = curRig.bones.Bip01_L_Foot;
    const bRFoot = curRig.bones.Bip01_R_Foot;
    const hasLegs = Boolean(bLThigh && bRThigh && bLCalf && bRCalf && bLFoot && bRFoot);
    if (hasLegs) {
      bLThigh!.getWorldPosition(_pLThigh);
      bRThigh!.getWorldPosition(_pRThigh);
      bLCalf!.getWorldPosition(_pLCalf);
      bRCalf!.getWorldPosition(_pRCalf);
      bLFoot!.getWorldPosition(_pLFoot);
      bRFoot!.getWorldPosition(_pRFoot);
    }

    updateSkirtLayer(innerSkirt, _pWaist, _qWaist, scale, elapsedSec, hasLegs);
    updateSkirtLayer(outerSkirt, _pWaist, _qWaist, scale, elapsedSec, hasLegs);
    updateStreamer(streamerA, _pWaist, _qWaist, scale, safeDt, elapsedSec, 0.0, hasLegs, jumped);
    updateStreamer(streamerB, _pWaist, _qWaist, scale, safeDt, elapsedSec, 1.4, hasLegs, jumped);
  };

  const setTheme = (dark: boolean) => {
    outerSkirt.material.opacity = dark ? 0.86 : 0.92;
    outerSkirt.material.envMapIntensity = dark ? 0.46 : 0.36;
    outerSkirt.material.needsUpdate = true;

    innerSkirt.material.opacity = dark ? 0.84 : 0.88;
    innerSkirt.material.envMapIntensity = dark ? 0.44 : 0.34;
    innerSkirt.material.needsUpdate = true;

    sashMat.envMapIntensity = dark ? 0.5 : 0.38;
    sashMat.needsUpdate = true;
  };

  const dispose = () => {
    if (hairGroup && hairGroup.parent) {
      hairGroup.parent.remove(hairGroup);
    }
    for (const d of ownedDisposables) {
      d.dispose();
    }
  };

  // Suppress unused scratch warning
  void _qTmp;

  return {
    worldGroup,
    hairGroup,
    update,
    setTheme,
    dispose,
  };
}
