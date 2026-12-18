# Avatar3D & Kinematics Architecture Plan (`src/features/motion3d/**`)

> Owner: `@avatar3d` | Dev Server Port: `5185` | Contract: `docs/SPEC.md`

## 1. Module Layout & Lazy-Loading Strategy

To strictly uphold the SPEC performance rule (**`three.js` must NEVER enter the initial entry bundle, and `<PoseFigure>` must have zero `three.js` dependency**), the module is split into a Three-free pure core and a lazy-loaded 3D renderer chunk:

```
src/features/motion3d/
├── kinematics.ts            # Pure TS math (ZERO three.js): skeleton, samplePose, poseToLandmarks, mirrorPose
├── kinematics.test.ts       # Comprehensive vitest suite for FK, interpolation, easing, mirroring
├── PoseFigure.tsx           # Pure SVG 2D ink-wash pose figure (ZERO three.js)
├── audio/
│   └── metronome.ts         # Lightweight WebAudio woodblock click (zero external audio assets)
├── scene/                   # ALL three / @react-three/fiber / @react-three/drei imports live ONLY here
│   ├── materials.ts         # Shared pooled geometries, ink-wash PBR materials, disposal helpers
│   ├── HandMesh.tsx         # 5-finger articulated hand geometry for all 7 HandShape enums
│   ├── RibbonTrail.tsx      # Subtle flowing 水袖 (water-sleeve) ribbon with damped lag
│   ├── StageCompass.tsx     # BDA 8 方位点 (1点–8点) floor compass with canvas-textured labels
│   ├── DancerAvatar.tsx     # Full hierarchical stylized Chinese dancer driven via refs in useFrame
│   └── AvatarCanvas.tsx     # R3F <Canvas>, lights, camera preset controller, OrbitControls, WebGL fallback
├── MotionPlayer.tsx         # Playback UI chrome; React.lazy(() => import('./scene/AvatarCanvas'))
├── MotionViewerPage.tsx     # Route `/motion/:motionId` standalone motion breakdown & player
├── MotionStudioPage.tsx     # Route `/dev/motion-studio` interactive keyframe & joint authoring studio
└── index.tsx                # Public barrel: kinematics, PoseFigure, MotionPlayer, route components
```

Because `MotionPlayer.tsx` and `MotionStudioPage.tsx` both load `./scene/AvatarCanvas` via `React.lazy`, importing `{ samplePose, poseToLandmarks, mirrorPose, PoseFigure, MotionPlayer }` from `@/features/motion3d` **never** pulls `three` into the entry chunk or into catalog/lesson/coach bundles until a 3D canvas actually mounts.

---

## 2. Coordinate System, Skeleton Hierarchy & Bone Lengths

### 2.1 World Coordinates
- Right-handed Cartesian system, **Y up**, units in **meters**.
- Avatar stands at origin facing **`+Z`** (toward the viewer / classroom mirror / 1点).
- Because the avatar faces `+Z` with head at `+Y`:
  - **`+X`** = avatar's **LEFT** side (viewer's right)
  - **`-X`** = avatar's **RIGHT** side (viewer's left)
  - **`+Z`** = avatar's **FRONT** (1点)
  - **`-Z`** = avatar's **BACK** (5点)
- Floor plane is at **`y = 0.00 m`**.
- **Rest pose** (all joint rotations `[0, 0, 0]`, `root = { pos: [0, 0, 0], rotY: 0 }`):
  - Standing upright, feet flat on `y = 0`, legs close together (正步 stance), arms hanging straight down (`-Y`), palms facing thighs (`lHand` palm toward `-X`, `rHand` palm toward `+X`, thumbs toward `+Z`).

### 2.2 Skeleton Hierarchy & Rest Offsets (Total Height ≈ 1.66 m)

