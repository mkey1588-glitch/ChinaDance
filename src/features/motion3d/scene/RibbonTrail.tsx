import { useEffect, useMemo, useRef, type MutableRefObject, type ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const TRAIL_SEGMENTS = 24;
const RIBBON_HALF_WIDTH = 0.044;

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
    const v = y / (h - 1); // 0 at wrist, 1 at trailing silk tip
    // Soft fade-in right at wrist, rich body, graceful gossamer fade-out at tip
    const along = Math.min(1, v * 7) * Math.pow(1 - v, 1.35);
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1); // 0..1 across width
      // Soft feathered silk edges with luminous woven center sheen
      const edge = Math.sin(u * Math.PI);
      const across = Math.pow(edge, 0.65);
      // Three.js alphaMap reads the GREEN channel (RGB luminance), NOT the alpha channel!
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
  tex.needsUpdate = true;
  return tex;
}

/**
 * Flowing 水袖 (water-sleeve) translucent silk ribbon trailing a wrist bone in world space.
 * Feathered gossamer edges, gentle air-wave undulation, zero per-frame allocations.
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
  const scratchWorldPos = useRef(new THREE.Vector3());
  const scratchTan = useRef(new THREE.Vector3());
  const scratchSide = useRef(new THREE.Vector3());
  const scratchUp = useRef(new THREE.Vector3(0, 1, 0));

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
          ? '#E96476'
          : '#C8102E'
        : isDark
          ? '#F0E9DC'
          : '#FFFBF2',
    );
    const midColor = new THREE.Color(isDark ? '#A4C3D4' : '#C8DAE0');
    const tipColor = new THREE.Color(isDark ? '#E05A6E' : '#C8102E');
    const c = new THREE.Color();

    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const frac = i / (TRAIL_SEGMENTS - 1);
      if (frac < 0.65) {
        c.copy(baseColor).lerp(midColor, (frac / 0.65) * 0.42);
      } else {
        c.copy(baseColor)
          .lerp(midColor, 0.42)
          .lerp(tipColor, ((frac - 0.65) / 0.35) * 0.45);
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
      opacity: isDark ? 0.64 : 0.62,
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

    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;
    const pts = pointsRef.current;
    const head = scratchWorldPos.current;
    anchor.getWorldPosition(head);

    if (!initializedRef.current) {
      for (let i = 0; i < TRAIL_SEGMENTS; i++) {
        pts[i].set(head.x, Math.max(0.02, head.y - i * 0.026), head.z - i * 0.01);
      }
      initializedRef.current = true;
    } else {
      pts[0].copy(head);
      const follow = 1 - Math.exp(-20 * dt);
      const restLen = 0.032;
      for (let i = 1; i < TRAIL_SEGMENTS; i++) {
        const frac = i / (TRAIL_SEGMENTS - 1);
        const prev = pts[i - 1];
        const cur = pts[i];
        // Soft silk gravity + whisper air flutter along trailing edge
        cur.y -= 0.14 * dt;
        cur.x += Math.sin(elapsed * 2.5 - i * 0.36) * 0.02 * frac * dt;
        cur.z += Math.cos(elapsed * 2.0 - i * 0.34) * 0.016 * frac * dt;
        cur.lerp(prev, follow * 0.68);
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const dz = cur.z - prev.z;
        const d = Math.hypot(dx, dy, dz);
        if (d > restLen && d > 1e-5) {
          const scale = restLen / d;
          cur.set(prev.x + dx * scale, prev.y + dy * scale, prev.z + dz * scale);
        }
        if (cur.y < 0.018) cur.y = 0.018;
      }
    }

    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const tan = scratchTan.current;
    const side = scratchSide.current;
    const up = scratchUp.current;

    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(TRAIL_SEGMENTS - 1, i + 1)];
      tan.subVectors(next, prev);
      if (tan.lengthSq() < 1e-6) {
        tan.set(0, -1, 0);
      } else {
        tan.normalize();
      }
      side.crossVectors(tan, up);
      if (side.lengthSq() < 1e-4) {
        side.set(1, 0, 0);
      } else {
        side.normalize();
      }

      const frac = i / (TRAIL_SEGMENTS - 1);
      const halfW =
        RIBBON_HALF_WIDTH *
        (0.5 + 0.72 * Math.sin(frac * Math.PI * 0.82)) *
        (1 - frac * 0.35);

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
