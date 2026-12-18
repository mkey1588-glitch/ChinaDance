import * as THREE from 'three';
import type { Bip01Rig } from './retargetBip01';

const SKIRT_COLS = 52;
const SKIRT_RINGS = 11;
const STREAMER_SEGS = 14;

export interface DancerCostumeRig {
  /** World-space dynamic costume group (gauze skirt + waist sash + Verlet silk streamers). */
  worldGroup: THREE.Group;
  /** Head-attached classical chignon hair bun + jade-gold hairpin group. */
  hairGroup: THREE.Group | null;
  update: (rig: Bip01Rig, dt: number, elapsedSec: number, cameraWorldPos?: THREE.Vector3) => void;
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
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const w = isMobile ? 256 : 512;
  const h = isMobile ? 128 : 256;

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
        // Outer translucent pleated silk chiffon veil:
        // Luminous 月白 -> painterly 青瓷雾蓝 -> 远山烟黛青 with crisp delicate pleated drape & subtle 霞红 silk hem!
        const tMid = smoothstep(0.08, 0.56, v);
        const tDeep = smoothstep(0.46, 0.95, v + (mistWave - 0.5) * 0.2);
        const pleatBand = 0.5 + 0.5 * Math.sin(theta * 14 + 0.35);
        const hemTrim = smoothstep(0.91, 0.96, v) * (1 - smoothstep(0.97, 1.0, v));

        // Base 月白 #ECF3F4 -> 青瓷雾蓝 #8CB6C6 -> 远山烟黛青 #3A6076
        r = 236 * (1 - tMid) + 140 * tMid;
        g = 243 * (1 - tMid) + 182 * tMid;
        b = 244 * (1 - tMid) + 198 * tMid;

        r = r * (1 - tDeep) + 58 * tDeep;
        g = g * (1 - tDeep) + 96 * tDeep;
        b = b * (1 - tDeep) + 118 * tDeep;

        // Subtle silk pleat luminance modulation so chiffon folds catch light softly
        const pleatShade = 0.92 + 0.11 * pleatBand * smoothstep(0.12, 0.7, v);
        r *= pleatShade;
        g *= pleatShade;
        b *= pleatShade;

        // Delicate warm 霞红 silk edge accent along wavy finished hem
        r = r * (1 - hemTrim * 0.32) + 196 * (hemTrim * 0.32);
        g = g * (1 - hemTrim * 0.26) + 96 * (hemTrim * 0.26);
        b = b * (1 - hemTrim * 0.22) + 112 * (hemTrim * 0.22);

