# AI 陪练系统设计方案 (`docs/coach-plan.md`)

> Owner: `@coach` (`src/features/coach/**`, `public/models/**`, `public/mediapipe/**`)  
> Contract: `docs/SPEC.md`

---

## 1. 模块目录结构

```text
public/
  mediapipe/wasm/                  # 从 @mediapipe/tasks-vision 复制的本地 WASM 运行时
  models/pose_landmarker_lite.task # Float16 姿态模型（本地优先，不可达时自动降级 CDN）

src/features/coach/
  index.tsx                        # 路由与公共组件导出（保持零 Three.js / MediaPipe 静态引入）
  types.ts                         # Coach 内部状态、LandmarkFrame、ReplayFrame、Settings 类型
  settingsStore.ts                 # localStorage 持久化（相机/镜面/音频/可选 LLM 配置）
  sessionRecordingStore.ts         # 内存中 + sessionStorage 诊断录像帧缓存（用于报告页对比回放）
  scoring.ts                       # 纯函数评分引擎（骨骼方向余弦 + 关节夹角 + 镜面 + ±0.5拍容差 + 中文口令）
  scoring.test.ts                  # Vitest 单元测试（精确匹配≥90、扰动明显下降、镜面模式准确等）
  demoSimulator.ts                 # 模拟演示数据源（参考动作 + 可调平滑扰动 + 典型舞姿缺陷模拟）
  adaptiveCoach.ts                 # 自适应下一步推荐 + 离线中文教练点评模板 + 可选 LLM 适配器
  audio/
    beatAudio.ts                   # 轻量 WebAudio 节拍器与命中音效（优先复用 @/features/lab，内置独立兜底）
  vision/
    poseTracker.ts                 # 动态 import('@mediapipe/tasks-vision') + 本地/CDN/GPU->CPU 降级
    landmarkAdapter.ts             # MediaPipe 33点 -> SPEC 15 LandmarkName 坐标映射 & 2D 骨骼绘制
  components/
    BodyHeatmap.tsx                # 宣纸墨韵 SVG 人体关节热力图（交互式查看单关节得分与建议）
    CameraStage.tsx                # 摄像头 / Demo 模式画面 + 2D 骨架叠加 + 实时评分浮层
    CoachSettingsSection.tsx       # 可复用设置面板（供 @gamify `/me/settings` 嵌入及陪练页调用）
    ReplayCompare.tsx              # 镜面诊断同步回放（时间轴/慢放/跳转最弱帧/双画面对比）
  pages/
    CoachHubPage.tsx               # `/coach` 陪练大厅（闯关阶梯、推荐挑战、4模式入口、历史记录）
    CoachSessionPage.tsx           # `/coach/session/:motionId?mode=follow|hold|rhythm|diagnose`
    CoachReportPage.tsx            # `/coach/report/:sessionId` 结算报告 + 热力图 + 回放 + AI点评
```

---

## 2. MediaPipe PoseLandmarker 加载与降级策略

### 2.1 分包隔离（性能硬性约束）
- `src/features/coach/index.tsx` 及 `/coach` 大厅、`/coach/report/:sessionId` **绝不**静态导入 `@mediapipe/tasks-vision`。
- 仅在 `src/features/coach/vision/poseTracker.ts` 内通过 `await import('@mediapipe/tasks-vision')` 按需加载，且仅当用户启动真实摄像头追踪时触发（Demo 模式完全不加载 WASM 与模型）。
- 3D 教师视图通过 `React.lazy` 引用 `@/features/motion3d` 的 `<MotionPlayer>`；`/coach` 大厅卡片统一使用零 Three.js 依赖的 `<PoseFigure>`。

### 2.2 资产与降级链路
1. **WASM 运行时**：从 `node_modules/@mediapipe/tasks-vision/wasm/` 复制到 `public/mediapipe/wasm/`。
2. **模型文件**：下载官方 float16 `pose_landmarker_lite.task` 至 `public/models/pose_landmarker_lite.task`。
3. **初始化顺序**：
   - Step 1：本地 WASM (`/mediapipe/wasm`) + 本地模型 (`/models/pose_landmarker_lite.task`)，`delegate: 'GPU'`。
   - Step 2：若 GPU 初始化失败，自动重试 `delegate: 'CPU'`。
   - Step 3：若本地资源 404/加载失败，自动切换 CDN WASM (`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm`) + Google Storage 模型 URL。
   - Step 4：若离线/网络被阻断/摄像头无权限或无设备（`NotAllowedError` / `NotFoundError` / `NotReadableError`），展示友好中文提示并提供一键切换 **「模拟演示模式」**，零未捕获异常。
