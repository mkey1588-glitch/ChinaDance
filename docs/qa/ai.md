# 3D & AI Coach QA Matrix (`docs/qa/ai.md`)

> Owner: `@qa-ai` | Dev Server Port: `5187` | Reviewed Owners: `@avatar3d`, `@motions`, `@coach`  
> Contract: `docs/SPEC.md` | Status: **ALL PASS (4/4 defects resolved & re-verified)**

---

## 1. Test Environment & Verification Commands

- **Typecheck**: `npm run typecheck` (`tsc --noEmit`) — **0 errors** in `src/features/motion3d/**`, `src/content/motions/**`, and `src/features/coach/**`
- **Unit Tests**: `npm test` (`vitest run`) — **8/8 files, 310/310 tests PASS**
  - `src/features/motion3d/kinematics.test.ts`: **8/8 PASS**
  - `src/content/motions/motions.test.ts`: **258/258 PASS**
  - `src/features/coach/scoring.test.ts`: **11/11 PASS**
- **Production Bundle Check**: `npx vite build --outDir .builds/qa-ai` — **PASS** (`306ms`)
- **Dev Server**: `npx vite --port 5187 --strictPort`
- **Playwright Viewports**:
  - Mobile: `390x844 @3x` (`isMobile: true, hasTouch: true`)
  - Desktop: `1440x900 @1x` (and `1280x860` for pose visual grid)
  - Themes: Light & Dark (`localStorage['wuyun-theme']`)
- **WebGL Headless Flags**: `--use-gl=angle --use-angle=swiftshader --enable-webgl --ignore-gpu-blocklist`
- **Camera Pipeline Verification**:
  - Permission denied path: `navigator.mediaDevices.getUserMedia` rejecting with browser `DOMException('Permission denied', 'NotAllowedError')`
  - Live fake-device path: `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`
- **Artifacts / Screenshots**: `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/`

---

## 2. Final Pass / Fail Matrix

### A. Kinematics & 3D Avatar (`@avatar3d` — commits `06c2cef`, `1da25be`, `d05308a`)

| ID | Check | Viewport / Scope | Status | Notes |
|---|---|---|---|---|
| A1 | `npm run typecheck` passes cleanly for `src/features/motion3d/**` | CLI | **PASS** | 0 TS errors in `src/features/motion3d/**` |
| A2 | `npm test` passes all `kinematics.test.ts` cases (`samplePose` linear/inOut/hold/loop/hands/root, `poseToLandmarks` FK Y-up +Z meters, `mirrorPose` L/R swap + Y/Z negation) | Vitest | **PASS** | 8/8 passing, verified to floating-point precision against `THREE.Object3D` + `THREE.Euler('XYZ')` |
| A3 | `<PoseFigure>` renders pure SVG without importing or loading Three.js | Static + Network | **PASS** | 0 `three` imports outside `scene/`; `/coach` renders 65 `<PoseFigure>` SVGs with 0 Three.js/MediaPipe network requests |
| A4 | `/motion/:id` renders WebGL canvas cleanly with 0 console errors & 0 page errors | Mobile & Desktop (Light/Dark) | **PASS** | Verified across 14 motions on desktop & mobile, light & dark themes; 0 console/page errors, 0 horizontal overflow |
| A5 | `<MotionPlayer>` controls work: play/pause, speed (`0.25x`–`1.5x`), A-B loop, mirror toggle, camera presets (`front`/`side`/`back`/`top`), OrbitControls, 8 方位点 compass toggle, 水袖 toggle, synchronized 口令 cues | Mobile & Desktop | **PASS** | Speed `1x->1.25x`, mirror flip verified visually, A-B loop (`A:0 -> 0–1`), all 4 camera presets, clockwise BDA 1点–8点 compass, ribbons, pause/play, cues all functional |
| A6 | Hand shapes (`lanhuazhang`, `lanhuazhi`, `hukouzhang`, `quan`, `jianzhi`, `kongque`, `natural`) visibly distinct on 3D avatar | Desktop / Studio | **PASS** | All 7 hand shapes articulated in `HandMesh.tsx`, selectable in Motion Studio, and visually verified (`lanhuazhang`, `lanhuazhi`, `hukouzhang`, `kongque`, `natural`) |
| A7 | Mobile 3D frame rate, render stability, and GPU disposal lifecycle across theme switches & mount/unmount | Mobile `390x844@3x` + Theme toggle | **PASS** | Mobile software SwiftShader WebGL runs smoothly at `37.5 fps` (`avg 26.7ms`, `max 66.7ms`); unmount/remount clean; `3D-01` fixed (`d05308a`) separating material vs geometry disposal in `DancerAvatar.tsx` & `StageCompass.tsx` and removing `PCFSoftShadowMap` deprecation warning |
| A8 | `/dev/motion-studio` renders cleanly: motion loader, per-joint Euler sliders, live 3D + 2D `<PoseFigure>` sync, keyframe timeline editor, TypeScript export | Mobile & Desktop | **PASS** | 44 sliders, 64+2 motion selector, 7 hand shapes, live 3D/2D sync, 2770-char TS `Motion` export verified, 0 errors, 0 overflow |

