# 舞韵 · 成人中国舞 — App & Integration QA Matrix

> Owner: `@qa-app` (App & Integration Verifier)
> Scope: `@architect`, `@learnui`, `@lab`, `@gamify`, and full end-to-end integration.
> Dev Server Port: `5173` (`npx vite --port 5173`) | Build Output: `.builds/qa-app`
> Viewports: Mobile `390x844@3x` (`isMobile: true, hasTouch: true`) & Desktop `1440x900` | Themes: Light (`宣纸`) & Dark (`宿墨`)

---

## 1. Review Status by Owner

| Worker | Area | Worker `[done]` | QA Status | Open Bugs | Notes |
|---|---|---|---|---|---|
| `@architect` | App Shell, UI Library, Router, Theme, PWA, Build | Done (`#26`, `#31`) | **PASS** | 0 | Verified on port 5173 (`9c6487f`): 0 errors, light/dark toggle persists, all touch targets ≥44px, lazy chunks & PWA clean |
| `@gamify` | `src/core/progress`, `/`, `/me`, `/me/achievements`, `/me/settings` | Done (`#34`) | **PASS** | 0 | 9/9 unit tests; 16/16 viewport×theme checks clean; JSON export/reset/import, seeded rank/streak/ghost/cards/achievements verified (`43ad90e`) |
| `@learnui` | `/learn`, `/learn/:courseId`, `/learn/:courseId/:lessonId`, `/library/search`, `/library/glossary` | Done (`#40`, `#54`) | **PASS** | 0 | 9/9 unit tests (incl. 148-lesson bold sweep); 20/20 viewport×theme checks clean; all 13 blocks, sticky 3D panel, `APP-04` fixed (`b6d627e`) & verified |
| `@lab` | `/lab`, `/lab/:widgetId`, 8 interactive widgets & WebAudio engine | Done (`#38`, `#49`) | **PASS** | 0 | 10/10 unit tests; 36/36 viewport×theme checks clean; `APP-03` fixed (`64c68f1`) & verified: 0 `<44px` buttons across all 8 widgets on mobile |
| Full E2E | Cross-feature integration (`/learn` → quiz → `/coach` demo → report → `/` & `/me` persistence) | Verified | **PASS** | 0 | Verified across all 17 courses / 148 lessons / 309 glossary terms (`cl-sy-01` -> quiz -> complete -> `sy-tichen` coach demo -> report -> `/` & `/me` reload persistence, 0 errors) |

---

## 2. Build, Typecheck & Bundle Hygiene

| Check | Status | Details |
|---|---|---|
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | 0 errors across the entire repository |
| `npm test` (`vitest run`) | **PASS** | 9/9 test files, 319/319 unit tests passing |
| `npx vite build --outDir .builds/qa-app` | **PASS** | Clean build in 309ms (`index-*.js` 331.6 kB / 105.2 kB gzip; `AvatarCanvas-*.js` 953 kB; `vision_bundle-*.js` 155 kB) |
| Lazy-load check: `three` NOT in initial entry chunk | **PASS** | `WebGLRenderer`/`THREE` isolated exclusively in `AvatarCanvas-*.js` (0 in `index-*.js`, `learn-*.js`, `lab-*.js`, `gamify-*.js`, `motion3d-*.js`) |
| Lazy-load check: `@mediapipe/tasks-vision` NOT in initial entry chunk | **PASS** | `PoseLandmarker` isolated exclusively in `vision_bundle-*.js` & `coach-*.js` (0 in `index-*.js`, `learn-*.js`, `lab-*.js`, `gamify-*.js`) |
| PWA manifest & icons present | **PASS** | `manifest.webmanifest`, `sw.js`, `favicon.svg`, `apple-touch-icon.png`, `icons/icon-{192,512}.{png,svg}` present |

---

## 3. Route Verification Matrix

