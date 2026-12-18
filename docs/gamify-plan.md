# 舞韵 · Gamification & Progress Design Plan (`gamify`)

> Owned paths: `src/core/progress/**`, `src/features/gamify/**` (routes `/`, `/me`, `/me/achievements`, `/me/settings`).
> All types will strictly conform to `src/core/types/**` once `@architect` posts `[schema]`.

---

## 1. Progress Store Architecture (`src/core/progress/**`)

Persisted locally in `localStorage` under key `wuyun-progress-v1` via `zustand` + `persist` middleware (schema `version: 1`).

### File Layout
- `src/core/progress/ranks.ts` — 7-tier poetic 段位 ladder, XP thresholds, mottos, ink-seal styles, and helper functions (`getRankForXP`, `getNextRank`, `getRankProgress`).
- `src/core/progress/achievements.ts` — 36 curated achievements across 6 categories, metadata, progress evaluators, and unlock checker.
- `src/core/progress/cards.ts` — 24 collectible 舞谱卡 tied to SPEC required motion IDs and curriculum lessons.
- `src/core/progress/challenges.ts` — Deterministic daily (`YYYY-MM-DD`) and weekly (`YYYY-Www`) challenge generators and progress evaluators.
- `src/core/progress/store.ts` — `useProgress` zustand persist store implementing SPEC actions (`markLessonComplete`, `recordQuiz`, `recordPractice`, `awardXP`, `unlock`) plus lab tracking, challenge claiming, daily goal/path preferences, and JSON export/import/reset.
- `src/core/progress/index.ts` — Clean barrel exporting `useProgress`, all selectors, types, catalogs, and helper functions.
- `src/core/progress/progress.test.ts` — Vitest unit tests covering XP/段位 progression, streaks, ghost PB tracking, achievements auto-unlock, cards unlock, challenges, and export/import/reset.

### State Shape (aligned with `SPEC.md` §8)
```ts
export interface DailyActivity {
  date: string; // local YYYY-MM-DD
  minutes: number;
  lessonsCompleted: number;
  quizzesTaken: number;
  practiceCount: number;
  labsCompleted: number;
  xpEarned: number;
}

export interface MotionPersonalBest {
  motionId: string;
  bestScore: number;
  bestStars: 0 | 1 | 2 | 3;
  bestGrade: 'S' | 'A' | 'B' | 'C';
  bestCombo: number;
  sessionId: string;
  achievedAt: number;
  attempts: number;
}

export interface ProgressNotification {
  id: string;
  kind: 'achievement' | 'card' | 'rank' | 'challenge';
  refId: string;
  title: string;
  subtitle?: string;
  xp?: number;
  at: number;
}

export interface ProgressState {
  // Core SPEC fields (exact field types verified against src/core/types/progress.ts after [schema])
  xp: number;
  level: number; // 1..7 corresponding to 段位
  streak: number; // current consecutive active days
  longestStreak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  dailyGoalMin: number; // default 15
  completedLessons: string[]; // lesson IDs
  lessonCompletedAt: Record<string, number>;
  quizScores: Record<string, number>; // lessonId -> best score (0-100)
  quizAttempts: Record<string, number>;
  practiceSessions: PracticeResult[]; // newest first, up to 200
  bestMotionScores: Record<string, MotionPersonalBest>;
  achievements: string[]; // unlocked achievement IDs
  achievementUnlockedAt: Record<string, number>;
  unlockedCards: string[]; // unlocked 舞谱卡 IDs
  cardUnlockedAt: Record<string, number>;
  labStats: Record<string, { bestScore: number; completions: number; lastAt: number }>;
  dailyActivity: Record<string, DailyActivity>;
  activePathId: string | null;
  lastVisitedLesson: { courseId: string; lessonId: string; visitedAt: number } | null;
  claimedDailyChallenges: Record<string, number>; // YYYY-MM-DD -> timestamp
  claimedWeeklyChallenges: Record<string, number>; // YYYY-Www -> timestamp
  ghostWins: number; // times user beat own previous PB
  xpLog: Array<{ id: string; amount: number; reason: string; at: number }>;
  notifications: ProgressNotification[];
}
```