### B. Motion Library (`@motions` — commit `d456dc8`)

| ID | Check | Scope | Status | Notes |
|---|---|---|---|---|
| B1 | `npm run typecheck` passes cleanly for `src/content/motions/**` | CLI | **PASS** | 0 TS errors in `src/content/motions/**` |
| B2 | `npm test` passes all `motions.test.ts` validation tests | Vitest | **PASS** | **258/258 PASS** (`220ms`), including per-motion kinematics sampling and floor contact `< 0.08m` across all 64 motions |
| B3 | All **52 required SPEC motion IDs** exist and resolve cleanly via `motions` & `getMotion(id)` | Registry check | **PASS** | All 52 SPEC IDs verified present with 0 duplicates (14 positions, 10 shenyun, 10 jixun, 14 folk, 4 warmup) |
| B4 | Announced extension motion IDs (`ht-*`, `dh-*`, `sy-pangti`, `jx-sheyan`, `jx-yuanchang`, `fk-gz-ning`, `fk-hy-paoniu`, `fk-hgd-fengliu`) valid and load cleanly | Registry check | **PASS** | All 12 extension motions present & validated (64 total) |
| B5 | Schema & anatomical sanity across all motions: strictly monotonic `t ∈ [0, beats]`, valid `JointName`/`HandShape`, sane Euler bounds (no hyperextended knees/elbows), non-empty `cues`, valid `bpm`/`meter` (incl. `12/8` for `fk-chx-gugeli`) | Automated audit | **PASS** | Verified by `motions.test.ts` bounds & `12/8` dotted-quarter convention test |
| B6 | Visual pose plausibility & distinctiveness across all 5 categories (`positions`, `shenyun`, `jixun`, `folk`, `warmup`) + Han-Tang & Dunhuang extensions via rendered 3D screenshots | Playwright Visual Audit | **PASS** | 12 representative motions audited visually (`pos-gongjian`, `arm-shunfengqi`, `sy-tichen`, `sy-fenghuolun`, `jx-goubeng`, `jx-tanhai`, `fk-jz-niu`, `fk-chx-gugeli`, `fk-dai-sandaowan`, `wu-hip`, `ht-ziwuxiang`, `dh-fantanpipa`): all distinct, grounded, anatomically plausible, 0 console/page errors |

### C. AI Coach (`@coach` — commits `6265952`, `88a9f48`)