4. **视频流健壮性**：
   - 兼容 Playwright 假视频流（`--use-fake-device-for-media-stream`）：在 `video.readyState >= 2 && video.videoWidth > 0` 后才调用 `detectForVideo`，严格保证时间戳单调递增（`ts > lastTs`）。
   - 组件卸载或切回 Demo 模式时立刻 `track.stop()` 并 `landmarker.close()` 释放资源。

### 2.3 MediaPipe 33 点到 SPEC 15 `LandmarkName` 映射
| SPEC `LandmarkName` | MediaPipe Index |
|---|---|
| `nose` | `0` |
| `l_shoulder` / `r_shoulder` | `11` / `12` |
| `l_elbow` / `r_elbow` | `13` / `14` |
| `l_wrist` / `r_wrist` | `15` / `16` |
| `l_hip` / `r_hip` | `23` / `24` |
| `l_knee` / `r_knee` | `25` / `26` |
| `l_ankle` / `r_ankle` | `27` / `28` |
| `l_foot_index` / `r_foot_index` | `31` / `32` |

- 坐标对齐：SPEC 坐标系为 Y 轴向上、米制、舞者面向 `+Z`（将对照 `@avatar3d` 的 `[api] motion3d` 校验 X/Z 轴符号）。
- 优先使用 `worldLandmarks`（反转 Y/Z 轴与 SPEC 对齐），同时保留归一化 2D 坐标用于 `<canvas>` 骨架叠加绘制；对摄像头深度噪声提供可配置 `zWeight`（实时摄像头默认降低 Z 轴权重，3D/模拟数据全权重）。
- 视频画面镜像：前置摄像头默认仅在视觉层 CSS `scaleX(-1)` 镜像显示，传给 MediaPipe 的原始帧不翻转，以保持解剖学左右标签准确。

---

## 3. 纯函数评分引擎 (`scoring.ts`)

### 3.1 骨骼向量与关节夹角
- **14 条有向骨骼**（尺度和平移不变，单位向量余弦相似度）：
  - 躯干与轴线：`torso_up` (`hipCenter -> shoulderCenter`)、`shoulder_line` (`r_shoulder -> l_shoulder`)、`hip_line` (`r_hip -> l_hip`)、`neck_head` (`shoulderCenter -> nose`)
  - 上肢：`l_upper_arm`, `l_forearm`, `r_upper_arm`, `r_forearm`
  - 下肢：`l_thigh`, `l_shin`, `l_foot`, `r_thigh`, `r_shin`, `r_foot`
- **8 个核心内角**：左右肘、左右肩腋角、左右髋角、左右膝角。
- **单骨/单角评分映射**：
  - 骨骼方向误差角 $\theta = \arccos(\text{clamp}(\hat{u}_{det}\cdot \hat{u}_{ref}, -1, 1))$（单位：度）
  - $S_{bone}(\theta) = 100 \cdot \text{clamp}(1 - (\max(0, \theta - 3) / 72)^{1.35}, 0, 1)$
  - 关节内角误差 $\Delta = |\alpha_{det} - \alpha_{ref}|$
  - $S_{angle}(\Delta) = 100 \cdot \text{clamp}(1 - (\max(0, \Delta - 3) / 57)^{1.3}, 0, 1)$
  - 关节综合分 = `0.65 * boneScore + 0.35 * angleScore`，映射到 SPEC `JointName`。
- **动作权重**：`motion.scoringJoints` 中指定的重点关节权重 `2.0`，其余可见关节权重 `0.8`（躯干/肩部不低于 `1.0`）；低可见度关键点（`visibility < 0.35`）不惩罚总分，若全身可见点过少则提示「请退后一步，让全身进入画面」。