        // Airy translucent chiffon with crisp silk hem (only 4% bottom anti-alias feather — NO blurry hologram fog!)
        const waistFade = smoothstep(0.0, 0.035, v);
        const foldOpacity = 0.08 * pleatBand * v;
        const bodyOpacity = 0.54 + 0.08 * v + 0.06 * mistWave + foldOpacity;
        const hemEdge = 1 - smoothstep(0.955, 1.0, v);
        alpha = waistFade * Math.max(0, Math.min(0.74, bodyOpacity)) * hemEdge;
      } else {
        // Inner sheer celadon-mist silk lining: delicate translucent veil (NEVER opaque white briefs/diaper!)
        const tGrad = smoothstep(0.05, 0.92, v + (mistWave - 0.5) * 0.14);
        r = 224 * (1 - tGrad) + 112 * tGrad;
        g = 236 * (1 - tGrad) + 150 * tGrad;
        b = 238 * (1 - tGrad) + 168 * tGrad;

        const waistFade = smoothstep(0.0, 0.03, v);
        const hemEdge = 1 - smoothstep(0.93, 1.0, v);
        alpha = waistFade * (0.38 + 0.06 * mistWave - 0.08 * v) * hemEdge;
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
): { hairGroup: THREE.Group; hairMat: THREE.MeshPhysicalMaterial } {
  const hairGroup = new THREE.Group();
  hairGroup.name = 'ClassicalDancerChignon';

  // Decompose exact bind-pose world -> Bip01_Head local transform (handles cm scale & bone axes accurately!)
  headBindWorldMatInv.decompose(hairGroup.position, hairGroup.quaternion, hairGroup.scale);

  const { colorMap: hairColor, bumpMap: hairBump } = createHairStrandTextures();
  if (hairColor) ownedDisposables.push(hairColor);
  if (hairBump) ownedDisposables.push(hairBump);

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(isDark ? '#F0EAE4' : '#E2DCD6'),
    ...(hairColor ? { map: hairColor } : {}),
    ...(hairBump ? { bumpMap: hairBump, bumpScale: 0.0026 } : {}),
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.3,
    sheenRoughness: 0.46,
    sheenColor: new THREE.Color('#4B3A33'),
    envMapIntensity: isDark ? 0.45 : 0.35,
  });
  ownedDisposables.push(hairMat);

  // All sub-parts positioned directly in bind-pose world meters (head crown y=1.731, back z=-0.158)
  // Refined Beijing Dance Academy upper-back chignon: sleek poised crown silhouette in front view
  // (never towering like a beehive!) with sculpted coiled bun & slender swan neck in side/back views!
  const chignonPivot = new THREE.Group();
  chignonPivot.position.set(0, 1.702, -0.132);
  chignonPivot.rotation.set(-0.42, 0, 0);
  hairGroup.add(chignonPivot);

  // 1. Sleek pulled-back crown hair base seamlessly blending into back cranium
  const baseGeom = new THREE.SphereGeometry(0.056, 28, 20);
  baseGeom.scale(1.12, 0.9, 0.78);
  ownedDisposables.push(baseGeom);
  const baseMesh = new THREE.Mesh(baseGeom, hairMat);
  baseMesh.position.set(0, -0.02, 0.024);
  baseMesh.castShadow = true;
  chignonPivot.add(baseMesh);

  // 2. Sculpted smooth coiled chignon bun core
  const bunGeom = new THREE.SphereGeometry(0.047, 36, 26);
  const bPos = bunGeom.getAttribute('position');
  for (let i = 0; i < bPos.count; i++) {
    let x = bPos.getX(i);
    let y = bPos.getY(i);
    let z = bPos.getZ(i);
    const ang = Math.atan2(y, x);
    const rad = Math.hypot(x, y);
    const coilRipple = 1 + 0.032 * Math.sin(ang * 5 + z * 42) + 0.018 * Math.cos(ang * 9 - z * 28);
    x *= 1.16 * coilRipple;
    y *= 0.94 * coilRipple;
    z *= 0.78 + 0.05 * Math.cos(rad * 26);
    bPos.setXYZ(i, x, y, z);
  }
  bunGeom.computeVertexNormals();
  ownedDisposables.push(bunGeom);
  const bunMesh = new THREE.Mesh(bunGeom, hairMat);
  bunMesh.position.set(0, 0.01, -0.01);
  bunMesh.castShadow = true;
  chignonPivot.add(bunMesh);

  // 3. Intertwined braided hair coil encircling the chignon base (古典绕盘发辫)
  const braidGeom = new THREE.TorusGeometry(0.043, 0.0125, 16, 48);
  const brPos = braidGeom.getAttribute('position');
  const brUv = braidGeom.getAttribute('uv');
  for (let i = 0; i < brPos.count; i++) {
    const u = brUv.getX(i) * Math.PI * 2;
    const v = brUv.getY(i) * Math.PI * 2;
    const twist = 1 + 0.11 * Math.sin(u * 10 + v * 2);
    const cx = Math.cos(u) * 0.043;
    const cy = Math.sin(u) * 0.043;
    const dx = brPos.getX(i) - cx;
    const dy = brPos.getY(i) - cy;
    const dz = brPos.getZ(i);
    brPos.setXYZ(i, (cx + dx * twist) * 1.12, (cy + dy * twist) * 0.92, dz * twist * 0.9);
  }
  braidGeom.computeVertexNormals();
  ownedDisposables.push(braidGeom);
  const braidMesh = new THREE.Mesh(braidGeom, hairMat);
  braidMesh.position.set(0, 0.008, 0.0);
  braidMesh.castShadow = true;
  chignonPivot.add(braidMesh);

  // 4. Delicate jade-celadon silk hair-tie circling bun root
  const tieMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#6F968E'),
    roughness: 0.42,
    sheen: 0.45,
    sheenColor: new THREE.Color('#E8F4F0'),
  });
  const tieGeom = new THREE.TorusGeometry(0.047, 0.0038, 12, 36);
  tieGeom.scale(1.12, 0.92, 0.9);
  ownedDisposables.push(tieMat, tieGeom);
  const tieMesh = new THREE.Mesh(tieGeom, tieMat);
  tieMesh.position.set(0, 0.001, 0.009);
  chignonPivot.add(tieMesh);

  // 5. Museum-grade Emerald-Celadon Jade & Antique-Gold Hairpin (青玉鎏金珠钗)
  // Nestled cleanly through the classical chignon (vivid in 3/4, side, and back views; never pokes out as a stray white dot in front view!)
  const pinGroup = new THREE.Group();
  pinGroup.position.set(0, 0.012, -0.01);
  pinGroup.rotation.set(0.1, 0.14, -0.82);
  chignonPivot.add(pinGroup);

  const jadeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#477868'),
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.8,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.7,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#CFA04C'),
    roughness: 0.24,
    metalness: 0.85,
    envMapIntensity: 0.9,
  });
  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FAF3E8'),
    roughness: 0.16,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    sheen: 0.35,
    sheenColor: new THREE.Color('#FFEFE0'),
  });
  const rubyBeadMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#A82034'),
    roughness: 0.2,
    clearcoat: 0.78,
  });

  const shaftGeom = new THREE.CylinderGeometry(0.0029, 0.0014, 0.118, 12);
  const collarGeom = new THREE.TorusGeometry(0.0046, 0.0016, 10, 18);
  const pearlGeom = new THREE.SphereGeometry(0.0058, 18, 14);
  const miniBeadGeom = new THREE.SphereGeometry(0.0029, 12, 10);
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
  collarMesh.position.y = 0.049;
  pinGroup.add(collarMesh);

  const pearlMesh = new THREE.Mesh(pearlGeom, pearlMat);
  pearlMesh.position.y = 0.056;
  pinGroup.add(pearlMesh);

  const accentBead = new THREE.Mesh(miniBeadGeom, rubyBeadMat);
  accentBead.position.set(0.0036, 0.051, 0.0025);
  pinGroup.add(accentBead);

  headBone.add(hairGroup);
  return { hairGroup, hairMat };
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
const _qHipFrame = new THREE.Quaternion();
const _qWaistYaw = new THREE.Quaternion();
const _qWaistYawInv = new THREE.Quaternion();
const _vFwd = new THREE.Vector3();
const _vLocal = new THREE.Vector3();
const _vWorldDir = new THREE.Vector3();
const _vAnchor0 = new THREE.Vector3();
const _vColOutDir = new THREE.Vector3();
const _vVert = new THREE.Vector3();
const _vPush = new THREE.Vector3();
const _vAnchor = new THREE.Vector3();
const _vTan = new THREE.Vector3();
const _vSide = new THREE.Vector3();
const _vOutRef = new THREE.Vector3();
const _vViewDir = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _pLThighLoc = new THREE.Vector3();
const _pRThighLoc = new THREE.Vector3();
const _pLCalfLoc = new THREE.Vector3();
const _pRCalfLoc = new THREE.Vector3();
const _pLFootLoc = new THREE.Vector3();
const _pRFootLoc = new THREE.Vector3();
const _pPelvisLoc = new THREE.Vector3();

