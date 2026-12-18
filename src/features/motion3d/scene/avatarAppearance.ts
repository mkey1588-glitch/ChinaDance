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
  // Refined fair warm porcelain East Asian studio grade preserving natural facial sculpting & nose/cheek shadows
  const nr = Math.pow(r / 255, 0.93) * 255 * 1.04 + 4;
  const ng = Math.pow(g / 255, 0.94) * 255 * 1.015 + 2;
  const nb = Math.pow(b / 255, 0.95) * 255 * 0.995 + 1;
  return [clampByte(nr), clampByte(ng), clampByte(nb)];
}

function createCanvasFromTexture(tex: THREE.Texture): {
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
  const w = 'width' in img ? img.width : 0;
  const h = 'height' in img ? img.height : 0;
  if (!w || !h) return null;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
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

/**
 * Transforms Rocketbox Female_Adult_03 body texture into authentic Chinese Classical Dance
 * studio practice wear:
 * - Luminous 月白 (moonlight ivory silk) draped dance tunic with misty 烟青 celadon-ink hem gradient
 * - 朱红 (Beijing vermilion) tied waist sash ribbon
 * - Clean unblemished natural dancer arms (tattoo & wristband seamlessly removed)
 * - Crisp ink-black slim dance practice pants & soft black ballet slippers
 * - Harmonized luminous warm porcelain skin matching the head texture
 */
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

function enhanceBodyTexture(sourceTex: THREE.Texture): {
  colorMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
} {
  const prep = createCanvasFromTexture(sourceTex);
  if (!prep) return { colorMap: null, roughnessMap: null };
  const { canvas, ctx, w, h } = prep;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Matching per-material roughness map (G channel in Three.js):
  // jade bangle = 0.24, vermilion sash = 0.48, silk tunic = 0.58, skin = 0.56, black dance pants/shoes = 0.80
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const roughCtx = roughCanvas.getContext('2d');
  const roughImg = roughCtx ? roughCtx.createImageData(w, h) : null;
  const rData = roughImg?.data ?? null;
  const setRough = (idx: number, val01: number) => {
    if (!rData) return;
    const b = clampByte(val01 * 255);
    rData[idx] = b;
    rData[idx + 1] = b;
    rData[idx + 2] = b;
    rData[idx + 3] = 255;
  };

  // Helper to read raw RGB safely
  const getPixel = (px: number, py: number): [number, number, number] => {
    const cx = Math.max(0, Math.min(w - 1, Math.round(px)));
    const cy = Math.max(0, Math.min(h - 1, Math.round(py)));
    const idx = (cy * w + cx) * 4;
    return [data[idx], data[idx + 1], data[idx + 2]];
  };

  // Pass 1: Cleanly inpaint right upper-arm floral tattoo (u: 0.244..0.332, v: 0.354..0.452)
  // and right wrist purple/dark band (u: 0.036..0.084, v: 0.305..0.495) using surrounding arm skin
  const tatX0 = Math.floor(0.244 * w);
  const tatX1 = Math.ceil(0.332 * w);
  const tatY0 = Math.floor(0.354 * h);
  const tatY1 = Math.ceil(0.452 * h);
  for (let y = tatY0; y <= tatY1; y++) {
    const ty = (y - tatY0) / Math.max(1, tatY1 - tatY0);
    const fy = Math.sin(ty * Math.PI); // smooth edge feather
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

  // Clean flat painted wrist stripe into seamless natural wrist skin
  const wbX0 = Math.floor(0.034 * w);
  const wbX1 = Math.ceil(0.086 * w);
  const wbY0 = Math.floor(0.30 * h);
  const wbY1 = Math.ceil(0.50 * h);
  for (let y = wbY0; y <= wbY1; y++) {
    const [lr, lg, lb] = getPixel(wbX0 - 4, y);
    const [rr, rg, rb] = getPixel(wbX1 + 4, y);
    for (let x = wbX0; x <= wbX1; x++) {
      const tx = (x - wbX0) / Math.max(1, wbX1 - wbX0);
      const idx = (y * w + x) * 4;
      const [hue, sat] = rgbToHsl(data[idx], data[idx + 1], data[idx + 2]);
      const isBand = (hue > 190 && hue < 345 && sat > 0.06) || data[idx] < 135;
      if (!isBand) continue;
      data[idx] = clampByte(lr * (1 - tx) + rr * tx);
      data[idx + 1] = clampByte(lg * (1 - tx) + rg * tx);
      data[idx + 2] = clampByte(lb * (1 - tx) + rb * tx);
    }
  }

  // Pass 2: Restyle purple tunic -> 月白/烟青丝绸 + 朱红束腰, deepen black pants/slippers, grade skin
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      setRough(idx, 0.62);
      if (lum < 0.015) continue; // pure background black padding

      const [hue, sat] = rgbToHsl(r, g, b);

      // Transform sculpted 3D wrist bangle UV island (v > 0.84, u in [0.31, 0.68]) into polished pale celadon jade bangle
      if (v > 0.835 && u > 0.305 && u < 0.695 && lum > 0.04) {
        const shade = Math.max(0.45, Math.min(1.2, lum * 2.1));
        data[idx] = clampByte(188 * shade);
        data[idx + 1] = clampByte(208 * shade);
        data[idx + 2] = clampByte(192 * shade);
        setRough(idx, 0.22);
        continue;
      }

      // Detect purple fabric pixels cleanly (with soft blend weight for smooth anti-aliased seams)
      const inPurpleHue = hue >= 252 && hue <= 345;
      const purpleWeight = inPurpleHue
        ? smoothstep(0.11, 0.25, sat) * smoothstep(252, 268, hue) * (1 - smoothstep(332, 345, hue))
        : 0;

      if (purpleWeight > 0.02) {
        // Shoe purple dot (top-left/top-right shoe islands) -> crisp charcoal satin
        const inShoeZone = v < 0.22 && (u < 0.31 || u > 0.69);
        if (inShoeZone) {
          const s = 0.22 + lum * 0.45;
          const tr = 24 * s;
          const tg = 27 * s;
          const tb = 34 * s;
          data[idx] = clampByte(r * (1 - purpleWeight) + tr * purpleWeight);
          data[idx + 1] = clampByte(g * (1 - purpleWeight) + tg * purpleWeight);
          data[idx + 2] = clampByte(b * (1 - purpleWeight) + tb * purpleWeight);
          setRough(idx, 0.68);
          continue;
        }

        // Preserve original photorealistic fabric folds/pleats via relative luminance
        const foldShade = Math.max(0.32, Math.min(1.18, (lum - 0.12) / 0.44));

        // Exact UV islands for waist sash & hip bow (strictly excluding shoulder straps at u<0.355 / u>0.635 for v in 0.48..0.70!)
        const inFrontSash =
          u > 0.354 && u < 0.638 && v > 0.686 && v < 0.723;
        const inBackSash =
          u > 0.354 && u < 0.646 && v > 0.107 && v < 0.135;
        const inHipBow =
          (u > 0.644 && u < 0.724 && v > 0.176 && v < 0.295) ||
          (u > 0.285 && u < 0.362 && v > 0.186 && v < 0.295) ||
          (u > 0.356 && u < 0.382 && v > 0.154 && v < 0.214) ||
          (u > 0.321 && u < 0.357 && v > 0.713 && v < 0.747);

        let targetR: number;
        let targetG: number;
        let targetB: number;

        if (inFrontSash || inBackSash || inHipBow) {
          // 朱红 Beijing Vermilion silk waist sash (rich crimson preserving real cloth fold shading)
          const s = 0.48 + 0.56 * foldShade;
          targetR = 178 * s;
          targetG = 20 * s;
          targetB = 40 * s;
          setRough(idx, 0.46);
        } else {
          // 月白青瓷丝绸 (Luminous Moon-Celadon Silk) softly fading into 烟黛青 (Misty Ink-Jade) near hem
          let hemBlend = 0;
          if (v > 0.725 && v < 0.87 && u > 0.28 && u < 0.7) {
            hemBlend = smoothstep(0.725, 0.835, v);
          } else if (v < 0.105 && u > 0.32 && u < 0.68) {
            hemBlend = smoothstep(0.105, 0.012, v);
          }

          // Base silk color: 月白淡青 [232, 237, 234] -> hem 烟黛青 [118, 154, 168]
          const baseR = 232 * (1 - hemBlend) + 118 * hemBlend;
          const baseG = 237 * (1 - hemBlend) + 154 * hemBlend;
          const baseB = 234 * (1 - hemBlend) + 168 * hemBlend;

          // Keep cloth wrinkles crisp & luminous with dimensional depth
          const silkShade = 0.54 + 0.46 * foldShade;
          targetR = baseR * silkShade;
          targetG = baseG * silkShade;
          targetB = baseB * silkShade;
          setRough(idx, 0.6);
        }

        data[idx] = clampByte(r * (1 - purpleWeight) + targetR * purpleWeight);
        data[idx + 1] = clampByte(g * (1 - purpleWeight) + targetG * purpleWeight);
        data[idx + 2] = clampByte(b * (1 - purpleWeight) + targetB * purpleWeight);
        continue;
      }

      // Sleek black dance pants & soft black ballet slippers -> deep rich ink-black studio fabric
      const inPantsZone = v > 0.54 && (u < 0.305 || u > 0.695);
      const inShoesZone = v < 0.22 && ((u > 0.16 && u < 0.31) || (u > 0.69 && u < 0.84));
      if ((inPantsZone || inShoesZone) && lum < 0.42 && sat < 0.38) {
        const inkShade = lum * 0.46;
        data[idx] = clampByte(inkShade * 224);
        data[idx + 1] = clampByte(inkShade * 232);
        data[idx + 2] = clampByte(inkShade * 248);
        setRough(idx, inShoesZone ? 0.66 : 0.8);
        continue;
      }

      // Warm skin regions (hands, arms, chest/neck/shoulders)
      if (hue <= 55 || hue >= 340) {
        if (lum > 0.22 && sat > 0.12 && sat < 0.68) {
          const [sr, sg, sb] = gradeSkinRgb(r, g, b);
          data[idx] = sr;
          data[idx + 1] = sg;
          data[idx + 2] = sb;
          setRough(idx, 0.58);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  if (roughCtx && roughImg) roughCtx.putImageData(roughImg, 0, 0);
  return {
    colorMap: wrapCanvasTexture(canvas, sourceTex),
    roughnessMap: roughCtx && roughImg ? wrapLinearCanvasTexture(roughCanvas, sourceTex) : null,
  };
}

/**
 * Refines Rocketbox Female_Adult_03 head & facial texture for classical Chinese dance elegance:
 * - Harmonized luminous warm ivory-peach skin matching body seamlessly (zero neck seam)
 * - Softens frosted lavender eyeshadow into warm natural peach-rose eyelids
 * - Warms lips gently into delicate natural cherry-rose
 * - Adds whisper-subtle youthful warm peach radiance on cheeks
 * - Clarifies sclera & deepens iris contrast for expressive "眼神放亮" eyes
 * - Deepens hair into lustrous silk ink-black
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

  // Per-region roughness map: cornea/eyeballs = 0.08 (sparkling catchlights!), lips = 0.34 (dewy),
  // porcelain skin = 0.58, scalp hair = 0.72 (matching outer hair strand cards seamlessly!)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const roughCtx = roughCanvas.getContext('2d');
  const roughImg = roughCtx ? roughCtx.createImageData(w, h) : null;
  const rData = roughImg?.data ?? null;
  const setRough = (idx: number, val01: number) => {
    if (!rData) return;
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
      setRough(idx, 0.7);
      if (lum < 0.015) continue;

      const [hue, sat] = rgbToHsl(r, g, b);

      // 1. Eyeball UV island (bottom-left u: 0.195..0.355, v: 0.845..0.995, iris around u=0.264, v=0.935)
      if (u > 0.195 && u < 0.355 && v > 0.845 && v < 0.995) {
        const du = u - 0.264;
        const dv = v - 0.935;
        const dist = Math.hypot(du, dv);
        if (dist < 0.022) {
          r = clampByte(r * 0.82);
          g = clampByte(g * 0.76);
          b = clampByte(b * 0.72);
        } else if (dist < 0.056 && lum > 0.32) {
          const sLift = 1 - smoothstep(0.032, 0.056, dist) * 0.55;
          r = clampByte(r + (248 - r) * 0.24 * sLift);
          g = clampByte(g + (246 - g) * 0.24 * sLift);
          b = clampByte(b + (244 - b) * 0.22 * sLift);
        }
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        setRough(idx, 0.08); // glossy realistic moist eye cornea!
        continue;
      }

      if (u < 0.20 && v > 0.64) continue;

      // 2. Soften frosted lavender/pink eyeshadow above upper lids into warm natural peach-skin
      const inLeftLid = u > 0.39 && u < 0.475 && v > 0.24 && v < 0.278;
      const inRightLid = u > 0.525 && u < 0.61 && v > 0.24 && v < 0.278;
      if ((inLeftLid || inRightLid) && (hue > 280 || hue < 15 || b > g * 0.92)) {
        const coolFactor = smoothstep(0.84, 1.02, b / Math.max(1, g));
        if (coolFactor > 0.05) {
          r = clampByte(r * (1 - coolFactor * 0.04) + 8 * coolFactor);
          g = clampByte(g * (1 + coolFactor * 0.05));
          b = clampByte(b * (1 - coolFactor * 0.16));
        }
      }

      // 3. Natural silky espresso-black scalp hair calibrated to match outer f003_opacity strands seamlessly
      const inFaceCore = u > 0.31 && u < 0.69 && v > 0.17 && v < 0.58;
      if (!inFaceCore && lum < 0.34 && sat < 0.4) {
        data[idx] = clampByte(r * 0.52);
        data[idx + 1] = clampByte(g * 0.5);
        data[idx + 2] = clampByte(b * 0.51);
        setRough(idx, 0.72);
        continue;
      }

      // 4. Unified luminous East Asian porcelain skin grade
      const isSkinOrLip = (hue <= 58 || hue >= 315) && lum > 0.16 && sat < 0.72;
      if (isSkinOrLip) {
        [r, g, b] = gradeSkinRgb(r, g, b);
        setRough(idx, 0.58);

        // 5. Delicate natural rose-petal lips (u: 0.445..0.555, v: 0.386..0.426)
        const duLip = (u - 0.5) / 0.055;
        const dvLip = (v - 0.406) / 0.021;
        const lipDist = Math.hypot(duLip, dvLip);
        if (lipDist < 1.0 && (hue >= 322 || hue <= 22)) {
          const lw = (1 - smoothstep(0.38, 1.0, lipDist)) * smoothstep(0.11, 0.28, sat);
          r = clampByte(r * (1 + 0.12 * lw) + 14 * lw);
          g = clampByte(g * (1 - 0.16 * lw));
          b = clampByte(b * (1 - 0.18 * lw));
          setRough(idx, 0.58 - 0.24 * lw); // dewy satin lip sheen
        }

        // 6. Subtle natural peach-rose studio warmth on cheeks
        const dLCheek = Math.hypot((u - 0.415) / 0.048, (v - 0.342) / 0.036);
        const dRCheek = Math.hypot((u - 0.585) / 0.048, (v - 0.342) / 0.036);
        const cheek = Math.max(
          dLCheek < 1 ? (1 - dLCheek * dLCheek) : 0,
          dRCheek < 1 ? (1 - dRCheek * dRCheek) : 0,
        );
        if (cheek > 0.01) {
          const wBlush = cheek * 0.085;
          r = clampByte(r + (236 - r) * wBlush);
          g = clampByte(g + (152 - g) * wBlush * 0.55);
          b = clampByte(b + (148 - b) * wBlush * 0.45);
        }

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  if (roughCtx && roughImg) roughCtx.putImageData(roughImg, 0, 0);
  return {
    colorMap: wrapCanvasTexture(canvas, sourceTex),
    roughnessMap: roughCtx && roughImg ? wrapLinearCanvasTexture(roughCanvas, sourceTex) : null,
  };
}

/**
 * Loads and caches the MIT-licensed Rocketbox female dancer GLB with self-contained MeshoptDecoder,
 * applying the Chinese dance studio couture & facial beauty texture pass once.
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

      templateScene.traverse((obj) => {
        const sm = obj as THREE.SkinnedMesh;
        if (!sm.isSkinnedMesh) return;
        const mat = sm.material as THREE.MeshStandardMaterial | undefined;
        if (!mat || !mat.map) return;
        const mname = (mat.name || '').toLowerCase();
        if (mname.includes('body') && !enhancedBodyMap) {
          const res = enhanceBodyTexture(mat.map);
          enhancedBodyMap = res.colorMap;
          bodyRoughnessMap = res.roughnessMap;
        } else if (mname.includes('head') && !enhancedHeadMap) {
          const res = enhanceHeadTexture(mat.map);
          enhancedHeadMap = res.colorMap;
          headRoughnessMap = res.roughnessMap;
        }
      });

      return { templateScene, enhancedBodyMap, bodyRoughnessMap, enhancedHeadMap, headRoughnessMap };
    })();

    // Clear cache on failure so retries can recover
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
      // Never cast/receive jagged hair-card self-shadows onto forehead or scalp!
      sm.castShadow = false;
      sm.receiveShadow = false;
      // Dual-pass silky hair: Pass 1 = solid inner depth core (zero sheen so black hair never washes out grey/tan!)
      const hairCoreMat = new THREE.MeshPhysicalMaterial({
        name: orig.name,
        map: orig.map,
        color: new THREE.Color(isDark ? '#E4DFDC' : '#D6D0CC'),
        roughness: 0.72,
        metalness: 0.0,
        sheen: 0.0,
        alphaTest: 0.62,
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
      // Per-region roughnessMap: sparkling glossy eyeballs, dewy lips, velvet porcelain skin, silky scalp hair (zero peach hair wash!)
      const headMat = new THREE.MeshPhysicalMaterial({
        name: orig.name,
        map: asset.enhancedHeadMap ?? orig.map,
        normalMap: orig.normalMap,
        normalScale: new THREE.Vector2(0.52, 0.52),
        roughness: 1.0,
        roughnessMap: asset.headRoughnessMap ?? undefined,
        metalness: 0.0,
        sheen: 0.0,
        envMapIntensity: isDark ? 0.38 : 0.32,
      });
      sm.material = headMat;
      ownedMaterials.push(headMat);
    } else {
      sm.castShadow = true;
      sm.receiveShadow = true;
      // Per-region roughnessMap: polished celadon jade bangle, luminous silk tunic & vermilion sash, deep ink-black dance pants
      const bodyMat = new THREE.MeshPhysicalMaterial({
        name: orig.name,
        map: asset.enhancedBodyMap ?? orig.map,
        normalMap: orig.normalMap,
        normalScale: new THREE.Vector2(0.86, 0.86),
        roughness: 1.0,
        roughnessMap: asset.bodyRoughnessMap ?? undefined,
        metalness: 0.01,
        sheen: 0.06,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color('#FFF5EA'),
        envMapIntensity: isDark ? 0.4 : 0.34,
      });
      sm.material = bodyMat;
      ownedMaterials.push(bodyMat);
    }
  });

  // Dual-pass silky hair Pass 2: feather-soft translucent wisps & delicate eyelashes sharing exact skeleton & morphs
  for (const baseMesh of opacityMeshesToSoften) {
    const coreMat = baseMesh.material as THREE.MeshPhysicalMaterial;
    const softMat = new THREE.MeshPhysicalMaterial({
      name: `${coreMat.name}_soft`,
      map: coreMat.map,
      color: coreMat.color.clone(),
      roughness: 0.74,
      metalness: 0.0,
      sheen: 0.0,
      transparent: true,
      opacity: 0.92,
      alphaTest: 0.02,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 0.22,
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