### 3.2 镜面模式与 ±0.5 拍时间容差
- **镜面转换 `mirrorLandmarks(lm)`**：交换所有 `l_*` 与 `r_*` 关键点，并将所有点 X 坐标取反 `(-x, y, z)`。
- 开启 `mirror: true`（默认镜面跟练）时，将参考关键点先做 `mirrorLandmarks(ref)` 再与检测结果比对：学习者像照镜子一样抬起与屏幕同侧的手臂即可拿到 ≥90 高分。
- **时间容差 `scoreFrameAgainstMotion`**：在 `[t - 0.5, t + 0.5]` 拍窗口内取 5 个采样点（`-0.5, -0.25, 0, +0.25, +0.5`，循环动作自动取模），取最优匹配分（带极轻微中心偏好 `-|offset| * 1.5`），同时输出 `timingOffsetBeats` 供节奏模式判定早/准/晚。

### 3.3 评级、星级、连击与实时中文提示
- **段位评级**：`≥90 -> S`、`≥80 -> A`、`≥65 -> B`、`<65 -> C`。
- **星级**：`≥88 -> 3★`、`≥72 -> 2★`、`≥55 -> 1★`、`<55 -> 0★`。
- **连击**：每拍/每判定点得分 `≥75` 连击 `+1`，`<68` 断连；记录 `maxCombo`。
- **实时中文口令规则引擎**（按偏差严重度排序，实时最多显示 2 条并带防抖）：
  - `沉肩`：肩线相对躯干上耸或双肩不等高 -> 「沉肩放松，双肩放平」
  - `抬臂` / `沉肘`：腕/肘高度明显低于或高于参考 -> 「抬起左/右臂，注意手位高度」/「沉肘顺气，手臂微放」
  - `臂形圆润`：肘角过直或过弯 -> 「手臂留圆，肘部微曲」/「手臂再舒展一些」
  - `立腰`：躯干中轴倾斜/塌腰 -> 「立腰拔背，核心收紧」
  - `正胯`：骨盆水平倾角偏差 -> 「重心居中，胯部放正」
  - `膝盖对脚尖` / `屈膝下沉`：膝盖内扣或蹲度不足 -> 「膝盖对准脚尖，避免内扣」/「屈膝再沉一些，重心稳住」
  - `头部放正`：头部偏斜 -> 「头部放正，眼随手动」

### 3.4 Vitest 验收用例 (`scoring.test.ts`)
1. 完全匹配参考姿态 -> 总分 ≥ 95（≥ 90），全关节 ≥ 90，评级 `S`，3 星。
2. 施加明显偏差（如耸肩、手臂下垂、弯腰或屈膝偏差）-> 总分明显下降（至少下降 20+ 分）并输出对应中文提示（如 `抬臂`/`立腰`）。
3. 镜面模式测试：对非对称动作（如顺风旗/单侧举臂）将参考姿态做镜面变换，开启 `mirror: true` 得分 ≥ 95；关闭 `mirror: false` 时得分明显低于镜面开启态。
4. 时间容差测试：在 `±0.4` 拍偏移时 `scoreFrameAgainstMotion` 仍能准确对齐并得高分。
5. 连击、星级、评级边界值单测。

---

## 4. 四种练习模式与模拟演示模式

### 4.1 模拟演示模式 (`demoSimulator.ts`)
- 一键开启「模拟演示模式」，或在摄像头不可用/权限被拒时自动推荐进入。
- 依据 `samplePose(motion, t)` + `poseToLandmarks` 生成实时关键点，支持**偏差/干扰度滑块（0%–100%）**及三个快捷档位：
  - `标准示范 (5%)`：稳定 90–98 分（S 级），用于体验满星与连击；
  - `轻度偏差 (30%)`：约 75–85 分（A/B 级），触发针对性微调口令；
  - `明显偏差 (70%)`：约 45–65 分（C 级），明显触发多部位纠偏与热力图红区。
- 在右侧画布实时绘制带关节得分色彩（黛绿 / 琥珀 / 朱红）的 2D 人体骨架，无摄像头亦可完整呈现全部 4 种模式与诊断回放。

### 4.2 四大练习模式 (`/coach/session/:motionId?mode=...`)
1. **跟练 (`follow`)**：
   - 桌面端左右分屏（左 3D 教师 + 口令，右摄像头/Demo 骨架 + 实时分数与连击）；移动端上下分屏（可一键切换全屏画面 + 教师画中画）。
   - 按动作 `bpm` / `beats` 自动节拍推进（默认 2 轮，支持随时结束并结算），每拍结算得分与连击，同步音频节拍提示与实时中文纠偏。
