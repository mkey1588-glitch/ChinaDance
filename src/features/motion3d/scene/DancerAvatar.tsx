import {
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type ReactElement,
} from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { SampledPose } from '@/core/types';
import { createDancerInstance, type DancerInstance } from './avatarAppearance';
import {
  applyLivingFaceToBip01,
  createLivingFaceState,
  createLivingMotionState,
  stepLivingPose,
} from './livingMotion';
import {
  applyHandShapesToBip01,
  applyPoseToBip01,
  calibrateBip01Rig,
  createFingerAnimState,
  type Bip01Rig,
} from './retargetBip01';
import { RibbonTrail } from './RibbonTrail';

export interface DancerAvatarProps {
  sampledRef: MutableRefObject<SampledPose>;
  gazeRef: MutableRefObject<string | undefined>;
  playing: boolean;
  mirror: boolean;
  isDark: boolean;
  showRibbons: boolean;
  onLoaded?: () => void;
  onLoadError?: () => void;
}

/**
 * Lifelike, full-body rigged Chinese classical dancer (Microsoft Rocketbox Female_Adult_03, MIT)
 * restyled in authentic 月白/烟黛青 silk practice wear + 宫墙朱红 waist sash, driven by:
 * - World-space quaternion retargeting from the 19-joint ChinaDance skeleton (with ankle anti-clipping)
 * - Anatomically accurate 3-phalangeal 5-finger Chinese dance hand shapes (兰花掌/兰花指/虎口掌/拳/剑指/孔雀手)
 * - Continuous diaphragmatic breath & proximal-to-distal silk wave follow-through
 * - Choreographed "手眼相随 / 留头盯1点" single-source eyeball gaze, natural blinking & serene expression
 */
export function DancerAvatar({
  sampledRef,
  gazeRef,
  playing,
  mirror,
  isDark,
  showRibbons,
  onLoaded,
  onLoadError,
}: DancerAvatarProps): ReactElement | null {
  const { camera } = useThree();

  const [readyScene, setReadyScene] = useState<THREE.Object3D | null>(null);
  const rigRef = useRef<Bip01Rig | null>(null);
  const instanceRef = useRef<DancerInstance | null>(null);
  const lHandAnchorRef = useRef<THREE.Object3D | null>(null);
  const rHandAnchorRef = useRef<THREE.Object3D | null>(null);

  const livingMotionRef = useRef(createLivingMotionState());
  const fingerStateRef = useRef(createFingerAnimState());
  const faceStateRef = useRef(createLivingFaceState());
  const playingRef = useRef(playing);
  const mirrorRef = useRef(mirror);
  const isDarkRef = useRef(isDark);
  const onLoadedRef = useRef(onLoaded);
  const onLoadErrorRef = useRef(onLoadError);

  playingRef.current = playing;
  mirrorRef.current = mirror;
  isDarkRef.current = isDark;
  onLoadedRef.current = onLoaded;
  onLoadErrorRef.current = onLoadError;

  // Load & calibrate the rigged dancer once per mount
  useEffect(() => {
    let cancelled = false;

    createDancerInstance(isDarkRef.current)
      .then((instance) => {
        if (cancelled) {
          instance.dispose();
          return;
        }
        const rig = calibrateBip01Rig(instance.scene);

        // Apply initial sampled pose, hand shapes & gaze immediately so A-pose never flashes
        const initial = sampledRef.current;
        const living = stepLivingPose(initial, livingMotionRef.current, 0, false, 0);
        applyPoseToBip01(rig, living, true);
        applyHandShapesToBip01(rig, living.hands.l, living.hands.r, fingerStateRef.current, 0, true);
        applyLivingFaceToBip01(
          rig,
          living,
          faceStateRef.current,
          0,
          0,
          camera.position,
          gazeRef.current,
          mirrorRef.current,
        );

        instanceRef.current = instance;
        rigRef.current = rig;
        lHandAnchorRef.current = rig.lHandBone;
        rHandAnchorRef.current = rig.rHandBone;
        setReadyScene(instance.scene);
        onLoadedRef.current?.();
      })
      .catch(() => {
        if (!cancelled) {
          onLoadErrorRef.current?.();
        }
      });

    return () => {
      cancelled = true;
      rigRef.current = null;
      lHandAnchorRef.current = null;
      rHandAnchorRef.current = null;
      if (instanceRef.current) {
        instanceRef.current.dispose();
        instanceRef.current = null;
      }
    };
  }, [sampledRef, gazeRef, camera]);

  // Adjust PBR material tones gently on Light/Dark theme switch with zero reload hitch
  useEffect(() => {
    const scene = readyScene;
    if (!scene) return;
    scene.traverse((obj) => {
      const sm = obj as THREE.SkinnedMesh;
      if (!sm.isSkinnedMesh) return;
      const mat = sm.material as THREE.MeshPhysicalMaterial | undefined;
      if (!mat) return;
      const mname = (mat.name || '').toLowerCase();
      if (mname.includes('opacity')) {
        mat.color.set(isDark ? '#E4DFDB' : '#D8D2CD');
      } else if (mname.includes('head')) {
        mat.envMapIntensity = isDark ? 0.4 : 0.34;
      } else {
        mat.envMapIntensity = isDark ? 0.42 : 0.36;
      }
      mat.needsUpdate = true;
    });
  }, [isDark, readyScene]);

  // Per-frame real-time animation (zero React state updates, zero heap allocations)
  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig) return;

    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;
    const target = sampledRef.current;

    const livingPose = stepLivingPose(
      target,
      livingMotionRef.current,
      dt,
      playingRef.current,
      elapsed,
    );

    applyPoseToBip01(rig, livingPose, true);
    applyHandShapesToBip01(
      rig,
      livingPose.hands.l,
      livingPose.hands.r,
      fingerStateRef.current,
      dt,
      false,
    );
    applyLivingFaceToBip01(
      rig,
      livingPose,
      faceStateRef.current,
      dt,
      elapsed,
      state.camera.position,
      gazeRef.current,
      mirrorRef.current,
    );
  });

  if (!readyScene) {
    return null;
  }

  return (
    <>
      <primitive object={readyScene} />
      <RibbonTrail anchorRef={lHandAnchorRef} visible={showRibbons} isDark={isDark} tint="ivory" />
      <RibbonTrail anchorRef={rHandAnchorRef} visible={showRibbons} isDark={isDark} tint="ivory" />
    </>
  );
}