/**
 * Pushes point `p` cleanly outside a tapered bone capsule [a -> b] with radius [rA -> rB].
 * When `outwardDir` + `pelvisCenter` are supplied (for leg capsules), prevents inward medial
 * collapse if a wide plié knee swings outside the skirt column — while NEVER flipping front
 * skirt cloth backward during deep forward torso leans (jx-tanhai, dh-fantanpipa, sy-yaobi)!
 */
function pushOutTaperedCapsule(
  p: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3,
  rA: number,
  rB: number,
  outwardDir?: THREE.Vector3,
  pelvisCenter?: THREE.Vector3,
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
    // Only bias push outward along the vertex's intended skirt azimuth when a leg has swung outside on that same side,
    // clamping jump distance so a single ring vertex can NEVER teleport 30-40cm into a jagged spike!
    if (outwardDir && pelvisCenter) {
      const legSideDot =
        (cx - pelvisCenter.x) * outwardDir.x + (cz - pelvisCenter.z) * outwardDir.z;
      if (legSideDot > 0.025 && dx * outwardDir.x + dz * outwardDir.z < 0) {
        const tx = cx + outwardDir.x * r;
        const tz = cz + outwardDir.z * r;
        const jx = tx - p.x;
        const jz = tz - p.z;
        const jLen = Math.hypot(jx, jz);
        const maxJump = r * 1.15;
        if (jLen > maxJump && jLen > 1e-5) {
          const s = maxJump / jLen;
          p.x += jx * s;
          p.z += jz * s;
        } else {
          p.x = tx;
          p.z = tz;
        }
        return;
      }
    }
    const dist = Math.sqrt(distSq);
    if (dist > 1e-5) {
      const push = (r - dist) / dist;
      p.x += dx * push;
      p.y += dy * push;
      p.z += dz * push;
    } else if (outwardDir) {
      p.x += outwardDir.x * r;
      p.z += outwardDir.z * r;
    } else {
      p.z += r;
    }
  }
}

/**
 * Evaluates a tapered bone segment [a -> b] in waist-yaw-local space at vertical offset `relY`
 * and returns its support projection `cx * sx + cz * cz + rad` along azimuth `(sx, cz)`,
 * or `-Infinity` if `relY` lies well outside the segment's vertical span.
 */
