import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export const DANCER_GLB_URL = '/models/dancer-female.glb';

interface CachedDancerAsset {
  templateScene: THREE.Group;
  enhancedBodyMap: THREE.CanvasTexture | null;
  enhancedBodyNormalMap: THREE.CanvasTexture | null;
  bodyRoughnessMap: THREE.CanvasTexture | null;
  enhancedHeadMap: THREE.CanvasTexture | null;
  headRoughnessMap: THREE.CanvasTexture | null;
  enhancedOpacityMap: THREE.CanvasTexture | null;
}

let cachedAssetPromise: Promise<CachedDancerAsset> | null = null;

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

// Precomputed 256-entry LUTs for warm luminous East-Asian porcelain-ivory studio skin grading
// (bit-identical to Math.pow per pixel across head & body, eliminating millions of pow() + array allocs!)
const SKIN_LUT_R = new Uint8Array(256);
const SKIN_LUT_G = new Uint8Array(256);
const SKIN_LUT_B = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  SKIN_LUT_R[i] = clampByte(Math.pow(i / 255, 0.96) * 255 * 1.02 + 3);
  SKIN_LUT_G[i] = clampByte(Math.pow(i / 255, 0.975) * 255 * 0.995 + 1.5);
  SKIN_LUT_B[i] = clampByte(Math.pow(i / 255, 0.995) * 255 * 0.975);
}

// Zero-allocation scalar HSL scratch (avoids allocating ~4.7M [h, s, l] tuples during cold texture synthesis)
let _hslHue = 0;
let _hslSat = 0;
function computeHueSat(r: number, g: number, b: number): void {
  const rn = r * (1 / 255);
  const gn = g * (1 / 255);
  const bn = b * (1 / 255);
  const max = rn > gn ? (rn > bn ? rn : bn) : gn > bn ? gn : bn;
  const min = rn < gn ? (rn < bn ? rn : bn) : gn < bn ? gn : bn;
  if (max === min) {
    _hslHue = 0;
    _hslSat = 0;
    return;
  }
  const d = max - min;
  const sum = max + min;
  _hslSat = sum > 1 ? d / (2 - sum) : d / sum;
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  _hslHue = h;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}

/**
 * Yields briefly to the browser event loop between heavy cold-load texture synthesis stages
 * so the loading spinner & main thread stay responsive on mobile CPUs (no-op in Node/Vitest).
 */
function yieldToMain(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Adaptive resolution cap for enhanced canvas textures:
 * - Mobile viewports (<768px): cap at 768px (still >2x oversampled on 390px phone screens while cutting
 *   JS pixel work & mobile GPU VRAM by ~44% vs 1024px).
 * - Desktop: up to 1536px for razor-sharp close-up portraits with ~44% less VRAM than 2048px.
 */
function getTargetColorResolution(srcW: number, srcH: number): [number, number] {
  const maxDim = isMobileViewport() ? 768 : 1536;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  return [Math.max(1, Math.round(srcW * scale)), Math.max(1, Math.round(srcH * scale))];
}

function createCanvasFromTexture(
  tex: THREE.Texture,
  maxDimOverride?: number,
): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
} | null {
  if (typeof document === 'undefined') return null;
  const img = tex.image as
    | HTMLImageElement
    | ImageBitmap
    | HTMLCanvasElement
    | OffscreenCanvas
    | undefined;
  if (!img) return null;
  const srcW = 'width' in img ? img.width : 0;
  const srcH = 'height' in img ? img.height : 0;
  if (!srcW || !srcH) return null;

  let [w, h] = getTargetColorResolution(srcW, srcH);
  if (maxDimOverride && Math.max(srcW, srcH) > maxDimOverride) {
    const s = maxDimOverride / Math.max(srcW, srcH);
    w = Math.max(1, Math.round(srcW * s));
    h = Math.max(1, Math.round(srcH * s));
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
  return { canvas, ctx, w, h };
}

function wrapCanvasTexture(canvas: HTMLCanvasElement, sourceTex: THREE.Texture): THREE.CanvasTexture {
  const ct = new THREE.CanvasTexture(canvas);
  ct.flipY = sourceTex.flipY;
  ct.colorSpace = THREE.SRGBColorSpace;
  ct.wrapS = sourceTex.wrapS;
  ct.wrapT = sourceTex.wrapT;
  ct.anisotropy = 4;
  ct.needsUpdate = true;
  return ct;
}

function wrapLinearCanvasTexture(canvas: HTMLCanvasElement, sourceTex: THREE.Texture): THREE.CanvasTexture {
  const ct = new THREE.CanvasTexture(canvas);
  ct.flipY = sourceTex.flipY;
  ct.colorSpace = THREE.NoColorSpace;
  ct.wrapS = sourceTex.wrapS;
  ct.wrapT = sourceTex.wrapT;
  ct.anisotropy = 4;
  ct.needsUpdate = true;
  return ct;
}

/**
 * Cleanly removes Rocketbox Female_Adult_03's chunky casual plastic bracelets from the
 * right wrist by filtering out their isolated UV island triangles (v > 0.84, u in 0.34..0.66).
 * The underlying bare forearm/wrist mesh is 100% continuous, leaving graceful classical dancer wrists.
 */
export function stripWristBraceletTriangles(geometry: THREE.BufferGeometry): number {
  const index = geometry.getIndex();
  const uv = geometry.getAttribute('uv');
  if (!index || !uv) return 0;

  const isBraceletVert = (vi: number): boolean => {
    const u = uv.getX(vi);
    const v = uv.getY(vi);
    return v > 0.84 && u > 0.34 && u < 0.66;
  };

  const src = index.array;
  const kept: number[] = [];
  let removedTris = 0;

  for (let i = 0; i < src.length; i += 3) {
    const a = src[i];
    const b = src[i + 1];
    const c = src[i + 2];
    if (isBraceletVert(a) && isBraceletVert(b) && isBraceletVert(c)) {
      removedTris++;
      continue;
    }
    kept.push(a, b, c);
  }

  if (removedTris > 0) {
    const nextIdx =
      src instanceof Uint32Array ? new Uint32Array(kept) : new Uint16Array(kept);
    geometry.setIndex(new THREE.BufferAttribute(nextIdx, 1));
  }
  return removedTris;
}

/**
 * Cleanly removes Rocketbox Female_Adult_03's bulky detached casual hip-belt bow & dangling ribbon
 * tails (317 overlay tris) which sit strictly over continuous underlying bodice geometry.
 * NOTE: The upper-shoulder strap triangles (comp 10/11) form part of the watertight shoulder shell
 * with NO underlying skin behind them, so they MUST be preserved and seamlessly re-textured into
 * our continuous 月白素绉缎 silk bodice (eliminating any see-through shoulder holes in Dark mode!).
 */
export function stripCasualCostumeOverlayTriangles(geometry: THREE.BufferGeometry): number {
  const index = geometry.getIndex();
  const uv = geometry.getAttribute('uv');
  if (!index || !uv) return 0;

  const isHipBowVert = (vi: number): boolean => {
    const u = uv.getX(vi);
    const v = uv.getY(vi);
    return (
      (u > 0.285 && u < 0.382 && v > 0.145 && v < 0.295) ||
      (u > 0.644 && u < 0.725 && v > 0.145 && v < 0.295) ||
      (u > 0.318 && u < 0.362 && v > 0.698 && v < 0.752)
    );
  };

  const src = index.array;
  const kept: number[] = [];
  let removedTris = 0;

  for (let i = 0; i < src.length; i += 3) {
    const a = src[i];
    const b = src[i + 1];
    const c = src[i + 2];
    if (isHipBowVert(a) && isHipBowVert(b) && isHipBowVert(c)) {
      removedTris++;
      continue;
    }
    kept.push(a, b, c);
  }

  if (removedTris > 0) {
    const nextIdx =
      src instanceof Uint32Array ? new Uint32Array(kept) : new Uint16Array(kept);
    geometry.setIndex(new THREE.BufferAttribute(nextIdx, 1));
  }
  return removedTris;
}

/**
 * Safely de-interleaves a Meshopt-quantized / normalized InterleavedBufferAttribute `position`
 * into a standalone Float32Array BufferAttribute so surgical vertex edits never corrupt shared
 * interleaved UV/normal/skinWeight buffers.
 */
function ensureMutableFloatPosition(geom: THREE.BufferGeometry): THREE.BufferAttribute | null {
  const pos = geom.getAttribute('position');
  if (!pos) return null;
  if (
    pos instanceof THREE.BufferAttribute &&
    pos.array instanceof Float32Array &&
    !pos.normalized
  ) {
    return pos;
  }
  const f32 = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    f32[i * 3] = pos.getX(i);
    f32[i * 3 + 1] = pos.getY(i);
    f32[i * 3 + 2] = pos.getZ(i);
  }
  const attr = new THREE.BufferAttribute(f32, 3);
  geom.setAttribute('position', attr);
  return attr;
}

function ensureMutableFloatNormal(geom: THREE.BufferGeometry): THREE.BufferAttribute | null {
  const nrm = geom.getAttribute('normal');
  if (!nrm) return null;
  if (
    nrm instanceof THREE.BufferAttribute &&
    nrm.array instanceof Float32Array &&
    !nrm.normalized
  ) {
    return nrm;
  }
  const f32 = new Float32Array(nrm.count * 3);
  for (let i = 0; i < nrm.count; i++) {
    f32[i * 3] = nrm.getX(i);
    f32[i * 3 + 1] = nrm.getY(i);
    f32[i * 3 + 2] = nrm.getZ(i);
  }
  const attr = new THREE.BufferAttribute(f32, 3);
  geom.setAttribute('normal', attr);
  return attr;
}

/**
 * Computes exact linear bind-pose skinning matrix:
 * M_skin = mesh.matrixWorld * mesh.bindMatrixInverse * sum(w_k * B_k * invB_k) * mesh.bindMatrix
 * for a single vertex of a SkinnedMesh (matches SkinnedMesh.applyBoneTransform to <1e-7).
 */
function computeVertexWorldSkinMatrix(
  mesh: THREE.SkinnedMesh,
  vi: number,
  outMat: THREE.Matrix4,
): boolean {
  const skinIdx = mesh.geometry.getAttribute('skinIndex');
  const skinWt = mesh.geometry.getAttribute('skinWeight');
  if (!skinIdx || !skinWt || !mesh.skeleton) return false;

  const bones = mesh.skeleton.bones;
  const invs = mesh.skeleton.boneInverses;
  const tmpM = new THREE.Matrix4();
  const accum = new Float32Array(16);

  const idxs = [skinIdx.getX(vi), skinIdx.getY(vi), skinIdx.getZ(vi), skinIdx.getW(vi)];
  const wts = [skinWt.getX(vi), skinWt.getY(vi), skinWt.getZ(vi), skinWt.getW(vi)];
  let totalW = 0;

  for (let k = 0; k < 4; k++) {
    const w = wts[k];
    if (w <= 1e-6) continue;
    const bi = idxs[k];
    if (bi < 0 || bi >= bones.length) continue;
    tmpM.multiplyMatrices(bones[bi].matrixWorld, invs[bi]);
    const e = tmpM.elements;
    for (let m = 0; m < 16; m++) accum[m] += e[m] * w;
    totalW += w;
  }
  if (totalW < 1e-5) return false;
  outMat.fromArray(accum);
  outMat.premultiply(mesh.bindMatrixInverse);
  outMat.premultiply(mesh.matrixWorld);
  outMat.multiply(mesh.bindMatrix);
  return true;
}

