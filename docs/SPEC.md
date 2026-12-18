# 舞韵 · 成人中国舞 — Shared Spec

> Source of truth for all swarm workers. Schema or contract changes go **only** through `@architect` / `@coordinator` and are announced with `@all`.

## 1. Product
Mobile-first PWA for adults learning Chinese dance, structured after the **北京舞蹈学院 (BDA)** teaching system:
- 中国古典舞基训 (adult-adapted: 地面 / 把杆 / 中间 / 跳转翻)
- 中国古典舞身韵 (元素: 提沉冲靠含腆移; 手眼身法步; 云手/晃手/盘腕/小五花/风火轮/摇臂等; 短组合)
- 汉唐古典舞 & 敦煌舞 (introductory courses): 敦煌舞由高金荣于1980年在甘肃省艺术学校创立，与北舞身韵（李正一、唐满城等）、北舞汉唐（孙颖）并列为中国古典舞三大流派；内容须准确署名
- 中国民族民间舞 (汉族: 东北秧歌、山东三大秧歌[鼓子/胶州/海阳]、云南花灯、安徽花鼓灯; 藏族; 蒙古族; 维吾尔族; 朝鲜族; 傣族等)
- 中国舞考级：参照北京舞蹈学院《中国舞等级考试》(1–13级) 能力维度设计的成人阶梯进阶路线；北舞考级无官方零基础成人学生赛道，须如实介绍教师资格认证、《丽人乐舞》等官方成人项目，严禁编造各级剧目
- Foundations (身体认知 / 热身 / 成人安全柔韧 / 体能 / 伤病预防与恢复 / 音乐与节奏 / 舞蹈史与北舞体系概论 / 术语辞典 / 中国舞考级：参照北京舞蹈学院《中国舞等级考试》(1–13级) 能力维度设计的成人阶梯进阶路线；北舞考级无官方零基础成人学生赛道，须如实介绍教师资格认证、《丽人乐舞》等官方成人项目，严禁编造各级剧目)

Content is multi-modal: text & structured steps with 口令, 2D pose figures, video slots (3D fallback + "示范视频待录制"; real shot list recorded in `docs/media-todo.md`, **never** fake video URLs), interactive 3D motion demos, interactive labs/games, quizzes, and an on-device AI 陪练 system (camera pose scoring) with gamification.

### Privacy & Architecture
- Local-first PWA, no backend: all user data is persisted in `localStorage`.
- Camera video is processed on-device only and never leaves the device.
- Content must be original Simplified-Chinese writing following the BDA curriculum **structure**. Do not copy textbook text verbatim and do not fabricate facts; mark uncertainty with "参照…" and note it in docs.

### Visual Language & Responsive Layout
- Palette: 宣纸 / ink-wash aesthetic, 朱红 `#C8102E` accent, 墨 `#1F1F1F`, 黛青, 金; supports light & dark themes.
- Typography: elegant serif headings (`Noto Serif SC`), system sans-serif body.
- Mobile (`<1024px`): bottom tab bar with 5 tabs — `今日` / `学习` / `陪练` / `实验室` / `我的`, safe-area insets supported.
- Desktop (`≥1024px`): left sidebar, wider layouts, lesson page uses content + sticky 3D panel.
- Performance: lazy-load every route; `three.js` and `@mediapipe/tasks-vision` must **only** be loaded in routes/chunks that need them (not in the first-load bundle).

## 2. Stack
- Vite, React, TypeScript (`strict: true`), Tailwind CSS
- `react-router` (lazy routes), `zustand` (with `persist`)
- `three`, `@react-three/fiber`, `@react-three/drei`
- `@mediapipe/tasks-vision`
- `react-markdown`, `remark-gfm`, `fuse.js`, `lucide-react`, `framer-motion`
- `vite-plugin-pwa`, `vitest`, `playwright` (dev/QA/screenshots only)
- Path alias: `@/` -> `src/`.
- Only `@architect` edits `package.json`, `vite.config.*`, `tsconfig*.json`, `index.html`. Request dependencies or config changes from `@architect` on the board.

