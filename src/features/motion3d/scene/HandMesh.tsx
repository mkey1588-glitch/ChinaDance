import { useRef, type MutableRefObject, type ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { HandShape } from '@/core/types';
import type { AvatarGeometries, AvatarMaterials } from './materials';

interface FingerPoseSpec {
  /** Proximal curl toward palm (degrees; negative = graceful lift/extension) */
  proxCurl: number;
  /** Distal curl toward palm (degrees) */
  distCurl: number;
  /** Splay along Z (degrees; positive toward pinky -Z, negative toward thumb +Z) */
  splay: number;
}

interface HandPoseSpec {
  thumb: FingerPoseSpec;
  index: FingerPoseSpec;
  middle: FingerPoseSpec;
  ring: FingerPoseSpec;
  pinky: FingerPoseSpec;
}

const HAND_POSES: Record<HandShape, HandPoseSpec> = {
  natural: {
    thumb: { proxCurl: 18, distCurl: 12, splay: -16 },
    index: { proxCurl: 16, distCurl: 14, splay: -4 },
    middle: { proxCurl: 22, distCurl: 18, splay: 0 },
    ring: { proxCurl: 26, distCurl: 22, splay: 4 },
    pinky: { proxCurl: 30, distCurl: 24, splay: 8 },
  },
  // 兰花掌: thumb softly tucked toward middle base, middle dipped, index & pinky gracefully lifted
  lanhuazhang: {
    thumb: { proxCurl: 44, distCurl: 24, splay: 26 },
    index: { proxCurl: -22, distCurl: -16, splay: -14 },
    middle: { proxCurl: 30, distCurl: 20, splay: -2 },
    ring: { proxCurl: 4, distCurl: -12, splay: 10 },
    pinky: { proxCurl: -28, distCurl: -22, splay: 24 },
  },
  // 兰花指: thumb tip meets middle tip in a delicate ring; index lifted, ring & pinky fanned
  lanhuazhi: {
    thumb: { proxCurl: 56, distCurl: 34, splay: 38 },
    index: { proxCurl: -28, distCurl: -20, splay: -16 },
    middle: { proxCurl: 64, distCurl: 56, splay: -4 },
    ring: { proxCurl: -10, distCurl: -14, splay: 14 },
    pinky: { proxCurl: -32, distCurl: -24, splay: 28 },
  },
  // 虎口掌: four fingers straight & pressed together, thumb opened sharply ~55°
  hukouzhang: {
    thumb: { proxCurl: 4, distCurl: 2, splay: -54 },
    index: { proxCurl: -4, distCurl: -2, splay: -1 },
    middle: { proxCurl: -4, distCurl: -2, splay: 0 },
    ring: { proxCurl: -4, distCurl: -2, splay: 1 },
    pinky: { proxCurl: -4, distCurl: -2, splay: 2 },
  },
  // 拳: four fingers tightly curled into palm, thumb locked across middle phalanges
  quan: {
    thumb: { proxCurl: 66, distCurl: 42, splay: 44 },
    index: { proxCurl: 88, distCurl: 88, splay: 0 },
    middle: { proxCurl: 90, distCurl: 88, splay: 0 },
    ring: { proxCurl: 90, distCurl: 88, splay: 0 },
    pinky: { proxCurl: 88, distCurl: 86, splay: 0 },
  },
  // 剑指: index & middle straight together; ring & pinky curled; thumb locks ring/pinky
  jianzhi: {
    thumb: { proxCurl: 62, distCurl: 36, splay: 50 },
    index: { proxCurl: -5, distCurl: -2, splay: -2 },
    middle: { proxCurl: -5, distCurl: -2, splay: 2 },
    ring: { proxCurl: 88, distCurl: 86, splay: 4 },
    pinky: { proxCurl: 88, distCurl: 86, splay: 6 },
  },
  // 孔雀手: thumb & index pinched cleanly forming eye/beak; middle, ring, pinky fanned & arched back
  kongque: {
    thumb: { proxCurl: 52, distCurl: 32, splay: 14 },
    index: { proxCurl: 58, distCurl: 56, splay: -14 },
    middle: { proxCurl: -24, distCurl: -20, splay: 8 },
    ring: { proxCurl: -30, distCurl: -24, splay: 22 },
    pinky: { proxCurl: -36, distCurl: -26, splay: 36 },
  },
};

const FINGER_ORDER = ['thumb', 'index', 'middle', 'ring', 'pinky'] as const;
type FingerKey = (typeof FINGER_ORDER)[number];

interface FingerMount {
  key: FingerKey;
  pos: [number, number, number];
  proxLen: number;
  distLen: number;
  radiusScale: number;
}

const FINGER_MOUNTS: readonly FingerMount[] = [
  { key: 'thumb', pos: [0, -0.042, 0.032], proxLen: 0.032, distLen: 0.026, radiusScale: 1.12 },
  { key: 'index', pos: [0, -0.078, 0.024], proxLen: 0.038, distLen: 0.03, radiusScale: 0.95 },
  { key: 'middle', pos: [0, -0.082, 0.008], proxLen: 0.042, distLen: 0.032, radiusScale: 0.98 },
  { key: 'ring', pos: [0, -0.08, -0.008], proxLen: 0.038, distLen: 0.029, radiusScale: 0.93 },
  { key: 'pinky', pos: [0, -0.074, -0.023], proxLen: 0.031, distLen: 0.024, radiusScale: 0.84 },
];

const DEG2RAD = Math.PI / 180;

export interface HandMeshProps {
  side: 'l' | 'r';
  shapeRef: MutableRefObject<HandShape>;
  materials: AvatarMaterials;
  geometries: AvatarGeometries;
}

/**
 * Stylized 5-finger articulated Chinese dance hand.
 * Rest pose: hangs along -Y, palm facing thigh (left: -X, right: +X), thumb toward +Z.
 * Smoothly damps finger angles in useFrame with zero per-frame React state or heap allocations.
 */
export function HandMesh({
  side,
  shapeRef,
  materials,
  geometries,
}: HandMeshProps): ReactElement {
  const sideSign = side === 'l' ? 1 : -1;

  const proxRefs = useRef<Record<FingerKey, THREE.Group | null>>({
    thumb: null,
    index: null,
    middle: null,
    ring: null,
    pinky: null,
  });

  const distRefs = useRef<Record<FingerKey, THREE.Group | null>>({
    thumb: null,
    index: null,
    middle: null,
    ring: null,
    pinky: null,
  });

  // Mutable interpolated angles to avoid GC allocations
  const currentAngles = useRef<Record<FingerKey, [number, number, number]>>({
    thumb: [18, 12, -16],
    index: [16, 14, -4],
    middle: [22, 18, 0],
    ring: [26, 22, 4],
    pinky: [30, 24, 8],
  });

  useFrame((_, delta) => {
    const targetPose = HAND_POSES[shapeRef.current] ?? HAND_POSES.natural;
    const damp = 1 - Math.exp(-16 * Math.min(delta, 0.05));

    for (const key of FINGER_ORDER) {
      const target = targetPose[key];
      const cur = currentAngles.current[key];
      cur[0] += (target.proxCurl - cur[0]) * damp;
      cur[1] += (target.distCurl - cur[1]) * damp;
      cur[2] += (target.splay - cur[2]) * damp;

      const proxGroup = proxRefs.current[key];
      if (proxGroup) {
        // Curl toward palm: left palm faces -X -> rz = -curl; right palm faces +X -> rz = +curl
        proxGroup.rotation.set(
          cur[2] * DEG2RAD,
          0,
          -sideSign * cur[0] * DEG2RAD,
          'XYZ',
        );
      }

      const distGroup = distRefs.current[key];
      if (distGroup) {
        distGroup.rotation.set(0, 0, -sideSign * cur[1] * DEG2RAD, 'XYZ');
      }
    }
  });

  return (
    <group>
      {/* Subtle wrist joint sphere */}
      <mesh geometry={geometries.unitSphere} material={materials.skin} scale={[0.022, 0.02, 0.025]} />

      {/* Sculpted palm: flattened along X (thin back-to-palm), wider along Z (thumb-to-pinky) */}
      <mesh
        geometry={geometries.palmBox}
        material={materials.skin}
        position={[0, -0.044, 0.002]}
        scale={[0.55, 0.88, 1.38]}
      />

      {/* Delicate cuff band distinguishing left (indigo) vs right (vermilion) at wrist */}
      <mesh
        geometry={geometries.unitCylinder}
        material={side === 'r' ? materials.rightCuff : materials.leftCuff}
        position={[0, 0.012, 0]}
        scale={[0.026, 0.018, 0.029]}
      />

      {/* Five articulated two-segment fingers */}
      {FINGER_MOUNTS.map((f) => {
        const thumbX = f.key === 'thumb' ? -sideSign * 0.008 : 0;
        return (
          <group
            key={f.key}
            position={[f.pos[0] + thumbX, f.pos[1], f.pos[2]]}
            ref={(el) => {
              proxRefs.current[f.key] = el;
            }}
          >
            {/* Proximal phalanx */}
            <mesh
              geometry={geometries.fingerSegment}
              material={materials.skin}
              position={[0, -f.proxLen * 0.5, 0]}
              scale={[f.radiusScale, f.proxLen / 0.036, f.radiusScale]}
            />
            {/* Distal phalanx */}
            <group
              position={[0, -f.proxLen, 0]}
              ref={(el) => {
                distRefs.current[f.key] = el;
              }}
            >
              <mesh
                geometry={geometries.fingerSegment}
                material={materials.skin}
                position={[0, -f.distLen * 0.5, 0]}
                scale={[f.radiusScale * 0.85, f.distLen / 0.036, f.radiusScale * 0.85]}
              />
            </group>
          </group>
        );
      })}
    </group>
  );
}
