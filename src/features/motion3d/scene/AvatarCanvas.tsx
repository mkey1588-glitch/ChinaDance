import {
  Component,
  useCallback,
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
import { getActiveGaze, mirrorSampledPose, samplePose } from '../kinematics';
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
 * via RoomEnvironment + PMREMGenerator (zero external HDRI downloads), keeps
 * ACES Filmic exposure synchronized across Light/Dark switches, and cleans up
 * WebGL context-loss listeners safely on unmount.
 */
function StudioEnvironment({
  isDark,
  onContextLost,
}: {
  isDark: boolean;
  onContextLost: () => void;
}): null {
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

  // Synchronize tone-mapping exposure reactively when user toggles Light/Dark theme
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = isDark ? 0.98 : 0.91;
  }, [gl, isDark]);

  // Properly attach & detach webglcontextlost listener
  useEffect(() => {
    const dom = gl.domElement;
    const handleLost = (e: Event) => {
      e.preventDefault();
      onContextLost();
    };
    dom.addEventListener('webglcontextlost', handleLost);
    return () => {
      dom.removeEventListener('webglcontextlost', handleLost);
    };
  }, [gl, onContextLost]);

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
  gazeRef: MutableRefObject<string | undefined>;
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
  gazeRef,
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
    gazeRef.current = getActiveGaze(motion, t);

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
  const [modelLoaded, setModelLoaded] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const initialBeat = controlledTime ?? timeRef.current;
  const sampledRef = useRef<SampledPose>(
    mirror ? mirrorSampledPose(samplePose(motion, initialBeat)) : samplePose(motion, initialBeat),
  );
  const gazeRef = useRef<string | undefined>(getActiveGaze(motion, initialBeat));

  // Immediately sync initial/controlled frame before first useFrame tick
  useEffect(() => {
    const t = controlledTime ?? timeRef.current;
    const raw = samplePose(motion, t);
    sampledRef.current = mirror ? mirrorSampledPose(raw) : raw;
    gazeRef.current = getActiveGaze(motion, t);
  }, [motion, mirror, controlledTime, timeRef]);

  const handleContextLost = useCallback(() => {
    setWebglOk(false);
  }, []);

  const handleModelLoaded = useCallback(() => {
    setModelLoaded(true);
  }, []);

  const handleModelError = useCallback(() => {
    setModelFailed(true);
  }, []);

  const handleRetryModel = useCallback(() => {
    setModelFailed(false);
    setModelLoaded(false);
    setRetryKey((k) => k + 1);
  }, []);

  if (!webglOk) {
    return <>{fallback}</>;
  }

  if (modelFailed) {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center">
        {fallback}
        <button
          type="button"
          onClick={handleRetryModel}
          className="absolute bottom-11 rounded-full border border-border bg-paper-elevated/95 px-3 py-1 text-[11px] font-medium text-ink shadow-xs hover:bg-paper-subtle cursor-pointer"
        >
          3D 模型暂未加载 · 点击重试
        </button>
      </div>
    );
  }

  const bgColor = isDark ? '#1A1815' : '#F4EFE5';
  const initialCam = CAMERA_PRESETS[viewPreset];
  const isActivelyPlaying = playing && controlledTime === undefined;

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div className="relative h-full w-full">
        <Canvas
          shadows="percentage"
          dpr={[1, 2]}
          camera={{ position: initialCam.pos, fov: 38, near: 0.08, far: 30 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            alpha: false,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: isDark ? 0.98 : 0.91,
          }}
          className="h-full w-full touch-none"
        >
          <color attach="background" args={[bgColor]} />
          <fog attach="fog" args={[bgColor, 6.2, 13.5]} />

          <StudioEnvironment isDark={isDark} onContextLost={handleContextLost} />

          {/* Sunlit Chinese Dance Studio 4-Point Beauty Portrait Lighting */}
          <ambientLight intensity={isDark ? 0.24 : 0.2} color={isDark ? '#F0EAE0' : '#FFFBF3'} />
          <hemisphereLight
            args={[
              isDark ? '#DEE8F2' : '#FFFDF7',
              isDark ? '#25201C' : '#D4C8B4',
              isDark ? 0.4 : 0.38,
            ]}
          />
          {/* Warm Key Portrait Light */}
          <directionalLight
            position={[1.7, 3.3, 3.3]}
            intensity={isDark ? 1.15 : 1.08}
            color="#FFF6E8"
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
          {/* Soft Cool-Celadon Sculpting Fill Light */}
          <directionalLight
            position={[-2.3, 2.0, 2.3]}
            intensity={isDark ? 0.44 : 0.36}
            color={isDark ? '#BDD6E6' : '#E0EEF5'}
          />
          {/* Gentle Frontal Beauty Catchlight Fill (softens under-eye/chin shadows & sparkles corneas) */}
          <directionalLight
            position={[0.0, 1.55, 3.6]}
            intensity={isDark ? 0.26 : 0.22}
            color="#FFF4E6"
          />
          {/* Sculpting Hair / Silk Rim Backlight */}
          <directionalLight
            position={[-1.4, 2.8, -2.6]}
            intensity={isDark ? 0.7 : 0.54}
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
            gazeRef={gazeRef}
            onTimeReport={onTimeReport}
            onFinishedOnce={onFinishedOnce}
          />

          <StageCompass showCompass={showCompass} isDark={isDark} />
          <DancerAvatar
            key={retryKey}
            sampledRef={sampledRef}
            gazeRef={gazeRef}
            playing={isActivelyPlaying}
            mirror={mirror}
            isDark={isDark}
            showRibbons={showRibbons}
            onLoaded={handleModelLoaded}
            onLoadError={handleModelError}
          />
        </Canvas>

        {/* Graceful non-blocking loading overlay while the 2.69 MB rigged GLB downloads on slow networks */}
        {!modelLoaded && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-paper-subtle/35 backdrop-blur-[1px]">
            <div className="flex items-center gap-2 rounded-full border border-border bg-paper-elevated/92 px-3.5 py-1.5 shadow-xs">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-vermilion/25 border-t-vermilion" />
              <span className="font-serif text-xs text-ink">3D 舞者模型载入中…</span>
            </div>
          </div>
        )}
      </div>
    </WebGLErrorBoundary>
  );
}