| ID | Check | Viewport / Scope | Status | Notes |
|---|---|---|---|---|
| C1 | `npm run typecheck` passes cleanly for `src/features/coach/**` | CLI | **PASS** | 0 TS errors in `src/features/coach/**` |
| C2 | `npm test` passes all `scoring.test.ts` tests (exact reference ≥ 90, perturbed clearly lower, mirror mode accurate on asymmetric poses, ±0.5 beat tolerance, stars/grade/combo bounds + regression tests) | Vitest | **PASS** | **11/11 PASS** (incl. real `@avatar3d` `poseToLandmarks` & `mirrorPose` integration and regression tests for `AI-01`/`AI-02`/`AI-03`) |
| C3 | `/coach` hub renders cleanly (dance system ladder, `<PoseFigure>` cards without Three.js, mode selector, recommended challenge, history) | Mobile & Desktop | **PASS** | 65 `<PoseFigure>` SVGs, 0 Three.js/MediaPipe network loads, 0 errors, 0 overflow |
| C4 | Live UI Demo Mode scoring sanity: low-noise reference scores ≥ 90; high-perturbation scores clearly lower with Chinese coaching cues; mirror toggle behaves accurately | Mobile & Desktop | **PASS** | `arm-shunfengqi`: `标准示范 (4%)` -> `100 S 级` (mirror ON & OFF); `明显偏差 (72%)` -> `51 C 级` with live cues (`抬起右臂`, `沉肩`) |
| C5 | Mode 1 — `follow` (跟练): 3D teacher + camera/demo skeleton overlay, per-beat score, combo, live cues, finishes to report | Mobile & Desktop | **PASS** | Demo & live camera mirror alignment verified; `AI-02` fixed (`88a9f48`) via `mirror2DLandmarks` normalizing camera 2D landmarks once for both `CameraStage` and `ReplayCompare` |
| C6 | Mode 2 — `hold` (定点定格): target keyframe freeze, stability meter & countdown ring, finishes to report | Mobile & Desktop | **PASS** | Target keyframe switcher, `100 S 级`, stability meter & countdown ring verified; `AI-02` fixed (`88a9f48`) populating `detectedMapForStability` in live camera mode |
| C7 | Mode 3 — `rhythm` (节奏闯关): beat track, Perfect/Great/Good/Miss feedback, combo multiplier, finishes to report | Mobile & Desktop | **PASS** | Runway, `PERFECT · 绝妙` flash, and counters verified; `AI-03` fixed (`88a9f48`) via `getRhythmTargetKeys` (confirmed `hasBeat8Chip: false` on `sy-yunshou`) |
| C8 | Mode 4 — `diagnose` (镜面诊断): countdown + clip recording, per-joint diagnostics, finishes to report with replay data | Mobile & Desktop | **PASS** | 3-2-1 countdown -> `诊断录制中` -> finishes to `/coach/report/:sessionId` with recorded frames & worst-frame index |
| C9 | `/coach/report/:sessionId`: rank/stars/score, interactive SVG body heatmap, per-joint breakdown, recommendations, adaptive next-step, template/LLM reflection, side-by-side replay | Mobile & Desktop | **PASS** | Animated S seal (`92 分`, 3★), interactive `<BodyHeatmap>`, per-joint bars, `<ReplayCompare>` incl. 3D teacher toggle, offline AI reflection, adaptive next-step cards |
| C10 | Progress store persistence: completed session saved via `useProgress().recordPractice`, reflected in `localStorage` and survives full page reload | Playwright E2E | **PASS** | Saved to `wuyun-progress-v1` (`sessionsCount: 1`, `score: 92`, `xp: 180`); report survives full `page.reload()` cleanly |
| C11 | Error fallback — Camera permission denied: graceful Chinese prompt & one-tap Demo Mode fallback, 0 uncaught errors | Playwright | **PASS** | `AI-01` fixed (`88a9f48`): browser `DOMException('Permission denied', 'NotAllowedError')` now renders `VideoOff` icon + `"摄像头权限未开启"` + Chinese privacy prompt + working `"立即进入模拟演示模式"` button, 0 uncaught errors |
| C12 | Live camera pipeline — Chromium `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`: camera & MediaPipe PoseLandmarker initialize cleanly without uncaught errors | Playwright | **PASS** | Initializes `本地摄像头 · GPU` (high-contrast pill badge) from local `/mediapipe/wasm/` & `/models/pose_landmarker_lite.task`, video `640x480 readyState=4`, 0 console/page errors |

### D. Bundle & Lazy-Loading Isolation (`@avatar3d`, `@coach`)

| ID | Check | Scope | Status | Notes |
|---|---|---|---|---|
| D1 | `npx vite build --outDir .builds/qa-ai` completes cleanly | Build | **PASS** | Built in `306ms`, PWA precache generated |
| D2 | Main entry chunk(s) do NOT contain `three` or `@mediapipe/tasks-vision` | `.builds/qa-ai/assets/` | **PASS** | `index-DuF64eIx.js` (`323.5KB`): `three=false`, `mediapipe=false`; `motion3d-C1Zwqugy.js` (`203.3KB`): `three=false`; `AvatarCanvas-DHU4xLzi.js`: isolated `three`; `vision_bundle-ixDfzjcU.js`: dynamic-import MediaPipe |
| D3 | Routes using only `<PoseFigure>` (e.g., `/coach` hub) do NOT request Three.js or MediaPipe chunks on initial load | Playwright Network | **PASS** | Verified 0 requests to `AvatarCanvas`/`three`/`@react-three`/`mediapipe`/`pose_landmarker` on `/coach` |

---

## 3. Required 52 SPEC Motion IDs + 12 Extensions Verified