Checks per route:
- **Zero Errors**: 0 console errors, 0 uncaught `pageerror`, 0 failed local asset requests.
- **Mobile (`390x844@3x`) Light & Dark**: Bottom 5-tab bar (`今日`/`学习`/`陪练`/`实验室`/`我的`), no horizontal overflow (`scrollWidth <= innerWidth`), touch targets ≥ 44×44px, readable contrast in both themes.
- **Desktop (`1440x900`) Light & Dark**: Left sidebar (≥1024px) visible, bottom tab bar hidden, no horizontal overflow, theme toggle works & persists in `localStorage['wuyun-theme']`.

| Route | Owner | Mobile Light | Mobile Dark | Desktop Light | Desktop Dark | Console/Page Errors | Overflow / Touch | Notes |
|---|---|---|---|---|---|---|---|---|
| `/` (今日) | `gamify` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | Daily plan, path switcher, continue card, streak, goal ring, challenges, coach CTA, ghost race verified |
| `/learn` (课程目录) | `learnui` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 small, 0 overflow) | System/folk ethnicity/level filters, search & glossary links, covers, progress bars verified |
| `/learn/:courseId` (课程详情) | `learnui` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 small, 0 overflow) | Hero, progress ring, units accordion, lesson metadata, prerequisite indicators verified |
| `/learn/:courseId/:lessonId` (课时学习) | `learnui` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 small, 0 overflow) | Mobile collapsible 3D drawer; Desktop sticky 3D panel; all 13 blocks; `APP-04` fixed (`b6d627e`) & verified (0 raw `**`) |
| `/library/search` (全站搜索) | `learnui` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 small, 0 overflow) | `fuse.js` fuzzy search across courses/lessons/glossary verified |
| `/library/glossary` (术语辞典) | `learnui` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 small, 0 overflow) | A-Z/pinyin index, system filter, search, links to `/motion/:id` & lessons verified |
| `/lab` (实验室) | `lab` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 small, 0 overflow) | Hub listing all 8 widgets, progress ring, filters, XP badges verified |
| `/lab/rhythm-tap` | `lab` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 small, 0 overflow) | WebAudio 5 meters + 12/8 Gugeli verified; `APP-03` fixed (`64c68f1`) & re-verified (`0.8x`/`1x`/`1.2x` ≥44px) |
| `/lab/hand-shape` | `lab` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | 6 hand shapes anatomy guide + mini-quiz verified |
| `/lab/direction-points` | `lab` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | 1点–8点 clockwise stage compass + click interaction verified |
| `/lab/circle-trace` | `lab` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | 平圆/立圆/8字圆 canvas tracing, scoring & `wuyun-progress-v1` XP sync verified |
| `/lab/breath-tichen` | `lab` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | Breathing & 提沉 visualizer + follow mode verified |
| `/lab/pose-puzzle` | `lab` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | Zero-Three.js kinematics pose matching verified |
| `/lab/style-quiz` | `lab` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | 8-style recognition challenge verified |
| `/lab/balance-lab` | `lab` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | Center-of-gravity & base-of-support lab verified |
| `/me` (我的) | `gamify` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | 7-tier poetic 段位 ladder, XP curve, 24 舞谱卡 + detail Sheet, SVG stats charts, practice history links to `/coach/report/:id` verified |
| `/me/achievements` (成就墙) | `gamify` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | 36 achievements across 6 categories, filters & unlock states verified |
| `/me/settings` (设置) | `gamify` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | Theme toggle, daily goal persistence, JSON download export, 2-step reset modal, JSON import, Coach AI settings section verified |
| Link check → `/motion/:motionId` | `learnui` / `avatar3d` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** | Verified navigation from glossary (`3D` button -> `/motion/fk-chx-gugeli`) & lesson panel |
| Link check → `/coach` & `/coach/session/:motionId` | `learnui` / `gamify` / `coach` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** | Verified navigation from lesson CTA (`/coach/session/wu-shoulder?mode=follow`), Home `/`, nav bar |
| Fallback `*` (404) | `architect` | **PASS** | **PASS** | **PASS** | **PASS** | **PASS** (0) | **PASS** (0 overflow) | Graceful 404 screen & return CTA verified across all 4 combos |

---

## 4. Lesson Block Renderer Coverage (`@learnui`)

All 13 `Block` types defined in `docs/SPEC.md`:

