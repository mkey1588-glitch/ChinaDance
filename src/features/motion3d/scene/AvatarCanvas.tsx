import {
  Component,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Motion, SampledPose } from '@/core/types';
import { mirrorSampledPose, samplePose } from '../kinematics';
import { getBeatsPerBar, playMetronomeClick } from '../audio/metronome';
import { DancerAvatar } from './DancerAvatar';
import { StageCompass } from './StageCompass';

export type CameraViewPreset = 'front' | 'side' | 'back' | 'top';

const CAMERA_PRESETS: Record<
  CameraViewPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  front: { pos: [0, 1.28, 3.42], target: [0, 0.94, 0] },
  side: { pos: [3.42, 1.26, 0.05], target: [0, 0.94, 0] },
  back: { pos: [0, 1.28, -3.42], target: [0, 0.94, 0] },
  top: { pos: [0, 4.0, 0.85], target: [0, 0.68, 0] },
};

/**
 * Generates a lightweight self-contained procedural studio IBL environment map
 * via RoomEnvironment + PMREMGenerator (zero external HDRI downloads) so skin,
 * silk practice wear, eyes, and hair render with lifelike studio depth.
 */
function StudioEnvironment(): null {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    const prevEnv = scene.environment;
    scene.environment = envRT.texture;

    roomEnv.dispose();
    pmrem.dispose();

    return () => {
      if (scene.environment === envRT.texture) {
        scene.environment = prevEnv;
      }
      envRT.dispose();
    };
  }, [gl, scene]);

  return null;
}

interface CameraRigProps {
  viewPreset: CameraViewPreset;
  presetVersion: number;
}

