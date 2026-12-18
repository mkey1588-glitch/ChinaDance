import { useEffect, useMemo, useRef, type MutableRefObject, type ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const TRAIL_SEGMENTS = 14;
const RIBBON_HALF_WIDTH = 0.036;

export interface RibbonTrailProps {
  anchorRef: MutableRefObject<THREE.Object3D | null>;
  visible: boolean;
  isDark: boolean;
  tint?: 'ivory' | 'vermilion';
}

/**
 * Flowing 水袖 (water-sleeve) translucent silk ribbon trailing a wrist joint in world space.
 * Updates a fixed-size BufferGeometry in place with zero per-frame allocations.
 */
export function RibbonTrail({
  anchorRef,
  visible,
  isDark,
  tint = 'ivory',
}: RibbonTrailProps): ReactElement {
  const meshRef = useRef<THREE.Mesh>(null);
  const initializedRef = useRef(false);

  // Pre-allocated point history + scratch vectors (zero per-frame allocations)
  const pointsRef = useRef<THREE.Vector3[]>(
    Array.from({ length: TRAIL_SEGMENTS }, () => new THREE.Vector3(0, 0.9, 0)),
  );
  const scratchWorldPos = useRef(new THREE.Vector3());
  const scratchTan = useRef(new THREE.Vector3());
  const scratchSide = useRef(new THREE.Vector3());
  const scratchUp = useRef(new THREE.Vector3(0, 1, 0));

  const { geometry, material } = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const vertexCount = TRAIL_SEGMENTS * 2;
    const positions = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 3);
    const indices: number[] = [];

    const baseColor = new THREE.Color(
      tint === 'vermilion'
        ? isDark
          ? '#E4576B'
          : '#C8102E'
        : isDark
          ? '#E6DFD3'
          : '#F7F1E5',
    );
    const tipColor = new THREE.Color(isDark ? '#7FA6BA' : '#C8102E');
    const c = new THREE.Color();

    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const frac = i / (TRAIL_SEGMENTS - 1);
      c.copy(baseColor).lerp(tipColor, frac * 0.55);
      for (let s = 0; s < 2; s++) {
        const idx = (i * 2 + s) * 3;
        colors[idx] = c.r;
        colors[idx + 1] = c.g;
        colors[idx + 2] = c.b;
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
    geom.setIndex(indices);

    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: isDark ? 0.5 : 0.46,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    return { geometry: geom, material: mat };
  }, [isDark, tint]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useEffect(() => {
    if (!visible) {
      initializedRef.current = false;
    }
  }, [visible]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    const anchor = anchorRef.current;
    if (!visible || !mesh || !anchor) return;

    const dt = Math.min(delta, 0.05);
    const pts = pointsRef.current;
    const head = scratchWorldPos.current;
    anchor.getWorldPosition(head);

    if (!initializedRef.current) {
      for (let i = 0; i < TRAIL_SEGMENTS; i++) {
        pts[i].set(head.x, head.y - i * 0.028, head.z - i * 0.008);
      }
      initializedRef.current = true;
    } else {
      // Snap head to wrist; follow segments smoothly with gentle silk drape
      pts[0].copy(head);
      const follow = 1 - Math.exp(-20 * dt);
      const restLen = 0.032;
      for (let i = 1; i < TRAIL_SEGMENTS; i++) {
        const prev = pts[i - 1];
        const cur = pts[i];
        cur.y -= 0.12 * dt; // soft gravity drape
        cur.lerp(prev, follow * 0.72);
        // Preserve gentle silk length so ribbon stays graceful even when standing still
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const dz = cur.z - prev.z;
        const d = Math.hypot(dx, dy, dz);
        if (d > restLen && d > 1e-5) {
          const scale = restLen / d;
          cur.set(prev.x + dx * scale, prev.y + dy * scale, prev.z + dz * scale);
        }
        // Never sink below floor
        if (cur.y < 0.015) cur.y = 0.015;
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
      // Graceful flared water-sleeve taper
      const halfW = RIBBON_HALF_WIDTH * (0.65 + 0.55 * Math.sin(frac * Math.PI * 0.85)) * (1 - frac * 0.55);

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