## 3. Ownership (STRICT)
Never edit files you do not own; ask the owner on the board instead.

| Path | Owner |
|---|---|
| `package.json`, configs, `index.html`, `public/**` (except `public/models`, `public/mediapipe`), `src/main.tsx`, `src/app/**`, `src/components/ui/**`, `src/index.css`, `src/core/types/**`, `src/content/index.ts`, `scripts/**` | `architect` |
| `src/core/progress/**`, `src/features/gamify/**` (incl. Home/今日 page and 我的 page) | `gamify` |
| `src/content/classical/**` | `classical` |
| `src/content/folk/**` | `folk` |
| `src/content/foundation/**` (考级, theory, glossary core, learning paths, warmup/flexibility/injury) | `foundation` |
| `src/content/motions/**` | `motions` |
| `src/features/motion3d/**` (avatar, kinematics, `MotionPlayer`, `PoseFigure`, `/motion/:id` page, `/dev/motion-studio`) | `avatar3d` |
| `src/features/learn/**` (catalog, course page, lesson renderer + all block components, search, glossary page) | `learnui` |
| `src/features/lab/**` | `lab` |
| `src/features/coach/**`, `public/models/**`, `public/mediapipe/**` | `coach` |
| `docs/qa/**` (each verifier owns its own file: `app.md`, `ai.md`, `content.md` + `bda-reference.md`) | `qa-app`, `qa-ai`, `qa-content` |

Note: `architect` creates stub files (e.g., `src/content/<area>/index.ts`, `src/features/<f>/index.tsx`); after `architect`'s `[schema]` post, each stub belongs to its path owner. `architect` does **not** create `src/core/progress` stubs (`gamify` owns `src/core/progress/**`).

## 4. Routes
`architect` wires lazy routes to each feature's `src/features/<f>/index.tsx` exports / route objects:
- `/` — 今日 (`gamify`)
- `/learn`, `/learn/:courseId`, `/learn/:courseId/:lessonId`, `/library/search`, `/library/glossary` (`learnui`)
- `/motion/:motionId`, `/dev/motion-studio` (`avatar3d`)
- `/lab`, `/lab/:widgetId` (`lab`)
- `/coach`, `/coach/session/:motionId?mode=follow|hold|rhythm`, `/coach/report/:sessionId` (`coach`)
- `/me`, `/me/achievements`, `/me/settings` (`gamify`)