2. **定点定格 (`hold`)**：
   - 选取动作关键造型帧（可在关键帧间切换），3D 教师定格在目标姿态。
   - 画面展示「契合度 + 稳定性进度条 + 倒计时定格圆环」：动作达标（≥70 分）后开始累积定格时长（默认 5 秒），测量姿态稳定性与保持得分。
3. **节奏闯关 (`rhythm`)**：
   - 顶部节奏轨按 `bpm` 滚动显示即将到达的关键帧节点。
   - 在判定窗口（±0.5 拍）内根据峰值姿态得分与时机误差输出 **Perfect / Great / Good / Miss** 动效与连击倍率，充满游戏化反馈。
4. **镜面诊断 (`diagnose`)**：
   - 3-2-1 倒计时后录制 1–2 个完整乐句的关键点帧序列（仅保存在浏览器内存与 `sessionStorage`，绝不上传）。
   - 录制完成后自动分析每个关节的均值、最低分帧与典型问题，跳转至 `/coach/report/:sessionId` 展示人体热力图与帧同步对比回放。

---

## 5. 陪练大厅、结算报告与自适应教练

### 5.1 陪练大厅 (`/coach`)
- **顶部概览**：累计陪练次数、最高评级、当前推荐的下一个挑战动作（结合 `useProgress` 已完成课程与薄弱动作动态计算）。
- **四模式快捷栏**：选择默认进入模式（跟练 / 定点 / 节奏 / 诊断）。
- **按舞种分组的闯关阶梯**：基本手位脚位 / 古典身韵 / 古典基训 / 民族民间 / 热身准备，展示 2D `<PoseFigure>` 缩略图、最佳分数、星级、S/A/B/C 朱红印章、「推荐挑战 / 已掌握」状态（全部动作允许自由体验，不阻塞学习与 QA）。
- **最近练习记录**：直接点击进入 `/coach/report/:sessionId`。

### 5.2 结算报告 (`/coach/report/:sessionId`)
- 从 `useProgress().practiceSessions` 读取持久化记录，并关联 `sessionRecordingStore` 中的录制帧（若存在则启用对比回放；页面刷新后仍完整保留分数、热力图与建议）。
- 核心区块：
  1. **朱红印章评级动效**（S/A/B/C + 星级 + 综合得分 + 最高连击 + 获得 XP）。
  2. **SVG 人体关节热力图 (`BodyHeatmap`)**：点击任意关节节点查看单项得分与改进建议。
  3. **重点改进建议**：按最薄弱 3 个关节生成针对性中文指导。
  4. **帧同步对比回放 (`ReplayCompare`)**：左参考姿态 / 右录制姿态（可切换 3D 教师同步或双 2D 叠加）、0.5x 慢放、一键跳转「最需改进瞬间」。
  5. **自适应下一步推荐**：
     - `<70` 分：推荐回到关联课程复习（从 `@/content` 匹配 `motionIds`）或开启 `hold` 定点模式打牢架型；
     - `70–84` 分：推荐 `diagnose` 镜面诊断或 `rhythm` 节奏闯关强化薄弱关节；
     - `≥85` 分：推荐挑战阶梯中的下一个进阶动作或相关新课时。
  6. **AI 教练复盘点评**：默认使用高质量离线确定性中文点评模板；若用户在设置中配置了 OpenAI 兼容端点与 API Key（仅存 `localStorage`），支持一键触发 LLM 个性化点评（仅发送数值评分摘要与动作名称，绝不上传图像/视频，失败时自动无感回退模板）。

### 5.3 跨模块协作接口
- 持久化：每次练习结束调用 `@/core/progress` 的 `recordPractice(result)`（严格符合 `PracticeResult` 类型）。
- 导出给 `@gamify` 的设置组件：
  ```tsx
  export { CoachSettingsSection } from './components/CoachSettingsSection';
  ```
  供 `/me/settings` 直接嵌入摄像头、镜面与可选 LLM 教练配置。
- 导出路由组件（匹配 `architect` 的路由配置）：`CoachHubPage`、`CoachSessionPage`、`CoachReportPage` 及默认/具名导出。