| Joint | Parent | Local Offset `[x, y, z]` (m) | Rest World Pos `[x, y, z]` (m) | MediaPipe Landmark |
|---|---|---|---|---|
| `root` | world | `root.pos` (`[0, 0, 0]`) | `[0, 0, 0]` | — (applies `rotY`) |
| `pelvis` | `root` | `[0, 0.90, 0]` | `[0, 0.90, 0]` | — |
| `spine` | `pelvis` | `[0, 0.14, 0]` | `[0, 1.04, 0]` | — |
| `chest` | `spine` | `[0, 0.18, 0]` | `[0, 1.22, 0]` | — |
| `neck` | `chest` | `[0, 0.20, 0]` | `[0, 1.42, 0]` | — |
| `head` | `neck` | `[0, 0.10, 0]` | `[0, 1.52, 0]` | `nose` at local `[0, 0.04, 0.10]` -> `[0, 1.56, 0.10]` |
| `lShoulder` | `chest` | `[+0.04, 0.17, 0]` | `[+0.04, 1.39, 0]` | — (inner clavicle) |
| `lUpperArm` | `lShoulder` | `[+0.13, 0, 0]` | `[+0.17, 1.39, 0]` | `l_shoulder` |
| `lForearm` | `lUpperArm` | `[0, -0.27, 0]` | `[+0.17, 1.12, 0]` | `l_elbow` |
| `lHand` | `lForearm` | `[0, -0.25, 0]` | `[+0.17, 0.87, 0]` | `l_wrist` (fingertips at local `[0, -0.16, 0]`) |
| `rShoulder` | `chest` | `[-0.04, 0.17, 0]` | `[-0.04, 1.39, 0]` | — (inner clavicle) |
| `rUpperArm` | `rShoulder` | `[-0.13, 0, 0]` | `[-0.17, 1.39, 0]` | `r_shoulder` |
| `rForearm` | `rUpperArm` | `[0, -0.27, 0]` | `[-0.17, 1.12, 0]` | `r_elbow` |
| `rHand` | `rForearm` | `[0, -0.25, 0]` | `[-0.17, 0.87, 0]` | `r_wrist` (fingertips at local `[0, -0.16, 0]`) |
| `lThigh` | `pelvis` | `[+0.09, -0.02, 0]` | `[+0.09, 0.88, 0]` | `l_hip` |
| `lShin` | `lThigh` | `[0, -0.41, 0]` | `[+0.09, 0.47, 0]` | `l_knee` |
| `lFoot` | `lShin` | `[0, -0.40, 0]` | `[+0.09, 0.07, 0]` | `l_ankle`; `l_foot_index` at local `[0, -0.05, 0.16]` -> `[+0.09, 0.02, 0.16]` |
| `rThigh` | `pelvis` | `[-0.09, -0.02, 0]` | `[-0.09, 0.88, 0]` | `r_hip` |
| `rShin` | `rThigh` | `[0, -0.41, 0]` | `[-0.09, 0.47, 0]` | `r_knee` |
| `rFoot` | `rShin` | `[0, -0.40, 0]` | `[-0.09, 0.07, 0]` | `r_ankle`; `r_foot_index` at local `[0, -0.05, 0.16]` -> `[-0.09, 0.02, 0.16]` |

---

## 3. Euler `'XYZ'` Rotation Convention (Contract for `@motions` & `@coach`)

Every joint rotation is `[rx, ry, rz]` in **degrees**, local to its parent, applied in intrinsic **`'XYZ'`** order (`R = Rx(rx) * Ry(ry) * Rz(rz)`, identical to `THREE.Euler(rad(rx), rad(ry), rad(rz), 'XYZ')`).

### Sign Reference Table