### Public Actions & Helpers
- **SPEC core actions**:
  - `markLessonComplete(lessonId: string, durationMin?: number): void`
  - `recordQuiz(lessonId: string, score: number): void`
  - `recordPractice(result: PracticeResult): void`
  - `awardXP(amount: number, reason: string): void`
  - `unlock(id: string): void` (supports both achievement IDs and 舞谱卡 IDs)
- **Extended actions**:
  - `recordLab(widgetId: WidgetId, score?: number, durationMin?: number): void`
  - `recordLessonVisit(courseId: string, lessonId: string): void`
  - `setDailyGoalMin(minutes: number): void`
  - `setActivePath(pathId: string | null): void`
  - `claimChallenge(period: 'daily' | 'weekly'): boolean`
  - `dismissNotification(id: string): void`
  - `clearNotifications(): void`
  - `exportProgressJson(): string`
  - `importProgressJson(raw: string): { ok: boolean; error?: string }`
  - `resetProgress(): void`
- **Cross-feature selectors**:
  - `getPracticeSessionById(sessionId: string): PracticeResult | undefined`
  - `getMotionBest(motionId: string): MotionPersonalBest | undefined`
  - `getTodayActivity(): DailyActivity`
  - `getDailyChallengeStatus(state, dateStr?)`
  - `getWeeklyChallengeStatus(state, dateStr?)`

### XP Economy
| Action | XP Reward | Notes |
|---|---|---|
| 完成课时（首次） | +50 XP | 记录课程时长（默认 10 分钟） |
| 随堂测验通过（≥60分，首次） | +20 XP | 100 分额外奖励 +15 XP；重刷提升分数补差或 +5 XP |
| 互动实验室完成 | +25 XP | 高分（≥85）额外 +10 XP；同日同实验重玩 +5 XP |
| AI 陪练完成 | S:+60 / A:+45 / B:+30 / C:+20 | 首次练习该动作 +25 XP；打破个人纪录（残影胜出）+15 XP；最高连击≥10 额外 +10 XP |
| 每日赏格领取 | +40 ~ +60 XP | 每日一次 |
| 本周雅集领取 | +150 ~ +180 XP | 每周一次 |
| 解锁成就 | +25 ~ +300 XP | 依稀有度发放 |

---

## 2. Poetic 段位 Ladder (七重境界)

| Level | 段位称号 | 所需累计 XP | 印章色 | 境界题词 |
|---:|---|---:|---|---|
| 1 | **初入舞门** | 0 | 墨青 `#4A5568` | 立身端正，始知形韵之门 |
| 2 | **舒筋展骨** | 200 | 黛青 `#2C5E6B` | 松肩沉气，渐通四肢百骸 |
| 3 | **气韵初生** | 600 | 翠微 `#2D6A4F` | 一呼一吸，提沉自有章法 |
| 4 | **身韵兼备** | 1,400 | 琥珀 `#B4690E` | 形神相合，手眼身法步贯通 |
| 5 | **舞林雅士** | 2,800 | 绛紫 `#722F37` | 古典民间，各展风骨与韵致 |
| 6 | **丹青入舞** | 5,000 | 朱砂 `#C8102E` | 举手投足，如水墨挥洒画卷 |
| 7 | **大成宗师** | 8,500 | 泥金 `#C59B27` | 形意无界，心手合一自成气象 |

---

## 3. Achievements Catalog (36 项成就 · 6 大门类)

Rarity tiers: `bronze` (素铜) / `silver` (霜银) / `gold` (鎏金) / `jade` (翠玉).