| Block Type | Verified | Notes |
|---|---|---|
| `text` (Markdown + GFM) | **PASS** | Headings, lists, bold, prose rendered via `LessonMarkdown` |
| `keypoints` | **PASS** | Verified on `fd-safe-warmup` |
| `tip` | **PASS** | Verified via `CalloutBlock` |
| `warning` | **PASS** | Adult safety emphasis verified |
| `image` | **PASS** | Code-verified responsive `<figure>` with lazy load + graceful error fallback (`ImageBlock.tsx`) |
| `figure` (`<PoseFigure>`) | **PASS** | Pure SVG rendered without Three.js |
| `model3d` (`<MotionPlayer>`) | **PASS** | Lazy 3D + link to `/motion/:id` + desktop sticky sync verified |
| `video` (missing `src` fallback) | **PASS** | 3D fallback + `示范视频待录制 · 已启用3D示范` badge verified |
| `steps` | **PASS** | 口令 badges + optional pose/motion preview verified |
| `common-errors` | **PASS** | Paired 常见错误 / 纠正要领 verified |
| `music` | **PASS** | Simple & compound meters (incl. `12/8` on `fk-cx-02`) + beat preview verified |
| `quiz` | **PASS** | Instant explanations, score summary (`本次得分`), `recordQuiz` + `awardXP` persistence verified |
| `interactive` (`<InteractiveWidget>`) | **PASS** | Inline rendering verified inside `fd-safe-warmup` |
| `compare` | **PASS** | Side-by-side comparison cards verified on `fk-cx-02` & `fd-dance-taxonomy` |

---

## 5. End-to-End Integration Flow

| Step | Action | Expected Outcome | Status |
|---|---|---|---|
| 1 | Fresh session (`localStorage` cleared) → open `/learn` | Catalog renders real courses with 0% progress | **PASS** |
| 2 | Open a course → open a lesson with quiz & `PracticeSpec` | Lesson renders all blocks; sticky 3D panel works on desktop (`top: 96 -> 24`) | **PASS** |
| 3 | Complete inline `quiz` (`课时随堂自测` on `fd-safe-warmup`) | Instant explanations & score summary (`本次得分`) appear; `quizScores` + XP saved & persist across reload | **PASS** |
| 4 | Click "完成本课" (`markLessonComplete`) | Lesson marked complete, XP incremented (`+80 XP`), progress updates | **PASS** |
| 5 | Click "开始AI陪练" CTA | Navigates to `/coach/session/wu-shoulder?mode=follow` | **PASS** |
| 6 | Run AI 陪练 in Demo Mode & finish session | Generates S-grade report at `/coach/report/:sessionId`, saves `PracticeResult` | **PASS** |
| 7 | Navigate to `/` (今日) | Streak (`1天`), daily goal ring (`16/15`), Lv.2 `舒筋展骨` (`260 XP`), achievement toast banner reflect updates | **PASS** |
| 8 | Navigate to `/me` & `/me/achievements` | Lv.2 rank highlighted, 3/36 achievements, 2/24 舞谱卡, practice history links to `/coach/report/:sessionId` | **PASS** |
| 9 | Reload browser (`page.reload()`) | All XP, streak, completed lessons, quiz scores, practice sessions, cards, theme & achievements persist via `localStorage` | **PASS** |
| 10 | Test `/me/settings` JSON export/import, 2-step reset & theme switch | Theme persists across reload; `wuyun-backup-2026-12-18.json` downloads, reset restores 15min, paste import restores 45min | **PASS** |

---

## 6. Issues Log