function CameraRig({ viewPreset, presetVersion }: CameraRigProps): ReactElement {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const animatingRef = useRef(true);
  const targetPos = useRef(new THREE.Vector3(...CAMERA_PRESETS[viewPreset].pos));
  const targetLook = useRef(new THREE.Vector3(...CAMERA_PRESETS[viewPreset].target));

  useEffect(() => {
    const preset = CAMERA_PRESETS[viewPreset];
    targetPos.current.set(...preset.pos);
    targetLook.current.set(...preset.target);
    animatingRef.current = true;
  }, [viewPreset, presetVersion]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (animatingRef.current) {
      const alpha = 1 - Math.exp(-8 * Math.min(delta, 0.05));
      camera.position.lerp(targetPos.current, alpha);
      if (controls) {
        controls.target.lerp(targetLook.current, alpha);
        controls.update();
      } else {
        camera.lookAt(targetLook.current);
      }
      if (
        camera.position.distanceToSquared(targetPos.current) < 0.0004 &&
        (!controls || controls.target.distanceToSquared(targetLook.current) < 0.0004)
      ) {
        animatingRef.current = false;
      }
    } else if (controls) {
      // Keep pan bounded around the dancer's body (feet to crown) so she can never be lost off-screen
      controls.target.x = Math.max(-0.55, Math.min(0.55, controls.target.x));
      controls.target.y = Math.max(0.22, Math.min(1.62, controls.target.y));
      controls.target.z = Math.max(-0.55, Math.min(0.55, controls.target.z));
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan
      screenSpacePanning
      enableDamping
      dampingFactor={0.08}
      minDistance={0.58}
      maxDistance={5.4}
      maxPolarAngle={Math.PI * 0.495}
      minPolarAngle={0.12}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

interface PlaybackDriverProps {
  motion: Motion;
  playing: boolean;
  speed: number;
  mirror: boolean;
  loopA: number | null;
  loopB: number | null;
  metronome: boolean;
  controlledTime?: number;
  timeRef: MutableRefObject<number>;
  sampledRef: MutableRefObject<SampledPose>;
  onTimeReport: (tBeats: number) => void;
  onFinishedOnce?: () => void;
}

function PlaybackDriver({
  motion,
  playing,
  speed,
  mirror,
  loopA,
  loopB,
  metronome,
  controlledTime,
  timeRef,
  sampledRef,
  onTimeReport,
  onFinishedOnce,
}: PlaybackDriverProps): null {
  const lastReportRef = useRef(0);
  const lastBeatFloorRef = useRef<number>(-1);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const totalBeats = Math.max(motion.beats, 0.001);

    let t = timeRef.current;
    if (controlledTime !== undefined) {
      t = controlledTime;
      timeRef.current = t;
    } else if (playing) {
      const beatsPerSec = (motion.bpm / 60) * speed;
      t += dt * beatsPerSec;

      const hasAB = loopA !== null && loopB !== null && loopB > loopA + 0.05;
      if (hasAB) {
        const span = loopB - loopA;
        if (t < loopA || t >= loopB) {
          t = loopA + ((((t - loopA) % span) + span) % span);
        }
      } else if (motion.loop) {
        t = ((t % totalBeats) + totalBeats) % totalBeats;
      } else if (t >= totalBeats) {
        t = totalBeats;
        onFinishedOnce?.();
      }
      timeRef.current = t;

      if (metronome) {
        const beatFloor = Math.floor(t + 1e-4);
        if (beatFloor !== lastBeatFloorRef.current) {
          lastBeatFloorRef.current = beatFloor;
          const bpb = getBeatsPerBar(motion.meter);
          playMetronomeClick(beatFloor % bpb === 0);
        }
      } else {
        lastBeatFloorRef.current = Math.floor(t);
      }
    } else {
      lastBeatFloorRef.current = Math.floor(t);
    }

    const raw = samplePose(motion, t);
    sampledRef.current = mirror ? mirrorSampledPose(raw) : raw;

    const elapsed = state.clock.elapsedTime;
    if (elapsed - lastReportRef.current > 0.055 || !playing) {
      lastReportRef.current = elapsed;
      onTimeReport(t);
    }
  });

  return null;
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Handled gracefully via SVG fallback
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

export interface AvatarCanvasProps {
  motion: Motion;
  playing: boolean;
  speed: number;
  mirror: boolean;
  viewPreset: CameraViewPreset;
  presetVersion: number;
  showCompass: boolean;
  showRibbons: boolean;
  loopA: number | null;
  loopB: number | null;
  metronome: boolean;
  controlledTime?: number;
  timeRef: MutableRefObject<number>;
  isDark: boolean;
  onTimeReport: (tBeats: number) => void;
  onFinishedOnce?: () => void;
  fallback: ReactNode;
}

function checkWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

export default function AvatarCanvas({
  motion,
  playing,
  speed,
  mirror,
  viewPreset,
  presetVersion,
  showCompass,
  showRibbons,
  loopA,
  loopB,
  metronome,
  controlledTime,
  timeRef,
  isDark,
  onTimeReport,
  onFinishedOnce,
  fallback,
}: AvatarCanvasProps): ReactElement {
  const [webglOk, setWebglOk] = useState(() => checkWebGLAvailable());
  const [modelFailed, setModelFailed] = useState(false);

  const sampledRef = useRef<SampledPose>(
    mirror
      ? mirrorSampledPose(samplePose(motion, controlledTime ?? timeRef.current))
      : samplePose(motion, controlledTime ?? timeRef.current),
  );

  // Immediately sync initial/controlled frame before first useFrame tick
  useEffect(() => {
    const t = controlledTime ?? timeRef.current;
    const raw = samplePose(motion, t);
    sampledRef.current = mirror ? mirrorSampledPose(raw) : raw;
  }, [motion, mirror, controlledTime, timeRef]);

  if (!webglOk || modelFailed) {
    return <>{fallback}</>;
  }

  const bgColor = isDark ? '#1A1815' : '#F4EFE5';
  const initialCam = CAMERA_PRESETS[viewPreset];
  const isActivelyPlaying = playing && controlledTime === undefined;

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ position: initialCam.pos, fov: 38, near: 0.08, far: 30 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isDark ? 0.96 : 0.89,
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;
          const onLost = (e: Event) => {
            e.preventDefault();
            setWebglOk(false);
          };
          dom.addEventListener('webglcontextlost', onLost, { once: true });
        }}
        className="h-full w-full touch-none"
      >
        <color attach="background" args={[bgColor]} />
        <fog attach="fog" args={[bgColor, 6.2, 13.5]} />

        <StudioEnvironment />

        {/* Sunlit Chinese Dance Studio 3-Point Portrait Lighting */}
        <ambientLight intensity={isDark ? 0.22 : 0.18} color={isDark ? '#EFE8DC' : '#FFF9EF'} />
        <hemisphereLight
          args={[
            isDark ? '#DCE7F0' : '#FFFBF3',
            isDark ? '#241F1B' : '#CFC3AE',
            isDark ? 0.38 : 0.36,
          ]}
        />
        {/* Warm Key Portrait Light */}
        <directionalLight
          position={[1.8, 3.4, 3.2]}
          intensity={isDark ? 1.18 : 1.12}
          color="#FFF5E6"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={0.5}
          shadow-camera-far={10}
          shadow-camera-left={-1.8}
          shadow-camera-right={1.8}
          shadow-camera-top={2.3}
          shadow-camera-bottom={-0.4}
          shadow-bias={-0.0003}
          shadow-normalBias={0.025}
        />
        {/* Soft Cool-Celadon Fill Light to sculpt cheekbones gently without flat washout */}
        <directionalLight
          position={[-2.4, 2.0, 2.2]}
          intensity={isDark ? 0.44 : 0.36}
          color={isDark ? '#B2CFE0' : '#DCEBF3'}
        />
        {/* Sculpting Rim / Hair Backlight */}
        <directionalLight
          position={[-1.4, 2.9, -2.6]}
          intensity={isDark ? 0.72 : 0.56}
          color={isDark ? '#FFE2BE' : '#FFEDD4'}
        />

        <CameraRig viewPreset={viewPreset} presetVersion={presetVersion} />

        <PlaybackDriver
          motion={motion}
          playing={playing}
          speed={speed}
          mirror={mirror}
          loopA={loopA}
          loopB={loopB}
          metronome={metronome}
          controlledTime={controlledTime}
          timeRef={timeRef}
          sampledRef={sampledRef}
          onTimeReport={onTimeReport}
          onFinishedOnce={onFinishedOnce}
        />

        <StageCompass showCompass={showCompass} isDark={isDark} />
        <DancerAvatar
          sampledRef={sampledRef}
          playing={isActivelyPlaying}
          isDark={isDark}
          showRibbons={showRibbons}
          onLoadError={() => setModelFailed(true)}
        />
      </Canvas>
    </WebGLErrorBoundary>
  );
}