/**
 * Smoothly tapers Rocketbox's loose bootcut jeans calf AND wide ankle cuff hem radially inward
 * toward the calf-to-foot leg bone axis (and lifts the dragging back-heel overhang up to the
 * slipper collar) so her legs read as sleek, elongated classical dance tights with ZERO bell-bottom flare!
 */
export function taperDanceLeggingsGeometry(bodyMesh: THREE.SkinnedMesh): number {
  const geom = bodyMesh.geometry;
  const pos = ensureMutableFloatPosition(geom);
  const uv = geom.getAttribute('uv');
  if (!pos || !uv || !bodyMesh.skeleton) return 0;

  const boneByName = new Map<string, THREE.Bone>();
  for (const b of bodyMesh.skeleton.bones) boneByName.set(b.name, b);

  const lCalf = boneByName.get('Bip01_L_Calf');
  const lFoot = boneByName.get('Bip01_L_Foot');
  const rCalf = boneByName.get('Bip01_R_Calf');
  const rFoot = boneByName.get('Bip01_R_Foot');
  if (!lCalf || !lFoot || !rCalf || !rFoot) return 0;

  const pLC = new THREE.Vector3();
  const pLF = new THREE.Vector3();
  const pRC = new THREE.Vector3();
  const pRF = new THREE.Vector3();
  lCalf.getWorldPosition(pLC);
  lFoot.getWorldPosition(pLF);
  rCalf.getWorldPosition(pRC);
  rFoot.getWorldPosition(pRF);

  const vLocal = new THREE.Vector3();
  const vWorld = new THREE.Vector3();
  const vAxis = new THREE.Vector3();
  const vClosest = new THREE.Vector3();
  const skinMat = new THREE.Matrix4();
  const invSkinMat = new THREE.Matrix4();

  let taperedCount = 0;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    // Dedicated pants UV islands only (strictly excludes shoes, foot skin, and tunic; 0 bridging tris)
    const isRightLeg = u < 0.305 && v > 0.6;
    const isLeftLeg = u > 0.695 && v > 0.6;
    if (!isRightLeg && !isLeftLeg) continue;

    vLocal.fromBufferAttribute(pos, i);
    vWorld.copy(vLocal);
    bodyMesh.applyBoneTransform(i, vWorld);
    vWorld.applyMatrix4(bodyMesh.matrixWorld);

    // Taper continuously from below knee (y=0.46) ALL THE WAY down to the bottom jeans cuff hem (y=0.02)!
    if (vWorld.y > 0.46) continue;

    const segA = isLeftLeg ? pLC : pRC;
    const segB = isLeftLeg ? pLF : pRF;
    vAxis.subVectors(segB, segA);
    const segLenSq = vAxis.lengthSq();
    if (segLenSq < 1e-6) continue;
    const t = Math.max(0, Math.min(1, vWorld.clone().sub(segA).dot(vAxis) / segLenSq));
    vClosest.copy(segA).addScaledVector(vAxis, t);

    const dx = vWorld.x - vClosest.x;
    const dz = vWorld.z - vClosest.z;
    const rad = Math.hypot(dx, dz);
    if (rad < 1e-5) continue;

    // 1. Sleek calf taper from knee (y=0.46) down through lower shin (y=0.12)
    const upperFade = smoothstep(0.46, 0.28, vWorld.y);
    let pull = 0.22 * upperFade;

    // 2. Eliminate flared 2005 bootcut jeans cuff (y < 0.135) by hugging smoothly to an anatomical dancer ankle
    //    (rx ~ 3.9cm, front instep rz ~ 4.7cm, back heel rz ~ 4.15cm — strictly clears the 3.6cm inner foot/slipper!)
    if (vWorld.y < 0.135) {
      const cuffZone = smoothstep(0.135, 0.082, vWorld.y);
      const dirX = dx / rad;
      const dirZ = dz / rad;
      const targetRx = 0.0385;
      const targetRz = dz >= 0 ? 0.0475 : 0.0415;
      const targetR = 1 / Math.hypot(dirX / targetRx, dirZ / targetRz);
      if (rad > targetR) {
        const neededPull = (rad - targetR) / rad;
        // Blend cleanly from shin taper into full fitted ankle cuff so zero bell-bottom flare remains!
        pull = Math.max(pull, neededPull * (0.25 + 0.68 * cuffZone));
      }
      // Gently lift dragging back-heel bootcut cuff overhang (y < 0.056) cleanly up to the satin slipper collar
      if (vWorld.y < 0.056) {
        vWorld.y = 0.054 + (vWorld.y - 0.025) * 0.22;
      }
    }

    if (pull < 0.005) continue;

    vWorld.x = vClosest.x + dx * (1 - pull);
    vWorld.z = vClosest.z + dz * (1 - pull);

    if (!computeVertexWorldSkinMatrix(bodyMesh, i, skinMat)) continue;
    if (Math.abs(skinMat.determinant()) < 1e-12) continue;
    invSkinMat.copy(skinMat).invert();
    vLocal.copy(vWorld).applyMatrix4(invSkinMat);
    pos.setXYZ(i, vLocal.x, vLocal.y, vLocal.z);
    taperedCount++;
  }

  if (taperedCount > 0) {
    pos.needsUpdate = true;
  }
  return taperedCount;
}

/**
 * Tailors Rocketbox's choppy neck-covering bob hair into a sleek pulled-up classical dancer hairline:
 * 1. Strips the 4 detached dangling nape bob-hair chunks on f003_head (313 tris, strictly preserving eyes/mouth/face/neck).
 * 2. Gently tucks zero-morph-delta lower rear-bob shell vertices smoothly inward so the back profile
 *    sweeps gracefully up into the sculpted 3D Classical Chinese Dancer Chignon Bun, revealing her slender swan neck.
 */
export function tailorClassicalHeadGeometry(headMesh: THREE.SkinnedMesh): {
  strippedNapeTris: number;
  tuckedShellVerts: number;
} {
  const geom = headMesh.geometry;
  const pos = ensureMutableFloatPosition(geom);
  const uv = geom.getAttribute('uv');
  const idx = geom.getIndex();
  if (!pos || !uv || !idx) return { strippedNapeTris: 0, tuckedShellVerts: 0 };

  const v3 = new THREE.Vector3();
  const worldPos = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    headMesh.applyBoneTransform(i, v3);
    v3.applyMatrix4(headMesh.matrixWorld);
    worldPos[i * 3] = v3.x;
    worldPos[i * 3 + 1] = v3.y;
    worldPos[i * 3 + 2] = v3.z;
  }

  // 1. Strip ALL 4 detached dangling nape bob-hair chunks (v > 0.65, u > 0.12, rear Z < -0.02, NEVER eyeballs at Z > 0!)
  const isDanglingNapeHairVert = (vi: number): boolean => {
    const u = uv.getX(vi);
    const v = uv.getY(vi);
    const wz = worldPos[vi * 3 + 2];
    const isEye = u > 0.195 && u < 0.345 && v > 0.845 && wz > 0.0;
    if (isEye || v < 0.65 || u < 0.12) return false;
    return wz < -0.02;
  };

  const src = idx.array;
  const kept: number[] = [];
  let strippedNapeTris = 0;
  for (let i = 0; i < src.length; i += 3) {
    const a = src[i];
    const b = src[i + 1];
    const c = src[i + 2];
    if (isDanglingNapeHairVert(a) && isDanglingNapeHairVert(b) && isDanglingNapeHairVert(c)) {
      strippedNapeTris++;
      continue;
    }
    kept.push(a, b, c);
  }
  if (strippedNapeTris > 0) {
    const nextIdx =
      src instanceof Uint32Array ? new Uint32Array(kept) : new Uint16Array(kept);
    geom.setIndex(new THREE.BufferAttribute(nextIdx, 1));
  }

  // 2. Topologically isolate the outer hanging lower-bob hair curtain (zero-morph-delta shell hanging
  //    below the jawline on BOTH sides & back of neck) via edge flood-fill from its open bottom hem,
  //    leaving 100% of the inner neck skin cylinder, jawline, ears, and morph-target facial vertices untouched!
  const morphPosList = (geom.morphAttributes.position ?? []) as THREE.BufferAttribute[];
  const hasMorph = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    for (let m = 0; m < morphPosList.length; m++) {
      const mp = morphPosList[m];
      if (
        Math.abs(mp.getX(i)) > 1e-4 ||
        Math.abs(mp.getY(i)) > 1e-4 ||
        Math.abs(mp.getZ(i)) > 1e-4
      ) {
        hasMorph[i] = 1;
        break;
      }
    }
  }

  const adj: number[][] = Array.from({ length: pos.count }, () => []);
  const finalIdx = geom.getIndex()!.array;
  for (let i = 0; i < finalIdx.length; i += 3) {
    const a = finalIdx[i];
    const b = finalIdx[i + 1];
    const c = finalIdx[i + 2];
    adj[a].push(b, c);
    adj[b].push(a, c);
    adj[c].push(a, b);
  }

  const NECK_CENTER_Z = -0.062;
  const outerBobCurtain = new Uint8Array(pos.count);
  const queue: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    if (hasMorph[i]) continue;
    const v = uv.getY(i);
    if (v >= 0.505) continue;
    const wx = worldPos[i * 3];
    const wy = worldPos[i * 3 + 1];
    const wz = worldPos[i * 3 + 2];
    const rNeck = Math.hypot(wx, wz - NECK_CENTER_Z);
    if (wy >= 1.47 && wy < 1.515 && wz < -0.028 && rNeck > 0.057) {
      outerBobCurtain[i] = 1;
      queue.push(i);
    }
  }
  while (queue.length > 0) {
    const cur = queue.pop()!;
    const nbs = adj[cur];
    for (let k = 0; k < nbs.length; k++) {
      const nb = nbs[k];
      if (outerBobCurtain[nb] || hasMorph[nb]) continue;
      const v = uv.getY(nb);
      const wy = worldPos[nb * 3 + 1];
      const wz = worldPos[nb * 3 + 2];
      // Strictly stop below the ear/cheek split (y=1.565) so zero inner neck/jaw vertices leak in
      if (v < 0.51 && wy >= 1.47 && wy < 1.564 && wz < -0.028) {
        outerBobCurtain[nb] = 1;
        queue.push(nb);
      }
    }
  }

  // Tuck the isolated lower side+rear bob curtain cleanly behind the jawline & flush into the occipital nape
  // (completely eliminating the two dark neck-side slivers while sealing watertight into the top of the neck!),
  // and gently sleeken the transition ring just above it (y in 1.564..1.595) into our sculpted chignon bun.
  const skinMat = new THREE.Matrix4();
  const invSkinMat = new THREE.Matrix4();
  const vLocal = new THREE.Vector3();
  const movedMask = new Uint8Array(pos.count);
  let tuckedShellVerts = 0;

  for (let i = 0; i < pos.count; i++) {
    if (hasMorph[i]) continue;
    const wx = worldPos[i * 3];
    const wy = worldPos[i * 3 + 1];
    const wz = worldPos[i * 3 + 2];

    if (outerBobCurtain[i]) {
      const hNorm = smoothstep(1.482, 1.554, wy);
      const dz = wz - NECK_CENTER_Z;
      const curR = Math.hypot(wx, dz);
      // Bottom hem tucks neatly inside the 0.044m neck top rim (0.036m), widening gracefully to 0.052m behind jaw/ear
      const targetR = 0.036 + 0.016 * hNorm;
      const radScale = curR > 1e-4 ? Math.min(1, targetR / curR) : 1;
      let nx = wx * radScale;
      const nz = NECK_CENTER_Z + dz * radScale;
      // Extra lateral guarantee on forward-side bob edges so ZERO sliver can peek beside her jawline/neck
      const maxAbsX = 0.035 + 0.015 * hNorm;
      if (Math.abs(nx) > maxAbsX) {
        nx = Math.sign(nx) * maxAbsX;
      }
      // Lift hanging bottom curtain cleanly up to the classical pulled-up occipital nape hairline
      const ny = Math.max(wy + 0.014 * (1 - hNorm), 1.518 + 0.038 * hNorm);
      v3.set(nx, ny, nz);
    } else {
      // Gentle transition sleekening on the rear lower occiput just above the tucked curtain
      const v = uv.getY(i);
      if (v >= 0.48 || wz > -0.042 || wy > 1.595 || wy < 1.555) continue;
      const dz = wz - NECK_CENTER_Z;
      const curR = Math.hypot(wx, dz);
      if (curR < 0.068) continue;
      const rearWeight = smoothstep(-0.04, -0.095, wz);
      const bandWeight = smoothstep(1.595, 1.564, wy);
      const tuck = rearWeight * bandWeight * 0.22;
      if (tuck < 0.01) continue;
      v3.set(
        wx * (1 - tuck * 0.85),
        wy + 0.008 * tuck,
        NECK_CENTER_Z + dz * (1 - tuck),
      );
    }

    if (!computeVertexWorldSkinMatrix(headMesh, i, skinMat)) continue;
    if (Math.abs(skinMat.determinant()) < 1e-12) continue;
    invSkinMat.copy(skinMat).invert();
    vLocal.copy(v3).applyMatrix4(invSkinMat);
    pos.setXYZ(i, vLocal.x, vLocal.y, vLocal.z);
    movedMask[i] = 1;
    tuckedShellVerts++;
  }

  if (tuckedShellVerts > 0) {
    pos.needsUpdate = true;
    // Recompute smooth area-weighted vertex normals ONLY on the tucked zero-morph hair vertices
    // (preserves 100% of facial/morph-target normals untouched while keeping rim lighting silky-smooth!)
    const nrm = ensureMutableFloatNormal(geom);
    if (nrm) {
      const accum = new Float32Array(pos.count * 3);
      const pA = new THREE.Vector3();
      const pB = new THREE.Vector3();
      const pC = new THREE.Vector3();
      const e1 = new THREE.Vector3();
      const e2 = new THREE.Vector3();
      const fn = new THREE.Vector3();
      for (let i = 0; i < finalIdx.length; i += 3) {
        const a = finalIdx[i];
        const b = finalIdx[i + 1];
        const c = finalIdx[i + 2];
        if (!movedMask[a] && !movedMask[b] && !movedMask[c]) continue;
        pA.fromBufferAttribute(pos, a);
        pB.fromBufferAttribute(pos, b);
        pC.fromBufferAttribute(pos, c);
        e1.subVectors(pB, pA);
        e2.subVectors(pC, pA);
        fn.crossVectors(e1, e2);
        if (movedMask[a]) {
          accum[a * 3] += fn.x;
          accum[a * 3 + 1] += fn.y;
          accum[a * 3 + 2] += fn.z;
        }
        if (movedMask[b]) {
          accum[b * 3] += fn.x;
          accum[b * 3 + 1] += fn.y;
          accum[b * 3 + 2] += fn.z;
        }
        if (movedMask[c]) {
          accum[c * 3] += fn.x;
          accum[c * 3 + 1] += fn.y;
          accum[c * 3 + 2] += fn.z;
        }
      }
      for (let i = 0; i < pos.count; i++) {
        if (!movedMask[i]) continue;
        const nx = accum[i * 3];
        const ny = accum[i * 3 + 1];
        const nz = accum[i * 3 + 2];
        const len = Math.hypot(nx, ny, nz);
        if (len > 1e-6) {
          nrm.setXYZ(i, nx / len, ny / len, nz / len);
        }
      }
      nrm.needsUpdate = true;
    }
  }

  return { strippedNapeTris, tuckedShellVerts };
}