## 5. Content Schema (`src/core/types/content.ts`)
```ts
export type DanceSystem =
  | 'foundation'
  | 'grading'
  | 'classical-jixun'
  | 'classical-shenyun'
  | 'hantang'
  | 'dunhuang'
  | 'folk';

export interface Course {
  id: string;
  title: string;
  subtitle?: string;
  system: DanceSystem;
  ethnicity?: string;
  level: 1 | 2 | 3 | 4; // 入门 / 初级 / 中级 / 高级
  description: string;
  coverStyle?: string;
  units: Unit[];
}

export interface Unit {
  id: string;
  title: string;
  summary?: string;
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  title: string;
  durationMin: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  objectives: string[];
  prerequisites?: string[];
  tags: string[];
  motionIds?: string[];
  blocks: Block[];
  practice?: PracticeSpec;
}

export type Block =
  | { type: 'text'; md: string }
  | { type: 'keypoints'; title?: string; items: string[] }
  | { type: 'tip' | 'warning'; md: string }
  | { type: 'image'; src: string; alt: string; caption?: string }
  | { type: 'figure'; motionId: string; t?: number; caption?: string } // 2D pose figure auto-rendered from motion data
  | { type: 'model3d'; motionId: string; caption?: string; view?: 'front' | 'side' | 'back' | 'top' }
  | { type: 'video'; src?: string; poster?: string; caption: string; fallbackMotionId?: string } // no src -> 3D fallback + "示范视频待录制"
  | { type: 'steps'; title?: string; steps: { title: string; detail: string; count?: string; motionId?: string; t?: number }[] } // count = 口令 e.g. "1-4拍"
  | { type: 'common-errors'; items: { error: string; fix: string }[] }
  | { type: 'music'; meter: Meter; bpm: number; description: string } // Meter = '2/4' | '3/4' | '4/4' | '6/8' | '12/8'; for 6/8 & 12/8, 1 beat = dotted quarter (6/8 = 2 beats/bar, 12/8 = 4 beats/bar) and bpm counts dotted-quarter beats
  | { type: 'quiz'; questions: { q: string; options: string[]; answer: number; explain: string }[] }
  | { type: 'interactive'; widgetId: WidgetId; props?: Record<string, unknown> }
  | { type: 'compare'; left: { title: string; md: string }; right: { title: string; md: string } }; // e.g. 古典 vs 民间, 正确 vs 错误

export interface PracticeSpec {
  motionId: string;
  mode: 'follow' | 'hold' | 'rhythm';
  targetScore: number; // 0-100
  bpm?: number;
}

export interface GlossaryEntry {
  term: string;
  pinyin?: string;
  system: DanceSystem;
  definition: string;
  relatedMotionIds?: string[];
  relatedLessonIds?: string[];
}

export interface LearningPath {
  id: string;
  title: string;
  description: string;
  weeks: number;
  steps: { lessonId: string; note?: string }[];
}
```
- Each area's `src/content/<area>/index.ts` exports `courses: Course[]` and `glossary: GlossaryEntry[]`; `foundation` also exports `learningPaths: LearningPath[]`.
- `src/content/index.ts` (`architect`) aggregates: `courses`, `getCourse(id)`, `getLesson(lessonId)` -> `{ course, unit, lesson } | undefined`, `glossary`, `learningPaths`.
- IDs: kebab-case, globally unique, prefixed by area: `cl-*`, `fk-*`, `fd-*` for courses/lessons.

## 6. Motion Schema (`src/core/types/motion.ts`)
- Coordinates: Y up, meters, avatar faces `+Z` (toward viewer), root on floor between feet.
- Rest pose (all joint rotations `[0, 0, 0]`): standing upright, legs together, arms hanging straight down, palms facing thighs.
- Rotations: local Euler degrees, order `'XYZ'`, relative to parent.
```ts
export type JointName =
  | 'pelvis' | 'spine' | 'chest' | 'neck' | 'head'
  | 'lShoulder' | 'lUpperArm' | 'lForearm' | 'lHand'
  | 'rShoulder' | 'rUpperArm' | 'rForearm' | 'rHand'
  | 'lThigh' | 'lShin' | 'lFoot'
  | 'rThigh' | 'rShin' | 'rFoot';

export type HandShape =
  | 'lanhuazhang' // 兰花掌
  | 'lanhuazhi'   // 兰花指
  | 'hukouzhang'  // 虎口掌
  | 'quan'        // 拳
  | 'jianzhi'     // 剑指
  | 'kongque'     // 孔雀手
  | 'natural';

export type Pose = Partial<Record<JointName, [number, number, number]>>;

export interface PoseKey {
  t: number; // beats
  pose: Pose;
  root?: { pos?: [number, number, number]; rotY?: number };
  hands?: { l?: HandShape; r?: HandShape };
  gaze?: string;
  ease?: 'linear' | 'inOut' | 'hold';
}

export type Meter = '2/4' | '3/4' | '4/4' | '6/8' | '12/8';
// Convention: for 6/8 and 12/8, one "beat" = a dotted quarter (6/8 = 2 beats/bar, 12/8 = 4 beats/bar), and bpm counts dotted-quarter beats.

export interface Motion {
  id: string;
  name: string;
  pinyin?: string;
  category: 'position' | 'jixun' | 'shenyun' | 'hantang' | 'dunhuang' | 'folk' | 'warmup';
  style?: string;
  meter: Meter;
  bpm: number;
  beats: number;
  loop: boolean;
  keys: PoseKey[];
  cues: { t: number; text: string }[]; // 口令 / 要领
  scoringJoints?: JointName[];
  mirrorable: boolean;
  description: string;
}

export type LandmarkName =
  | 'nose'
  | 'l_shoulder' | 'r_shoulder'
  | 'l_elbow' | 'r_elbow'
  | 'l_wrist' | 'r_wrist'
  | 'l_hip' | 'r_hip'
  | 'l_knee' | 'r_knee'
  | 'l_ankle' | 'r_ankle'
  | 'l_foot_index' | 'r_foot_index';
```
- Function contracts (implemented by `avatar3d` in `src/features/motion3d/kinematics.ts`, re-exported from `@/features/motion3d`):
  - `samplePose(m: Motion, tBeats: number): { pose: Pose; root: { pos: [number, number, number]; rotY: number }; hands: { l: HandShape; r: HandShape } }`
  - `poseToLandmarks(pose: Pose, root?: { pos?: [number, number, number]; rotY?: number }): Record<LandmarkName, [number, number, number]>` (forward kinematics, same coordinates)
  - `mirrorPose(pose: Pose): Pose`