### A. 学海拾贝 · 课程学习 (7)
1. `learn-first-lesson` · **初启舞卷** (`bronze`, +30 XP): 完成第 1 节课程学习
2. `learn-5-lessons` · **勤学不辍** (`bronze`, +50 XP): 累计完成 5 节课程
3. `learn-15-lessons` · **渐入佳境** (`silver`, +80 XP): 累计完成 15 节课程
4. `learn-30-lessons` · **博观约取** (`gold`, +120 XP): 累计完成 30 节课程
5. `learn-first-course` · **一卷功成** (`silver`, +100 XP): 完整修完任意 1 门课程
6. `learn-classical-5` · **古典雅韵** (`silver`, +80 XP): 完成 5 节古典舞体系课时（基训/身韵/汉唐/敦煌）
7. `learn-folk-3` · **民族百花** (`gold`, +90 XP): 完成 3 门不同民间舞课程的课时

### B. 明辨笃行 · 随堂测验 (5)
8. `quiz-first-pass` · **初试锋芒** (`bronze`, +25 XP): 首次在随堂测验中及格（≥60分）
9. `quiz-first-perfect` · **满分答卷** (`silver`, +45 XP): 首次获得随堂测验 100 分
10. `quiz-5-perfect` · **了然于胸** (`gold`, +90 XP): 累计获得 5 次随堂测验满分
11. `quiz-10-taken` · **温故知新** (`silver`, +60 XP): 累计完成 10 课时的随堂测验
12. `quiz-scholar` · **舞论通达** (`gold`, +100 XP): 完成至少 5 课测验且平均最佳分 ≥ 90

### C. 格物致知 · 互动实验室 (6)
13. `lab-first-try` · **初探工坊** (`bronze`, +25 XP): 首次完成任意互动实验室训练
14. `lab-rhythm-master` · **节拍在心** (`silver`, +50 XP): 在「节奏感训练」中取得 ≥ 85 分
15. `lab-circle-master` · **运圆如墨** (`silver`, +50 XP): 在「圆的轨迹」中取得 ≥ 85 分
16. `lab-hand-master` · **纤指兰花** (`bronze`, +40 XP): 完成「手型实验室」挑战
17. `lab-direction-master` · **八方了然** (`bronze`, +40 XP): 完成「八个方位点」挑战
18. `lab-all-8` · **工坊全才** (`gold`, +120 XP): 全部 8 个互动实验室均至少完成 1 次

### D. AI 陪练 · 动作精进 (9)
19. `coach-first-session` · **初登练功房** (`bronze`, +35 XP): 完成第 1 次 AI 陪练
20. `coach-first-s` · **惊鸿一瞥** (`silver`, +60 XP): 首次在 AI 陪练中获得 S 级评价
21. `coach-5-s` · **炉火纯青** (`gold`, +110 XP): 累计获得 5 次 AI 陪练 S 级评价
22. `coach-all-modes` · **四法兼修** (`silver`, +80 XP): 体验全部 4 种陪练模式（跟练/定点/节奏/诊断）
23. `coach-combo-10` · **行云流水** (`silver`, +50 XP): 单次陪练最高连击达到 10 次
24. `coach-combo-25` · **一气呵成** (`gold`, +90 XP): 单次陪练最高连击达到 25 次
25. `coach-10-motions` · **招式博采** (`silver`, +90 XP): 累计练习过 10 个不同的中国舞动作
26. `coach-ghost-win` · **超越昨我** (`silver`, +65 XP): 在「往日残影」竞速中刷新个人历史最高分
27. `coach-30-sessions` · **闻鸡起舞** (`jade`, +150 XP): 累计完成 30 次 AI 陪练

### E. 持之以恒 · 打卡与时长 (5)
28. `streak-3` · **三日有恒** (`bronze`, +40 XP): 连续习舞 3 天
29. `streak-7` · **七日生韵** (`silver`, +80 XP): 连续习舞 7 天
30. `streak-14` · **半月不懈** (`gold`, +140 XP): 连续习舞 14 天
31. `streak-30` · **月满功深** (`jade`, +250 XP): 连续习舞 30 天
32. `goal-7-days` · **功课圆满** (`gold`, +100 XP): 累计 7 天达成每日学习目标时长

