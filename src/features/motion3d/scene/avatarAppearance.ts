import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export const DANCER_GLB_URL = '/models/dancer-female.glb';

interface CachedDancerAsset {
  templateScene: THREE.Group;
  enhancedBodyMap: THREE.CanvasTexture | null;
  bodyRoughnessMap: THREE.CanvasTexture | null;
  enhancedHeadMap: THREE.CanvasTexture | null;
  headRoughnessMap: THREE.CanvasTexture | null;
  enhancedOpacityMap: THREE.CanvasTexture | null;
}

let cachedAssetPromise: Promise<CachedDancerAsset> | null = null;

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h * 360, s, l];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Shared harmonious East Asian porcelain-warm studio skin color grading
 * applied identically to head and body textures so the neck seam is invisible.
 */
function gradeSkinRgb(r: number, g: number, b: number): [number, number, number] {
  const nr = Math.pow(r / 255, 0.91) * 255 * 1.045 + 5;
  const ng = Math.pow(g / 255, 0.925) * 255 * 1.02 + 3;
  const nb = Math.pow(b / 255, 0.945) * 255 * 1.0 + 1;
  return [clampByte(nr), clampByte(ng), clampByte(nb)];
}

/**
 * Adaptive resolution cap for enhanced canvas textures:
 * - Mobile viewports (<768px): cap at 1024px to protect mobile GPU VRAM & load speed.
 * - Desktop: up to 1536px for razor-sharp close-up portraits with ~44% less VRAM than 2048px.
 */
