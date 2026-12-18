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
import { createDancerCostumeRig, type DancerCostumeRig } from './dancerCostume';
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
 * styled in authentic 新中式月白/烟黛青 sheer-sleeve silk practice attire, high-waist 宫墙朱红 brocade sash,
 * sculpted classical chignon hair bun + celadon-jade hairpin, and real-time hybrid cloth practice gauze skirt:
 * - World-space quaternion retargeting with grounded foot-sole leveling, 沉肩坠肘, & plié ankle separation
 * - Anatomically accurate 3-phalangeal 5-finger Chinese dance hand shapes + wrist-to-finger silk follow-through
 * - Continuous diaphragmatic breath & dynamic waist-led wave dynamics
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
  const [costumeGroup, setCostumeGroup] = useState<THREE.Group | null>(null);
  const rigRef = useRef<Bip01Rig | null>(null);
  const instanceRef = useRef<DancerInstance | null>(null);
  const costumeRef = useRef<DancerCostumeRig | null>(null);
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

  // Load, calibrate, attach classical hair bun + dynamic gauze skirt costume once per mount
  useEffect(() => {
    let cancelled = false;

    createDancerInstance(isDarkRef.current)
      .then((instance) => {
        if (cancelled) {
          instance.dispose();
          return;
        }
        const rig = calibrateBip01Rig(instance.scene);
        const costume = createDancerCostumeRig(rig, isDarkRef.current);

        // Apply initial sampled pose, hand shapes, gaze, and skirt drape immediately so A-pose never flashes
        const initial = sampledRef.current;
        const living = stepLivingPose(initial, livingMotionRef.current, 0, false, 0);
        applyPoseToBip01(rig, living, true);
        applyHandShapesToBip01(rig, living.hands.l, living.hands.r, fingerStateRef.current, 0, true, 0, 0);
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
        costume.update(rig, 0, 0, camera.position);

        instanceRef.current = instance;
        rigRef.current = rig;
        costumeRef.current = costume;
        lHandAnchorRef.current = rig.lHandBone;
        rHandAnchorRef.current = rig.rHandBone;
        setReadyScene(instance.scene);
        setCostumeGroup(costume.worldGroup);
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
      if (costumeRef.current) {
        costumeRef.current.dispose();
        costumeRef.current = null;
      }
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
        mat.color.set(isDark ? '#E6E0DC' : '#DBD5D0');
      } else if (mname.includes('head')) {
        mat.envMapIntensity = isDark ? 0.36 : 0.3;
      } else {
        mat.envMapIntensity = isDark ? 0.38 : 0.32;
      }
      mat.needsUpdate = true;
    });
    costumeRef.current?.setTheme(isDark);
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
      livingMotionRef.current.lFingerWave,
      livingMotionRef.current.rFingerWave,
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
    costumeRef.current?.update(rig, dt, elapsed, state.camera.position);
  });

  if (!readyScene) {
    return null;
  }

  return (
    <>
      <primitive object={readyScene} />
      {costumeGroup && <primitive object={costumeGroup} />}
      <RibbonTrail anchorRef={lHandAnchorRef} visible={showRibbons} isDark={isDark} tint="silk" side="left" mirror={mirror} />
      <RibbonTrail anchorRef={rHandAnchorRef} visible={showRibbons} isDark={isDark} tint="silk" side="right" mirror={mirror} />
    </>
  );
}