/**
 * Strips low choppy neck-dangling hair strand cards (minY < 1.51) from f003_opacity
 * while strictly preserving 100% of eyelashes, upper crown hair wisps, forehead bangs,
 * and delicate face-framing temple strands.
 */
export function trimLowBobHairCards(opacityMesh: THREE.SkinnedMesh): number {
  const geom = opacityMesh.geometry;
  const pos = geom.getAttribute('position');
  const idx = geom.getIndex();
  if (!pos || !idx) return 0;

  const arr = idx.array;
  const nV = pos.count;
  const parent = new Int32Array(nV);
  for (let i = 0; i < nV; i++) parent[i] = i;
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };
  for (let i = 0; i < arr.length; i += 3) {
    union(arr[i], arr[i + 1]);
    union(arr[i + 1], arr[i + 2]);
  }

  const v3 = new THREE.Vector3();
  const compBounds = new Map<number, { minY: number; minZ: number; maxZ: number }>();
  for (let i = 0; i < nV; i++) {
    v3.fromBufferAttribute(pos, i);
    opacityMesh.applyBoneTransform(i, v3);
    v3.applyMatrix4(opacityMesh.matrixWorld);
    const r = find(i);
    const b = compBounds.get(r);
    if (!b) {
      compBounds.set(r, { minY: v3.y, minZ: v3.z, maxZ: v3.z });
    } else {
      if (v3.y < b.minY) b.minY = v3.y;
      if (v3.z < b.minZ) b.minZ = v3.z;
      if (v3.z > b.maxZ) b.maxZ = v3.z;
    }
  }

  const kept: number[] = [];
  let removedTris = 0;
  for (let i = 0; i < arr.length; i += 3) {
    const a = arr[i];
    const b = arr[i + 1];
    const c = arr[i + 2];
    const bounds = compBounds.get(find(a));
    // Strip ALL choppy jaw/ear/nape dangling bob cards (minY < 1.585 and rear/side maxZ < 0.025)
    // while strictly keeping 100% of eyelashes (z > 0.038), forehead bangs (maxZ >= 0.025), and crown hair (minY >= 1.585)
    if (bounds && bounds.minY < 1.585 && bounds.maxZ < 0.025) {
      removedTris++;
      continue;
    }
    kept.push(a, b, c);
  }

  if (removedTris > 0) {
    const nextIdx =
      arr instanceof Uint32Array ? new Uint32Array(kept) : new Uint16Array(kept);
    geom.setIndex(new THREE.BufferAttribute(nextIdx, 1));
  }
  return removedTris;
}

/**
 * Wraps a compact 512x512 linear roughness pixel buffer directly into a CanvasTexture
 * (avoids allocating a full 1536x1536 RGBA roughness buffer + intermediate canvas copy during cold load).
 */
function buildDirectRoughnessTexture(
  roughData: Uint8ClampedArray,
  rw: number,
  rh: number,
  sourceTex: THREE.Texture,
): THREE.CanvasTexture | null {
  const outCanvas = document.createElement('canvas');
  outCanvas.width = rw;
  outCanvas.height = rh;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;
  const img = outCtx.createImageData(rw, rh);
  img.data.set(roughData);
  outCtx.putImageData(img, 0, 0);
  return wrapLinearCanvasTexture(outCanvas, sourceTex);
}

/**
 * Transforms Rocketbox Female_Adult_03 body texture into authentic Chinese Classical Dance
 * couture studio practice attire (新中式古典舞水墨仙纱练功服):
 * - Smooth 月白 (moonlight silk crepe) fitted bodice with subtle Chinese cross-collar lapel (交领右衽),
 *   3 delicate pearl-jade frog buttons (盘扣), and 烟青雾黛 soft silk transition below the natural waist
 *   (old ribbed camisole smocking & low-rise belt completely erased!)
 * - Translucent 月白/青瓷薄纱 sheer silk organza yoke over collarbone/shoulders with classical mandarin collar
 *   V-neck opening & 7分 misty sheer sleeves tapering gracefully below the elbow
 * - Clean spotless forearms & wrists (tattoo and bracelet stripe fully removed)
 * - Ethereal misty celadon-slate (烟青雾黛丝光) tapered dance tights harmonizing smoothly with the gauze skirt hem
 * - Deep 黛青墨缎 soft satin dance slippers with delicate criss-cross elastic instep straps
 */
