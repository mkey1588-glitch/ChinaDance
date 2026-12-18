import { useEffect, useMemo, useRef, type MutableRefObject, type ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const TRAIL_SEGMENTS = 26;
const SEGMENT_REST_LEN = 0.036; // ~0.90 m full classical practice water-sleeve silk drape
const RIBBON_HALF_WIDTH = 0.068;

export interface RibbonTrailProps {
  anchorRef: MutableRefObject<THREE.Object3D | null>;
  visible: boolean;
  isDark: boolean;
  tint?: 'silk' | 'ivory' | 'vermilion';
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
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
}: RibbonTrailProps): ReactElement {
  const meshRef = useRef<THREE.Mesh>(null);
  const initializedRef = useRef(false);

  const pointsRef = useRef<THREE.Vector3[]>(
    Array.from({ length: TRAIL_SEGMENTS }, () => new THREE.Vector3(0, 0.9, 0)),
  );
  const prevPointsRef = useRef<THREE.Vector3[]>(
    Array.from({ length: TRAIL_SEGMENTS }, () => new THREE.Vector3(0, 0.9, 0)),
  );
  const scratchHead = useRef(new THREE.Vector3());
  const scratchTan = useRef(new THREE.Vector3());
  const scratchSide = useRef(new THREE.Vector3());
  const scratchPrevSide = useRef(new THREE.Vector3(1, 0, 0));
  const scratchView = useRef(new THREE.Vector3());
  const scratchAlt = useRef(new THREE.Vector3());
  const scratchUp = useRef(new THREE.Vector3(0, 1, 0));

  const { geometry, material, colorMap, alphaMap } = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const vertexCount = TRAIL_SEGMENTS * 2;
    const positions = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const indices: number[] = [];

    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const frac = i / (TRAIL_SEGMENTS - 1);
      for (let s = 0; s < 2; s++) {
        const uvIdx = (i * 2 + s) * 2;
        uvs[uvIdx] = s;
        uvs[uvIdx + 1] = frac;
      }
      if (i < TRAIL_SEGMENTS - 1) {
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

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    const anchor = anchorRef.current;
    if (!visible || !mesh || !anchor) return;

    const dt = Math.min(Math.max(delta, 1 / 240), 0.04);
    const dtSq = dt * dt;
    const elapsed = state.clock.elapsedTime;
    const pts = pointsRef.current;
    const prevPts = prevPointsRef.current;
    const head = scratchHead.current;
    anchor.getWorldPosition(head);

    const resetDrape = () => {
      const outSign = head.x >= 0 ? 1 : -1;
      for (let i = 0; i < TRAIL_SEGMENTS; i++) {
        const frac = i / (TRAIL_SEGMENTS - 1);
        const y = Math.max(0.03, head.y - i * SEGMENT_REST_LEN * 0.84);
        // Poetic S-curve outward silk billow (never two stiff vertical icicles!)
        const sweepX = outSign * (0.14 * Math.pow(frac, 1.15) + 0.055 * Math.sin(frac * Math.PI * 1.4));
        const z = head.z - i * SEGMENT_REST_LEN * 0.24 + Math.sin(frac * Math.PI) * 0.03;
        pts[i].set(head.x + sweepX, y, z);
        prevPts[i].set(head.x + sweepX, y, z);
      }
      initializedRef.current = true;
    };

    // Reset gracefully on first frame or large anchor teleport (seek / mirror / loop wrap)
    if (!initializedRef.current || head.distanceToSquared(pts[0]) > 0.14) {
      resetDrape();
    } else {
      // Pin wrist anchor
      pts[0].copy(head);
      prevPts[0].copy(head);

      // Verlet integration with silky air drag, soft gravity, and poetic studio breeze wave
      const damping = Math.pow(0.87, dt * 60);
      for (let i = 1; i < TRAIL_SEGMENTS; i++) {
        const frac = i / (TRAIL_SEGMENTS - 1);
        const cur = pts[i];
        const prev = prevPts[i];

        const vx = (cur.x - prev.x) * damping;
        const vy = (cur.y - prev.y) * damping;
        const vz = (cur.z - prev.z) * damping;

        prev.copy(cur);

        // Soft silk gravity + billowing breeze (drapes cleanly downward even when wrists are poised)
        const flutterX = Math.sin(elapsed * 2.5 - i * 0.34) * 0.42 * frac;
        const flutterZ = Math.cos(elapsed * 2.0 - i * 0.3) * 0.32 * frac - 0.14 * frac;
        cur.x += vx + flutterX * dtSq;
        cur.y += vy - 1.85 * dtSq;
        cur.z += vz + flutterZ * dtSq;
      }

      // Three-pass inextensible silk distance constraint (preserves full billowing sleeve at all speeds!)
      for (let iter = 0; iter < 3; iter++) {
        pts[0].copy(head);
        for (let i = 1; i < TRAIL_SEGMENTS; i++) {
          const a = pts[i - 1];
          const b = pts[i];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dz = b.z - a.z;
          const d = Math.hypot(dx, dy, dz);
          if (d > 1e-5) {
            const scale = SEGMENT_REST_LEN / d;
            b.set(a.x + dx * scale, a.y + dy * scale, a.z + dz * scale);
          } else {
            b.set(a.x, a.y - SEGMENT_REST_LEN, a.z - 0.005);
          }
          if (b.y < 0.025) b.y = 0.025;
        }
      }
    }

    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const tan = scratchTan.current;
    const side = scratchSide.current;
    const prevSide = scratchPrevSide.current;
    const viewDir = scratchView.current;
    const altSide = scratchAlt.current;
    const up = scratchUp.current;
    const camPos = state.camera.position;

    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(TRAIL_SEGMENTS - 1, i + 1)];
      tan.subVectors(next, prev);
      if (tan.lengthSq() < 1e-6) {
        tan.set(0, -1, 0);
      } else {
        tan.normalize();
      }

      // Camera-facing silk ribbon axis (tan x viewDir): eliminates BOTH edge-on vanishing during horizontal
      // sweeps (sy-yunshou!) AND the 90-degree flip discontinuity at |tan.y| = 0.86!
      viewDir.subVectors(camPos, p);
      if (viewDir.lengthSq() < 1e-5) {
        viewDir.set(0, 0, 1);
      } else {
        viewDir.normalize();
      }
      side.crossVectors(tan, viewDir);
      if (side.lengthSq() < 1e-4) {
        side.crossVectors(tan, up);
        if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
      }
      side.normalize();

      // Gentle 3D undulating silk twist (±18 deg) so ribbon catches spatial depth without ever going edge-on
      const frac = i / (TRAIL_SEGMENTS - 1);
      const rollSin = Math.sin(elapsed * 2.1 - frac * 4.2) * 0.32 * frac;
      altSide.crossVectors(tan, side).normalize();
      side.addScaledVector(altSide, rollSin).normalize();

      if (i > 0 && side.dot(prevSide) < 0) {
        side.negate();
      }
      prevSide.copy(side);

      // Graceful flared classical water-sleeve bell profile (narrow at wrist cuff, blossoming broadly through body!)
      const halfW =
        RIBBON_HALF_WIDTH *
        (0.42 + 0.94 * Math.sin(frac * Math.PI * 0.78)) *
        (1 - Math.pow(frac, 2.2) * 0.42);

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