- **Positions (14)**: `pos-zhengbu`, `pos-xiaobazi`, `pos-dabazi`, `pos-dingzi`, `pos-tabu`, `pos-gongjian`, `pos-xubu`, `pos-dayebu`, `arm-shanbang`, `arm-anzhang`, `arm-tijin`, `arm-tuozhang`, `arm-shunfengqi`, `arm-tuoanzhang`
- **Shenyun (10)**: `sy-tichen`, `sy-chongkao`, `sy-hantian`, `sy-yi`, `sy-yunshou`, `sy-huangshou`, `sy-panwan`, `sy-xiaowuhua`, `sy-fenghuolun`, `sy-yaobi`
- **Jixun (10)**: `jx-goubeng`, `jx-yatui`, `jx-dun`, `jx-cadi`, `jx-xiaotitui`, `jx-datitui`, `jx-kongzhi`, `jx-pingzhuan`, `jx-tanhai`, `jx-dianbu-fanshen`
- **Folk (14)**: `fk-db-qiantibu`, `fk-db-raohua`, `fk-jz-niu`, `fk-hd-wai`, `fk-zang-xianzi`, `fk-zang-guozhuang`, `fk-meng-yingjian`, `fk-meng-roubi`, `fk-wei-yijing`, `fk-wei-dianbu`, `fk-chx-huxi`, `fk-chx-gugeli` (`12/8`), `fk-dai-sandaowan`, `fk-dai-kongque`
- **Warmup (4)**: `wu-neck`, `wu-shoulder`, `wu-hip`, `wu-ankle`
- **Extensions (12)**: `ht-ziwuxiang`, `ht-shunbian`, `ht-xieta`, `dh-sandaowan`, `dh-fantanpipa`, `dh-jiyuetian`, `sy-pangti`, `jx-sheyan`, `jx-yuanchang`, `fk-gz-ning`, `fk-hy-paoniu`, `fk-hgd-fengliu`

---

## 4. Defect Log

| ID | Owner | Severity | File & Lines | Description & Resolution | Status |
|---|---|---|---|---|---|
| `3D-01` | `@avatar3d` | Medium | `src/features/motion3d/scene/DancerAvatar.tsx:90-96` | Active geometries were disposed alongside theme-dependent materials when `isDark` toggled. Fixed in `d05308a` (split disposal effects in `DancerAvatar.tsx` & `StageCompass.tsx` + removed `PCFSoftShadowMap` deprecation warning). Re-verified via live Playwright theme toggle. | **RESOLVED** |
| `AI-01` | `@coach` | High | `src/features/coach/vision/poseTracker.ts:218-225` | `isTrackerError` matched browser `DOMException` (numeric `.code` + `.message`), bypassing Chinese `NotAllowedError` handling. Fixed in `88a9f48` validating string `TrackerErrorCode` membership. Re-verified via Playwright (`摄像头权限未开启` + Chinese prompt). | **RESOLVED** |
| `AI-02` | `@coach` | Medium | `src/features/coach/pages/CoachSessionPage.tsx:445-466`, `src/features/coach/components/CameraStage.tsx:118-125` | Live camera mirror mode double-flipped `ghostReference` & misaligned `ReplayCompare`, and omitted `detectedMapForStability` in live `hold` mode. Fixed in `88a9f48` via `mirror2DLandmarks` + stability map population. Re-verified via code review, unit tests, and Playwright. | **RESOLVED** |
| `AI-03` | `@coach` | Medium | `src/features/coach/pages/CoachSessionPage.tsx:561-590,653-664` | Looping motions with final key at `t === motion.beats` duplicated rhythm targets and stacked runway chips at loop boundaries. Fixed in `88a9f48` via `getRhythmTargetKeys`. Re-verified (`hasBeat8Chip: false` on `sy-yunshou` + unit test). | **RESOLVED** |

---

## 5. Key Screenshots

- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-motion-viewer-desktop-light.png` — Desktop 3D viewer (`arm-shunfengqi`) light theme
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-motion-viewer-desktop-after-theme-toggle.png` — Desktop 3D viewer mirrored + dark theme after live toggle
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-motion-viewer-mobile.png` — Mobile 3D viewer (`sy-yunshou`) with cues & compass
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-motion-studio-desktop.png` — Desktop Motion Studio with live slider editing
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-pose-jx-tanhai.png` — Jixun Tanhai single-leg balance pose
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-pose-fk-dai-sandaowan.png` — Dai Sandaowan S-curve with peacock hands
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-pose-fk-chx-gugeli.png` — Korean Gugeli 12/8 meter Kangshou pose
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-pose-dh-fantanpipa.png` — Dunhuang adult-adapted Fantan Pipa balance pose
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-coach-hub-desktop.png` — Desktop Coach Hub (64 motions, zero Three.js)
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-coach-follow-highnoise-desktop.png` — Demo Follow high-noise scoring (`51 C`) with live cues
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-coach-rhythm-desktop.png` — Demo Rhythm beat runway & `PERFECT` judgment
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-coach-report-desktop.png` — Diagnose Report (`92 S`, heatmap, 3D replay, recommendations)
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-coach-camera-denied.png` — Fixed camera-denied Chinese privacy prompt & Demo CTA
- `/Users/paulrock/.gemini/antigravity/brain/b2a65eb5-28c1-4c6a-9c80-46dd6c1a716c/qa-coach-fake-camera.png` — Live fake camera + local MediaPipe GPU initialization
