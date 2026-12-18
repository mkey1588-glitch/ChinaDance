import { useEffect, useMemo, useRef, type MutableRefObject, type ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const TRAIL_SEGMENTS = 24;
const SEGMENT_REST_LEN = 0.032; // ~0.74 m authentic practice water-sleeve silk drape
const RIBBON_HALF_WIDTH = 0.048;

export interface RibbonTrailProps {
  anchorRef: MutableRefObject<THREE.Object3D | null>;
  visible: boolean;
  isDark: boolean;
  tint?: 'ivory' | 'vermilion';
}

function createSilkAlphaTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const w = 64;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    // flipY = false below, so y=0 corresponds directly to uv.y=0 (wrist anchor)
    // and y=h-1 corresponds to uv.y=1 (gossamer trailing silk tip).
    const v = y / (h - 1);
    const wristAttach = Math.min(1, 0.35 + v * 10);
    const tipFade = Math.pow(1 - v, 2.3);
    const along = wristAttach * tipFade;
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const edge = Math.sin(u * Math.PI);
      const across = Math.pow(edge, 0.55);
      // Three.js alphaMap reads the GREEN channel (RGB luminance)
      const a = Math.max(0, Math.min(255, Math.round(along * across * 255)));
      const idx = (y * w + x) * 4;
      d[idx] = a;
      d[idx + 1] = a;
      d[idx + 2] = a;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Flowing 水袖 (water-sleeve) translucent silk ribbon trailing a wrist bone in world space.
 * Uses inextensible Verlet silk physics so sleeves never collapse to zero length when poised,
 * reset cleanly on seek/mirror teleports, and drape without twist pinches.
 */
export function RibbonTrail({
  anchorRef,
  visible,
  isDark,
  tint = 'ivory',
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
  const scratchUp = useRef(new THREE.Vector3(0, 1, 0));
  const scratchFwd = useRef(new THREE.Vector3(0, 0, 1));

  const { geometry, material, alphaTex } = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const vertexCount = TRAIL_SEGMENTS * 2;
    const positions = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const indices: number[] = [];

    const baseColor = new THREE.Color(
      tint === 'vermilion'
        ? isDark
          ? '#EF6B7C'
          : '#C8102E'
        : isDark
          ? '#F8F3EA'
          : '#EEF4F5',
    );
    const midColor = new THREE.Color(isDark ? '#B2D2E2' : '#9CC0CE');
    const tipColor = new THREE.Color(isDark ? '#EB6D7E' : '#D45266');
    const c = new THREE.Color();

    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const frac = i / (TRAIL_SEGMENTS - 1);
      if (frac < 0.62) {
        c.copy(baseColor).lerp(midColor, (frac / 0.62) * 0.58);
      } else {
        c.copy(baseColor)
          .lerp(midColor, 0.58)
          .lerp(tipColor, ((frac - 0.62) / 0.38) * 0.52);
      }
      for (let s = 0; s < 2; s++) {
        const idx = (i * 2 + s) * 3;
        colors[idx] = c.r;
        colors[idx + 1] = c.g;
        colors[idx + 2] = c.b;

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
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);

    const aTex = createSilkAlphaTexture();
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      alphaMap: aTex ?? undefined,
      transparent: true,
      opacity: isDark ? 0.78 : 0.74,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    return { geometry: geom, material: mat, alphaTex: aTex };
  }, [isDark, tint]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      alphaTex?.dispose();
    };
  }, [geometry, material, alphaTex]);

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
      for (let i = 0; i < TRAIL_SEGMENTS; i++) {
        const y = Math.max(0.025, head.y - i * SEGMENT_REST_LEN * 0.92);
        const z = head.z - i * SEGMENT_REST_LEN * 0.34;
        pts[i].set(head.x, y, z);
        prevPts[i].set(head.x, y, z);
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

      // Verlet integration with silky air drag, soft gravity, and delicate flutter
      const damping = Math.pow(0.86, dt * 60);
      for (let i = 1; i < TRAIL_SEGMENTS; i++) {
        const frac = i / (TRAIL_SEGMENTS - 1);
        const cur = pts[i];
        const prev = prevPts[i];

        const vx = (cur.x - prev.x) * damping;
        const vy = (cur.y - prev.y) * damping;
        const vz = (cur.z - prev.z) * damping;

        prev.copy(cur);

        // Soft silk gravity + gentle studio breeze wave
        const flutterX = Math.sin(elapsed * 2.8 - i * 0.34) * 0.42 * frac;
        const flutterZ = Math.cos(elapsed * 2.2 - i * 0.3) * 0.34 * frac - 0.12 * frac;
        cur.x += vx + flutterX * dtSq;
        cur.y += vy - 1.15 * dtSq;
        cur.z += vz + flutterZ * dtSq;
      }

      // Two-pass inextensible silk distance constraint (preserves full sleeve drape at all speeds!)
      for (let iter = 0; iter < 2; iter++) {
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
          if (b.y < 0.02) b.y = 0.02;
        }
      }
    }

    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const tan = scratchTan.current;
    const side = scratchSide.current;
    const prevSide = scratchPrevSide.current;
    const up = scratchUp.current;
    const fwd = scratchFwd.current;

    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(TRAIL_SEGMENTS - 1, i + 1)];
      tan.subVectors(next, prev);
      if (tan.lengthSq() < 1e-6) {
        tan.set(0, -1, 0);
      } else {
        tan.normalize();
      }

      // Choose twist-free reference axis even when sleeve hangs vertically downward
      if (Math.abs(tan.y) > 0.86) {
        side.crossVectors(tan, fwd);
      } else {
        side.crossVectors(tan, up);
      }
      if (side.lengthSq() < 1e-4) {
        side.set(1, 0, 0);
      } else {
        side.normalize();
      }
      if (i > 0 && side.dot(prevSide) < 0) {
        side.negate();
      }
      prevSide.copy(side);

      const frac = i / (TRAIL_SEGMENTS - 1);
      const halfW =
        RIBBON_HALF_WIDTH *
        (0.42 + 0.78 * Math.sin(frac * Math.PI * 0.88)) *
        (1 - frac * 0.68);

      const p = pts[i];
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

  return <mesh ref={meshRef} geometry={geometry} material={material} visible={visible} frustumCulled={false} />;
}
