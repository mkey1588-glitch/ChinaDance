import { useEffect, useMemo, useRef, type MutableRefObject, type ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const SIM_NODES = 18;
const SIM_SEG_LEN = 0.048; // ~0.82 m full classical practice water-sleeve silk drape
const RENDER_SEGMENTS = 44; // Catmull-Rom upsampled strip for liquid crease-free S-curves
const RIBBON_HALF_WIDTH = 0.064;

export interface RibbonTrailProps {
  anchorRef: MutableRefObject<THREE.Object3D | null>;
  visible: boolean;
  isDark: boolean;
  tint?: 'silk' | 'ivory' | 'vermilion';
  /** Which wrist this sleeve attaches to (keeps outward air-drift continuous across torso centerline x=0). */
  side?: 'left' | 'right';
  /** Mirror mode state — triggers instant clean silk reset when toggled mid-playback. */
  mirror?: boolean;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const _subHead = new THREE.Vector3();
const _prevHead = new THREE.Vector3();

function stepWaterSleeveSubstep(
  pts: THREE.Vector3[],
  prevPts: THREE.Vector3[],
  head: THREE.Vector3,
  dt: number,
  elapsedSec: number,
  outBias: number,
  sidePhase: number,
): void {
  const n = pts.length;
  const dtSq = dt * dt;
  const stepScale = dt * 60;
  const damping = Math.pow(0.8, stepScale);
  const maxHorizStep = 0.022 * stepScale;
  const maxUpStep = 0.0045 * stepScale;
  const maxDownStep = 0.032 * stepScale;

  pts[0].copy(head);
  prevPts[0].copy(head);

  for (let i = 1; i < n; i++) {
    const frac = i / (n - 1);
    const cur = pts[i];
    const prev = prevPts[i];

    let vx = (cur.x - prev.x) * damping;
    let vy = (cur.y - prev.y) * damping;
    let vz = (cur.z - prev.z) * damping;

    const hSpeed = Math.hypot(vx, vz);
    if (hSpeed > maxHorizStep && hSpeed > 1e-6) {
      const s = maxHorizStep / hSpeed;
      vx *= s;
      vz *= s;
    }
    if (vy > maxUpStep) vy = maxUpStep;
    else if (vy < -maxDownStep) vy = -maxDownStep;

    prev.copy(cur);

    // Gentle living studio breeze + smooth outward billow away from body (C-infinity across x=0!)
    const flutterX =
      (Math.sin(elapsedSec * 1.95 + sidePhase - i * 0.36) * 0.38 + outBias * 0.36) * frac;
    const flutterZ = Math.cos(elapsedSec * 1.65 + sidePhase - i * 0.32) * 0.24 * frac - 0.14 * frac;
    // Weighted flowing silk gravity + aerodynamic pull-down whenever silk rises near/above wrist height
    const overWrist = Math.max(0, cur.y - (head.y + 0.02));
    const gravity = 7.2 + overWrist * 24.0;

    cur.x += vx + flutterX * dtSq;
    cur.y += vy - gravity * dtSq;
    cur.z += vz + flutterZ * dtSq;
  }

  // 8-pass symmetric two-sided Jakobsen Verlet constraints + gentle 2nd-order silk bending compliance
  const softCeilingY = head.y + 0.065;
  for (let iter = 0; iter < 8; iter++) {
    pts[0].copy(head);
    for (let i = 1; i < n; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > 1e-5) {
        const diff = (d - SIM_SEG_LEN) / d;
        if (i === 1) {
          b.x -= dx * diff;
          b.y -= dy * diff;
          b.z -= dz * diff;
        } else {
          const half = 0.5 * diff;
          a.x += dx * half;
          a.y += dy * half;
          a.z += dz * half;
          b.x -= dx * half;
          b.y -= dy * half;
          b.z -= dz * half;
        }
      } else {
        b.set(a.x + outBias * 0.006, a.y - SIM_SEG_LEN, a.z - 0.005);
      }
      if (b.y > softCeilingY) {
        b.y = softCeilingY + (b.y - softCeilingY) * 0.22;
      }
      // Graceful floor sweep cushion so low wrists let silk glide smoothly rather than creasing into an L-corner
      if (b.y < 0.06) {
        const floorT = smoothstep(0.06, 0.028, b.y);
        b.x += outBias * 0.004 * floorT;
        b.z -= 0.003 * floorT;
      }
      if (b.y < 0.028) b.y = 0.028;
    }

    // Subtle bending compliance on interior nodes (models supple weighted silk drape, zero sharp folds)
    if (iter < 4) {
      for (let i = 1; i < n - 1; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        p1.x += ((p0.x + p2.x) * 0.5 - p1.x) * 0.06;
        p1.y += ((p0.y + p2.y) * 0.5 - p1.y) * 0.06;
        p1.z += ((p0.z + p2.z) * 0.5 - p1.z) * 0.06;
        if (p1.y < 0.028) p1.y = 0.028;
      }
    }
  }
  pts[0].copy(head);
}

/**
 * Pure Verlet silk physics step for classical 水袖 (water-sleeves), exported for deterministic testing:
 * - Weighted silk gravity + overhead pull-down + 2-substep integration on low-FPS frames (15-30 fps)
 *   so rapid wrist drops (sy-tichen, sy-fenghuolun, sy-yaobi) trail softly downward/outward instead of wing-flinging
 * - Smooth C-infinity outward drift across x=0 (eliminates centerline sign-flip snap in sy-yunshou)
 * - Velocity clamping + tighter teleport detection (19 cm or >80 ms stall) for rock-solid Coach, Mirror & seek transitions
 */
export function stepWaterSleeveSimulation(
  pts: THREE.Vector3[],
  prevPts: THREE.Vector3[],
  head: THREE.Vector3,
  rawDelta: number,
  elapsedSec: number,
  initialized: boolean,
  naturalSide = 0,
): boolean {
  const n = pts.length;
  if (n < 2) return initialized;

  // Smooth C-infinity outward drift (combines wrist side identity + smooth tanh(head.x) — NEVER snaps at x=0!)
  const outBias =
    naturalSide !== 0
      ? Math.tanh(head.x * 3.2) * 0.65 + naturalSide * 0.35
      : Math.tanh(head.x * 4.2);
  const sidePhase = naturalSide < 0 ? 1.15 : 0.0;

  // Reset gracefully on first frame, tab stall (>80 ms), or large anchor teleport (~19 cm)
  if (!initialized || rawDelta > 0.08 || head.distanceToSquared(pts[0]) > 0.036) {
    const initDir = Math.abs(outBias) > 0.12 ? outBias : naturalSide || 1;
    for (let i = 0; i < n; i++) {
      const frac = i / (n - 1);
      const y = Math.max(0.03, head.y - i * SIM_SEG_LEN * 0.9);
      const sweepX =
        initDir * (0.085 * Math.pow(frac, 1.2) + 0.038 * Math.sin(frac * Math.PI * 1.25));
      const z = head.z - i * SIM_SEG_LEN * 0.16 + Math.sin(frac * Math.PI) * 0.024;
      pts[i].set(head.x + sweepX, y, z);
      prevPts[i].set(head.x + sweepX, y, z);
    }
    return true;
  }

  // Substep low-FPS frames (15-30 fps on mobile/SwiftShader) into 2 smooth Verlet ticks for identical 60 fps stability!
  const clampedDelta = Math.min(Math.max(rawDelta, 1 / 240), 0.075);
  const substeps = clampedDelta > 0.025 ? 2 : 1;
  const subDt = clampedDelta / substeps;
  _prevHead.copy(pts[0]);

  for (let s = 1; s <= substeps; s++) {
    const alpha = s / substeps;
    _subHead.copy(_prevHead).lerp(head, alpha);
    stepWaterSleeveSubstep(
      pts,
      prevPts,
      _subHead,
      subDt,
      elapsedSec - clampedDelta + subDt * s,
      outBias,
      sidePhase,
    );
  }

  return true;
}

/**
 * Applies 3-pass endpoint-preserving Laplacian smoothing + Catmull-Rom cubic upsampling
 * to turn simulated Verlet nodes into a liquid, crease-free classical silk curve.
 */
export function upsampleWaterSleeveCurve(
  simPts: readonly THREE.Vector3[],
  ctrlPts: THREE.Vector3[],
  tmpPts: THREE.Vector3[],
  outPts: THREE.Vector3[],
): void {
  const n = simPts.length;
  for (let i = 0; i < n; i++) ctrlPts[i].copy(simPts[i]);

  for (let pass = 0; pass < 3; pass++) {
    tmpPts[0].copy(ctrlPts[0]);
    for (let i = 1; i < n - 1; i++) {
      const p0 = ctrlPts[i - 1];
      const p1 = ctrlPts[i];
      const p2 = ctrlPts[i + 1];
      tmpPts[i].set(
        p0.x * 0.25 + p1.x * 0.5 + p2.x * 0.25,
        p0.y * 0.25 + p1.y * 0.5 + p2.y * 0.25,
        p0.z * 0.25 + p1.z * 0.5 + p2.z * 0.25,
      );
    }
    // Free trailing silk tip relaxes smoothly toward its neighbor (no artificial pinned-tip hook!)
    const prevTip = ctrlPts[n - 2];
    const tip = ctrlPts[n - 1];
    tmpPts[n - 1].set(
      prevTip.x * 0.25 + tip.x * 0.75,
      prevTip.y * 0.25 + tip.y * 0.75,
      prevTip.z * 0.25 + tip.z * 0.75,
    );
    for (let i = 0; i < n; i++) ctrlPts[i].copy(tmpPts[i]);
  }

  const outN = outPts.length;
  const maxSeg = n - 1;
  for (let i = 0; i < outN; i++) {
    const t = (i / (outN - 1)) * maxSeg;
    const seg = Math.min(maxSeg - 1, Math.floor(t));
    const u = t - seg;
    const u2 = u * u;
    const u3 = u2 * u;

    const p1 = ctrlPts[seg];
    const p2 = ctrlPts[seg + 1];
    // Natural extrapolated phantom endpoints prevent artificial start/end curvature spikes
    const p0x = seg > 0 ? ctrlPts[seg - 1].x : 2 * p1.x - p2.x;
    const p0y = seg > 0 ? ctrlPts[seg - 1].y : 2 * p1.y - p2.y;
    const p0z = seg > 0 ? ctrlPts[seg - 1].z : 2 * p1.z - p2.z;
    const p3x = seg + 2 <= maxSeg ? ctrlPts[seg + 2].x : 2 * p2.x - p1.x;
    const p3y = seg + 2 <= maxSeg ? ctrlPts[seg + 2].y : 2 * p2.y - p1.y;
    const p3z = seg + 2 <= maxSeg ? ctrlPts[seg + 2].z : 2 * p2.z - p1.z;

    outPts[i].set(
      0.5 * (2 * p1.x + (-p0x + p2.x) * u + (2 * p0x - 5 * p1.x + 4 * p2.x - p3x) * u2 + (-p0x + 3 * p1.x - 3 * p2.x + p3x) * u3),
      0.5 * (2 * p1.y + (-p0y + p2.y) * u + (2 * p0y - 5 * p1.y + 4 * p2.y - p3y) * u2 + (-p0y + 3 * p1.y - 3 * p2.y + p3y) * u3),
      0.5 * (2 * p1.z + (-p0z + p2.z) * u + (2 * p0z - 5 * p1.z + 4 * p2.z - p3z) * u2 + (-p0z + 3 * p1.z - 3 * p2.z + p3z) * u3),
    );
  }
}

/**
 * Generates paired color + alpha silk chiffon textures for 水袖 (water-sleeves) that read
 * unmistakably, luminously, and poetically on BOTH Light xuan-paper (#F4EFE5) and Dark ink (#1A1815) themes:
 * - Light theme: 烟黛青 (misty indigo-celadon) silk edges + 青瓷月白 luminous center + 宫墙霞红 painterly tip ombré
 * - Dark theme: luminous 月白真丝 + 青碧丝光 shimmer + 绛霞珊瑚 tip glow
 */
function createWaterSleeveTextures(
  isDark: boolean,
  tint: 'silk' | 'ivory' | 'vermilion',
): {
  colorMap: THREE.CanvasTexture | null;
  alphaMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') return { colorMap: null, alphaMap: null };
  const w = 128;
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
    // flipY = false: y=0 -> v=0 (wrist cuff), y=h-1 -> v=1 (trailing silk tip)
    const v = y / (h - 1);
    const wristAttach = smoothstep(0.0, 0.09, v) * 0.72 + 0.28;
    // Graceful translucent silk longevity through 68% of length, feathering into airy mist at tip
    const tipFade = 1 - smoothstep(0.58, 1.0, v) * 0.92 - Math.pow(v, 3.0) * 0.08;
    const along = wristAttach * Math.max(0, tipFade);

    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const edgeDist = Math.min(u, 1 - u); // 0 at edge, 0.5 at center
      const softRim = smoothstep(0.03, 0.14, edgeDist) * (1 - smoothstep(0.14, 0.28, edgeDist));
      const acrossFeather = Math.pow(Math.sin(u * Math.PI), 0.72);
      // Gossamer silk weave luster & soft longitudinal folds
      const shimmer =
        0.93 +
        0.07 * Math.sin(u * Math.PI * 5 + v * 7.5) +
        0.035 * Math.cos(u * Math.PI * 13 - v * 11.0);

      let r: number;
      let g: number;
      let b: number;

      if (tint === 'vermilion') {
        r = isDark ? 242 : 200;
        g = isDark ? 108 : 34;
        b = isDark ? 124 : 58;
      } else if (isDark) {
        // Dark ink stage: luminous glowing 月白真丝 -> 清透青碧 -> 霞珊瑚 (high contrast even over white bodice!)
        const tMid = smoothstep(0.08, 0.56, v);
        const tTip = smoothstep(0.5, 0.94, v);
        r = 228 * (1 - tMid) + 122 * tMid;
        g = 240 * (1 - tMid) + 204 * tMid;
        b = 244 * (1 - tMid) + 224 * tMid;

        r = r * (1 - tTip) + 242 * tTip;
        g = g * (1 - tTip) + 114 * tTip;
        b = b * (1 - tTip) + 136 * tTip;

        // Soft luminous celadon-ivory silk rim shimmer
        r = r + (255 - r) * softRim * 0.34;
        g = g + (252 - g) * softRim * 0.34;
        b = b + (248 - b) * softRim * 0.34;
      } else {
        // Light 宣纸 studio: poetic ethereal 青瓷雾蓝 -> 烟霞淡青 -> 淡朱霞红 (soft feathery chiffon, ZERO stiff paper border!)
        const tMid = smoothstep(0.08, 0.54, v);
        const tTip = smoothstep(0.46, 0.92, v);
        // Starts luminous pale celadon-mist #B4CFD9 -> soft painterly celadon #6F9EB0 -> dreamy coral-vermilion mist #CF6274
        r = 180 * (1 - tMid) + 110 * tMid;
        g = 207 * (1 - tMid) + 158 * tMid;
        b = 217 * (1 - tMid) + 176 * tMid;

        r = r * (1 - tTip) + 210 * tTip;
        g = g * (1 - tTip) + 94 * tTip;
        b = b * (1 - tTip) + 112 * tTip;

        // Gentle watercolor edge blush (soft celadon tint, NO hard dark outline!)
        const edgeTint = softRim * 0.22;
        r = r * (1 - edgeTint) + 74 * edgeTint;
        g = g * (1 - edgeTint) + 118 * edgeTint;
        b = b * (1 - edgeTint) + 138 * edgeTint;

        // Brighter luminous silk center highlight
        const centerSilk = Math.pow(Math.sin(u * Math.PI), 2.2) * (1 - tTip * 0.35) * 0.32;
        r = r + (248 - r) * centerSilk;
        g = g + (250 - g) * centerSilk;
        b = b + (251 - b) * centerSilk;
      }

      const idx = (y * w + x) * 4;
      cd[idx] = Math.max(0, Math.min(255, Math.round(r * shimmer)));
      cd[idx + 1] = Math.max(0, Math.min(255, Math.round(g * shimmer)));
      cd[idx + 2] = Math.max(0, Math.min(255, Math.round(b * shimmer)));
      cd[idx + 3] = 255;

      const aByte = Math.max(0, Math.min(255, Math.round(along * acrossFeather * 255)));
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
  colorMap.anisotropy = 4;
  colorMap.needsUpdate = true;

  const alphaMap = new THREE.CanvasTexture(aCanvas);
  alphaMap.flipY = false;
  alphaMap.colorSpace = THREE.NoColorSpace;
  alphaMap.anisotropy = 4;
  alphaMap.needsUpdate = true;

  return { colorMap, alphaMap };
}

/**
 * Flowing 水袖 (water-sleeve) translucent silk ribbon trailing a wrist bone in world space.
 * Uses inextensible Verlet silk physics so sleeves never collapse to zero length when poised,
 * reset cleanly on seek/mirror teleports, and read poetically on BOTH Light and Dark themes.
 */
export function RibbonTrail({
  anchorRef,
  visible,
  isDark,
  tint = 'silk',
  side: handSide,
  mirror = false,
}: RibbonTrailProps): ReactElement {
  const meshRef = useRef<THREE.Mesh>(null);
  const initializedRef = useRef(false);
  const prevMirrorRef = useRef(mirror);

  const pointsRef = useRef<THREE.Vector3[]>(
    Array.from({ length: SIM_NODES }, () => new THREE.Vector3(0, 0.9, 0)),
  );
  const prevPointsRef = useRef<THREE.Vector3[]>(
    Array.from({ length: SIM_NODES }, () => new THREE.Vector3(0, 0.9, 0)),
  );
  const ctrlPointsRef = useRef<THREE.Vector3[]>(
    Array.from({ length: SIM_NODES }, () => new THREE.Vector3(0, 0.9, 0)),
  );
  const tmpCtrlRef = useRef<THREE.Vector3[]>(
    Array.from({ length: SIM_NODES }, () => new THREE.Vector3(0, 0.9, 0)),
  );
  const smoothPointsRef = useRef<THREE.Vector3[]>(
    Array.from({ length: RENDER_SEGMENTS }, () => new THREE.Vector3(0, 0.9, 0)),
  );
  const scratchHead = useRef(new THREE.Vector3());
  const scratchTan = useRef(new THREE.Vector3());
  const scratchTargetSide = useRef(new THREE.Vector3());
  const scratchSide = useRef(new THREE.Vector3());
  const scratchPrevSide = useRef(new THREE.Vector3(1, 0, 0));
  const scratchView = useRef(new THREE.Vector3());
  const scratchAlt = useRef(new THREE.Vector3());
  const scratchUp = useRef(new THREE.Vector3(0, 1, 0));

  const { geometry, material, colorMap, alphaMap } = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const vertexCount = RENDER_SEGMENTS * 2;
    const positions = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const indices: number[] = [];

    for (let i = 0; i < RENDER_SEGMENTS; i++) {
      const frac = i / (RENDER_SEGMENTS - 1);
      for (let s = 0; s < 2; s++) {
        const uvIdx = (i * 2 + s) * 2;
        uvs[uvIdx] = s;
        uvs[uvIdx + 1] = frac;
      }
      if (i < RENDER_SEGMENTS - 1) {
        const a = i * 2;
        const b = a + 1;
        const d = a + 2;
        const e = a + 3;
        indices.push(a, b, d, b, e, d);
      }
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);

    const { colorMap: cTex, alphaMap: aTex } = createWaterSleeveTextures(isDark, tint);
    const mat = new THREE.MeshBasicMaterial({
      map: cTex ?? undefined,
      alphaMap: aTex ?? undefined,
      color: new THREE.Color('#FFFFFF'),
      transparent: true,
      opacity: isDark ? 0.88 : 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    return { geometry: geom, material: mat, colorMap: cTex, alphaMap: aTex };
  }, [isDark, tint]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      colorMap?.dispose();
      alphaMap?.dispose();
    };
  }, [geometry, material, colorMap, alphaMap]);

  useEffect(() => {
    if (!visible) {
      initializedRef.current = false;
    }
  }, [visible]);

  // Clean instant reset whenever Mirror (镜面) toggles mid-playback so silk never drags across torso!
  useEffect(() => {
    if (prevMirrorRef.current !== mirror) {
      prevMirrorRef.current = mirror;
      initializedRef.current = false;
    }
  }, [mirror]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    const anchor = anchorRef.current;
    if (!visible || !mesh || !anchor) return;

    const elapsed = state.clock.elapsedTime;
    const pts = pointsRef.current;
    const prevPts = prevPointsRef.current;
    const head = scratchHead.current;
    anchor.getWorldPosition(head);

    const naturalSide =
      handSide === 'left' ? (mirror ? -1 : 1) : handSide === 'right' ? (mirror ? 1 : -1) : 0;

    initializedRef.current = stepWaterSleeveSimulation(
      pts,
      prevPts,
      head,
      delta,
      elapsed,
      initializedRef.current,
      naturalSide,
    );

    const smoothPts = smoothPointsRef.current;
    upsampleWaterSleeveCurve(pts, ctrlPointsRef.current, tmpCtrlRef.current, smoothPts);

    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const tan = scratchTan.current;
    const targetSide = scratchTargetSide.current;
    const side = scratchSide.current;
    const prevSide = scratchPrevSide.current;
    const viewDir = scratchView.current;
    const altSide = scratchAlt.current;
    const up = scratchUp.current;
    const camPos = state.camera.position;

    for (let i = 0; i < RENDER_SEGMENTS; i++) {
      const p = smoothPts[i];
      const prev = smoothPts[Math.max(0, i - 1)];
      const next = smoothPts[Math.min(RENDER_SEGMENTS - 1, i + 1)];
      tan.subVectors(next, prev);
      if (tan.lengthSq() < 1e-6) {
        tan.set(0, -1, 0);
      } else {
        tan.normalize();
      }

      // Smooth parallel-transported camera-facing silk frame (eliminates origami fold creases & edge-on vanishing!)
      viewDir.subVectors(camPos, p);
      if (viewDir.lengthSq() < 1e-5) {
        viewDir.set(0, 0, 1);
      } else {
        viewDir.normalize();
      }
      targetSide.crossVectors(tan, viewDir);
      if (targetSide.lengthSq() < 1e-4) {
        targetSide.crossVectors(tan, up);
        if (targetSide.lengthSq() < 1e-4) targetSide.set(1, 0, 0);
      }
      targetSide.normalize();

      if (i > 0 && targetSide.dot(prevSide) < 0) {
        targetSide.negate();
      }

      if (i === 0) {
        side.copy(targetSide);
      } else {
        side.copy(prevSide).lerp(targetSide, 0.38);
        // Keep ribbon cross-axis strictly orthogonal to local silk tangent
        side.addScaledVector(tan, -side.dot(tan));
        if (side.lengthSq() < 1e-5) side.copy(targetSide);
        else side.normalize();
      }
      prevSide.copy(side);

      // Whisper-gentle non-folding 3D silk undulation (±6 deg) for spatial softness with zero quad overlap
      const frac = i / (RENDER_SEGMENTS - 1);
      const rollSin = Math.sin(elapsed * 1.9 - frac * 3.4) * 0.11 * frac;
      altSide.crossVectors(tan, side).normalize();
      side.addScaledVector(altSide, rollSin).normalize();

      // Authentic flowing classical water-sleeve silk profile (sleek wrist cuff opening into fluid rectangular silk drape!)
      const halfW =
        RIBBON_HALF_WIDTH *
        (0.46 + 0.62 * smoothstep(0.0, 0.45, frac)) *
        (1 - Math.pow(frac, 3.2) * 0.28);

      const baseIdx = i * 6;
      arr[baseIdx] = p.x - side.x * halfW;
      arr[baseIdx + 1] = p.y - side.y * halfW;
      arr[baseIdx + 2] = p.z - side.z * halfW;
      arr[baseIdx + 3] = p.x + side.x * halfW;
      arr[baseIdx + 4] = p.y + side.y * halfW;
      arr[baseIdx + 5] = p.z + side.z * halfW;
    }

    posAttr.needsUpdate = true;
    geometry.computeBoundingSphere();
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      visible={visible}
      frustumCulled={false}
      renderOrder={4}
    />
  );
}
