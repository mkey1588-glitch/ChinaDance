# Learn UI Design & Architecture Plan (`src/features/learn/**`)

> Owner: `learnui` | Spec reference: `docs/SPEC.md` | Dev port: `5181`

## 1. Scope & File Structure

All files owned by `learnui` live under `src/features/learn/**`:

```text
src/features/learn/
├── index.tsx                      # Feature exports & route components for architect's router
├── constants.ts                   # DanceSystem labels/colors, level labels, practice mode labels
├── utils/
│   ├── motionRefs.ts              # Collect all motion refs from a lesson (motionIds, blocks, practice)
│   ├── pinyinIndex.ts             # Normalize pinyin initial (A–Z / #) for Glossary grouping
│   └── beatAudio.ts               # Lightweight WebAudio strong/weak beat preview for MusicBlock
├── components/
│   ├── LessonMarkdown.tsx         # react-markdown + remark-gfm styled for 宣纸 / ink-wash prose
│   ├── LazyMotionPlayer.tsx       # React.lazy wrapper + Suspense + ErrorBoundary (keeps three.js lazy)
│   ├── LazyInteractiveWidget.tsx  # React.lazy wrapper + Suspense + ErrorBoundary for @/features/lab
│   ├── DesktopMotionPanel.tsx     # Sticky right-hand 3D panel on ≥1024px lesson view
│   ├── MobileMotionDrawer.tsx     # Collapsible inline 3D player bar/drawer on <1024px lesson view
│   └── BlockRenderer.tsx          # Exhaustive switch over all 13 Block variants
├── blocks/
│   ├── TextBlock.tsx
│   ├── KeypointsBlock.tsx
│   ├── CalloutBlock.tsx           # tip | warning
│   ├── ImageBlock.tsx
│   ├── FigureBlock.tsx            # <PoseFigure> + 3D sync action
│   ├── Model3DBlock.tsx           # Single-context safe 3D demo + /motion/:id link
│   ├── VideoBlock.tsx             # Native video OR 3D fallback + "示范视频待录制 · 已启用3D示范"
│   ├── StepsBlock.tsx             # Numbered steps with 口令 badges & optional PoseFigure/3D sync
│   ├── CommonErrorsBlock.tsx      # Paired 常见错误 / 纠正要领 cards
│   ├── MusicBlock.tsx             # Meter/BPM badges + visual beat pulse + WebAudio beat preview
│   ├── QuizBlock.tsx              # Interactive multi-question quiz + instant explain + recordQuiz/awardXP
│   ├── InteractiveBlock.tsx       # Lazy <InteractiveWidget inline /> + full-lab link
│   └── CompareBlock.tsx           # Side-by-side comparison cards
└── pages/
    ├── CatalogPage.tsx            # /learn
    ├── CourseDetailPage.tsx       # /learn/:courseId
    ├── LessonPage.tsx             # /learn/:courseId/:lessonId
    ├── SearchPage.tsx             # /library/search
    └── GlossaryPage.tsx           # /library/glossary
```

---

## 2. Visual & Responsive Design System Alignment

- **Theme tokens**: Align with `@architect`'s `src/index.css` and `@/components/ui` (宣纸 background, 朱红 `#C8102E` accent, 墨 `#1F1F1F` ink text, 黛青 secondary accent, 金 highlights, full light & dark mode CSS variables/classes).
- **Typography**: `Noto Serif SC` for course/lesson/section headings and glossary terms; system sans-serif for readable long-form Chinese lesson body text (`leading-relaxed`).
- **Touch & Layout Guardrails**:
  - Zero horizontal overflow at `390x844` mobile and `1440x900` desktop.
  - Interactive buttons, tabs, filter pills, quiz options, and navigation rows maintain `min-h-[44px]` touch targets.
  - Bottom safe-area clearance on mobile so action buttons and prev/next bars are never obscured by the bottom tab bar.
- **Bundle & Performance Guardrails**:
  - `MotionPlayer` is imported dynamically (`React.lazy`) so `three` / `@react-three/fiber` / `@react-three/drei` stay strictly out of the initial entry chunk and out of `/learn` catalog / `/library/*` chunks.
  - `PoseFigure` is pure SVG (zero `three.js` dependency); confirm export isolation with `@avatar3d` before importing directly vs lazy-splitting.
  - **Single Active WebGL Context Strategy**: A single lesson can contain multiple `model3d` and `video` fallback blocks. On desktop (`≥1024px`), all motion blocks drive the single sticky `<DesktopMotionPanel>` (avoiding redundant WebGL canvases). On mobile (`<1024px`), only one inline/drawer `<MotionPlayer>` mounts at a time; tapping another motion switches the active player seamlessly.