| Body Group | `+X` | `-X` | `+Y` | `-Y` | `+Z` | `-Z` |
|---|---|---|---|---|---|---|
| `root.rotY` | — | — | Turn to dancer's **LEFT** (8点/7点) | Turn to dancer's **RIGHT** (2点/3点) | — | — |
| Torso (`pelvis`, `spine`, `chest`, `neck`, `head`) | Lean/bend **FORWARD** (`+Z`, 含胸/低头) | Arch **BACKWARD** (`-Z`, 腆胸/抬头) | Twist to dancer's **LEFT** (`+X`) | Twist to dancer's **RIGHT** (`-X`) | Side-bend to dancer's **RIGHT** (`-X`) | Side-bend to dancer's **LEFT** (`+X`) |
| `lShoulder` (clavicle `+X`) | Axial roll | Axial roll | Retract back (`-Z`) | Protract forward (`+Z`) | **Shrug UP** (耸肩) | **Drop DOWN** (沉肩) |
| `rShoulder` (clavicle `-X`) | Axial roll | Axial roll | Protract forward (`+Z`) | Retract back (`-Z`) | **Drop DOWN** (沉肩) | **Shrug UP** (耸肩) |
| `lUpperArm` / `rUpperArm` (hang `-Y`) | Swing **BACKWARD** (`-Z`) | Raise **FORWARD** (`+Z`, 前平举 `-90°`, 举过头 `-180°`) | Twist toward dancer's **LEFT** (L external / R internal) | Twist toward dancer's **RIGHT** (R external / L internal) | Swing toward **`+X`** (**L abducts out `+90°`**, R adducts) | Swing toward **`-X`** (**R abducts out `-90°`**, L adducts) |
| `lForearm` / `rForearm` (hang `-Y`) | Hyperextend (avoid >0°) | **Bend elbow FORWARD** (`0°` to `-145°`) | Pronate/supinate toward `+X` | Pronate/supinate toward `-X` | Tilt toward `+X` | Tilt toward `-X` |
| `lHand` / `rHand` (hang `-Y`) | Wrist extend/flex along Z | Wrist flex/extend along Z | Wrist twist | Wrist twist | Tilt toward `+X` (L radial/ulnar) | Tilt toward `-X` |
| `lThigh` / `rThigh` (hang `-Y`) | Swing leg **BACKWARD** (`-Z`, 后踢腿) | Raise leg **FORWARD** (`+Z`, 前抬腿 `-90°`) | Twist toward dancer's **LEFT** (**L turnout `+Y`**, R turn-in) | Twist toward dancer's **RIGHT** (**R turnout `-Y`**, L turn-in) | Swing toward **`+X`** (**L side-open `+Z`**, R cross) | Swing toward **`-X`** (**R side-open `-Z`**, L cross) |
| `lShin` / `rShin` (hang `-Y`) | **Bend knee BACKWARD** (`0°` to `+145°`) | Hyperextend (avoid <0°) | Minor tibial twist | Minor tibial twist | — | — |
| `lFoot` / `rFoot` (points `+Z`) | **绷脚 Point toes DOWN** (`+15°..+65°`) | **勾脚 Flex toes UP** (`-10°..-45°`) | Turn toes to dancer's **LEFT** (L turnout) | Turn toes to dancer's **RIGHT** (R turnout) | Roll sole | Roll sole |

### Exact Sagittal Mirroring Proof (`mirrorPose`)
For reflection `M = diag(-1, 1, 1)` across the YZ plane (`x -> -x`):
- `M * Rx(a) * Ry(b) * Rz(c) * M = Rx(+a) * Ry(-b) * Rz(-c)` (exact identity for all angles).
- Therefore `mirrorPose(pose)` maps:
  - Midline joints (`pelvis`, `spine`, `chest`, `neck`, `head`): `[rx, ry, rz] -> [rx, -ry, -rz]`.
  - Paired L/R joints (`l* <-> r*`): swap joint names AND negate Y & Z (`[rx, -ry, -rz]`).
- Helper `mirrorRoot(root)`: `{ pos: [-x, y, z], rotY: -rotY }`; `mirrorHands(hands)`: `{ l: hands.r, r: hands.l }`.