### F. 雅藏风华 · 收藏与段位 (4)
33. `cards-5` · **初集舞谱** (`bronze`, +45 XP): 收藏 5 张「舞谱卡」
34. `cards-15` · **卷帙琳琅** (`gold`, +100 XP): 收藏 15 张「舞谱卡」
35. `rank-lv4` · **身韵初成** (`silver`, +80 XP): 段位晋升至「身韵兼备」(Lv.4)
36. `rank-lv7` · **一代宗师** (`jade`, +300 XP): 段位晋升至「大成宗师」(Lv.7)

---

## 4. 舞谱卡 Collection (24 张典藏动作卡)

Each card binds to a SPEC required `motionId`, renders a zero-Three.js `<PoseFigure />` silhouette, includes a 2-line poetic 口诀, and unlocks automatically when the learner completes a lesson referencing that `motionId` OR achieves ≥70 score in AI 陪练 on that `motionId`.

| # | Card ID | 舞谱名 | 归属体系 | 稀有度 | Motion ID | 舞诀题诗 |
|---:|---|---|---|---|---|---|
| 1 | `card-pos-zhengbu` | 正步立身 | 古典基训 | 墨韵 | `pos-zhengbu` | 双足并立中正稳，百会领起一线牵 |
| 2 | `card-pos-dingzi` | 丁字步 | 古典基训 | 墨韵 | `pos-dingzi` | 前脚外开后跟抵，含蓄收放见根基 |
| 3 | `card-arm-shanbang` | 山膀 | 古典基训 | 墨韵 | `arm-shanbang` | 沉肩坠肘圆如抱，气贯指尖势自开 |
| 4 | `card-arm-shunfengqi` | 顺风旗 | 古典基训 | 朱印 | `arm-shunfengqi` | 一臂托天一臂展，眼随掌势望长风 |
| 5 | `card-sy-tichen` | 提沉 | 古典身韵 | 墨韵 | `sy-tichen` | 吸气上提如拔竹，呼气下沉意归田 |
| 6 | `card-sy-chongkao` | 冲靠 | 古典身韵 | 朱印 | `sy-chongkao` | 拧倾前冲含蓄力，斜身微靠韵悠长 |
| 7 | `card-sy-hantian` | 含腆 | 古典身韵 | 朱印 | `sy-hantian` | 含胸收拢蓄内劲，腆胸舒展纳清风 |
| 8 | `card-sy-yunshou` | 云手 | 古典身韵 | 朱印 | `sy-yunshou` | 双臂平圆划雾过，身随腕转似行云 |
| 9 | `card-sy-panwan` | 盘腕 | 古典身韵 | 朱印 | `sy-panwan` | 绕指轻翻花自绽，腕中藏圆韵无穷 |
| 10 | `card-sy-fenghuolun` | 风火轮 | 古典身韵 | 泥金 | `sy-fenghuolun` | 立圆抡臂势如虹，腰肋带动气贯通 |
| 11 | `card-jx-goubeng` | 勾绷脚 | 古典基训 | 墨韵 | `jx-goubeng` | 脚背延展如弯月，回勾有力筋骨明 |
| 12 | `card-jx-dun` | 蹲 | 古典基训 | 墨韵 | `jx-dun` | 膝对脚尖慢沉降，起落匀柔弹力生 |
| 13 | `card-jx-tanhai` | 探海 | 古典基训 | 泥金 | `jx-tanhai` | 俯身亮掌后腿展，如燕掠海定乾坤 |
| 14 | `card-jx-pingzhuan` | 平转 | 古典基训 | 泥金 | `jx-pingzhuan` | 留头甩头轴如柱，足尖轻点若游龙 |
| 15 | `card-fk-db-raohua` | 东北秧歌·绕花 | 民族民间 | 朱印 | `fk-db-raohua` | 稳中带浪手绢飞，艮劲泼辣韵味浓 |
| 16 | `card-fk-jz-niu` | 胶州秧歌·扭 | 民族民间 | 朱印 | `fk-jz-niu` | 辗转拧推三道弯，韧中见脆风采扬 |
| 17 | `card-fk-hd-wai` | 云南花灯·崴 | 民族民间 | 墨韵 | `fk-hd-wai` | 轻崴小颠似水波，彩扇摇春意轻盈 |
| 18 | `card-fk-zang-xianzi` | 藏族·弦子 | 民族民间 | 朱印 | `fk-zang-xianzi` | 屈伸绵长一步一撩，长袖翩跹颂高原 |
| 19 | `card-fk-meng-yingjian` | 蒙古族·硬肩 | 民族民间 | 朱印 | `fk-meng-yingjian` | 胸膛豪迈肩头颤，策马草原意气昂 |
| 20 | `card-fk-wei-yijing` | 维吾尔族·移颈 | 民族民间 | 朱印 | `fk-wei-yijing` | 昂首微颤眼神亮，移颈灵动乐声扬 |
| 21 | `card-fk-chx-huxi` | 朝鲜族·呼吸 | 民族民间 | 泥金 | `fk-chx-huxi` | 鹤步轻移鹤息缓，动静之间韵深沉 |
| 22 | `card-fk-dai-sandaowan` | 傣族·三道弯 | 民族民间 | 泥金 | `fk-dai-sandaowan` | 曲颈收腰立姿柔，孔雀轻栖碧水边 |
| 23 | `card-wu-shoulder` | 活肩松颈 | 科学基础 | 墨韵 | `wu-shoulder` | 绕肩舒颈除僵滞，柔润关节启新章 |
| 24 | `card-wu-hip` | 髋部唤醒 | 科学基础 | 墨韵 | `wu-hip` | 温和画圆润髋臼，稳健护膝步步安 |