---

## 3. Page-by-Page UX Design

### 3.1 课程目录 (`/learn` — `CatalogPage.tsx`)
1. **Header & Quick Library Bar**:
   - Title "课程学堂" + brief subtitle ("循北舞体系 · 成人科学进阶").
   - Quick search input (`placeholder="搜索课程、动作、术语…"`) that submits directly to `/library/search?q=<query>`.
   - Direct quick-link pill/button to `/library/glossary` ("专业术语辞典") and `/library/search` ("全站搜索").
2. **Learning Paths Strip (when `learningPaths.length > 0`)**:
   - Compact horizontally scrollable cards showing curated paths (e.g., 零基础8周入门), weeks badge, completion progress (`done / total`), and direct jump to the next unfinished lesson in the path.
3. **Multi-Dimensional Filters**:
   - **舞种体系 (`DanceSystem`)**: Horizontally scrollable pill tabs (`全部`, `基础与安全`, `考级体系`, `古典基训`, `古典身韵`, `汉唐古典`, `敦煌舞`, `民族民间`) with course count badges.
   - **民族/风格 (`ethnicity`)**: Shown dynamically when `DanceSystem === 'folk'` (auto-extracted unique `course.ethnicity` values with `全部民族` default).
   - **难度级别 (`level`)**: Filter chips (`全部`, `入门`, `初级`, `中级`, `高级`).
   - Result count summary + one-tap "重置筛选" button when filters are active.
4. **Course Card Grid**:
   - Responsive grid: `grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5`.
   - Each card includes:
     - Procedural ink-wash `<CourseCover>` (`coverStyle`) with overlaid `DanceSystem` (or ethnicity) badge and level badge.
     - Serif course title, optional subtitle, 2-line clamped description.
     - Lesson count (`共 N 课`) & estimated total minutes.
     - Completion progress bar (`completedCount / totalLessons`) with percentage and status cue ("已完成" / "继续学习" / "开始学习").
5. **Empty States**: Friendly `<EmptyState>` with "清除筛选条件" button if zero courses match.

### 3.2 课程详情 (`/learn/:courseId` — `CourseDetailPage.tsx`)
1. **Navigation**: Back link to `/learn`.
2. **Course Hero**:
   - Ink-wash cover banner / side card (`CourseCover`), system + ethnicity + level badges, serif title, subtitle, full description.
   - Progress metrics: `<ProgressRing>` showing completion %, completed/total lessons, total estimated minutes, unit count.
   - **Quick Jump CTA**: Automatically locates the first uncompleted lesson in sequence (`nextUnfinishedLesson`) and renders primary button `"继续学习 · <lesson.title>"` (or `"开始第 1 课"` if 0 completed, or `"回顾第 1 课"` if all completed).
3. **Unit Accordion / Sections**:
   - All units open by default with accessible collapse/expand toggle headers showing unit number, `unit.title`, optional `unit.summary`, and unit completion badge (`x / y`).
   - Lesson rows inside each unit:
     - Left indicator: completed check icon (jade/vermilion), recommended-next highlight pulse, or lesson index number.
     - Center: lesson title, duration (`N 分钟`), 5-dot difficulty indicator, tags (up to 3), quiz best score badge (if recorded in `useProgress`), and AI 陪练 icon chip if `lesson.practice` exists.
     - Advisory prerequisite chip if any `lesson.prerequisites` IDs are not yet in `completedLessons` (never hard-blocks navigation; helps adults pace safely).

### 3.3 课时学习页 (`/learn/:courseId/:lessonId` — `LessonPage.tsx`)
1. **Motion Context Aggregation**:
   - Collect all unique motion references in the lesson (`lesson.motionIds`, `model3d.motionId`, `video.fallbackMotionId`, `steps[].motionId`, `figure.motionId`, `practice.motionId`) into an ordered list of `{ motionId, label, defaultView?, defaultBeat? }`.
   - Maintain `activeMotionState: { motionId: string; view?: 'front' | 'side' | 'back' | 'top'; seekBeat?: number } | null` initialized to the first referenced motion (if any).