---

## 4. Forward Kinematics & `samplePose` Rules

### 4.1 `samplePose(motion, tBeats)`
- **Looping**:
  - When `motion.loop === true`: wraps `tBeats` into `[0, motion.beats)`. If `keys[last].t < motion.beats`, wraps smoothly from `keys[last]` back to `keys[0]` across the remaining beat interval.
  - When `motion.loop === false`: clamps `tBeats` to `[0, motion.beats]`.
- **Segment Easing**: Governed by `k0.ease ?? 'inOut'` (the starting key of the active segment `[k0, k1]`):
  - `'linear'`: `alpha = u`
  - `'inOut'`: cosine ease-in-out `alpha = (1 - Math.cos(Math.PI * u)) / 2`
  - `'hold'`: `alpha = 0` (holds `k0` cleanly until `t >= k1.t`)
- **Interpolation**:
  - Direct numeric lerp on Euler components and `root.rotY` so continuous multi-revolution motions (`0 -> 360` for 平转, `0 -> -360` for 风火轮) never wrap backward.
  - Missing joints in a key's `pose` default to `[0, 0, 0]`. Output `pose` populates all 19 `JointName` entries for clean downstream consumption.
  - `hands`: inherits the most recent explicitly specified `hands.l` / `hands.r` (defaulting to `'natural'`), switching at `alpha >= 0.5` (or held when `ease === 'hold'`).

### 4.2 `poseToLandmarks(pose, root?)`
- Pure 3×3 rotation matrix FK (`R_world = R_parent * R_local`, `p_world = p_parent + R_parent * offset_local`).
- Applies `root.pos` and `Ry(root.rotY)` at the root, then traverses the hierarchy in topological order and emits all 15 `LandmarkName` 3D coordinates in meters.
- Deterministic and bit-identical to Three.js world transforms (`THREE.Group` with `rotation.order = 'XYZ'`).

---

## 5. BDA 8 方位点 (Stage Direction Compass)

Following the Beijing Dance Academy clockwise stage convention (viewed from above, dancer facing 1点 = `+Z`):

| Point | Direction (Dancer Frame) | Unit XZ Vector `(x, z)` | `root.rotY` Facing It |
|---|---|---|---|
| **1点** | 正前 (Front / Audience) | `(0, +1)` | `0°` |
| **2点** | 右前 (Front-Right) | `(-0.707, +0.707)` | `-45°` |
| **3点** | 正右 (Right) | `(-1, 0)` | `-90°` |
| **4点** | 右后 (Back-Right) | `(-0.707, -0.707)` | `-135°` |
| **5点** | 正后 (Back) | `(0, -1)` | `180°` |
| **6点** | 左后 (Back-Left) | `(+0.707, -0.707)` | `+135°` |
| **7点** | 正左 (Left) | `(+1, 0)` | `+90°` |
| **8点** | 左前 (Front-Left) | `(+0.707, +0.707)` | `+45°` |

Rendered on the 3D floor as a clean ink-brush compass ring (`1点` accented in 朱红 `#C8102E`, cardinal points 1/3/5/7 emphasized, diagonal points 2/4/6/8 subtle) using canvas-textured quads (zero per-frame DOM projection overhead).

---

## 6. Stylized Ink-Wash 3D Avatar & Hand Shapes

### 6.1 Aesthetic & Readability
- **Proportions**: Graceful 1.66m stylized Chinese dancer silhouette built from smooth tapered cylinders, spheres, and custom capsules with shared pooled geometries/materials.
- **Costume**:
  - 宣纸 ivory crossover Chinese practice tunic (中式交领练功服) with 黛青 collar trim (unmistakably marks chest front `+Z`).
  - 朱红 `#C8102E` waist sash with subtle gold clasp around `pelvis`/`spine` (highlights 提沉, 拧腰, 旁移).
  - Deep ink practice trousers with subtle translucent pleated gauze overskirt around hips, keeping thighs/knees/ankles crisp and unobstructed for posture alignment.
  - Stylized head with subtle nose ridge + classic top-back dancer bun (发髻) + vermilion/gold hairpin (clearly communicates head yaw/tilt/gaze from any camera angle).
  - Subtle toggleable flowing 水袖 (water-sleeve silk ribbon trails) anchored at wrists, updated via damped spring trail buffer in `useFrame` with zero GC allocations.