---

## 5. Daily & Weekly Challenges Spec

### Daily Challenges (`YYYY-MM-DD` deterministic rotation, 7 templates)
1. **修习一课**: 完成任意 1 节课程学习 (`target: 1`, `+40 XP`)
2. **镜前精进**: 完成 1 次 AI 陪练且得分 ≥ 75 (`target: 1`, `+50 XP`)
3. **日课达标**: 今日累计学习/练习时长达到每日目标 (`target: dailyGoalMin`, `+45 XP`)
4. **温故自测**: 在任意随堂测验中取得 ≥ 80 分 (`target: 1`, `+40 XP`)
5. **形神打磨**: 完成 1 次身韵或基础手位/脚位动作 AI 陪练 (`target: 1`, `+50 XP`)
6. **工坊研习**: 在互动实验室完成 1 项训练 (`target: 1`, `+40 XP`)
7. **双倍功课**: 今日完成 2 次 AI 陪练（任意模式） (`target: 2`, `+60 XP`)

### Weekly Challenges (`YYYY-Www` deterministic rotation, 4 templates)
1. **四日清修**: 本周累计打卡满 4 天 (`target: 4`, `+150 XP`)
2. **学练并举**: 本周累计完成 6 项学习或陪练任务（课程 + 陪练） (`target: 6`, `+180 XP`)
3. **精益求精**: 本周在 AI 陪练中获得 2 次 A 级或以上评价 (`target: 2`, `+160 XP`)
4. **积跬致远**: 本周累计学习与练习时长满 60 分钟 (`target: 60`, `+180 XP`)

---

## 6. UI Routes & Components (`src/features/gamify/**`)

### `/` — 今日 (`HomePage.tsx`)
1. **宣纸水墨 Header**: Time-of-day poetic greeting, current 段位 ink seal, XP progress pill, consecutive streak badge, link to `/me`.
2. **今日功课环 (Daily Goal Card)**: SVG ink-wash progress ring (`todayMinutes / dailyGoalMin`), quick pills for today's lessons/practices/XP, one-tap link to adjust goal in `/me/settings`.
3. **继续学习 (Continue Learning Card)**: Resumes last visited incomplete lesson or next lesson in active learning path with progress bar and direct CTA.
4. **今日习舞计划 (Daily Plan)**: Dynamically assembled from `learningPaths` + `completedLessons` (with learning path switcher dropdown/pills):
   - 热身推荐 (Warmup motion -> `/coach/session/wu-shoulder?mode=follow` or `/motion/wu-shoulder`)
   - 主修课时 (Next 1–2 lessons in active path -> `/learn/:courseId/:lessonId`)
   - 巩固实验/陪练 (Contextual lab widget or lesson `practice` motion)