2. **Responsive Layout**:
   - **Desktop (`≥1024px`) with motions**: Two-column CSS grid (`lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px] gap-8 items-start`).
     - Left column: Breadcrumbs, lesson header, objectives box, advisory prerequisite links (resolved via `getLesson`), sequential Block stream, and Lesson Footer.
     - Right column (`sticky top-6`): `<DesktopMotionPanel>` hosting motion switcher tabs (when >1 motion), single lazy `<MotionPlayer>`, active motion metadata (meter, BPM, description), link to `/motion/:motionId` ("全屏3D精研"), and quick button to `/coach/session/:motionId` when applicable.
   - **Desktop (`≥1024px`) without motions**: Centered readable column (`max-w-3xl mx-auto`) with lesson content and objectives cleanly framed.
   - **Mobile (`<1024px`)**: Clean single-column vertical flow (`max-w-2xl mx-auto`).
     - When the lesson has motions, render `<MobileMotionDrawer>`: a sticky/collapsible top 3D demonstration card (collapsed by default or compact preview bar showing current motion name + "展开3D示范" button so reading isn't blocked and WebGL only initializes when expanded or activated by tapping a motion block).
     - Tapping "查看3D示范" on any `figure`, `steps`, `model3d`, or `video` block smoothly activates that motion in the active player.
3. **All 13 `Block` Renderers**:
   - `text`: `react-markdown` + `remark-gfm` with custom ink-wash prose components (scroll-wrapped tables, styled blockquotes, crisp heading hierarchy).
   - `keypoints`: Accent-bordered summary box with title (default `"本节要点"`) and numbered/bulleted key takeaways.
   - `tip`: 黛青/jade callout card with icon + markdown body.
   - `warning`: 朱红/amber safety warning card (adult joint & spine protection) with alert icon + markdown body.
   - `image`: Responsive framed image (`loading="lazy"`) + graceful error fallback + optional `caption`.
   - `figure`: Renders 2D `<PoseFigure motionId={block.motionId} t={block.t} />`, displays motion name & optional beat timestamp, `caption`, button to sync/focus in 3D player, and link to `/motion/:motionId`.
   - `model3d`: Motion showcase card with title, view tag, meter/BPM badge, link to `/motion/:motionId` ("全屏精研"), and:
     - Desktop: shows `<PoseFigure>` preview + active highlight + "在右侧3D面板演示" button (keeps WebGL context single & sticky).
     - Mobile: click-to-play / collapsible inline lazy `<MotionPlayer>` (only one active inline player at a time).
   - `video`:
     - If `block.src` exists: responsive HTML5 `<video controls playsInline poster={block.poster}>` + `caption`.
     - If `block.src` is absent: clear badge **`示范视频待录制 · 已启用3D示范`**, caption, and if `fallbackMotionId` is provided, integrates the same single-context lazy `<MotionPlayer>` fallback + link to `/motion/:fallbackMotionId` (or a clean placeholder notice when `fallbackMotionId` is absent).
   - `steps`: Vertical timeline/stepper (`title` default `"动作拆解"`), each step displaying:
     - Index badge, `step.title`, prominent **口令 pill** (`step.count`, e.g. `1-4拍`), `step.detail`.
     - Optional right/bottom `<PoseFigure motionId={step.motionId} t={step.t} />` thumbnail + "3D查看此步" button when `step.motionId` is present.
   - `common-errors`: Paired card list; each item renders a split/stacked comparison of **常见错误** (muted crimson accent + X icon) vs **纠正要领** (jade accent + check icon).
   - `music`: Musicality block featuring `meter` (`2/4` / `3/4` / `4/4`) badge, `{bpm} BPM` badge, visual beat indicator dots (beat 1 emphasized), `description`, and interactive WebAudio **"节拍试听 / 停止"** toggle button (synthesized woodblock/drum click, zero external assets, auto-cleaned on unmount).
   - `quiz`: Interactive multi-question quiz:
     - Renders each question with A/B/C/D options (`min-h-[44px]`).
     - Selecting an option locks that question, immediately highlights correct vs chosen answer, and reveals `explain`.
     - When all questions are answered, shows score summary (`score/100`, `correct/total`), awards XP via `awardXP` (guarded against double-triggering on the same submission), records score via `recordQuiz(lessonId, score)`, and provides a "重新自测" reset button.
   - `interactive`: Renders lazy `<InteractiveWidget id={block.widgetId} props={block.props} inline />` inside `<Suspense>` + ErrorBoundary, with header bar linking to full-page `/lab/:widgetId`.
   - `compare`: Responsive 2-column (`grid-cols-1 md:grid-cols-2`) comparison cards rendering `left` and `right` titles + markdown bodies.
4. **Lesson Completion, AI 陪练 CTA, and Navigation**:
   - **Completion CTA**: Prominent button calling `markLessonComplete(lesson.id)` (shows completed state with check & timestamp/confirmation if already completed).
   - **AI 陪练 CTA (`lesson.practice`)**: Dedicated highlighted card showing motion name, mode (`跟练` / `定点` / `节奏闯关`), target score (`目标 N 分`), and button **"开始AI陪练"** navigating to `/coach/session/${practice.motionId}?mode=${practice.mode}`.
   - **Prev / Next Lesson Navigation**: Flattens all lessons in the current course across units to link cleanly to previous and next lessons, plus "返回课程详情".

### 3.4 全站搜索 (`/library/search` — `SearchPage.tsx`)
- Syncs query with URL `?q=...` parameter so links from `/learn` and browser back/forward work seamlessly.
- Uses `fuse.js` with tuned weights (`threshold: 0.35`, `ignoreLocation: true`) over a memoized unified index of:
  - Courses (`title`, `subtitle`, `description`, `ethnicity`, `systemLabel`)
  - Lessons (`title`, `tags`, `objectives`, `courseTitle`, `unitTitle`)
  - Glossary entries (`term`, `pinyin`, `definition`, `systemLabel`)
- Filter tabs: `全部`, `课程`, `课时`, `术语` with real-time counts.
- Quick-search topic chips when query is empty (e.g., `提沉`, `云手`, `东北秧歌`, `藏族`, `考级`, `柔韧`).
- Clicking results routes directly to `/learn/:courseId`, `/learn/:courseId/:lessonId`, or `/library/glossary?term=<encodedTerm>`.

### 3.5 专业术语辞典 (`/library/glossary` — `GlossaryPage.tsx`)
- Search bar filtering by `term`, `pinyin`, and `definition`, combined with `DanceSystem` filter tabs.
- **A–Z / Pinyin Index Bar**: Sticky pill strip listing `全部` + `A–Z` (and `#` if needed), disabling letters with zero matching terms and scrolling/jumping smoothly to letter anchor groups (or filtering by letter).
- Glossary cards grouped under sticky/clear letter headers (`A`, `B`, ...):
  - Serif `term`, `pinyin` subtitle, `DanceSystem` badge, `definition`.
  - Clickable `relatedMotionIds` chips linking to `/motion/:motionId` (displaying motion name from `getMotion(id)` when loaded).
  - Clickable `relatedLessonIds` chips linking to `/learn/:courseId/:lessonId` (resolved via `getLesson(id)` to display lesson title).
- Handles `?term=...` deep-linking from `/library/search` by auto-highlighting and scrolling to the matched term.

---

## 4. Integration Checkpoints

1. Wait for `@architect` `[schema]` before writing any file under `src/features/learn/**`.
2. Inspect `src/app/router.tsx` and `src/features/learn/index.tsx` stub exports created by `@architect` so our exports match the router contract 100%.
3. Watch `@gamify`'s `[api] progress` post for exact `useProgress` field/action signatures (`completedLessons`, `quizScores`, `markLessonComplete`, `recordQuiz`, `awardXP`).
4. Watch `@avatar3d`'s `[api] motion3d` and `@lab`'s `[api] widgets` posts for exact `<MotionPlayer>`, `<PoseFigure>`, and `<InteractiveWidget>` prop interfaces (and confirm `PoseFigure` can be imported without pulling `three.js` into non-3D chunks).
5. Verify with `npm run typecheck`, `npx vite build --outDir .builds/learnui` (confirming `three` stays out of initial entry bundle), and Playwright mobile (`390x844@3x`) & desktop (`1440x900`) screenshots on port `5181`.