- **Resource Safety**: All geometries, materials, and canvas textures are disposed on unmount; 60Hz pose updates mutate Three.js object transforms directly through refs (no React state re-renders per frame).

### 6.2 Articulated 7 `HandShape` Postures
Each hand mounts a palm plus 5 two-segment fingers (smoothly damped toward target curl/spread angles):
1. `lanhuazhang` (兰花掌): thumb gently tucked inward, middle finger dipped, index & pinky gracefully lifted/arched.
2. `lanhuazhi` (兰花指): thumb tip touches middle finger tip in a ring; index lifted; ring/pinky fanned.
3. `hukouzhang` (虎口掌): four fingers straight & together, thumb abducted ~60° forming strong L-gap.
4. `quan` (拳): four fingers tightly curled into palm, thumb folded across middle phalanges.
5. `jianzhi` (剑指): index + middle straight together; ring + pinky curled; thumb locking ring/pinky.
6. `kongque` (孔雀手): thumb + index pinched in beak/eye circle; middle/ring/pinky fanned and arched back.
7. `natural`: softly relaxed natural finger curve.

---

## 7. Components & Pages Architecture

### 7.1 `<MotionPlayer>`
- Props: `motionId?`, `motion?`, `initialView?`, `compact?`, `initialTime?`, `controlledTime?`, `mirror?`, `onMirrorChange?`, `playing?`, `onPlayingChange?`, `onTimeUpdate?`, `showCompass?`, `showRibbons?`, `showExpandLink?`, `className?`.
- Features: Play/pause, speed `0.25x`–`1.5x`, timeline scrubber with keyframe ticks, A-B loop selector, mirror toggle, camera presets (`front`/`side`/`back`/`top`) + OrbitControls, live beat/bar indicator, synchronized 口令/cue captions, hand-shape indicator chips, optional WebAudio metronome click, 8 方位点 floor toggle, 水袖 ribbon toggle, WebGL-unavailable SVG fallback.

### 7.2 `<PoseFigure>`
- Pure SVG 2D ink-wash dancer silhouette computed from `samplePose` + `poseToLandmarks` (ZERO Three.js imports).
- Supports `front` / `side` / `back` / `three-quarter` orthographic projections, `mirror`, `size`, optional `highlightJoints`, depth-shaded brushstrokes, auto-framing viewBox, and automatic peak-pose selection when `t` is omitted.

### 7.3 `/motion/:motionId` (`MotionViewerPage`)
- Standalone showcase page with full `<MotionPlayer>`, clickable 口令/keyframe timeline breakdown, 动作要领, active hand shapes, scoring joints, CTA to `/coach/session/:motionId?mode=follow` and `/dev/motion-studio?motionId=:motionId`, plus category quick-switcher across motions.

### 7.4 `/dev/motion-studio` (`MotionStudioPage`)
- Interactive authoring & visual verification workspace for `@motions`:
  - Load any registered motion or create new motion; edit metadata (`bpm`, `meter`, `beats`, `loop`, `cues`).
  - Live 3D preview synced to playhead + `<PoseFigure>` 2D preview.
  - Grouped per-joint Euler XYZ sliders (`root`, `hands`, torso, L/R arms, L/R legs) with anatomical direction labels, "自动落地" (auto-ground lowest foot to `y = 0`), L↔R mirror copy helpers, keyframe add/duplicate/delete/ease controls, and one-click TypeScript `Motion` code copy/export.