async function enhanceBodyTexture(sourceTex: THREE.Texture): Promise<{
  colorMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
}> {
  const prep = createCanvasFromTexture(sourceTex);
  if (!prep) return { colorMap: null, roughnessMap: null };
  const { canvas, ctx, w, h } = prep;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Compact 512x512 roughness target written directly with zero full-res roughness allocation
  const rw = Math.min(512, w);
  const rh = Math.min(512, h);
  const rData = new Uint8ClampedArray(rw * rh * 4);
  const rxMap = new Uint16Array(w);
  for (let x = 0; x < w; x++) {
    rxMap[x] = Math.min(rw - 1, Math.floor((x * rw) / w));
  }
  const setRoughXY = (rRowOff: number, x: number, val01: number) => {
    const rIdx = (rRowOff + rxMap[x]) * 4;
    const b = clampByte(val01 * 255);
    rData[rIdx] = b;
    rData[rIdx + 1] = b;
    rData[rIdx + 2] = b;
    rData[rIdx + 3] = 255;
  };

  const getPixel = (px: number, py: number): [number, number, number] => {
    const cx = Math.max(0, Math.min(w - 1, Math.round(px)));
    const cy = Math.max(0, Math.min(h - 1, Math.round(py)));
    const idx = (cy * w + cx) * 4;
    return [data[idx], data[idx + 1], data[idx + 2]];
  };

  // Pass 1a: Cleanly inpaint right upper-arm floral tattoo (u: 0.244..0.332, v: 0.354..0.452)
  const tatX0 = Math.floor(0.244 * w);
  const tatX1 = Math.ceil(0.332 * w);
  const tatY0 = Math.floor(0.354 * h);
  const tatY1 = Math.ceil(0.452 * h);
  for (let y = tatY0; y <= tatY1; y++) {
    const ty = (y - tatY0) / Math.max(1, tatY1 - tatY0);
    const fy = Math.sin(ty * Math.PI);
    for (let x = tatX0; x <= tatX1; x++) {
      const tx = (x - tatX0) / Math.max(1, tatX1 - tatX0);
      const fx = Math.sin(tx * Math.PI);
      const feather = Math.min(1, fx * fy * 2.4);
      const [lr, lg, lb] = getPixel(tatX0 - 3, y);
      const [rr, rg, rb] = getPixel(tatX1 + 3, y);
      const [tr, tg, tb] = getPixel(x, tatY0 - 3);
      const [br, bg, bb] = getPixel(x, tatY1 + 3);
      const skinR = (lr * (1 - tx) + rr * tx) * 0.55 + (tr * (1 - ty) + br * ty) * 0.45;
      const skinG = (lg * (1 - tx) + rg * tx) * 0.55 + (tg * (1 - ty) + bg * ty) * 0.45;
      const skinB = (lb * (1 - tx) + rb * tx) * 0.55 + (tb * (1 - ty) + bb * ty) * 0.45;
      const idx = (y * w + x) * 4;
      data[idx] = clampByte(data[idx] * (1 - feather) + skinR * feather);
      data[idx + 1] = clampByte(data[idx + 1] * (1 - feather) + skinG * feather);
      data[idx + 2] = clampByte(data[idx + 2] * (1 - feather) + skinB * feather);
    }
  }

  // Pass 1b: Clean flat painted wrist stripe & bracelet contact shadow completely into seamless natural wrist skin
  const wbX0 = Math.floor(0.03 * w);
  const wbX1 = Math.ceil(0.118 * w);
  const wbY0 = Math.floor(0.275 * h);
  const wbY1 = Math.ceil(0.515 * h);
  for (let y = wbY0; y <= wbY1; y++) {
    const [lr, lg, lb] = getPixel(wbX0 - 4, y);
    const [rr, rg, rb] = getPixel(wbX1 + 5, y);
    for (let x = wbX0; x <= wbX1; x++) {
      const tx = (x - wbX0) / Math.max(1, wbX1 - wbX0);
      const idx = (y * w + x) * 4;
      const lum0 = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
      if (lum0 < 0.02) continue;
      // Smoothly overwrite the entire narrow bracelet UV band (u=0.036..0.088) and feather outer shadow
      const coreBand = smoothstep(0.032, 0.044, x / w) * (1 - smoothstep(0.084, 0.108, x / w));
      computeHueSat(data[idx], data[idx + 1], data[idx + 2]);
      const isBand = (_hslHue > 190 && _hslHue < 345 && _hslSat > 0.04) || data[idx] < 152;
      const blend = Math.max(coreBand, isBand ? 0.92 : 0);
      if (blend < 0.01) continue;
      const smoothTx = tx * tx * (3 - 2 * tx);
      const targetR = lr * (1 - smoothTx) + rr * smoothTx;
      const targetG = lg * (1 - smoothTx) + rg * smoothTx;
      const targetB = lb * (1 - smoothTx) + rb * smoothTx;
      data[idx] = clampByte(data[idx] * (1 - blend) + targetR * blend);
      data[idx + 1] = clampByte(data[idx + 1] * (1 - blend) + targetG * blend);
      data[idx + 2] = clampByte(data[idx + 2] * (1 - blend) + targetB * blend);
    }
  }

  // Pass 1c: O(1) sliding-window separable luminance blur strictly over the tunic X band (saves ~70% RAM & CPU!)
  const rad = Math.max(4, Math.round(w * 0.008));
  const xMinT = Math.floor(0.35 * w);
  const xMaxT = Math.ceil(0.65 * w);
  const bx0 = Math.max(0, xMinT - rad);
  const bx1 = Math.min(w - 1, xMaxT + rad);
  const bw = bx1 - bx0 + 1;
  const tmpLum = new Float32Array(bw * h);
  const blurLum = new Float32Array(bw * h);
  const rowLumBuf = new Float32Array(bw);
  // Horizontal O(1) sliding-sum pass only on tunic rows
  for (let y = 0; y < h; y++) {
    const v = y / h;
    if (!((v > 0.49 && v < 0.84) || v < 0.28)) continue;
    const imgRow = y * w;
    for (let lx = 0; lx < bw; lx++) {
      const i4 = (imgRow + bx0 + lx) * 4;
      rowLumBuf[lx] = (0.299 * data[i4] + 0.587 * data[i4 + 1] + 0.114 * data[i4 + 2]) * (1 / 255);
    }
    const bRow = y * bw;
    let sum = 0;
    let cnt = 0;
    const lxStart = xMinT - bx0;
    const lxEnd = xMaxT - bx0;
    const init0 = Math.max(0, lxStart - rad);
    const init1 = Math.min(bw - 1, lxStart + rad);
    for (let nx = init0; nx <= init1; nx++) {
      sum += rowLumBuf[nx];
      cnt++;
    }
    tmpLum[bRow + lxStart] = sum / cnt;
    for (let lx = lxStart + 1; lx < lxEnd; lx++) {
      const dropX = lx - rad - 1;
      if (dropX >= 0) {
        sum -= rowLumBuf[dropX];
        cnt--;
      }
      const addX = lx + rad;
      if (addX < bw) {
        sum += rowLumBuf[addX];
        cnt++;
      }
      tmpLum[bRow + lx] = sum / cnt;
    }
  }
  // Vertical O(1) sliding-sum pass across back-tunic & front-tunic vertical bands
  const vBands: Array<[number, number]> = [
    [0, Math.min(h, Math.ceil(0.27 * h))],
    [Math.floor(0.5 * h), Math.min(h, Math.ceil(0.83 * h))],
  ];
  const lxStart = xMinT - bx0;
  const lxEnd = xMaxT - bx0;
  for (const [yStart, yEnd] of vBands) {
    if (yStart >= yEnd) continue;
    for (let lx = lxStart; lx < lxEnd; lx++) {
      let sum = 0;
      let cnt = 0;
      const initY0 = Math.max(0, yStart - rad);
      const initY1 = Math.min(h - 1, yStart + rad);
      for (let ny = initY0; ny <= initY1; ny++) {
        sum += tmpLum[ny * bw + lx];
        cnt++;
      }
      blurLum[yStart * bw + lx] = sum / cnt;
      for (let y = yStart + 1; y < yEnd; y++) {
        const dropY = y - rad - 1;
        if (dropY >= 0) {
          sum -= tmpLum[dropY * bw + lx];
          cnt--;
        }
        const addY = y + rad;
        if (addY < h) {
          sum += tmpLum[addY * bw + lx];
          cnt++;
        }
        blurLum[y * bw + lx] = sum / cnt;
      }
    }
  }
  await yieldToMain();

  // Pass 2: Full Classical Chinese Dance Practice Couture Restyling (chunked yields keep mobile UI responsive!)
  let prevRy = -1;
  for (let y = 0; y < h; y++) {
    if (y > 0 && (y & 127) === 0) await yieldToMain();
    const v = y / h;
    const ry = Math.min(rh - 1, Math.floor((y * rh) / h));
    const writeRoughRow = ry !== prevRy;
    prevRy = ry;
    const rRowOff = ry * rw;
    const bRowOff = y * bw;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) * (1 / 255);
      const writeRough = writeRoughRow && (x === 0 || rxMap[x] !== rxMap[x - 1]);
      if (writeRough) setRoughXY(rRowOff, x, 0.58);

      // Watertight shoulder-panel UV islands (comp 10/11): unconditionally paint smooth 月白素绉缎 silk
      // including dark UV-edge padding pixels so raised shoulders never show dark flecks in Dark Mode!
      const isShoulderPanel =
        (u > 0.312 && u < 0.356 && v > 0.492 && v < 0.706) ||
        (u > 0.638 && u < 0.674 && v > 0.542 && v < 0.756);
      if (isShoulderPanel) {
        const shShade = lum > 0.02 ? Math.max(0.88, Math.min(1.03, 0.92 + (lum - 0.28) * 0.2)) : 0.95;
        data[idx] = clampByte(239 * shShade);
        data[idx + 1] = clampByte(242 * shShade);
        data[idx + 2] = clampByte(240 * shShade);
        if (writeRough) setRoughXY(rRowOff, x, 0.47);
        continue;
      }

      // Dedicated pants UV islands (100% exclusively leg vertices Y=0.028..0.940):
      // Paint unconditionally (including dark ankle crease shadows & UV padding) into flawless
      // silk-matte 烟青黛雾 classical dance tights harmonizing effortlessly with the 烟黛青 chiffon hem!
      const inPantsIsland = v > 0.585 && (u < 0.305 || u > 0.695);
      if (inPantsIsland) {
        const legV = smoothstep(0.61, 0.96, v);
        // Ultra-smooth sculptural silk-matte tone (completely erases 2005 jeans knee/calf wrinkles!)
        const toneShade =
          lum > 0.02 ? 0.95 + Math.max(-0.04, Math.min(0.06, (lum - 0.16) * 0.16)) : 0.95;
        // Ethereal misty celadon-pearl (#8897A3) under sheer skirt -> sleek smoke-indigo (#455362) at slender ankle
        const tightR = (136 * (1 - legV) + 69 * legV) * toneShade;
        const tightG = (151 * (1 - legV) + 83 * legV) * toneShade;
        const tightB = (163 * (1 - legV) + 98 * legV) * toneShade;
        data[idx] = clampByte(tightR);
        data[idx + 1] = clampByte(tightG);
        data[idx + 2] = clampByte(tightB);
        if (writeRough) setRoughXY(rRowOff, x, 0.58);
        continue;
      }

      if (lum < 0.015) continue;

      computeHueSat(r, g, b);
      const hue = _hslHue;
      const sat = _hslSat;

      // 2a. Purple camisole fabric -> Smooth Silk Crepe Chinese Classical Dance Bodice (月白素绉缎 + 交领右衽 + 烟青雾黛)
      const inPurpleHue = hue >= 252 && hue <= 345;
      const purpleWeight = inPurpleHue
        ? smoothstep(0.1, 0.24, sat) * smoothstep(252, 268, hue) * (1 - smoothstep(332, 345, hue))
        : 0;

      if (purpleWeight > 0.02) {
        // Shoe purple dot -> refined deep 黛青墨缎 satin ballet slipper
        const inShoeZone = v < 0.22 && (u < 0.31 || u > 0.69);
        if (inShoeZone) {
          const s = 0.72 + lum * 0.52;
          data[idx] = clampByte(r * (1 - purpleWeight) + 52 * s * purpleWeight);
          data[idx + 1] = clampByte(g * (1 - purpleWeight) + 62 * s * purpleWeight);
          data[idx + 2] = clampByte(b * (1 - purpleWeight) + 74 * s * purpleWeight);
          if (writeRough) setRoughXY(rRowOff, x, 0.46);
          continue;
        }

        // Suppress high-frequency horizontal elastic smocking & low-rise belt crease by blending strongly with blurred luminance
        const inFrontChestSmock = u > 0.35 && u < 0.65 && v > 0.51 && v < 0.74;
        const inBackChestSmock = u > 0.35 && u < 0.65 && v > 0.08 && v < 0.27;
        const bLum = x >= xMinT && x < xMaxT ? blurLum[bRowOff + (x - bx0)] : lum;
        const softL =
          inFrontChestSmock || inBackChestSmock
            ? lum * 0.14 + bLum * 0.86
            : lum * 0.4 + bLum * 0.6;
        const foldShade = Math.max(0.76, Math.min(1.04, 0.82 + (softL - 0.22) * 0.48));

        // Seamless transition directly behind our high-waist silk sash (v=0.668 front, v=0.136 back)
        // into soft misty celadon-pearl dance tights (matching upper-thigh tights so sheer gauze stays ethereal!)
        let belowWaistTights = 0;
        if (v > 0.656 && v < 0.86 && u > 0.358 && u < 0.638) {
          belowWaistTights = smoothstep(0.658, 0.678, v);
        } else if (v < 0.15 && u > 0.34 && u < 0.66) {
          belowWaistTights = smoothstep(0.148, 0.128, v);
        }

        // Subtle side-waist ink-celadon hourglass shading for elongated graceful dancer proportions
        const distFromMidU = Math.abs(u - 0.5);
        const sideContour = smoothstep(0.065, 0.145, distFromMidU) * 0.14;

        let baseR = 240 * (1 - belowWaistTights) + 138 * belowWaistTights;
        let baseG = 243 * (1 - belowWaistTights) + 153 * belowWaistTights;
        let baseB = 241 * (1 - belowWaistTights) + 165 * belowWaistTights;

        // Apply delicate hourglass celadon shading on bodice flanks (above waist only)
        if (belowWaistTights < 0.5) {
          const sc = sideContour * (1 - belowWaistTights * 2);
          baseR = baseR * (1 - sc) + 190 * sc;
          baseG = baseG * (1 - sc) + 212 * sc;
          baseB = baseB * (1 - sc) + 218 * sc;
        }

        let targetR = baseR * foldShade;
        let targetG = baseG * foldShade;
        let targetB = baseB * foldShade;
        let targetRough = 0.48 + belowWaistTights * 0.14;

        // Refined Classical Chinese Cross-Collar Right-Over-Left Lapel (交领右衽) + 3 Delicate Pearl Frog Clasps (盘扣)
        // Connects CONTINUOUSLY from the upper-chest V-collar at (u=0.500, v=0.516) with ZERO horizontal camisole bar!
        if (u > 0.36 && u < 0.64 && v > 0.505 && v < 0.672 && belowWaistTights < 0.3) {
          const tLapel = Math.max(0, Math.min(1, (v - 0.516) / 0.146));
          const lapelU = 0.502 - 0.098 * Math.pow(tLapel, 0.92);
          const distLapel = Math.abs(u - lapelU);

          // Subtle tonal shadow immediately beside overlapping lapel edge for real layered silk depth
          if (u < lapelU && lapelU - u < 0.015 && v > 0.518 && v < 0.664) {
            const sh = (1 - (lapelU - u) / 0.015) * 0.11;
            targetR *= 1 - sh;
            targetG *= 1 - sh;
            targetB *= 1 - sh * 0.85;
          }

          // Fine 烟黛青 + warm champagne-gold classical piping strictly along sweeping diagonal lapel
          if (distLapel < 0.0046 && v > 0.514 && v < 0.664) {
            const isGoldEdge = distLapel > 0.0026;
            if (isGoldEdge) {
              targetR = 212 * foldShade;
              targetG = 184 * foldShade;
              targetB = 138 * foldShade;
              targetRough = 0.34;
            } else {
              targetR = 96 * foldShade;
              targetG = 136 * foldShade;
              targetB = 152 * foldShade;
              targetRough = 0.42;
            }
          }

          // 3 Delicate Traditional Chinese Frog-Knot Clasps (素玉盘扣) along diagonal lapel
          const frogs: Array<[number, number]> = [
            [0.478, 0.55],
            [0.45, 0.59],
            [0.422, 0.63],
          ];
          for (const [fu, fv] of frogs) {
            const dKnot = Math.hypot((u - fu) * 1.15, v - fv);
            const dBar = Math.abs(v - fv) < 0.0019 && Math.abs(u - fu) < 0.012;
            if (dKnot < 0.004) {
              targetR = 232;
              targetG = 240;
              targetB = 236;
              targetRough = 0.22;
            } else if (dBar) {
              targetR = 88;
              targetG = 124;
              targetB = 140;
              targetRough = 0.4;
            }
          }
        }

        // Clean inner upper-bust cap (u=0.45..0.55, v=0.39..0.44) into matching warm porcelain / 月白 silk
        if (u > 0.44 && u < 0.56 && v > 0.38 && v < 0.445) {
          targetR = 232;
          targetG = 235;
          targetB = 233;
          targetRough = 0.5;
        }

        data[idx] = clampByte(r * (1 - purpleWeight) + targetR * purpleWeight);
        data[idx + 1] = clampByte(g * (1 - purpleWeight) + targetG * purpleWeight);
        data[idx + 2] = clampByte(b * (1 - purpleWeight) + targetB * purpleWeight);
        if (writeRough) setRoughXY(rRowOff, x, targetRough);
        continue;
      }

      // 2b. Refined deep 黛青墨缎 satin dance slippers (and upper-pants border v in 0.55..0.585)
      const inPantsBorder = v > 0.55 && v <= 0.585 && (u < 0.305 || u > 0.695);
      const inShoesZone = v < 0.22 && ((u > 0.16 && u < 0.31) || (u > 0.69 && u < 0.84));
      if ((inPantsBorder || inShoesZone) && lum < 0.44 && sat < 0.4) {
        if (inPantsBorder) {
          const toneShade = 0.95 + Math.max(-0.04, Math.min(0.06, (lum - 0.16) * 0.16));
          data[idx] = clampByte(136 * toneShade);
          data[idx + 1] = clampByte(151 * toneShade);
          data[idx + 2] = clampByte(163 * toneShade);
          if (writeRough) setRoughXY(rRowOff, x, 0.58);
        } else {
          // Refined deep 黛青墨缎 satin dance slippers (gracefully anchoring the slender misty-slate ankles)
          const shoeShade = Math.max(0.7, Math.min(1.18, 0.78 + lum * 0.72));
          data[idx] = clampByte(44 * shoeShade);
          data[idx + 1] = clampByte(52 * shoeShade);
          data[idx + 2] = clampByte(62 * shoeShade);
          if (writeRough) setRoughXY(rRowOff, x, 0.46);
        }
        continue;
      }

      // 2c. Warm skin regions (hands, forearms, chest/shoulders, foot instep) + Sheer Organza Yoke & 7分薄纱袖!
      if (hue <= 56 || hue >= 338) {
        if (lum > 0.2 && sat > 0.11 && sat < 0.7) {
          let sr = SKIN_LUT_R[r];
          let sg = SKIN_LUT_G[g];
          let sb = SKIN_LUT_B[b];
          let skinRough = 0.54;

          // Classical Chinese Couture Cross-Collar Wrap Bodice (交领右衽月白丝绸 + 7分青瓷薄纱袖)!
          const inUpperYokeArm = v > 0.262 && v < 0.532;
          if (inUpperYokeArm) {
            const absDU = Math.abs(u - 0.5);

            // Lift baked-in shoulder strap shadows & upper-back nape hair-shadow triangle cleanly before draping silk
            const inNapeTriangle = v > 0.29 && v < 0.415 && absDU < 0.068;
            const inStrapShadow = v > 0.27 && v < 0.52 && ((u > 0.385 && u < 0.455) || (u > 0.545 && u < 0.615));
            if ((inNapeTriangle || inStrapShadow) && lum < 0.64) {
              const lift = smoothstep(0.64, 0.3, lum) * (inNapeTriangle ? 0.8 : 0.62);
              sr = clampByte(sr + (232 - sr) * lift);
              sg = clampByte(sg + (200 - sg) * lift);
              sb = clampByte(sb + (180 - sb) * lift);
            }

            // Compute signed distance outside the classical neckline cutout (> 0 = draped in silk/organza)
            let distOutsideNeck = 1.0;
            if (v >= 0.415) {
              // Front classical V-shaped 交领 opening: tapers cleanly from neck sides down to sternum V-point (u=0.500, v=0.516)
              const tV = (v - 0.415) / 0.101;
              const vHalfW = tV >= 0 && tV <= 1.0 ? 0.052 * (1 - tV) : -0.02;
              distOutsideNeck = absDU - vHalfW;
            } else {
              // Back graceful shallow classical boat/oval nape opening near neck base (v > 0.368)
              const backHalfW = v > 0.366 ? 0.05 * Math.sqrt(Math.max(0, (v - 0.366) / 0.049)) : -0.02;
              distOutsideNeck = absDU - backHalfW;
            }

            const neckFabricMask = smoothstep(-0.002, 0.004, distOutsideNeck);
            const neckPipingBand =
              smoothstep(-0.001, 0.0018, distOutsideNeck) *
              (1 - smoothstep(0.0045, 0.0078, distOutsideNeck));
            const neckGoldEdge =
              smoothstep(0.004, 0.0056, distOutsideNeck) *
              (1 - smoothstep(0.0068, 0.0088, distOutsideNeck));

            // Sleeve mask: continuous silk bodice over shoulders -> airy sheer 7分薄纱袖 -> smooth fade below elbow
            const sleeveMask = 1 - smoothstep(0.282, 0.355, absDU);
            if (sleeveMask > 0.01 && neckFabricMask > 0.01) {
              const shoulderToSleeve = smoothstep(0.095, 0.175, absDU);
              const armDist = smoothstep(0.14, 0.34, absDU);

              const softShade = Math.max(0.84, Math.min(1.03, 0.88 + (lum - 0.35) * 0.28));
              const silkR = (239 * (1 - armDist) + 206 * armDist) * softShade;
              const silkG = (242 * (1 - armDist) + 224 * armDist) * softShade;
              const silkB = (240 * (1 - armDist) + 230 * armDist) * softShade;

              const baseOpacity = 0.94 * (1 - shoulderToSleeve) + (0.48 - armDist * 0.12) * shoulderToSleeve;
              const fabricOpacity = baseOpacity * sleeveMask * neckFabricMask;
              sr = clampByte(sr * (1 - fabricOpacity) + silkR * fabricOpacity);
              sg = clampByte(sg * (1 - fabricOpacity) + silkG * fabricOpacity);
              sb = clampByte(sb * (1 - fabricOpacity) + silkB * fabricOpacity);
              skinRough = 0.54 - fabricOpacity * 0.07;

              if (neckPipingBand > 0.05 && absDU < 0.09) {
                const pw = neckPipingBand * 0.92;
                sr = clampByte(sr * (1 - pw) + 96 * softShade * pw);
                sg = clampByte(sg * (1 - pw) + 136 * softShade * pw);
                sb = clampByte(sb * (1 - pw) + 152 * softShade * pw);
                skinRough = 0.42;
              } else if (neckGoldEdge > 0.05 && absDU < 0.095) {
                const gw = neckGoldEdge * 0.85;
                sr = clampByte(sr * (1 - gw) + 212 * softShade * gw);
                sg = clampByte(sg * (1 - gw) + 184 * softShade * gw);
                sb = clampByte(sb * (1 - gw) + 138 * softShade * gw);
                skinRough = 0.34;
              }
            }
          }

          // Delicate slim criss-cross satin ballet slipper elastic ribbons across foot instep (练功软底猫爪舞鞋)
          const inLeftInstep = u > 0.725 && u < 0.825 && v > 0.185 && v < 0.258;
          const inRightInstep = u > 0.175 && u < 0.275 && v > 0.185 && v < 0.258;
          if (inLeftInstep || inRightInstep) {
            const lu = inRightInstep ? (u - 0.175) / 0.1 : (u - 0.725) / 0.1;
            const lv = (v - 0.185) / 0.073;
            const dDiag1 = Math.abs(lu - lv);
            const dDiag2 = Math.abs(lu - (1 - lv));
            const strapW = Math.max(
              1 - smoothstep(0.032, 0.054, dDiag1),
              1 - smoothstep(0.032, 0.054, dDiag2),
            );
            if (strapW > 0.05 && lv > 0.14 && lv < 0.86) {
              sr = clampByte(sr * (1 - strapW * 0.82) + 56 * (strapW * 0.82));
              sg = clampByte(sg * (1 - strapW * 0.82) + 66 * (strapW * 0.82));
              sb = clampByte(sb * (1 - strapW * 0.82) + 78 * (strapW * 0.82));
              skinRough = 0.48;
            }
          }

          data[idx] = sr;
          data[idx + 1] = sg;
          data[idx + 2] = sb;
          if (writeRough) setRoughXY(rRowOff, x, skinRough);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return {
    colorMap: wrapCanvasTexture(canvas, sourceTex),
    roughnessMap: buildDirectRoughnessTexture(rData, rw, rh, sourceTex),
  };
}

/**
 * Cleans the body tangent-space normal map so 2005 casual clothing relief (horizontal elastic
 * camisole smocking, low-rise hip belt groove, denim back pockets/seams/ankle bunching,
 * right wrist bracelet ridge, and floral tattoo outline) never embosses through our smooth
 * silk crepe Chinese bodice, sleek dance tights, and porcelain wrist skin.
 */
async function enhanceBodyNormalMap(sourceTex: THREE.Texture): Promise<THREE.CanvasTexture | null> {
  const prep = createCanvasFromTexture(sourceTex, isMobileViewport() ? 512 : 1024);
  if (!prep) return null;
  const { canvas, ctx, w, h } = prep;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  for (let y = 0; y < h; y++) {
    if (y > 0 && (y & 127) === 0) await yieldToMain();
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      let flatten = 0;

      // Front & back tunic smocking + hip-belt crease -> smooth silk crepe
      if (u > 0.35 && u < 0.65 && ((v > 0.5 && v < 0.82) || v < 0.275)) {
        flatten = 0.84;
      }
      // Denim jeans pockets, seams & baggy ankle wrinkles -> silky smooth classical dance tights
      if (v > 0.57 && (u < 0.31 || u > 0.69)) {
        flatten = Math.max(flatten, v > 0.85 ? 0.98 : 0.95);
      }
      // Right wrist bracelet groove -> smooth bare wrist
      if (u > 0.025 && u < 0.12 && v > 0.27 && v < 0.52) {
        flatten = Math.max(flatten, 0.94);
      }
      // Right upper-arm tattoo relief -> smooth bare skin
      if (u > 0.24 && u < 0.34 && v > 0.35 && v < 0.46) {
        flatten = Math.max(flatten, 0.9);
      }
      // Old shoulder strap seam ridges + watertight shoulder panels -> smooth silk shoulder drape
      if (v > 0.27 && v < 0.52 && ((u > 0.38 && u < 0.45) || (u > 0.55 && u < 0.62))) {
        flatten = Math.max(flatten, 0.78);
      }
      if (
        (u > 0.305 && u < 0.358 && v > 0.49 && v < 0.71) ||
        (u > 0.638 && u < 0.682 && v > 0.54 && v < 0.76)
      ) {
        flatten = Math.max(flatten, 0.88);
      }

      if (flatten <= 0) continue;
      const idx = (y * w + x) * 4;
      data[idx] = clampByte(data[idx] * (1 - flatten) + 128 * flatten);
      data[idx + 1] = clampByte(data[idx + 1] * (1 - flatten) + 128 * flatten);
      data[idx + 2] = clampByte(data[idx + 2] * (1 - flatten) + 255 * flatten);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return wrapLinearCanvasTexture(canvas, sourceTex);
}

/**
 * Portrait-grade facial beauty retouching for Rocketbox Female_Adult_03 head texture:
 * - Edge-preserving skin refinement (removes noisy 2005 scan blotches while keeping realistic pores/edges)
 * - Luminous warm porcelain-ivory skin tone harmonized seamlessly with the body neck seam (front & back!)
 * - Soft sculpted classical willow-leaf eyebrows (远山含黛柳叶眉)
 * - Warm velvety peach-apricot eyeshadow replacing frosted lavender + refined ebony upper tightliner
 * - Soulful East Asian deep chestnut-obsidian eyes with crisp limbal ring, warm lower amber glow & glossy cornea
 * - Dewy coral-rose classical gradient lips (温润豆沙珊瑚唇) + subtle swept peach-blossom cheek warmth
 * - Silky ink-espresso scalp hair unified with our 3D sculpted classical dancer chignon bun
 */
async function enhanceHeadTexture(sourceTex: THREE.Texture): Promise<{
  colorMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
}> {
  const prep = createCanvasFromTexture(sourceTex);
  if (!prep) return { colorMap: null, roughnessMap: null };
  const { canvas, ctx, w, h } = prep;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Fast edge-preserving bilateral-like skin smoothing on facial skin only (reduces blotchy scan grain!)
  // Copies ONLY the small face bounding box (~13% of canvas) instead of the entire 9.4 MB image!
  const expLut = new Float32Array(781);
  for (let d = 0; d <= 780; d++) {
    expLut[d] = Math.exp(-d / 420);
  }
  const fX0 = Math.floor(0.32 * w);
  const fX1 = Math.ceil(0.68 * w);
  const fY0 = Math.floor(0.18 * h);
  const fY1 = Math.ceil(0.54 * h);
  const step = Math.max(1, Math.round(w / 460));
  const cX0 = Math.max(0, fX0 - step);
  const cX1 = Math.min(w - 1, fX1 + step);
  const cY0 = Math.max(0, fY0 - step);
  const cY1 = Math.min(h - 1, fY1 + step);
  const cw = cX1 - cX0 + 1;
  const ch = cY1 - cY0 + 1;
  const faceCopy = new Uint8ClampedArray(cw * ch * 4);
  for (let y = cY0; y <= cY1; y++) {
    const srcStart = (y * w + cX0) * 4;
    faceCopy.set(data.subarray(srcStart, srcStart + cw * 4), (y - cY0) * cw * 4);
  }

  for (let y = fY0; y <= fY1; y++) {
    if ((y - fY0) > 0 && ((y - fY0) & 127) === 0) await yieldToMain();
    const v = y / h;
    for (let x = fX0; x <= fX1; x++) {
      const u = x / w;
      const inEyes = v > 0.22 && v < 0.305 && ((u > 0.385 && u < 0.478) || (u > 0.522 && u < 0.615));
      const inLips = v > 0.38 && v < 0.432 && u > 0.44 && u < 0.56;
      const inNostrils = v > 0.335 && v < 0.368 && u > 0.468 && u < 0.532;
      if (inEyes || inLips || inNostrils) continue;

      const fIdx = ((y - cY0) * cw + (x - cX0)) * 4;
      const r0 = faceCopy[fIdx];
      const g0 = faceCopy[fIdx + 1];
      const b0 = faceCopy[fIdx + 2];
      let sr = r0;
      let sg = g0;
      let sb = b0;
      let wSum = 1;
      for (let dy = -step; dy <= step; dy += step) {
        const ny = y + dy;
        if (ny < cY0 || ny > cY1) continue;
        const nRow = (ny - cY0) * cw;
        for (let dx = -step; dx <= step; dx += step) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < cX0 || nx > cX1) continue;
          const nIdx = (nRow + (nx - cX0)) * 4;
          const dr = faceCopy[nIdx] - r0;
          const dg = faceCopy[nIdx + 1] - g0;
          const db = faceCopy[nIdx + 2] - b0;
          const colorDistSq = dr * dr + dg * dg + db * db;
          if (colorDistSq <= 780) {
            const wt = expLut[colorDistSq];
            sr += faceCopy[nIdx] * wt;
            sg += faceCopy[nIdx + 1] * wt;
            sb += faceCopy[nIdx + 2] * wt;
            wSum += wt;
          }
        }
      }
      const idx = (y * w + x) * 4;
      data[idx] = clampByte(r0 * 0.62 + (sr / wSum) * 0.38);
      data[idx + 1] = clampByte(g0 * 0.62 + (sg / wSum) * 0.38);
      data[idx + 2] = clampByte(b0 * 0.62 + (sb / wSum) * 0.38);
    }
  }
  await yieldToMain();

  // Clean ENTIRE rear nape skin (v in 0.465..0.665, u < 0.33 or u > 0.67) — removes ALL muddy brown
  // painted bob-hair fringe AND dark lower-nape collar shadows right down to the body neck seam (v~0.64)!
  let refRSum = 0;
  let refGSum = 0;
  let refBSum = 0;
  let refCnt = 0;
  const rx0 = Math.floor(0.46 * w);
  const rx1 = Math.ceil(0.54 * w);
  const ry0 = Math.floor(0.555 * h);
  const ry1 = Math.ceil(0.605 * h);
  for (let y = ry0; y <= ry1; y += 2) {
    for (let x = rx0; x <= rx1; x += 2) {
      const i4 = (y * w + x) * 4;
      const lum = (0.299 * data[i4] + 0.587 * data[i4 + 1] + 0.114 * data[i4 + 2]) * (1 / 255);
      if (lum > 0.42) {
        refRSum += data[i4];
        refGSum += data[i4 + 1];
        refBSum += data[i4 + 2];
        refCnt++;
      }
    }
  }
  const neckRefR = refCnt > 0 ? refRSum / refCnt : 192;
  const neckRefG = refCnt > 0 ? refGSum / refCnt : 148;
  const neckRefB = refCnt > 0 ? refBSum / refCnt : 122;

  const napeY0 = Math.floor(0.462 * h);
  const napeY1 = Math.min(h - 1, Math.ceil(0.672 * h));
  for (let y = napeY0; y <= napeY1; y++) {
    const v = y / h;
    // Smooth classical pulled-up rear hairline arch at v~0.475 extending seamlessly all the way to collar seam v=0.655!
    const napeMaskY = smoothstep(0.465, 0.502, v) * (1 - smoothstep(0.652, 0.672, v));
    if (napeMaskY < 0.01) continue;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      if (u > 0.335 && u < 0.665) continue;
      const napeMaskU = u <= 0.335 ? 1 - smoothstep(0.245, 0.335, u) : smoothstep(0.665, 0.755, u);
      const idx = (y * w + x) * 4;
      const r0 = data[idx];
      const g0 = data[idx + 1];
      const b0 = data[idx + 2];
      const lum0 = (0.299 * r0 + 0.587 * g0 + 0.114 * b0) * (1 / 255);
      if (lum0 < 0.012) continue;
      // Clean BOTH dark hair tendrils AND muddy medium-brown painted hair shadows across the whole rear nape!
      const shadowOrHair = smoothstep(0.68, 0.32, lum0);
      const wNape = napeMaskY * napeMaskU * Math.max(0.76 * smoothstep(0.495, 0.54, v), shadowOrHair);
      if (wNape < 0.01) continue;
      // Subtle sculpted vertical nape-muscle warmth so back of swan neck reads lifelike & seamless with body collar
      const shade = 0.91 + 0.09 * smoothstep(0.48, 0.63, v);
      data[idx] = clampByte(r0 * (1 - wNape) + neckRefR * shade * wNape);
      data[idx + 1] = clampByte(g0 * (1 - wNape) + neckRefG * shade * wNape);
      data[idx + 2] = clampByte(b0 * (1 - wNape) + neckRefB * shade * wNape);
    }
  }
  await yieldToMain();

  // Compact 512x512 roughness target written directly with zero full-res allocation
  const rw = Math.min(512, w);
  const rh = Math.min(512, h);
  const rData = new Uint8ClampedArray(rw * rh * 4);
  const rxMap = new Uint16Array(w);
  for (let x = 0; x < w; x++) {
    rxMap[x] = Math.min(rw - 1, Math.floor((x * rw) / w));
  }
  const setRoughXY = (rRowOff: number, x: number, val01: number) => {
    const rIdx = (rRowOff + rxMap[x]) * 4;
    const b = clampByte(val01 * 255);
    rData[rIdx] = b;
    rData[rIdx + 1] = b;
    rData[rIdx + 2] = b;
    rData[rIdx + 3] = 255;
  };

  let prevRy = -1;
  for (let y = 0; y < h; y++) {
    if (y > 0 && (y & 127) === 0) await yieldToMain();
    const v = y / h;
    const ry = Math.min(rh - 1, Math.floor((y * rh) / h));
    const writeRoughRow = ry !== prevRy;
    prevRy = ry;
    const rRowOff = ry * rw;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      let r = data[idx];
      let g = data[idx + 1];
      let b = data[idx + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) * (1 / 255);
      const writeRough = writeRoughRow && (x === 0 || rxMap[x] !== rxMap[x - 1]);
      if (writeRough) setRoughXY(rRowOff, x, 0.64);
      if (lum < 0.015) continue;

      computeHueSat(r, g, b);
      const hue = _hslHue;
      const sat = _hslSat;

      // 1. Soulful Expressive Eyeball UV island (u: 0.195..0.355, v: 0.845..0.995, iris center u=0.264, v=0.935)
      if (u > 0.195 && u < 0.355 && v > 0.845 && v < 0.995) {
        const du = u - 0.264;
        const dv = v - 0.935;
        const dist = Math.hypot(du, dv);
        if (dist < 0.0255) {
          // Crisp velvety obsidian limbal ring + deep luminous chestnut-ebony iris + subtle warm lower-iris crescent
          const limbal = smoothstep(0.015, 0.0225, dist) * (1 - smoothstep(0.0225, 0.026, dist));
          const lowerGlow =
            smoothstep(0.006, 0.015, dist) *
            (1 - smoothstep(0.015, 0.021, dist)) *
            smoothstep(-0.002, 0.016, dv);
          const darkScale = 0.62 - limbal * 0.28;
          r = clampByte(r * darkScale + lowerGlow * 34);
          g = clampByte(g * (darkScale - 0.04) + lowerGlow * 18);
          b = clampByte(b * (darkScale - 0.07) + lowerGlow * 6);

          // Lifelike luminous studio portrait cornea catchlights (makes eyes sparkle with living presence!)
          const dSpark1 = Math.hypot(du - 0.0062, dv + 0.0058);
          const dSpark2 = Math.hypot(du + 0.0058, dv - 0.0052);
          const spark1 = 1 - smoothstep(0.0014, 0.0044, dSpark1);
          const spark2 = (1 - smoothstep(0.0008, 0.0026, dSpark2)) * 0.42;
          const spark = Math.min(0.88, spark1 * 0.84 + spark2);
          if (spark > 0.01) {
            r = clampByte(r + (255 - r) * spark);
            g = clampByte(g + (252 - g) * spark);
            b = clampByte(b + (248 - b) * spark);
          }
        } else if (dist < 0.065 && lum > 0.26) {
          // Pure bright soft warm-ivory sclera (eliminates grey shadowed eye corners)
          const sLift = 1 - smoothstep(0.036, 0.065, dist) * 0.48;
          r = clampByte(r + (250 - r) * 0.38 * sLift);
          g = clampByte(g + (247 - g) * 0.38 * sLift);
          b = clampByte(b + (244 - b) * 0.34 * sLift);
        }
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        if (writeRough) setRoughXY(rRowOff, x, 0.04); // sparkling moist cornea catchlights!
        continue;
      }

      // Skip inner mouth cavity / teeth island (bottom-left)
      if (u < 0.2 && v > 0.64) continue;

      // 2. Naturalize dated 2000s frosted lavender eyeshadow -> soft natural porcelain-apricot skin + rose-terracotta depth + delicate ebony tightliner
      const inLeftLid = u > 0.385 && u < 0.478 && v > 0.236 && v < 0.284;
      const inRightLid = u > 0.522 && u < 0.615 && v > 0.236 && v < 0.284;
      if (inLeftLid || inRightLid) {
        // Detect cool lilac-pink eyeshadow (b abnormally close to g/r) and blend smoothly toward warm natural skin tone (ZERO yellow tint!)
        const coolRatio = b / Math.max(1, g);
        const lilacMask = smoothstep(0.76, 0.96, coolRatio) * smoothstep(0.32, 0.5, lum);
        if (lilacMask > 0.02) {
          // Preserve pixel luminance while shifting cool purple-pink chroma cleanly to warm porcelain-peach skin (ratio ~ 1.0 : 0.78 : 0.66)
          const warmR = Math.min(242, lum * 255 * 1.18);
          const warmG = Math.min(212, lum * 255 * 0.93);
          const warmB = Math.min(188, lum * 255 * 0.79);
          const wN = lilacMask * 0.78;
          r = clampByte(r * (1 - wN) + warmR * wN);
          g = clampByte(g * (1 - wN) + warmG * wN);
          b = clampByte(b * (1 - wN) + warmB * wN);
        }

        // Whisper-soft warm terracotta-rose outer eyelid depth (classic delicate Chinese dance eye makeup)
        const outerDist = inLeftLid
          ? Math.hypot((u - 0.405) / 0.025, (v - 0.26) / 0.015)
          : Math.hypot((u - 0.595) / 0.025, (v - 0.26) / 0.015);
        if (outerDist < 1) {
          const ew = (1 - outerDist * outerDist) * 0.16;
          r = clampByte(r * (1 - ew) + 186 * ew);
          g = clampByte(g * (1 - ew) + 124 * ew);
          b = clampByte(b * (1 - ew) + 108 * ew);
        }

        // Delicate refined dark-espresso upper lash tightliner hugging eye opening rim
        const eyeMidU = inLeftLid ? 0.432 : 0.568;
        const eyeCurveV = 0.27 + Math.pow((u - eyeMidU) / 0.04, 2) * 0.008;
        const distLiner = Math.abs(v - eyeCurveV);
        const withinEyeWidth = 1 - smoothstep(0.028, 0.043, Math.abs(u - eyeMidU));
        if (distLiner < 0.0055 && withinEyeWidth > 0.05) {
          const linerW = (1 - smoothstep(0.001, 0.0055, distLiner)) * withinEyeWidth * 0.46;
          r = clampByte(r * (1 - linerW) + 32 * linerW);
          g = clampByte(g * (1 - linerW) + 23 * linerW);
          b = clampByte(b * (1 - linerW) + 21 * linerW);
        }
      }

      // 3. Seamless silky ink-espresso scalp & bangs hair (NO hard rectangular UV box!)
      // Protect only tight feathered eye/brow ellipses, nostrils, and lips so bangs darken 100% seamlessly
      const dLEyeProtect = Math.hypot((u - 0.43) / 0.048, (v - 0.264) / 0.036);
      const dREyeProtect = Math.hypot((u - 0.57) / 0.048, (v - 0.264) / 0.036);
      const inEyeZone = dLEyeProtect < 1.0 || dREyeProtect < 1.0;
      const inNostrilLip = v > 0.33 && v < 0.44 && u > 0.43 && u < 0.57;
      if (!inEyeZone && !inNostrilLip && lum < 0.33 && sat < 0.44) {
        const hairW = smoothstep(0.33, 0.18, lum) * (1 - smoothstep(0.32, 0.44, sat));
        if (hairW > 0.02) {
          const scaleR = 1 - 0.46 * hairW;
          const scaleG = 1 - 0.49 * hairW;
          const scaleB = 1 - 0.49 * hairW;
          data[idx] = clampByte(r * scaleR);
          data[idx + 1] = clampByte(g * scaleG);
          data[idx + 2] = clampByte(b * scaleB);
          if (writeRough) setRoughXY(rRowOff, x, 0.58);
          continue;
        }
      }

      // 4. Unified warm luminous porcelain skin grade + classical portrait beauty accents
      const isSkinOrLip = (hue <= 58 || hue >= 312) && lum > 0.16 && sat < 0.75;
      if (isSkinOrLip) {
        r = SKIN_LUT_R[r];
        g = SKIN_LUT_G[g];
        b = SKIN_LUT_B[b];
        if (writeRough) setRoughXY(rRowOff, x, 0.54);

        // 4a. Gently refine & define classical softly arched willow-leaf eyebrows (远山含黛柳叶眉)
        const inLBrow = u > 0.382 && u < 0.474 && v > 0.22 && v < 0.246;
        const inRBrow = u > 0.526 && u < 0.618 && v > 0.22 && v < 0.246;
        if (inLBrow || inRBrow) {
          // Softly enhance darker existing brow hair pixels into refined ink-taupe without artificial paint lines
          const browDark = smoothstep(0.56, 0.28, lum);
          if (browDark > 0.04) {
            const bw = browDark * 0.36;
            r = clampByte(r * (1 - bw) + 46 * bw);
            g = clampByte(g * (1 - bw) + 36 * bw);
            b = clampByte(b * (1 - bw) + 33 * bw);
            if (writeRough) setRoughXY(rRowOff, x, 0.64);
          }
        }

        // 4b. Softly brighten under-eye shadows & inner eye corners for rested luminous youthfulness
        const dLU = Math.hypot((u - 0.432) / 0.036, (v - 0.302) / 0.017);
        const dRU = Math.hypot((u - 0.568) / 0.036, (v - 0.302) / 0.017);
        const underEye = Math.max(dLU < 1 ? 1 - dLU * dLU : 0, dRU < 1 ? 1 - dRU * dRU : 0);
        if (underEye > 0.02) {
          const lift = underEye * 0.14;
          r = clampByte(r + (244 - r) * lift);
          g = clampByte(g + (214 - g) * lift);
          b = clampByte(b + (196 - b) * lift);
        }

        // 4c. Subtle nose-bridge & temple satin portrait luminance (sculpts 3D facial relief cleanly!)
        const dNoseHi = Math.hypot((u - 0.5) / 0.012, (v - 0.312) / 0.038);
        if (dNoseHi < 1) {
          const nh = (1 - dNoseHi * dNoseHi) * 0.075;
          r = clampByte(r + (250 - r) * nh);
          g = clampByte(g + (228 - g) * nh);
          b = clampByte(b + (212 - b) * nh);
          if (writeRough) setRoughXY(rRowOff, x, 0.46);
        }
        // Whisper-soft lateral nose-bridge contour shadow so nose never flattens under studio fill
        const dLNoseSh = Math.hypot((u - 0.478) / 0.011, (v - 0.316) / 0.034);
        const dRNoseSh = Math.hypot((u - 0.522) / 0.011, (v - 0.316) / 0.034);
        const noseSide = Math.max(
          dLNoseSh < 1 ? 1 - dLNoseSh * dLNoseSh : 0,
          dRNoseSh < 1 ? 1 - dRNoseSh * dRNoseSh : 0,
        );
        if (noseSide > 0.02) {
          const ns = noseSide * 0.055;
          r = clampByte(r * (1 - ns * 0.7));
          g = clampByte(g * (1 - ns));
          b = clampByte(b * (1 - ns * 1.1));
        }

        // 4d. Natural dewy classical coral-rose gradient lips (温润豆沙玫瑰咬唇妆)
        const duLip = (u - 0.5) / 0.054;
        const dvLip = (v - 0.404) / 0.021;
        const lipDist = Math.hypot(duLip, dvLip);
        if (lipDist < 1.0 && (hue >= 312 || hue <= 28)) {
          const lw = (1 - smoothstep(0.26, 1.0, lipDist)) * smoothstep(0.08, 0.22, sat);
          const innerBoost = 1 - smoothstep(0.0, 0.56, lipDist);
          const wLip = Math.min(1, lw * (1.0 + 0.48 * innerBoost));
          // Velvety warm rose-coral #D45460 blended harmoniously over natural lip texture
          r = clampByte(r * (1 - 0.54 * wLip) + 216 * (0.54 * wLip));
          g = clampByte(g * (1 - 0.6 * wLip) + 84 * (0.6 * wLip));
          b = clampByte(b * (1 - 0.62 * wLip) + 92 * (0.62 * wLip));
          if (writeRough) setRoughXY(rRowOff, x, 0.52 - 0.3 * wLip); // luminous hydrated satin lips!
        }

        // 4e. Delicate swept peach-blossom studio blush on high cheekbones (微醺桃腮)
        const dLCheek = Math.hypot((u - 0.41) / 0.052, (v - 0.336) / 0.036);
        const dRCheek = Math.hypot((u - 0.59) / 0.052, (v - 0.336) / 0.036);
        const cheek = Math.max(
          dLCheek < 1 ? 1 - dLCheek * dLCheek : 0,
          dRCheek < 1 ? 1 - dRCheek * dRCheek : 0,
        );
        if (cheek > 0.01) {
          const wBlush = cheek * 0.145;
          r = clampByte(r + (236 - r) * wBlush);
          g = clampByte(g + (136 - g) * wBlush * 0.62);
          b = clampByte(b + (132 - b) * wBlush * 0.55);
        }

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return {
    colorMap: wrapCanvasTexture(canvas, sourceTex),
    roughnessMap: buildDirectRoughnessTexture(rData, rw, rh, sourceTex),
  };
}

/**
 * Enhances the hair/eyelash opacity card texture:
 * - Erases the stray peach-orange pixel triangle at (u ~ 0.80..0.85, v ~ 0.21..0.25) in Rocketbox's source texture
 * - Deepens outer hair strands cleanly to match the silky ink-espresso scalp & classical chignon bun seamlessly
 * - Preserves exact delicate alpha channel for wispy bangs, temple framing, and crisp eyelashes
 */
async function enhanceOpacityTexture(sourceTex: THREE.Texture): Promise<THREE.CanvasTexture | null> {
  const prep = createCanvasFromTexture(sourceTex, isMobileViewport() ? 512 : 1024);
  if (!prep) return null;
  const { canvas, ctx, w, h } = prep;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  for (let y = 0; y < h; y++) {
    if (y > 0 && (y & 127) === 0) await yieldToMain();
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      const a = data[idx + 3];
      if (a < 2) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Remove stray warm peach-orange artifact triangle in Rocketbox opacity texture
      if (u > 0.78 && u < 0.87 && v > 0.19 && v < 0.27 && r > 115 && r > b * 1.45) {
        data[idx] = 28;
        data[idx + 1] = 25;
        data[idx + 2] = 24;
        data[idx + 3] = 0;
        continue;
      }

      // Deepen hair strands & eyelashes cleanly to cohesive silky ink-espresso
      data[idx] = clampByte(r * 0.58);
      data[idx + 1] = clampByte(g * 0.55);
      data[idx + 2] = clampByte(b * 0.56);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return wrapCanvasTexture(canvas, sourceTex);
}

/**
 * Loads and caches the MIT-licensed Rocketbox female dancer GLB with self-contained MeshoptDecoder,
 * tailors geometry cleanly (strips bracelets, camisole straps, casual hip bow, and choppy nape bob chunks;
 * tapers baggy jeans cuffs into sleek dance tights), and runs the studio couture & portrait beauty pass once.
 */
async function loadCachedDancerAsset(): Promise<CachedDancerAsset> {
  if (!cachedAssetPromise) {
    cachedAssetPromise = (async () => {
      await MeshoptDecoder.ready;
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);

      const gltf: GLTF = await loader.loadAsync(DANCER_GLB_URL);
      const templateScene = gltf.scene;
      templateScene.updateMatrixWorld(true);

      let enhancedBodyMap: THREE.CanvasTexture | null = null;
      let enhancedBodyNormalMap: THREE.CanvasTexture | null = null;
      let bodyRoughnessMap: THREE.CanvasTexture | null = null;
      let enhancedHeadMap: THREE.CanvasTexture | null = null;
      let headRoughnessMap: THREE.CanvasTexture | null = null;
      let enhancedOpacityMap: THREE.CanvasTexture | null = null;

      // Collect skinned meshes first so we can yield between heavy cold-load texture stages
      const meshesToProcess: Array<{ sm: THREE.SkinnedMesh; mat: THREE.MeshStandardMaterial; mname: string }> = [];
      templateScene.traverse((obj) => {
        const sm = obj as THREE.SkinnedMesh;
        if (!sm.isSkinnedMesh) return;
        sm.skeleton?.update();
        const mat = sm.material as THREE.MeshStandardMaterial | undefined;
        if (!mat || !mat.map) return;
        meshesToProcess.push({ sm, mat, mname: (mat.name || '').toLowerCase() });
      });

      for (let i = 0; i < meshesToProcess.length; i++) {
        const { sm, mat, mname } = meshesToProcess[i];
        if (mname.includes('body')) {
          stripWristBraceletTriangles(sm.geometry);
          stripCasualCostumeOverlayTriangles(sm.geometry);
          taperDanceLeggingsGeometry(sm);
          await yieldToMain();
          if (!enhancedBodyMap) {
            const res = await enhanceBodyTexture(mat.map!);
            enhancedBodyMap = res.colorMap;
            bodyRoughnessMap = res.roughnessMap;
          }
          await yieldToMain();
          if (!enhancedBodyNormalMap && mat.normalMap) {
            enhancedBodyNormalMap = await enhanceBodyNormalMap(mat.normalMap);
          }
        } else if (mname.includes('head')) {
          tailorClassicalHeadGeometry(sm);
          await yieldToMain();
          if (!enhancedHeadMap) {
            const res = await enhanceHeadTexture(mat.map!);
            enhancedHeadMap = res.colorMap;
            headRoughnessMap = res.roughnessMap;
          }
        } else if (mname.includes('opacity')) {
          trimLowBobHairCards(sm);
          await yieldToMain();
          if (!enhancedOpacityMap) {
            enhancedOpacityMap = await enhanceOpacityTexture(mat.map!);
          }
        }
        if (i < meshesToProcess.length - 1) {
          await yieldToMain();
        }
      }

      return {
        templateScene,
        enhancedBodyMap,
        enhancedBodyNormalMap,
        bodyRoughnessMap,
        enhancedHeadMap,
        headRoughnessMap,
        enhancedOpacityMap,
      };
    })();

    // Clear cache on failure so retries recover cleanly
    cachedAssetPromise.catch(() => {
      cachedAssetPromise = null;
    });
  }
  return cachedAssetPromise;
}

export interface DancerInstance {
  scene: THREE.Object3D;
  dispose: () => void;
}

/**
 * Clones a fresh independent rigged dancer instance (with own Skeleton & upgraded PBR materials)
 * from the cached GLB asset, tailored for light or dark dance studio themes.
 */
export async function createDancerInstance(isDark: boolean): Promise<DancerInstance> {
  const asset = await loadCachedDancerAsset();
  const cloned = SkeletonUtils.clone(asset.templateScene);
  const ownedMaterials: THREE.Material[] = [];

  const opacityMeshesToSoften: THREE.SkinnedMesh[] = [];

  cloned.traverse((obj) => {
    const sm = obj as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;

    sm.frustumCulled = false;

    const orig = sm.material as THREE.MeshStandardMaterial | undefined;
    if (!orig) return;
    const mname = (orig.name || '').toLowerCase();

    if (mname.includes('opacity')) {
      sm.castShadow = false;
      sm.receiveShadow = false;
      // Dual-pass silky hair & eyelash Pass 1: rich cohesive depth core
      const hairCoreMat = new THREE.MeshPhysicalMaterial({
        name: orig.name,
        map: asset.enhancedOpacityMap ?? orig.map,
        color: new THREE.Color(isDark ? '#E6E0DC' : '#DBD5D0'),
        roughness: 0.62,
        metalness: 0.0,
        sheen: 0.22,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color('#4A3A34'),
        alphaTest: 0.42,
        transparent: false,
        side: THREE.DoubleSide,
        depthWrite: true,
        envMapIntensity: 0.24,
      });
      sm.material = hairCoreMat;
      ownedMaterials.push(hairCoreMat);
      opacityMeshesToSoften.push(sm);
    } else if (mname.includes('head')) {
      sm.castShadow = true;
      sm.receiveShadow = true;
      const headMat = new THREE.MeshPhysicalMaterial({
        name: orig.name,
        map: asset.enhancedHeadMap ?? orig.map,
        normalMap: orig.normalMap,
        normalScale: new THREE.Vector2(0.56, 0.56),
        roughness: 1.0,
        roughnessMap: asset.headRoughnessMap ?? undefined,
        metalness: 0.0,
        // Warm peach velvet skin sheen mimics soft human subsurface translucency under rim light!
        sheen: 0.16,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color('#FFD9C8'),
        envMapIntensity: isDark ? 0.36 : 0.3,
      });
      sm.material = headMat;
      ownedMaterials.push(headMat);
    } else {
      sm.castShadow = true;
      sm.receiveShadow = true;
      const bodyMat = new THREE.MeshPhysicalMaterial({
        name: orig.name,
        map: asset.enhancedBodyMap ?? orig.map,
        normalMap: asset.enhancedBodyNormalMap ?? orig.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 1.0,
        roughnessMap: asset.bodyRoughnessMap ?? undefined,
        metalness: 0.01,
        sheen: 0.22,
        sheenRoughness: 0.58,
        sheenColor: new THREE.Color('#FFF4EA'),
        side: THREE.DoubleSide,
        envMapIntensity: isDark ? 0.38 : 0.32,
      });
      sm.material = bodyMat;
      ownedMaterials.push(bodyMat);
    }
  });

  // Dual-pass silky hair Pass 2: soft translucent edge wisps & delicate eyelashes sharing exact skeleton & morphs
  for (const baseMesh of opacityMeshesToSoften) {
    const coreMat = baseMesh.material as THREE.MeshPhysicalMaterial;
    const softMat = new THREE.MeshPhysicalMaterial({
      name: `${coreMat.name}_soft`,
      map: coreMat.map,
      color: coreMat.color.clone(),
      roughness: 0.62,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color('#4A3A34'),
      transparent: true,
      opacity: 0.8,
      alphaTest: 0.03,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 0.2,
    });
    const fringe = new THREE.SkinnedMesh(baseMesh.geometry, softMat);
    fringe.name = `${baseMesh.name}_softFringe`;
    fringe.position.copy(baseMesh.position);
    fringe.quaternion.copy(baseMesh.quaternion);
    fringe.scale.copy(baseMesh.scale);
    fringe.bind(baseMesh.skeleton, baseMesh.bindMatrix);
    fringe.morphTargetDictionary = baseMesh.morphTargetDictionary;
    fringe.morphTargetInfluences = baseMesh.morphTargetInfluences;
    fringe.castShadow = false;
    fringe.receiveShadow = false;
    fringe.frustumCulled = false;
    fringe.renderOrder = 2;
    baseMesh.parent?.add(fringe);
    ownedMaterials.push(softMat);
  }

  return {
    scene: cloned,
    dispose: () => {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