| ID | Owner | Severity | File | Summary | Status |
|---|---|---|---|---|---|
| `APP-01` | `@architect` | **High** | `src/app/theme.ts` | Clicking `toggleTheme()` failed in dev (`StrictMode`) because `applyTheme(next)` ran inside `setThemeState` updater. | **Fixed (`9c6487f`) & Verified** |
| `APP-02` | `@architect` | Minor | `src/app/Layout.tsx`, `Sheet.tsx`, `Tabs.tsx` | Mobile top bar brand `<Link to="/">` measured `139x32px` (< 44px touch target). | **Fixed (`9c6487f`) & Verified** (now 44px) |
| `APP-03` | `@lab` | Minor | `src/features/lab/widgets/RhythmTapWidget.tsx:531-540` | Speed preset buttons (`0.8x`, `1x`, `1.2x`) rendered at `25–36 × 21px` on mobile (< 44px touch target). | **Fixed (`64c68f1`) & Verified** (0 buttons <44px across all 8 widgets) |
| `APP-04` | `@learnui` | **Medium** | `src/features/learn/components/LessonMarkdown.tsx`, `utils/remarkCjkStrong.ts`, `components/InlineRichText.tsx` | CommonMark flanking delimiter rule failed for CJK bold-with-punctuation (`**“...”**`) across 141 lesson passages, plus raw `**` in `common-errors`/`steps`. | **Fixed (`b6d627e`) & Verified** (0 raw `**`, 0 leaked sentinels, 9/9 tests) |

---

## 7. Verification Screenshots

- `arch-shell-mobile-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/arch-shell-mobile-light.png` (390x844@3x, light)
- `arch-shell-mobile-dark.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/arch-shell-mobile-dark.png` (390x844@3x, dark)
- `arch-shell-desktop-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/arch-shell-desktop-light.png` (1440x900, light)
- `arch-shell-desktop-dark.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/arch-shell-desktop-dark.png` (1440x900, dark)
- `gamify-home-mobile-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/gamify-home-mobile-light.png` (390x844@3x, light)
- `gamify-home-desktop-dark.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/gamify-home-desktop-dark.png` (1440x900, dark)
- `gamify-me-mobile-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/gamify-me-mobile-light.png` (390x844@3x, light)
- `gamify-me-desktop-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/gamify-me-desktop-light.png` (1440x900, light)
- `gamify-ach-desktop-dark.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/gamify-ach-desktop-dark.png` (1440x900, dark)
- `gamify-set-mobile-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/gamify-set-mobile-light.png` (390x844@3x, light)
- `lab-hub-mobile-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/lab-hub-mobile-light.png` (390x844@3x, light)
- `lab-rhythm-mobile-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/lab-rhythm-mobile-light.png` (390x844@3x, light)
- `lab-circle-desktop-dark.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/lab-circle-desktop-dark.png` (1440x900, dark)
- `lab-pose-desktop-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/lab-pose-desktop-light.png` (1440x900, light)
- `lab-balance-desktop-dark.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/lab-balance-desktop-dark.png` (1440x900, dark)
- `learn-cat-mobile-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/learn-cat-mobile-light.png` (390x844@3x, light)
- `learn-course-desktop-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/learn-course-desktop-light.png` (1440x900, light)
- `learn-lesson-desktop-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/learn-lesson-desktop-light.png` (1440x900, light)
- `learn-lesson-mobile-light.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/learn-lesson-mobile-light.png` (390x844@3x, light)
- `learn-gloss-desktop-dark.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/learn-gloss-desktop-dark.png` (1440x900, dark)
- `e2e-coach-report-desktop.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/e2e-coach-report-desktop.png` (1440x900, light)
- `e2e-home-updated-desktop.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/e2e-home-updated-desktop.png` (1440x900, light)
- `e2e-me-updated-desktop.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/e2e-me-updated-desktop.png` (1440x900, light)
- `lab-rhythm-mobile-verified.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/lab-rhythm-mobile-verified.png` (390x844@3x, light — `APP-03` verified)
- `final-learn-catalog-desktop.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/final-learn-catalog-desktop.png` (1440x900, light — 17 courses / 148 lessons / 309 terms)
- `final-lesson-desktop.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/final-lesson-desktop.png` (1440x900, light — `cl-sy-01` repro before `APP-04` fix)
- `final-lesson-cl-sy-01-verified.png`: `/Users/paulrock/.gemini/antigravity/brain/79fc4a43-0f44-4930-bea6-1dd72dacc1e9/final-lesson-cl-sy-01-verified.png` (1440x900, light — `cl-sy-01` after `APP-04` fix, crisp CJK bold)