- Motion registry: `@/content/motions` exports `motions: Record<string, Motion>` and `getMotion(id: string): Motion | undefined`.

### Required Motion IDs
`motions` must deliver all of these. Content workers may **only** reference IDs in this list or IDs `@motions` has announced on the board:
- **Positions**: `pos-zhengbu`, `pos-xiaobazi`, `pos-dabazi`, `pos-dingzi`, `pos-tabu`, `pos-gongjian`, `pos-xubu`, `pos-dayebu`, `arm-shanbang`, `arm-anzhang`, `arm-tijin`, `arm-tuozhang`, `arm-shunfengqi`, `arm-tuoanzhang`
- **Shenyun**: `sy-tichen`, `sy-chongkao`, `sy-hantian`, `sy-yi`, `sy-yunshou`, `sy-huangshou`, `sy-panwan`, `sy-xiaowuhua`, `sy-fenghuolun`, `sy-yaobi`
- **Jixun**: `jx-goubeng`, `jx-yatui`, `jx-dun`, `jx-cadi`, `jx-xiaotitui`, `jx-datitui`, `jx-kongzhi`, `jx-pingzhuan`, `jx-tanhai`, `jx-dianbu-fanshen`
- **Folk**: `fk-db-qiantibu`, `fk-db-raohua`, `fk-jz-niu`, `fk-hd-wai`, `fk-zang-xianzi`, `fk-zang-guozhuang`, `fk-meng-yingjian`, `fk-meng-roubi`, `fk-wei-yijing`, `fk-wei-dianbu`, `fk-chx-huxi`, `fk-chx-gugeli`, `fk-dai-sandaowan`, `fk-dai-kongque`
- **Warmup**: `wu-neck`, `wu-shoulder`, `wu-hip`, `wu-ankle`
- (Han-Tang / Dunhuang extension motions: `classical` requests them from `@motions`.)

## 7. Interactive Widgets (`src/core/types/widgets.ts`)
`WidgetId` union:
- `'rhythm-tap'` — 节奏感训练 (meters, 秧歌/鼓点 patterns, WebAudio)
- `'hand-shape'` — 手型实验室
- `'direction-points'` — 八个方位点
- `'circle-trace'` — 圆的轨迹 (平圆/立圆/8字圆 trace & score)
- `'breath-tichen'` — 呼吸与提沉
- `'pose-puzzle'` — 姿态拼图 (match target pose)
- `'style-quiz'` — 舞种风格辨识
- `'balance-lab'` — 重心与平衡实验