5. **今日赏格 & 本周雅集 (Daily & Weekly Challenges)**: Side-by-side on desktop / stacked on mobile; progress meter, quick action link, and 「领取赏格」 seal stamp interaction upon completion.
6. **推荐 AI 陪练 (Recommended Coach Card)**: Contextual motion recommendation with zero-Three.js `<PoseFigure />`, personal best stars/grade if available, and quick mode pills (`跟练` / `定点` / `节奏`).
7. **往日残影 · 自我竞速 (Local Ghost Race Widget)**:
   - Motion picker (prioritizes practiced motions, falls back to core motions).
   - Visual 0–100 ink race track comparing Personal Best Ghost (`历史最佳残影`) vs Latest Score (`最近表现`) + delta indicator (`超越残影 +N 分` or `距纪录还差 N 分`).
   - Ghost breakdown (PB score, grade, stars, max combo, achieved date) + 「发起残影挑战」 CTA launching `/coach/session/:motionId?mode=follow`.

### `/me` — 我的 (`MePage.tsx`)
1. **舞者档案与段位进度**: Ink-seal avatar badge, poetic 段位 title & motto, XP progress bar to next tier, 4 key lifetime stats.
2. **七重段位阶梯 (Poetic 段位 Ladder)**: Scrollable/responsive 7-tier progression timeline showing unlocked, active, and upcoming tiers.
3. **练功统计图表 (Stats & Heatmap)**: Pure SVG lightweight charts:
   - 7-day minutes bar chart with daily goal dashed line
   - Recent AI 陪练 score trend line chart
   - 28-day ink-density activity calendar heatmap
   - DanceSystem course completion progress bars
4. **舞谱雅藏 (舞谱卡 Collection)**: Filterable grid (`全部` / `已收藏` / `未解锁`) of 24 cards with `<PoseFigure />`, poetic verse, rarity stamp, and inspection sheet linking to `/motion/:id` & `/coach/session/:id`.
5. **近期陪练记录 (Practice History)**: Clickable history rows displaying motion name, mode badge, score, stars, grade seal, date -> navigates directly to `/coach/report/:sessionId`.
6. Quick navigation cards to `/me/achievements` and `/me/settings`.

### `/me/achievements` — 成就墙 (`AchievementsPage.tsx`)
- Overall progress header (unlocked / 36, achievement XP total, rarity counters).
- Category filter tabs + unlocked/locked toggle.
- Achievement cards with ink-seal icon, rarity badge, live progress bar, unlock date, XP reward.

### `/me/settings` — 设置 (`SettingsPage.tsx`)
- **外观主题**: Light (素宣) / Dark (墨夜) switcher synced with app shell's persisted theme.
- **每日学习目标**: Preset pills (10 / 15 / 20 / 30 / 45 / 60 分钟) + active learning path selection.
- **AI 陪练与智能点评设置**: Dedicated section embedding `@coach`'s `<CoachSettingsSection />` (or clean fallback link/controls synchronized with coach localStorage keys).
- **本地数据备份与隐私**: Privacy assurance, JSON export download + copy, JSON import (file picker or paste with validation), and two-step Reset Progress confirmation.

---

## 7. Performance & Verification Checklist
- Zero static imports of `three` or `@mediapipe/tasks-vision` in `src/core/progress/**` or `src/features/gamify/**`.
- Use lightweight SVG `<PoseFigure />` and hand-crafted SVG charts/rings only.
- Mobile (`390x844@3x`) and Desktop (`1440x900`) responsive layouts in both Light and Dark themes, comfortable touch targets (≥44px), zero horizontal overflow.
- Dev server strictly on port `5184`; build verified via `npx vite build --outDir .builds/gamify`.