function sampleLegSupportAtY(
  a: THREE.Vector3,
  b: THREE.Vector3,
  rA: number,
  rB: number,
  relY: number,
  sx: number,
  cz: number,
): number {
  const minY = Math.min(a.y, b.y) - 0.09;
  const maxY = Math.max(a.y, b.y) + 0.07;
  if (relY < minY || relY > maxY) return -Infinity;

  const dy = b.y - a.y;
  const t = Math.abs(dy) > 0.02 ? Math.max(0, Math.min(1, (relY - a.y) / dy)) : 0.5;
  const lx = a.x + (b.x - a.x) * t;
  const lz = a.z + (b.z - a.z) * t;
  const rad = rA + (rB - rA) * t;

  // Smooth vertical falloff near ends of segment so skirt drape stays silky and crease-free
  const topFade = smoothstep(maxY, maxY - 0.07, relY);
  const botFade = smoothstep(minY, minY + 0.09, relY);
  const fade = topFade * botFade;
  return (lx * sx + lz * cz + rad) * fade;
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

  // 1. Classical Chignon Hair Bun & Jade-Gold Hairpin on Bip01_Head
  let hairGroup: THREE.Group | null = null;
  let hairMat: THREE.MeshPhysicalMaterial | null = null;
  if (rig.headBone) {
    const built = buildClassicalHairBun(
      rig.headBone,
      rig.headBindWorldMatrixInv,
      isDark,
      ownedDisposables,
    );
    hairGroup = built.hairGroup;
    hairMat = built.hairMat;
  }

  // 2. Sculpted High-Waist Imperial Vermilion Brocade Silk Sash Belt (follows live waist every frame)
  const sashGroup = new THREE.Group();
  sashGroup.name = 'ClassicalWaistSash';
  worldGroup.add(sashGroup);

  const sashTex = createWaistSashTexture();
  if (sashTex) ownedDisposables.push(sashTex);

  const sashMat = new THREE.MeshPhysicalMaterial({
    name: 'ClassicalWaistSashMat',
    ...(sashTex ? { map: sashTex } : {}),
    color: new THREE.Color('#F2E2E2'),
    roughness: 0.42,
    metalness: 0.04,
    sheen: 0.55,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color('#FFE0D4'),
    envMapIntensity: isDark ? 0.5 : 0.38,
  });
  ownedDisposables.push(sashMat);

  // Build refined slim contoured elliptical waist sash band (snug waist pinch, delicate lower hip taper)
  const sashCols = 44;
  const sashRows = 4;
  const sashPos = new Float32Array((sashCols + 1) * (sashRows + 1) * 3);
  const sashUv = new Float32Array((sashCols + 1) * (sashRows + 1) * 2);
  const sashIdx: number[] = [];
  const sashH = 0.044;
  for (let r = 0; r <= sashRows; r++) {
    const v = r / sashRows; // 0 = top, 1 = bottom
    const y = (0.5 - v) * sashH;
    const contour = 1 + 0.055 * (v - 0.35) + 0.014 * Math.sin(v * Math.PI);
    for (let c = 0; c <= sashCols; c++) {
      const u = c / sashCols;
      const th = u * Math.PI * 2;
      const sx = Math.sin(th);
      const cz = Math.cos(th);
      // Match Rocketbox natural waist cross-section accurately (wider X, slightly fuller back Z)
      const rx = 0.135 * contour;
      const rz = (cz >= 0 ? 0.097 : 0.117) * contour;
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

  // Refined sculpted flat silk knot accent at front-left waist flank (cleanly clears thigh motion!)
  const knotGeom = new THREE.SphereGeometry(0.015, 16, 12);
  knotGeom.scale(1.25, 0.88, 0.58);
  ownedDisposables.push(knotGeom);
  const knotMesh = new THREE.Mesh(knotGeom, sashMat);
  knotMesh.position.set(0.098, -0.002, 0.072);
  knotMesh.rotation.y = 0.85;
  sashGroup.add(knotMesh);

  // 3. Dual-Layer Flowing Pleated Chiffon Practice Gauze Skirt (飘逸水墨百褶薄纱练功裙)
  // Gracefully hugs upper hip before cascading into fluid vertical pleats — ZERO jellyfish lampshade cone!
  const innerSkirt = createSkirtLayer(
    {
      name: 'ClassicalGauzeSkirtInner',
      isOuter: false,
      baseLenFront: 0.36,
      baseLenSide: 0.42,
      baseLenBack: 0.47,
      flareMax: 0.088,
      pleatCount: 12,
      pleatAmp: 0.014,
      waistRadiusPad: 0.003,
      renderOrder: 1,
      isDark,
    },
    ownedDisposables,
  );
  const outerSkirt = createSkirtLayer(
    {
      name: 'ClassicalGauzeSkirtOuter',
      isOuter: true,
      baseLenFront: 0.49,
      baseLenSide: 0.59,
      baseLenBack: 0.68,
      flareMax: 0.138,
      pleatCount: 14,
      pleatAmp: 0.022,
      waistRadiusPad: 0.008,
      renderOrder: 2,
      isDark,
    },
    ownedDisposables,
  );
  worldGroup.add(innerSkirt.mesh);
  worldGroup.add(outerSkirt.mesh);

  // 4. Two Graceful Slender Verlet-Simulated Trailing Vermilion Silk Waist Streamers (draping along left flank)
  const streamerA = createWaistStreamer(
    'WaistStreamerA',
    0.46,
    0.015,
    new THREE.Vector3(0.104, -0.012, 0.072),
    sashTex,
    ownedDisposables,
  );
  const streamerB = createWaistStreamer(
    'WaistStreamerB',
    0.55,
    0.012,
    new THREE.Vector3(0.118, -0.014, 0.056),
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

    // Smooth continuous leg-inclusion weights [0..1] based on groundedness & horizontal reach:
    // - Grounded standing, walking, lunges, and wide grand plié (jx-dun@4: feet planted under hips!) stay at 1.0
    //   so the chiffon drapes smoothly OVER wide plié knees!
    // - Raised/kicked/extended legs in ANY direction (jx-kongzhi, jx-datitui, fk-hgd-fengliu rear leg,
    //   dh-fantanpipa, jx-tanhai, jx-sheyan, jx-yatui) smoothly fade to 0 so legs emerge cleanly through the
    //   wrap-petal chiffon slit with ZERO webbed kite stretches or abrupt binary popping!
    const computeLegWeights = (
      thighLoc: THREE.Vector3,
      calfLoc: THREE.Vector3,
      footLoc: THREE.Vector3,
      footWorld: THREE.Vector3,
    ): { thighW: number; calfW: number } => {
      const invS = 1 / Math.max(0.5, scale);
      const footHoriz = Math.hypot(footLoc.x, footLoc.z) * invS;
      const footLowW = smoothstep(0.38, 0.19, footWorld.y);
      const footNearW = smoothstep(0.46, 0.28, footHoriz);
      const kneeDropW = smoothstep(-0.14, -0.3, calfLoc.y * invS);
      const backAttitudeW = smoothstep(-0.22, -0.1, (calfLoc.z - thighLoc.z) * invS);
      const shinNotUpW = smoothstep(0.02, -0.14, (footLoc.y - calfLoc.y) * invS);
      const thighW = footLowW * footNearW * kneeDropW * backAttitudeW * shinNotUpW;
      const calfW =
        thighW *
        smoothstep(0.28, 0.16, footWorld.y) *
        smoothstep(0.38, 0.24, footHoriz);
      return { thighW, calfW };
    };
    const wL = hasLegs
      ? computeLegWeights(_pLThighLoc, _pLCalfLoc, _pLFootLoc, _pLFoot)
      : { thighW: 0, calfW: 0 };
    const wR = hasLegs
      ? computeLegWeights(_pRThighLoc, _pRCalfLoc, _pRFootLoc, _pRFoot)
      : { thighW: 0, calfW: 0 };
    const envPad = (layer.waistRadiusPad + 0.016) * scale;

    // 1. Evaluate draped pleated silk chiffon surface with smooth pelvis-to-gravity cascade & convex leg-envelope
    for (let r = 0; r <= rings; r++) {
      const frac = r / rings;
      // Sleek waist-hugging cascade (hugs upper hips gracefully, flares softly toward lower hem — NO jellyfish cone!)
      const flareEase = Math.pow(frac, 1.52);
      const pleatEase = Math.pow(frac, 1.18);
      // Upper rings (0..3) flow smoothly along the tilted waist/pelvis frame before easing gently into gravity drape!
      const gravBlend = smoothstep(0.18, 0.78, frac);
      const swayEase = Math.pow(frac, 1.48);
      _qHipFrame.copy(waistQuat).slerp(_qPelvisCanon, smoothstep(0.0, 0.34, frac));

      for (let c = 0; c < cols; c++) {
        const theta = (c / cols) * Math.PI * 2;
        const sx = Math.sin(theta);
        const cz = Math.cos(theta); // +1 = front (+Z), -1 = back (-Z)
        _vColOutDir.set(sx, 0, cz).applyQuaternion(_qWaistYaw);

        // Classical Chinese dance asymmetrical wrap-petal hem with organic soft scallop wave
        const frontSlit = Math.pow(Math.max(0, Math.cos(theta - 0.36)), 2.2);
        const backSweep = Math.pow(Math.max(0, -cz), 1.45);
        const petalWave =
          (0.022 * Math.sin(theta * 5 + 0.6) + 0.011 * Math.cos(theta * 9 - 0.3)) *
          Math.pow(frac, 1.35);
        const lenSide = layer.baseLenSide;
        const localLen =
          (lenSide +
            (layer.baseLenBack - lenSide) * backSweep -
            (lenSide - layer.baseLenFront) * frontSlit +
            petalWave) *
          scale;

        // Waist elliptical contour (sits snugly tucked inside the slim silk waist sash)
        const rxWaist = (0.132 + layer.waistRadiusPad) * scale;
        const rzWaist = ((cz >= 0 ? 0.096 : 0.116) + layer.waistRadiusPad) * scale;

        // Sewn waist attachment point for this column (yLocal = -0.008 sits cleanly behind lower half of red sash!)
        _vLocal.set(sx * rxWaist, -0.008 * scale, cz * rzWaist);
        _vAnchor0.copy(_vLocal).applyQuaternion(waistQuat).add(waistPos);

        // Fluid vertical silk chiffon pleats + gentle living studio breeze ripple
        const breeze =
          Math.sin(elapsedSec * 2.05 - theta * 2.0 - frac * 3.2) * 0.009 * pleatEase +
          Math.cos(elapsedSec * 1.4 + theta * 3.0 - frac * 2.1) * 0.005 * pleatEase;
        const pleat =
          (Math.sin(theta * layer.pleatCount + 0.35) * layer.pleatAmp +
            Math.sin(theta * (layer.pleatCount + 5) - 0.8) * layer.pleatAmp * 0.38) *
          pleatEase *
          scale;

        // Natural un-collided skirt radius at this ring
        const naturalFlare = (layer.flareMax + spinFlare) * flareEase * scale;
        const rxNat = rxWaist + naturalFlare;
        const rzNat = rzWaist + naturalFlare;
        const baseRadDir = Math.hypot(sx * rxNat, cz * rzNat);

        let drop = frac * localLen;
        let extraRad = 0;

        // Convex leg-envelope support function: smoothly expands skirt OVER wide plié thighs/knees (jx-dun@t=4!)
        // Mathematically impossible to collapse cloth inward between the legs!
        if (r >= 1 && hasLegs) {
          const relY = _vAnchor0.y - waistPos.y - drop;
          let maxSupport = baseRadDir;

          // Sleek anatomical elliptical hip contour (snug front/sides, full anatomical clearance over rear glutes — zero poke-through!)
          const pelHorizShift = Math.hypot(_pPelvisLoc.x, _pPelvisLoc.z);
          if (pelHorizShift < 0.08 * scale) {
            const hipRz = cz >= 0 ? 0.126 : 0.152;
            const hipEllipR = Math.hypot(sx * 0.154, cz * hipRz) * scale + envPad * 0.85;
            const pelSup =
              (_pPelvisLoc.x * sx + _pPelvisLoc.z * cz + hipEllipR) *
              smoothstep(-0.38 * scale, -0.13 * scale, relY);
            if (pelSup > maxSupport) maxSupport = pelSup;
          }

          if (wL.thighW > 0.01) {
            const sLT = sampleLegSupportAtY(_pLThighLoc, _pLCalfLoc, 0.1 * scale + envPad, 0.086 * scale + envPad, relY, sx, cz);
            const effLT = baseRadDir + Math.max(0, sLT - baseRadDir) * wL.thighW;
            if (effLT > maxSupport) maxSupport = effLT;
          }
          if (wL.calfW > 0.01) {
            const sLC = sampleLegSupportAtY(_pLCalfLoc, _pLFootLoc, 0.078 * scale + envPad, 0.052 * scale + envPad, relY, sx, cz);
            const effLC = baseRadDir + Math.max(0, sLC - baseRadDir) * wL.calfW;
            if (effLC > maxSupport) maxSupport = effLC;
          }
          if (wR.thighW > 0.01) {
            const sRT = sampleLegSupportAtY(_pRThighLoc, _pRCalfLoc, 0.1 * scale + envPad, 0.086 * scale + envPad, relY, sx, cz);
            const effRT = baseRadDir + Math.max(0, sRT - baseRadDir) * wR.thighW;
            if (effRT > maxSupport) maxSupport = effRT;
          }
          if (wR.calfW > 0.01) {
            const sRC = sampleLegSupportAtY(_pRCalfLoc, _pRFootLoc, 0.078 * scale + envPad, 0.052 * scale + envPad, relY, sx, cz);
            const effRC = baseRadDir + Math.max(0, sRC - baseRadDir) * wR.calfW;
            if (effRC > maxSupport) maxSupport = effRC;
          }

          if (maxSupport > baseRadDir) {
            // Smooth ramp over upper rings + bounded max expansion (generously covers grand plié knees without kite-fin stretch!)
            const rawExtra = (maxSupport - baseRadDir) * smoothstep(0.05, 0.28, frac);
            extraRad = Math.min(0.24 * scale, rawExtra);
            // Natural silk fabric-length conservation: spreading radially over wide knees gently lifts vertical drape!
            const lift = Math.min(drop * 0.44, extraRad * 0.46);
            drop = Math.max(0.01, drop - lift);
          }
        }

        const totalAdd = extraRad + pleat + breeze * scale;
        const dRx = naturalFlare + totalAdd;
        const dRz = naturalFlare + totalAdd;

        // 1a. Tilted pelvis-aligned hip cascade directly from sewn waistband anchor0 (seamless on deep leans!)
        _vLocal.set(sx * dRx, -drop, cz * dRz);
        _vWorldDir.copy(_vLocal).applyQuaternion(_qHipFrame);
        const wxHip = _vAnchor0.x + _vWorldDir.x;
        const wyHip = _vAnchor0.y + _vWorldDir.y;
        const wzHip = _vAnchor0.z + _vWorldDir.z;

        // 1b. Vertical gravity-draped cascade hanging cleanly down from the SAME sewn anchor0
        _vLocal.set(sx * dRx, 0, cz * dRz).applyQuaternion(_qWaistYaw);
        const gx = _vAnchor0.x + _vLocal.x;
        const gy = _vAnchor0.y - drop;
        const gz = _vAnchor0.z + _vLocal.z;

        _vVert.set(
          wxHip + (gx - wxHip) * gravBlend + swayVec.x * swayEase,
          wyHip + (gy - wyHip) * gravBlend + swayVec.y * swayEase * 0.35,
          wzHip + (gz - wzHip) * gravBlend + swayVec.z * swayEase,
        );

        // Secondary outward-only capsule clearance for grounded/plié legs (anatomical pelvis clearance eliminates rear glute poke-through!)
        if (r >= 1 && hasLegs) {
          const pad = (layer.waistRadiusPad + 0.013) * scale;
          pushOutTaperedCapsule(_vVert, _pSpine, _pPelvis, 0.12 * scale + pad, 0.145 * scale + pad);
          if (wL.thighW > 0.2) {
            const sW = 0.72 + 0.28 * wL.thighW;
            pushOutTaperedCapsule(_vVert, _pLThigh, _pLCalf, (0.098 * scale + pad) * sW, (0.082 * scale + pad) * sW, _vColOutDir, _pPelvis);
          }
          if (wL.calfW > 0.35) {
            const sW = 0.75 + 0.25 * wL.calfW;
            pushOutTaperedCapsule(_vVert, _pLCalf, _pLFoot, (0.074 * scale + pad) * sW, (0.05 * scale + pad) * sW, _vColOutDir, _pPelvis);
          }
          if (wR.thighW > 0.2) {
            const sW = 0.72 + 0.28 * wR.thighW;
            pushOutTaperedCapsule(_vVert, _pRThigh, _pRCalf, (0.098 * scale + pad) * sW, (0.082 * scale + pad) * sW, _vColOutDir, _pPelvis);
          }
          if (wR.calfW > 0.35) {
            const sW = 0.75 + 0.25 * wR.calfW;
            pushOutTaperedCapsule(_vVert, _pRCalf, _pRFoot, (0.074 * scale + pad) * sW, (0.05 * scale + pad) * sW, _vColOutDir, _pPelvis);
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

    // 2. Two-pass tangential + vertical continuity smoothing + soft edge-length clamp
    //    (guarantees silky liquid chiffon with ZERO >12cm ring spikes across ALL 64 motions & ALL rings 0..10!)
    const maxRingEdge = ((layer.baseLenBack / rings) * 1.58) * scale;
    for (let pass = 0; pass < 2; pass++) {
      for (let r = 1; r <= rings; r++) {
        const rowOff = r * cols;
        const prevRowOff = (r - 1) * cols;
        const nextRowOff = Math.min(rings, r + 1) * cols;
        const vertBlend = r < rings ? 0.16 : 0;
        const curRowW = 1 - vertBlend * 2;

        for (let c = 0; c < cols; c++) {
          const cPrev = (c - 1 + cols) % cols;
          const cNext = (c + 1) % cols;
          const i0 = (rowOff + cPrev) * 3;
          const i1 = (rowOff + c) * 3;
          const i2 = (rowOff + cNext) * 3;
          const iu = (prevRowOff + c) * 3;

          let sx = work[i0] * 0.22 + work[i1] * 0.56 + work[i2] * 0.22;
          let sy = work[i0 + 1] * 0.22 + work[i1 + 1] * 0.56 + work[i2 + 1] * 0.22;
          let sz = work[i0 + 2] * 0.22 + work[i1 + 2] * 0.56 + work[i2 + 2] * 0.22;

          if (vertBlend > 0) {
            const id = (nextRowOff + c) * 3;
            sx = sx * curRowW + (work[iu] + work[id]) * vertBlend;
            sy = sy * curRowW + (work[iu + 1] + work[id + 1]) * vertBlend;
            sz = sz * curRowW + (work[iu + 2] + work[id + 2]) * vertBlend;
          }

          _vPush.set(sx, sy, sz);
          if (hasLegs && pass === 1) {
            const theta = (c / cols) * Math.PI * 2;
            _vColOutDir.set(Math.sin(theta), 0, Math.cos(theta)).applyQuaternion(_qWaistYaw);
            const pad = (layer.waistRadiusPad + 0.012) * scale;
            pushOutTaperedCapsule(_vPush, _pSpine, _pPelvis, 0.118 * scale + pad, 0.143 * scale + pad);
            if (wL.thighW > 0.2) {
              const sW = 0.72 + 0.28 * wL.thighW;
              pushOutTaperedCapsule(_vPush, _pLThigh, _pLCalf, (0.096 * scale + pad) * sW, (0.08 * scale + pad) * sW, _vColOutDir, _pPelvis);
            }
            if (wL.calfW > 0.35) {
              const sW = 0.75 + 0.25 * wL.calfW;
              pushOutTaperedCapsule(_vPush, _pLCalf, _pLFoot, (0.072 * scale + pad) * sW, (0.048 * scale + pad) * sW, _vColOutDir, _pPelvis);
            }
            if (wR.thighW > 0.2) {
              const sW = 0.72 + 0.28 * wR.thighW;
              pushOutTaperedCapsule(_vPush, _pRThigh, _pRCalf, (0.096 * scale + pad) * sW, (0.08 * scale + pad) * sW, _vColOutDir, _pPelvis);
            }
            if (wR.calfW > 0.35) {
              const sW = 0.75 + 0.25 * wR.calfW;
              pushOutTaperedCapsule(_vPush, _pRCalf, _pRFoot, (0.072 * scale + pad) * sW, (0.048 * scale + pad) * sW, _vColOutDir, _pPelvis);
            }
          }

          // Inextensible chiffon fabric guard: prevent any single ring vertex from jumping > maxRingEdge from ring above
          const ux = pass === 0 ? work[iu] : (r === 1 ? work[iu] : smooth[iu]);
          const uy = pass === 0 ? work[iu + 1] : (r === 1 ? work[iu + 1] : smooth[iu + 1]);
          const uz = pass === 0 ? work[iu + 2] : (r === 1 ? work[iu + 2] : smooth[iu + 2]);
          const ex = _vPush.x - ux;
          const ey = _vPush.y - uy;
          const ez = _vPush.z - uz;
          const eLen = Math.hypot(ex, ey, ez);
          if (eLen > maxRingEdge && eLen > 1e-5) {
            const sc = maxRingEdge / eLen;
            _vPush.set(ux + ex * sc, uy + ey * sc, uz + ez * sc);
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
    cameraWorldPos?: THREE.Vector3,
  ) => {
    _vAnchor.copy(st.anchorOffsetLocal).multiplyScalar(scale).applyQuaternion(waistQuat).add(waistPos);
    // Outward flank direction in world space so snapped & animated streamers always drape cleanly OUTSIDE the skirt/thighs!
    _vOutRef.set(st.anchorOffsetLocal.x, 0, st.anchorOffsetLocal.z).applyQuaternion(_qWaistYaw);
    if (_vOutRef.lengthSq() > 1e-5) _vOutRef.normalize();
    else _vOutRef.set(0.8, 0, 0.6).normalize();

    const pts = st.points;
    const prev = st.prevPoints;
    const rest = st.restLen * scale;

    const enforceStreamerCollision = (b: THREE.Vector3, prevNode?: THREE.Vector3) => {
      if (hasLegs) {
        const pad = 0.026 * scale;
        pushOutTaperedCapsule(b, _pSpine, _pPelvis, 0.122 * scale + pad, 0.136 * scale + pad);
        // Only push against grounded/low thighs (prevents lifted lunge knees from curling waist streamers into upward U-hooks!)
        if (_pLFoot.y < 0.28) {
          pushOutTaperedCapsule(b, _pLThigh, _pLCalf, 0.104 * scale + pad, 0.084 * scale + pad);
        }
        if (_pRFoot.y < 0.28) {
          pushOutTaperedCapsule(b, _pRThigh, _pRCalf, 0.104 * scale + pad, 0.084 * scale + pad);
        }
      }
      // Enforce natural downward gravity cascade so streamers NEVER curl back upward into a U-hook!
      if (prevNode && prevNode.y > 0.08 && b.y > prevNode.y - rest * 0.2) {
        b.y = prevNode.y - rest * 0.2;
      }
      if (b.y < 0.032) b.y = 0.032;
    };

    if (snap || _vAnchor.distanceToSquared(pts[0]) > 0.14) {
      pts[0].copy(_vAnchor);
      prev[0].copy(_vAnchor);
      for (let i = 1; i < STREAMER_SEGS; i++) {
        const frac = i / (STREAMER_SEGS - 1);
        const flare = (0.04 + 0.11 * frac) * scale;
        const y = Math.max(0.032, _vAnchor.y - i * rest * 0.94);
        pts[i].set(
          _vAnchor.x + _vOutRef.x * flare,
          y,
          _vAnchor.z + _vOutRef.z * flare,
        );
        enforceStreamerCollision(pts[i], pts[i - 1]);
        const a = pts[i - 1];
        const b = pts[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dy, dz);
        if (d > 1e-5) {
          const s = rest / d;
          b.set(a.x + dx * s, a.y + dy * s, a.z + dz * s);
          enforceStreamerCollision(b, a);
        }
        prev[i].copy(pts[i]);
      }
    } else {
      const safeDt = Math.min(Math.max(dt, 1 / 240), 0.04);
      const dtSq = safeDt * safeDt;
      const damp = Math.pow(0.86, safeDt * 60);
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

        const breezeX = Math.sin(elapsedSec * 2.3 + phaseOffset - i * 0.4) * 0.26 * frac + _vOutRef.x * 0.34 * frac;
        const breezeZ = Math.cos(elapsedSec * 1.85 + phaseOffset - i * 0.34) * 0.2 * frac + _vOutRef.z * 0.34 * frac;
        cur.x += vx + breezeX * dtSq;
        cur.y += vy - 4.2 * dtSq;
        cur.z += vz + breezeZ * dtSq;
      }

      for (let iter = 0; iter < 5; iter++) {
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
            b.set(a.x + _vOutRef.x * 0.005, a.y - rest, a.z + _vOutRef.z * 0.005);
          }
          enforceStreamerCollision(b, a);
        }
      }
    }

    const posAttr = st.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < STREAMER_SEGS; i++) {
      const p = pts[i];
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[Math.min(STREAMER_SEGS - 1, i + 1)];
      _vTan.subVectors(p1, p0);
      if (_vTan.lengthSq() < 1e-6) _vTan.set(0, -1, 0);
      else _vTan.normalize();

      // Orient silk streamer gracefully facing camera blended with outward flank normal (NEVER edge-on razor or stiff board!)
      if (cameraWorldPos) {
        _vViewDir.subVectors(cameraWorldPos, p);
        if (_vViewDir.lengthSq() > 1e-4) _vViewDir.normalize();
        else _vViewDir.copy(_vOutRef);
        _vViewDir.lerp(_vOutRef, 0.35).normalize();
      } else {
        _vViewDir.copy(_vOutRef);
      }

      _vSide.crossVectors(_vTan, _vViewDir);
      if (_vSide.lengthSq() < 1e-4) _vSide.crossVectors(_vTan, _vUp);
      _vSide.normalize();

      const frac = i / (STREAMER_SEGS - 1);
      const hw = st.halfWidth * scale * (0.78 + 0.24 * Math.sin(frac * Math.PI * 0.85)) * (1 - frac * 0.22);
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

  const update = (curRig: Bip01Rig, dt: number, elapsedSec: number, cameraWorldPos?: THREE.Vector3) => {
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

    // Measure live waist yaw for gravity-draped horizontal frame & spin-flare physics
    _vFwd.set(0, 0, 1).applyQuaternion(_qWaist);
    const curYaw = Math.atan2(_vFwd.x, _vFwd.z);
    _qWaistYaw.setFromAxisAngle(_vUp, curYaw);
    _qWaistYawInv.copy(_qWaistYaw).invert();

    let rawDYaw = curYaw - prevWaistYaw;
    if (rawDYaw > Math.PI) rawDYaw -= Math.PI * 2;
    if (rawDYaw < -Math.PI) rawDYaw += Math.PI * 2;

    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    const jumped =
      !initialized ||
      _pWaist.distanceToSquared(prevWaistPos) > 0.07 ||
      Math.abs(rawDYaw) > 0.85;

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

      const targetSpin = Math.min(0.16, yawSpeed * 0.032);
      spinFlare += (targetSpin - spinFlare) * (1 - Math.exp(-5.5 * safeDt));
    }

    const scale = curRig.avatarScale;

    // Position sculpted high-waist silk sash seamlessly on waist
    sashGroup.position.copy(_pWaist);
    sashGroup.quaternion.copy(_qWaist);
    sashGroup.scale.setScalar(scale);

    // Gather live leg bone world positions + yaw-local offsets for convex leg-envelope skirt draping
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

      _pPelvisLoc.copy(_pPelvis).sub(_pWaist).applyQuaternion(_qWaistYawInv);
      _pLThighLoc.copy(_pLThigh).sub(_pWaist).applyQuaternion(_qWaistYawInv);
      _pRThighLoc.copy(_pRThigh).sub(_pWaist).applyQuaternion(_qWaistYawInv);
      _pLCalfLoc.copy(_pLCalf).sub(_pWaist).applyQuaternion(_qWaistYawInv);
      _pRCalfLoc.copy(_pRCalf).sub(_pWaist).applyQuaternion(_qWaistYawInv);
      _pLFootLoc.copy(_pLFoot).sub(_pWaist).applyQuaternion(_qWaistYawInv);
      _pRFootLoc.copy(_pRFoot).sub(_pWaist).applyQuaternion(_qWaistYawInv);
    }

    updateSkirtLayer(innerSkirt, _pWaist, _qWaist, scale, elapsedSec, hasLegs);
    updateSkirtLayer(outerSkirt, _pWaist, _qWaist, scale, elapsedSec, hasLegs);
    updateStreamer(streamerA, _pWaist, _qWaist, scale, safeDt, elapsedSec, 0.0, hasLegs, jumped, cameraWorldPos);
    updateStreamer(streamerB, _pWaist, _qWaist, scale, safeDt, elapsedSec, 1.4, hasLegs, jumped, cameraWorldPos);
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

    if (hairMat) {
      hairMat.color.set(dark ? '#F0EAE4' : '#E2DCD6');
      hairMat.envMapIntensity = dark ? 0.45 : 0.35;
      hairMat.needsUpdate = true;
    }
  };

  const dispose = () => {
    if (hairGroup && hairGroup.parent) {
      hairGroup.parent.remove(hairGroup);
    }
    for (const d of ownedDisposables) {
      d.dispose();
    }
  };

  return {
    worldGroup,
    hairGroup,
    update,
    setTheme,
    dispose,
  };
}