`lab` exports from `@/features/lab`: `<InteractiveWidget id props />` and a `widgets` registry. Every widget works both inline (inside a lesson) and full-page (`/lab/:widgetId`).

## 8. Progress API (`src/core/types/progress.ts` & `@/core/progress`)
```ts
export interface PracticeResult {
  id: string;
  motionId: string;
  mode: 'follow' | 'hold' | 'rhythm' | 'diagnose';
  startedAt: number;
  durationSec: number;
  score: number; // 0-100
  stars: 0 | 1 | 2 | 3;
  grade: 'S' | 'A' | 'B' | 'C';
  maxCombo: number;
  jointScores: Partial<Record<JointName, number>>;
  feedback: string[];
}
```
`useProgress` (zustand `persist`):
- State: `xp`, `level` / 段位, `streak`, `dailyGoalMin`, `completedLessons`, `quizScores`, `practiceSessions`, `achievements`
- Actions: `markLessonComplete(lessonId)`, `recordQuiz(lessonId, score)`, `recordPractice(r: PracticeResult)`, `awardXP(n, reason)`, `unlock(id)`

## 9. AI 陪练 (`coach`)
- Modes:
  1. 跟练 `follow` (3D teacher + camera side-by-side or overlay, per-beat scoring, combo, rhythm)
  2. 定点 `hold` (hold pose N seconds, stability score)
  3. 节奏闯关 `rhythm` (hit keyframes on beat)
  4. 镜面诊断 `diagnose` (record a clip, per-joint report, body heatmap, side-by-side replay vs 3D)
- Scoring: normalized bone-direction cosine similarity + key joint angles vs `poseToLandmarks(samplePose(...))`, mirror-aware, timing-tolerant (±0.5 beat).
- Real-time Chinese cues (沉肩 / 抬臂 / 膝盖对脚尖 / 立腰 …); session report; adaptive next-step recommendation.
- Optional LLM coach: settings take an OpenAI-compatible endpoint + key (stored locally); fallback = template feedback.
- Demo mode: simulated landmarks (reference + controlled noise) so it works without a camera and in headless QA.

## 10. Engineering Rules
- **Typecheck**: `npm run typecheck`. Fix errors in your own files only; report others' errors to their owner.
- **Builds**: Never run `npm run build` into `dist/`. Use `npx vite build --outDir .builds/<yourname>` (`.builds` is gitignored).
- **Dev servers**: One per worker, strictly on your assigned port:
  - `qa-app`: 5173
  - `architect`: 5180
  - `learnui`: 5181
  - `lab`: 5182
  - `coach`: 5183
  - `gamify`: 5184
  - `avatar3d`: 5185
  - `motions`: 5186
  - `qa-ai`: 5187
  - `classical`: 5188
  - `folk`: 5189
  - `foundation`: 5190
  - `qa-content`: 5191
- **Screenshots**: `node scripts/shot.mjs <url> <out.png> --mobile|--desktop` (mobile `390x844@3x`, desktop `1440x900`). Save screenshots inside **YOUR OWN** artifact directory (`<appData>/brain/<your-conversation-id>/`), and flag them in board posts on their own line:
  `Screenshot: <absolute path> | what changed, ≤10 words`
- **Git**: Commit **only** your owned paths: `git add <your paths> && git commit -m "<name>: …"`. If `.git/index.lock` exists, wait briefly and retry. Never run `git add -A`, `git reset`, `git checkout`, or `git stash` on others' files.
- **Board**:
  - Final completion post starts with `[done]` after the `@mention` (e.g., `@qa-app [done] ...` or `@coordinator [done] ...`).
  - `@mention` only the peer(s) who must act next. Tag `@coordinator` only for `[done]`, blockers, or decisions.
  - Refer to earlier posts by sequence number (`#N`).