function getTargetColorResolution(srcW: number, srcH: number): [number, number] {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const maxDim = isMobile ? 1024 : 1536;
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
 * Downscales a full-resolution roughness ImageData into a compact 512x512 linear CanvasTexture
 * (reducing GPU roughness VRAM footprint by up to 16x while keeping smooth per-region specular response).
 */
function buildCompactRoughnessTexture(
  roughData: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  sourceTex: THREE.Texture,
): THREE.CanvasTexture | null {
  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = srcW;
  fullCanvas.height = srcH;
  const fullCtx = fullCanvas.getContext('2d');
  if (!fullCtx) return null;
  const img = fullCtx.createImageData(srcW, srcH);
  img.data.set(roughData);
  fullCtx.putImageData(img, 0, 0);

  const rw = Math.min(512, srcW);
  const rh = Math.min(512, srcH);
  const outCanvas = document.createElement('canvas');
  outCanvas.width = rw;
  outCanvas.height = rh;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(fullCanvas, 0, 0, rw, rh);
  return wrapLinearCanvasTexture(outCanvas, sourceTex);
}

/**
 * Transforms Rocketbox Female_Adult_03 body texture into authentic Chinese Classical Dance
 * studio practice wear:
 * - Luminous 月白 (moonlight ivory-celadon silk) draped practice tunic with painterly 烟黛青 hem ombré
 * - Rich 宫墙朱红 (imperial vermilion silk) tied waist sash & hip bow with delicate warm-silk sheen
 * - Clean, spotless dancer arms & collarbones (tattoo, wrist stripe, and raw strap shadow removed)
 * - Crisp velvety ink-black slim dance practice pants & soft black satin ballet slippers
 * - Harmonized luminous warm porcelain skin matching the head texture seamlessly
 */
function enhanceBodyTexture(sourceTex: THREE.Texture): {
  colorMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
} {
  const prep = createCanvasFromTexture(sourceTex);
  if (!prep) return { colorMap: null, roughnessMap: null };
  const { canvas, ctx, w, h } = prep;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const rData = new Uint8ClampedArray(w * h * 4);
  const setRough = (idx: number, val01: number) => {
    const b = clampByte(val01 * 255);
    rData[idx] = b;
    rData[idx + 1] = b;
    rData[idx + 2] = b;
    rData[idx + 3] = 255;
  };

  const getPixel = (px: number, py: number): [number, number, number] => {
    const cx = Math.max(0, Math.min(w - 1, Math.round(px)));
    const cy = Math.max(0, Math.min(h - 1, Math.round(py)));
    const idx = (cy * w + cx) * 4;
    return [data[idx], data[idx + 1], data[idx + 2]];
  };

  // Pass 1: Cleanly inpaint right upper-arm floral tattoo (u: 0.244..0.332, v: 0.354..0.452)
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

  // Clean flat painted wrist stripe & faint bracelet contact shadow into seamless natural wrist skin
  const wbX0 = Math.floor(0.032 * w);
  const wbX1 = Math.ceil(0.116 * w);
  const wbY0 = Math.floor(0.28 * h);
  const wbY1 = Math.ceil(0.51 * h);
  for (let y = wbY0; y <= wbY1; y++) {
    const [lr, lg, lb] = getPixel(wbX0 - 4, y);
    const [rr, rg, rb] = getPixel(wbX1 + 5, y);
    for (let x = wbX0; x <= wbX1; x++) {
      const tx = (x - wbX0) / Math.max(1, wbX1 - wbX0);
      const idx = (y * w + x) * 4;
      const [hue, sat] = rgbToHsl(data[idx], data[idx + 1], data[idx + 2]);
      const isBand = (hue > 190 && hue < 345 && sat > 0.05) || data[idx] < 145;
      if (!isBand) continue;
      // Blend smoothly across the former bracelet zone using natural surrounding forearm skin
      const smoothTx = tx * tx * (3 - 2 * tx);
      const blend = x < Math.ceil(0.088 * w) ? 1.0 : 0.62;
      const targetR = lr * (1 - smoothTx) + rr * smoothTx;
      const targetG = lg * (1 - smoothTx) + rg * smoothTx;
      const targetB = lb * (1 - smoothTx) + rb * smoothTx;
      data[idx] = clampByte(data[idx] * (1 - blend) + targetR * blend);
      data[idx + 1] = clampByte(data[idx + 1] * (1 - blend) + targetG * blend);
      data[idx + 2] = clampByte(data[idx + 2] * (1 - blend) + targetB * blend);
    }
  }

  // Pass 2: Restyle purple tunic -> 月白/烟黛青真丝 + 宫墙朱红束腰, deepen ink-black pants/shoes, grade skin
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      setRough(idx, 0.6);
      if (lum < 0.015) continue;

      const [hue, sat] = rgbToHsl(r, g, b);

      // Detect purple fabric pixels cleanly (smooth anti-aliased edge blending)
      const inPurpleHue = hue >= 252 && hue <= 345;
      const purpleWeight = inPurpleHue
        ? smoothstep(0.11, 0.25, sat) * smoothstep(252, 268, hue) * (1 - smoothstep(332, 345, hue))
        : 0;

      if (purpleWeight > 0.02) {
        // Shoe purple dot -> crisp ink-charcoal satin
        const inShoeZone = v < 0.22 && (u < 0.31 || u > 0.69);
        if (inShoeZone) {
          const s = 0.22 + lum * 0.45;
          data[idx] = clampByte(r * (1 - purpleWeight) + 22 * s * purpleWeight);
          data[idx + 1] = clampByte(g * (1 - purpleWeight) + 24 * s * purpleWeight);
          data[idx + 2] = clampByte(b * (1 - purpleWeight) + 30 * s * purpleWeight);
          setRough(idx, 0.64);
          continue;
        }

        // Preserve original photorealistic fabric folds/pleats via relative luminance
        const foldShade = Math.max(0.36, Math.min(1.16, (lum - 0.12) / 0.44));

        // Exact UV islands for waist sash & hip bow (excluding shoulder straps)
        const inFrontSash = u > 0.354 && u < 0.638 && v > 0.686 && v < 0.723;
        const inBackSash = u > 0.354 && u < 0.646 && v > 0.107 && v < 0.135;
        const inHipBow =
          (u > 0.644 && u < 0.724 && v > 0.176 && v < 0.295) ||
          (u > 0.285 && u < 0.355 && v > 0.186 && v < 0.295) ||
          (u > 0.321 && u < 0.355 && v > 0.713 && v < 0.747);

        let targetR: number;
        let targetG: number;
        let targetB: number;

        if (inFrontSash || inBackSash || inHipBow) {
          // 宫墙绛朱红 silk waist sash with delicate warm-champagne top/bottom woven trim
          const nearSashEdge =
            (inFrontSash && (v < 0.691 || v > 0.718)) ||
            (inBackSash && (v < 0.111 || v > 0.131));
          const s = 0.46 + 0.56 * foldShade;
          if (nearSashEdge) {
            targetR = 204 * s;
            targetG = 148 * s;
            targetB = 96 * s;
            setRough(idx, 0.36);
          } else {
            targetR = 172 * s;
            targetG = 22 * s;
            targetB = 42 * s;
            setRough(idx, 0.42);
          }
        } else {
          // 月白青瓷真丝 (Luminous Moon-Ivory Silk) flowing softly into 烟黛青 (Misty Ink-Jade) hem
          let hemBlend = 0;
          if (v > 0.724 && v < 0.86 && u > 0.28 && u < 0.7) {
            hemBlend = smoothstep(0.724, 0.832, v);
          } else if (v < 0.106 && u > 0.32 && u < 0.68) {
            hemBlend = smoothstep(0.106, 0.012, v);
          }

          // Subtle gentle waist-shaping contour shade above sash for refined hourglass Chinese tunic line
          const nearFrontNeckTrim = u > 0.36 && u < 0.64 && v > 0.51 && v < 0.535;
          const baseR = 238 * (1 - hemBlend) + 106 * hemBlend;
          const baseG = 240 * (1 - hemBlend) + 146 * hemBlend;
          const baseB = 235 * (1 - hemBlend) + 162 * hemBlend;

          const silkShade = 0.56 + 0.44 * foldShade;
          if (nearFrontNeckTrim) {
            // Subtle pale celadon silk piping along neckline
            targetR = 166 * silkShade;
            targetG = 188 * silkShade;
            targetB = 192 * silkShade;
            setRough(idx, 0.46);
          } else {
            targetR = baseR * silkShade;
            targetG = baseG * silkShade;
            targetB = baseB * silkShade;
            setRough(idx, 0.54);
          }
        }

        data[idx] = clampByte(r * (1 - purpleWeight) + targetR * purpleWeight);
        data[idx + 1] = clampByte(g * (1 - purpleWeight) + targetG * purpleWeight);
        data[idx + 2] = clampByte(b * (1 - purpleWeight) + targetB * purpleWeight);
        continue;
      }

      // Sleek black dance pants & soft black ballet slippers -> deep rich matte ink-black
      const inPantsZone = v > 0.54 && (u < 0.305 || u > 0.695);
      const inShoesZone = v < 0.22 && ((u > 0.16 && u < 0.31) || (u > 0.69 && u < 0.84));
      if ((inPantsZone || inShoesZone) && lum < 0.42 && sat < 0.38) {
        const inkShade = lum * 0.42;
        data[idx] = clampByte(inkShade * 222);
        data[idx + 1] = clampByte(inkShade * 228);
        data[idx + 2] = clampByte(inkShade * 244);
        setRough(idx, inShoesZone ? 0.62 : 0.82);
        continue;
      }

      // Warm skin regions (hands, arms, chest/neck/shoulders)
      if (hue <= 55 || hue >= 340) {
        if (lum > 0.22 && sat > 0.12 && sat < 0.68) {
          let [sr, sg, sb] = gradeSkinRgb(r, g, b);
          // Softly lift faint baked strap shadow along upper chest/collarbone seams
          const inChestShadowBand =
            v > 0.29 && v < 0.50 && ((u > 0.39 && u < 0.445) || (u > 0.555 && u < 0.61));
          if (inChestShadowBand && lum < 0.56) {
            const lift = smoothstep(0.56, 0.42, lum) * 0.22;
            sr = clampByte(sr + (238 - sr) * lift);
            sg = clampByte(sg + (206 - sg) * lift);
            sb = clampByte(sb + (186 - sb) * lift);
          }
          data[idx] = sr;
          data[idx + 1] = sg;
          data[idx + 2] = sb;
          setRough(idx, 0.56);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return {
    colorMap: wrapCanvasTexture(canvas, sourceTex),
    roughnessMap: buildCompactRoughnessTexture(rData, w, h, sourceTex),
  };
}

/**
 * Refines Rocketbox Female_Adult_03 head & facial texture for classical Chinese dance elegance:
 * - Harmonized luminous warm porcelain skin matching body seamlessly (zero neck seam)
 * - Replaces dated frosted lavender eyeshadow with warm natural peach-apricot contour & soft lash definition
 * - Brightens subtle under-eye shadows for rested youthful studio radiance
 * - Deepens iris & limbal ring into sparkling obsidian-amber East Asian eyes with pure soft sclera
 * - Natural dewy coral-rose gradient lips + whisper-soft cheekbone radiance
 * - Silky ink-espresso scalp hair unified with enhanced outer hair strand cards
 */
function enhanceHeadTexture(sourceTex: THREE.Texture): {
  colorMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
} {
  const prep = createCanvasFromTexture(sourceTex);
  if (!prep) return { colorMap: null, roughnessMap: null };
  const { canvas, ctx, w, h } = prep;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const rData = new Uint8ClampedArray(w * h * 4);
  const setRough = (idx: number, val01: number) => {
    const b = clampByte(val01 * 255);
    rData[idx] = b;
    rData[idx + 1] = b;
    rData[idx + 2] = b;
    rData[idx + 3] = 255;
  };

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      let r = data[idx];
      let g = data[idx + 1];
      let b = data[idx + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      setRough(idx, 0.68);
      if (lum < 0.015) continue;

      const [hue, sat] = rgbToHsl(r, g, b);

      // 1. Eyeball UV island (u: 0.195..0.355, v: 0.845..0.995, iris centered at u=0.264, v=0.935)
      if (u > 0.195 && u < 0.355 && v > 0.845 && v < 0.995) {
        const du = u - 0.264;
        const dv = v - 0.935;
        const dist = Math.hypot(du, dv);
        if (dist < 0.025) {
          // Crisp velvety obsidian limbal ring + warm deep chestnut-ebony East Asian iris
          const limbal = smoothstep(0.015, 0.022, dist) * (1 - smoothstep(0.022, 0.026, dist));
          const darkScale = 0.68 - limbal * 0.24;
          r = clampByte(r * darkScale);
          g = clampByte(g * (darkScale - 0.04));
          b = clampByte(b * (darkScale - 0.06));
        } else if (dist < 0.064 && lum > 0.28) {
          // Clear bright soft ivory sclera (reduces dull grey rim shadow)
          const sLift = 1 - smoothstep(0.036, 0.064, dist) * 0.5;
          r = clampByte(r + (248 - r) * 0.34 * sLift);
          g = clampByte(g + (246 - g) * 0.34 * sLift);
          b = clampByte(b + (244 - b) * 0.31 * sLift);
        }
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        setRough(idx, 0.06); // sparkling glossy moist cornea!
        continue;
      }

      // Skip inner mouth cavity / teeth island (bottom-left)
      if (u < 0.20 && v > 0.64) continue;

      // 2. Naturalize dated frosted lavender/pink eyeshadow into warm classic apricot-skin tone
      const inLeftLid = u > 0.388 && u < 0.476 && v > 0.236 && v < 0.28;
      const inRightLid = u > 0.524 && u < 0.612 && v > 0.236 && v < 0.28;
      if (inLeftLid || inRightLid) {
        const coolRatio = b / Math.max(1, g);
        const lilacMask = smoothstep(0.76, 0.96, coolRatio);
        if (lilacMask > 0.02) {
          // Shift cool pink-lilac strongly toward warm natural peach-ivory eyelid tone
          r = clampByte(r * (1 - lilacMask * 0.03) + 10 * lilacMask);
          g = clampByte(g * (1 + lilacMask * 0.07) + 4 * lilacMask);
          b = clampByte(b * (1 - lilacMask * 0.24));
        }
        // Very subtle refined dark upper lash-line right along eye opening rim (v ~ 0.268..0.278)
        const lashMargin = smoothstep(0.264, 0.272, v) * (1 - smoothstep(0.276, 0.281, v));
        if (lashMargin > 0.1 && lum < 0.58) {
          const lineDark = 1 - lashMargin * 0.16;
          r = clampByte(r * lineDark);
          g = clampByte(g * lineDark);
          b = clampByte(b * lineDark);
        }
      }

      // 3. Silky ink-espresso scalp hair seamlessly matching outer enhanced opacity strands
      const inFaceCore = u > 0.31 && u < 0.69 && v > 0.17 && v < 0.58;
      if (!inFaceCore && lum < 0.36 && sat < 0.42) {
        data[idx] = clampByte(r * 0.5);
        data[idx + 1] = clampByte(g * 0.48);
        data[idx + 2] = clampByte(b * 0.49);
        setRough(idx, 0.66);
        continue;
      }

      // 4. Unified luminous East Asian porcelain skin grade
      const isSkinOrLip = (hue <= 58 || hue >= 312) && lum > 0.16 && sat < 0.74;
      if (isSkinOrLip) {
        [r, g, b] = gradeSkinRgb(r, g, b);
        setRough(idx, 0.56);

        // Gently brighten subtle under-eye shadows for rested youthful radiance
        const dLU = Math.hypot((u - 0.432) / 0.034, (v - 0.304) / 0.016);
        const dRU = Math.hypot((u - 0.568) / 0.034, (v - 0.304) / 0.016);
        const underEye = Math.max(dLU < 1 ? 1 - dLU * dLU : 0, dRU < 1 ? 1 - dRU * dRU : 0);
        if (underEye > 0.02) {
          const lift = underEye * 0.12;
          r = clampByte(r + (246 - r) * lift);
          g = clampByte(g + (218 - g) * lift);
          b = clampByte(b + (200 - b) * lift);
        }

        // 5. Natural dewy coral-rose gradient lips (豆沙珊瑚红: richer inner center, soft feathered rim)
        const duLip = (u - 0.5) / 0.056;
        const dvLip = (v - 0.405) / 0.022;
        const lipDist = Math.hypot(duLip, dvLip);
        if (lipDist < 1.0 && (hue >= 316 || hue <= 24)) {
          const lw = (1 - smoothstep(0.32, 1.0, lipDist)) * smoothstep(0.1, 0.26, sat);
          const innerBoost = 1 - smoothstep(0.0, 0.55, lipDist);
          const wLip = Math.min(1, lw * (0.85 + 0.35 * innerBoost));
          r = clampByte(r * (1 + 0.14 * wLip) + 18 * wLip);
          g = clampByte(g * (1 - 0.19 * wLip));
          b = clampByte(b * (1 - 0.22 * wLip));
          setRough(idx, 0.56 - 0.28 * wLip); // luminous dewy satin lips
        }

        // 6. Whisper-soft warm peach-rose studio radiance on cheeks
        const dLCheek = Math.hypot((u - 0.415) / 0.05, (v - 0.342) / 0.038);
        const dRCheek = Math.hypot((u - 0.585) / 0.05, (v - 0.342) / 0.038);
        const cheek = Math.max(
          dLCheek < 1 ? 1 - dLCheek * dLCheek : 0,
          dRCheek < 1 ? 1 - dRCheek * dRCheek : 0,
        );
        if (cheek > 0.01) {
          const wBlush = cheek * 0.095;
          r = clampByte(r + (238 - r) * wBlush);
          g = clampByte(g + (154 - g) * wBlush * 0.55);
          b = clampByte(b + (148 - b) * wBlush * 0.45);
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
    roughnessMap: buildCompactRoughnessTexture(rData, w, h, sourceTex),
  };
}

/**
 * Enhances the hair/eyelash opacity card texture:
 * - Erases the stray peach-orange pixel triangle at (u ~ 0.80..0.85, v ~ 0.21..0.25) in Rocketbox's source texture
 * - Deepens outer hair strands cleanly to match the silky ink-espresso scalp color seamlessly
 * - Preserves exact delicate alpha channel for wispy hair tips and eyelashes
 */
function enhanceOpacityTexture(sourceTex: THREE.Texture): THREE.CanvasTexture | null {
  const prep = createCanvasFromTexture(sourceTex, 1024);
  if (!prep) return null;
  const { canvas, ctx, w, h } = prep;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  for (let y = 0; y < h; y++) {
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

      // Deepen hair strands to cohesive silky ink-espresso matching scalp seamlessly
      data[idx] = clampByte(r * 0.62);
      data[idx + 1] = clampByte(g * 0.6);
      data[idx + 2] = clampByte(b * 0.61);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return wrapCanvasTexture(canvas, sourceTex);
}

/**
 * Loads and caches the MIT-licensed Rocketbox female dancer GLB with self-contained MeshoptDecoder,
 * strips clunky wrist bracelets cleanly, and runs the studio couture & facial beauty texture pass once.
 */
async function loadCachedDancerAsset(): Promise<CachedDancerAsset> {
  if (!cachedAssetPromise) {
    cachedAssetPromise = (async () => {
      await MeshoptDecoder.ready;
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);

      const gltf: GLTF = await loader.loadAsync(DANCER_GLB_URL);
      const templateScene = gltf.scene;

      let enhancedBodyMap: THREE.CanvasTexture | null = null;
      let bodyRoughnessMap: THREE.CanvasTexture | null = null;
      let enhancedHeadMap: THREE.CanvasTexture | null = null;
      let headRoughnessMap: THREE.CanvasTexture | null = null;
      let enhancedOpacityMap: THREE.CanvasTexture | null = null;

      templateScene.traverse((obj) => {
        const sm = obj as THREE.SkinnedMesh;
        if (!sm.isSkinnedMesh) return;
        const mat = sm.material as THREE.MeshStandardMaterial | undefined;
        if (!mat || !mat.map) return;
        const mname = (mat.name || '').toLowerCase();
        if (mname.includes('body')) {
          stripWristBraceletTriangles(sm.geometry);
          if (!enhancedBodyMap) {
            const res = enhanceBodyTexture(mat.map);
            enhancedBodyMap = res.colorMap;
            bodyRoughnessMap = res.roughnessMap;
          }
        } else if (mname.includes('head') && !enhancedHeadMap) {
          const res = enhanceHeadTexture(mat.map);
          enhancedHeadMap = res.colorMap;
          headRoughnessMap = res.roughnessMap;
        } else if (mname.includes('opacity') && !enhancedOpacityMap) {
          enhancedOpacityMap = enhanceOpacityTexture(mat.map);
        }
      });

      return {
        templateScene,
        enhancedBodyMap,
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
      // Dual-pass silky hair Pass 1: rich cohesive depth core (alphaTest 0.42 prevents side-view transparent gaps!)
      const hairCoreMat = new THREE.MeshPhysicalMaterial({
        name: orig.name,
        map: asset.enhancedOpacityMap ?? orig.map,
        color: new THREE.Color(isDark ? '#E4DFDB' : '#D8D2CD'),
        roughness: 0.7,
        metalness: 0.0,
        sheen: 0.0,
        alphaTest: 0.42,
        transparent: false,
        side: THREE.DoubleSide,
        depthWrite: true,
        envMapIntensity: 0.22,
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
        normalScale: new THREE.Vector2(0.46, 0.46),
        roughness: 1.0,
        roughnessMap: asset.headRoughnessMap ?? undefined,
        metalness: 0.0,
        sheen: 0.0,
        envMapIntensity: isDark ? 0.4 : 0.34,
      });
      sm.material = headMat;
      ownedMaterials.push(headMat);
    } else {
      sm.castShadow = true;
      sm.receiveShadow = true;
      const bodyMat = new THREE.MeshPhysicalMaterial({
        name: orig.name,
        map: asset.enhancedBodyMap ?? orig.map,
        normalMap: orig.normalMap,
        normalScale: new THREE.Vector2(0.82, 0.82),
        roughness: 1.0,
        roughnessMap: asset.bodyRoughnessMap ?? undefined,
        metalness: 0.01,
        sheen: 0.08,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color('#FFF7EE'),
        envMapIntensity: isDark ? 0.42 : 0.36,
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
      roughness: 0.68,
      metalness: 0.0,
      sheen: 0.0,
      transparent: true,
      opacity: 0.78,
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
