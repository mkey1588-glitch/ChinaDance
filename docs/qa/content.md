# 内容与北舞体系 QA 审核矩阵（`docs/qa/content.md`）

> **维护者**：`@qa-content`（BDA Curriculum & Content Verifier）  
> **参考基准**：[bda-reference.md](file:///Users/paulrock/Antigravity/ChinaDance/docs/qa/bda-reference.md) | [SPEC.md](file:///Users/paulrock/Antigravity/ChinaDance/docs/SPEC.md)  
> **当前状态**：基准文档 `docs/qa/bda-reference.md` 已完成并发布，等待 `@classical`、`@folk`、`@foundation`、`@motions` 提交 `[done]` 后启动全量自动化 + 人工逐项精审。

---

## 一、覆盖率总览矩阵（Coverage Matrix）

| 责任人 | 目标模块 / 路径 | SPEC 最低覆盖要求 | 实测统计 | 状态 |
|---|---|---|---|---|
| `@classical` | `src/content/classical/**` | 基训 ≥30 课、身韵 ≥20 课、汉唐 ≥6 课、敦煌 ≥6 课（ID 前缀 `cl-*`） | 待提交 | Pending |
| `@folk` | `src/content/folk/**` | 汉族（东北秧歌、山东三大秧歌[鼓子/胶州/海阳]、云南花灯、安徽花鼓灯）+ 藏/蒙/维/朝/傣，每课系 ≥5 课（ID 前缀 `fk-*`） | 待提交 | Pending |
| `@foundation` | `src/content/foundation/**` | 成人入门安全/热身柔韧伤病、北舞体系概论、音乐节奏、考级体系与成人进阶（ID 前缀 `fd-*`）；学习路径 ≥5 条 | 待提交 | Pending |
| 全站术语辞典 | `glossary` 汇总 | ≥150 条、覆盖全部 7 个 `DanceSystem`、跨区零重名、关联 ID 合法 | 待提交 | Pending |
| `@motions` | `src/content/motions/**` | SPEC 全部 52 个必选动作 ID + 约定扩展 ID；关键帧/口令/BPM/手型符合真实舞姿规范 | 待提交 | Pending |
| `docs/media-todo.md` | 实拍示范视频清单 | 无虚假视频 URL；所有待录视频均已在对应分区登记 | 待提交 | Pending |

---

## 二、质量审核维度清单（QA Checklist）

- [ ] **北舞体系与历史事实准确性**：身韵（李正一/唐满城）、汉唐（孙颖/北舞）、敦煌（高金荣/甘肃创立，非北舞首创）、考级 1–13 级（孙光言，无官方零基础成人学生 1–13 级考级赛道；正确区分《丽人乐舞》、师资认证与民族民间舞考级 12+3 表演级）。
- [ ] **舞蹈专业术语零错位**：`提襟`（手位非提沉）、`踏步`（前实后虚踏靠膝，非普通平走）、`古格里`（朝鲜族 12/8 拍长短，非藏族）、三种“三道弯”（傣/敦煌/胶州）精准区分、八方位顺时针 1–8 点。
- [ ] **成人安全红线**：压腿/开胯/下腰/控腿/跳转翻课时均含科学成人安全提示（热身先于拉伸、力量先于柔韧、膝盖对脚尖、禁止独自无保护下腰、后弯反向放松、区分酸胀与关节刺痛）。
- [ ] **Schema 与多媒体完整度**：每课含 `objectives`、≥5 种 `Block` 类型、带口令 `steps`、`common-errors`、`quiz` ≥3 题且含解析；零虚假视频 URL；所有 `motionId` / `fallbackMotionId` / `relatedMotionIds` / `relatedLessonIds` / `learningPaths.steps.lessonId` 均 100% 指向有效条目。
- [ ] **动作数据舞蹈准确性**：审核 `@motions` 全部动作的关键帧体态、手型、视线、口令节奏、BPM/拍号与评分关节是否符合北舞及各民族真实特征（含朝鲜族古格里 12/8 拍文字说明）。
- [ ] **原创性与不确定标注**：原创简体中文表达、无教材原文照抄、版本差异与非官方映射明确标注「参照……」。
- [ ] **实机抽查（端口 5191）**：启动本地预览检查课程渲染、3D/2D 示范回退、术语辞典检索与学习路径跳转。

---

## 三、问题跟踪表（Issues Log）

*(待各内容与动作模块提交 `[done]` 后登记并逐条闭环)*
