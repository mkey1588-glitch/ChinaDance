# 中国民族民间舞课程体系规划（`docs/folk-plan.md`）

> 负责人：`@folk` ｜ 归属目录：`src/content/folk/**` ｜ ID 前缀：`fk-*`
> 参考依据：北京舞蹈学院（BDA）中国民族民间舞“田野调查—元素提炼—组合训练—风格气韵”教学法框架（参照潘志涛教授主编《中国民族民间舞教材与教法》等相关学科体系），并结合成人零基础至进阶学习者的身体条件、关节保护与循序渐进规律进行原创编写。后续将结合 `@qa-content` 的 `docs/qa/bda-reference.md` 进一步校准术语与准确度边界。

---

## 一、体系总览与课程矩阵（9 门课程 · 53 课时）

依据 BDA 民族民间舞“汉族代表性流派 + 五大少数民族经典板块”并重的教学结构，规划以下 9 门独立课程（`system: 'folk'`），覆盖所有必需的汉族流派与少数民族舞种，每门课程均 ≥5 课时：

| # | 课程 ID | 课程名称 | `ethnicity` | `level` | 单元数 | 课时数 | 对应基础动作 ID（SPEC + 拟申请） |
|---|---|---|---|---:|---:|---:|---|
| 1 | `fk-dongbei` | 东北秧歌：黑土豪情与手绢花 | 汉族 · 东北 | 1（入门） | 2 | 6 | `fk-db-qiantibu`, `fk-db-raohua` |
| 2 | `fk-shandong` | 山东三大秧歌：鼓子、胶州与海阳 | 汉族 · 山东 | 2（初级） | 3 | 7 | `fk-jz-niu`,（拟请 `fk-gz-ning`, `fk-hy-paoniu`） |
| 3 | `fk-huadeng` | 云南花灯：彩云之南的"崴"步灵韵 | 汉族 · 云南 | 1（入门） | 2 | 5 | `fk-hd-wai` |
| 4 | `fk-huagudeng` | 安徽花鼓灯：淮河畔的"东方芭蕾" | 汉族 · 安徽 | 3（中级） | 2 | 5 |（拟请 `fk-hgd-fengliu`） |
| 5 | `fk-zangzu` | 藏族舞：雪域高原的松弛与虔诚 | 藏族 | 1（入门） | 2 | 6 | `fk-zang-xianzi`, `fk-zang-guozhuang` |
| 6 | `fk-menggu` | 蒙古族舞：辽阔草原的筋骨与韵致 | 蒙古族 | 2（初级） | 2 | 6 | `fk-meng-yingjian`, `fk-meng-roubi` |
| 7 | `fk-weiwuer` | 维吾尔族舞：丝路绿洲的昂扬与灵动 | 维吾尔族 | 2（初级） | 2 | 6 | `fk-wei-yijing`, `fk-wei-dianbu` |
| 8 | `fk-chaoxian` | 朝鲜族舞：丹田呼吸与长短气韵 | 朝鲜族 | 2（初级） | 2 | 6 | `fk-chx-huxi`, `fk-chx-gugeli` |
| 9 | `fk-daizu` | 傣族舞：孔雀灵韵与三道弯之美 | 傣族 | 2（初级） | 2 | 6 | `fk-dai-sandaowan`, `fk-dai-kongque` |

> **关于 BDA 本科教学顺序的说明**：参照北京舞蹈学院中国民族民间舞系常规本科教学实践，各学年通常会根据体态跨度与风格训练逻辑穿插安排汉族与少数民族舞种（具体排课随各届教学大纲略有调整）。面向成人自学，本体系按“入门易上手（东北秧歌、云南花灯、藏族）→ 典型风格与复合韵律（山东三大秧歌、蒙古族、维吾尔族、朝鲜族、傣族）→ 综合技巧与制动控制（安徽花鼓灯）”编排难度梯度。

---

## 二、逐课详细大纲与模块映射

每节课时严格保证：
- 清晰的 `objectives`（3–4 条）、`tags`、`durationMin`、`difficulty`
- **≥5 种不同 `Block` 类型**：标配 `text`、`keypoints`、`steps`（含拍节口令，如 `1-2拍` / `准备拍`）、`common-errors`、`music`（真实节拍与风格乐器描述）、`quiz`（每课 ≥3 题且含解析），并穿插 `tip` / `warning`（成人膝踝腰颈安全提示）、`compare`（风格/正误对比）、`interactive`（`rhythm-tap` / `style-quiz` / `hand-shape` / `breath-tichen` / `balance-lab` / `pose-puzzle` / `direction-points` / `circle-trace`）、以及在有对应 `motionId` 的课时配置 `figure`、`model3d`、`video`（无假 URL，仅填 `fallbackMotionId` + `caption`）和 `practice` 陪练配置。
- 原创简体中文撰写，不逐字照搬教材原文，不编造史实；存在地域差异或多种说法处标注“参照…”。

### 课程 1：`fk-dongbei` 东北秧歌：黑土豪情与手绢花
- **coverStyle**: `'ink-crimson-snow'`
- **Unit 1 (`fk-db-u1`) 文化源流与基础动律**
  1. `fk-db-01` 黑土关东与东北秧歌概览（地理民俗、"稳中浪、浪中俏"、"艮劲"、红绸手绢文化；`interactive: 'style-quiz'`）
  2. `fk-db-02` 踢步体系与膝部颤动（前踢步/后踢步发力路径、重心下沉与膝盖对脚尖安全提示；`motionId: 'fk-db-qiantibu'`, `practice: follow`）
  3. `fk-db-03` 十字步与走相韵律（脚下走十字路线、上身松弛晃动与胯部协同；`motionId: 'fk-db-qiantibu'`, `interactive: 'rhythm-tap'`）
- **Unit 2 (`fk-db-u2`) 手绢花技巧与综合短组合**
  4. `fk-db-04` 手绢花入门：片花与里外绕花（手绢捏持手法、腕部弹性翻转、眼随手走；`motionId: 'fk-db-raohua'`, `practice: follow`）
  5. `fk-db-05` 扇花衔接与男女风格辨析（女角泼辣俏丽与男角稳重幽默对比；`compare`, `motionId: 'fk-db-raohua'`）
  6. `fk-db-06` 综合短组合《欢庆扭秧歌》（前踢步+里外绕花+十字步+俏皮亮相；`motionIds: ['fk-db-qiantibu', 'fk-db-raohua']`, `practice: rhythm`）

### 课程 2：`fk-shandong` 山东三大秧歌：鼓子、胶州与海阳
- **coverStyle**: `'ink-amber-earth'`
- **Unit 1 (`fk-sd-u1`) 胶州秧歌：拧碾抻韧与三道弯**
  1. `fk-sd-01` 齐鲁社火与山东三大秧歌全景（鲁北鼓子、胶州湾胶州、胶东海阳的地理格局与审美分野；`compare`, `interactive: 'style-quiz'`）
  2. `fk-sd-02` 胶州秧歌体态与"扭、拧、抻、碾、韧"（三道弯曲线、"抬重落轻走漂"动律；`motionId: 'fk-jz-niu'`, `practice: hold`）
  3. `fk-sd-03` 胶州步法与扇巾韵味（正丁字拧步、碾地发力、撇扇与盘扇；`motionId: 'fk-jz-niu'`, `practice: follow`）
- **Unit 2 (`fk-sd-u2`) 鼓子秧歌与海阳秧歌**
  4. `fk-sd-04` 鼓子秧歌：阳刚威武与下沉爆发（商河鼓子角色伞/鼓/棒/花、稳中颤、平拧与下晃拧；`interactive: 'rhythm-tap'`, 若有 `fk-gz-ning` 则接入）
  5. `fk-sd-05` 海阳秧歌：跑扭结合与广场欢腾（颤步晃头、上步抖肩、挽扇与武术动势融合；`interactive: 'balance-lab'`, 若有 `fk-hy-paoniu` 则接入）
- **Unit 3 (`fk-sd-u3`) 风格辨析与短组合**
  6. `fk-sd-06` 山东三大秧歌多维风格对比（体态、腰胯发力、步伐与道具质感系统对照；`compare`, `interactive: 'style-quiz'`）
  7. `fk-sd-07` 胶州秧歌抒情短组合《风摆荷叶》（拧步+推撇扇+三道弯回眸收势；`motionId: 'fk-jz-niu'`, `practice: follow`）

### 课程 3：`fk-huadeng` 云南花灯：彩云之南的"崴"步灵韵
- **coverStyle**: `'ink-jade-lantern'`
- **Unit 1 (`fk-hd-u1`) 滇韵风情与"崴"动律**
  1. `fk-hd-01` 云南花灯的文化交融与"小快灵俏"（西南汉族与多民族审美交融、滇剧花灯戏韵味；`interactive: 'style-quiz'`）
  2. `fk-hd-02` 核心动律"崴"：正崴与反崴（膝踝柔软屈伸、重心巧移与上身含蓄律动；`motionId: 'fk-hd-wai'`, `practice: follow`）
  3. `fk-hd-03` 云南花灯步伐进阶（吸腿崴、点崴与溜滑步的脚掌控制与膝踝防护；`motionId: 'fk-hd-wai'`, `interactive: 'balance-lab'`）
- **Unit 2 (`fk-hd-u2`) 扇巾道具与短组合**
  4. `fk-hd-04` 小扇、手帕与俏皮眼神（小幅度巧劲翻腕、肩部微耸与眉眼顾盼；`motionId: 'fk-hd-wai'`, `interactive: 'rhythm-tap'`）
  5. `fk-hd-05` 云南花灯短组合《彩灯踏歌》（正崴+吸腿崴+扇帕俏步收势；`motionId: 'fk-hd-wai'`, `practice: rhythm`）

### 课程 4：`fk-huagudeng` 安徽花鼓灯：淮河畔的"东方芭蕾"
- **coverStyle**: `'ink-indigo-river'`
- **Unit 1 (`fk-hgd-u1`) 淮河风貌与角色体态**
  1. `fk-hgd-01` 淮河两岸与花鼓灯文化格局（"兰花"与"鼓架子"角色、文舞相融与乐舞交融；`compare`, `interactive: 'style-quiz'`）
  2. `fk-hgd-02` "风柳"体态与"溜得起、刹得住"（三节发力、水乡身段韧劲与核心瞬间制动；`interactive: 'balance-lab'`, 若有 `fk-hgd-fengliu` 则接入）
  3. `fk-hgd-03` 兰花步伐与听鼓知舞（碎步溜行、闪身步、拐步与花鼓锣鼓经节律；`interactive: 'rhythm-tap'`）
- **Unit 2 (`fk-hgd-u2`) 扇巾鼓乐与综合短组合**
  4. `fk-hgd-04` 扇花、双巾与盘手技巧（单扇/双扇转换、兰花指盘手与手脚对抗张力；`interactive: 'hand-shape'`）
  5. `fk-hgd-05` 安徽花鼓灯短组合《淮畔兰花》（碎步急行+风柳撇扇+急停刹步亮相；若有 `fk-hgd-fengliu` 则配 `practice: rhythm`）

### 课程 5：`fk-zangzu` 藏族舞：雪域高原的松弛与虔诚
- **coverStyle**: `'ink-ochre-plateau'`
- **Unit 1 (`fk-zz-u1`) 高原体态与膝部颤动**
  1. `fk-zz-01` 雪域地理与藏族歌舞体系（高原生活与松弛前倾体态、弦子/锅庄/堆谐/热巴流派概览；`interactive: 'style-quiz'`）
  2. `fk-zz-02` 膝部颤动与松腰顺拐（藏族舞发力根基、连续弹性膝颤与成人膝关节保护；`motionId: 'fk-zang-xianzi'`, `practice: follow`）
  3. `fk-zz-03` 巴塘/芒康弦子与长袖"三步一撩"（舒展悠扬体态、靠步连贯与长袖圆弧甩动；`motionId: 'fk-zang-xianzi'`, `practice: follow`）
- **Unit 2 (`fk-zz-u2`) 锅庄、踢踏与短组合**
  4. `fk-zz-04` 锅庄圆圈歌舞：慢板抒情与快板欢腾（稳健撩步、甩袖豪迈与集体节庆节奏；`motionId: 'fk-zang-guozhuang'`, `practice: rhythm`）
  5. `fk-zz-05` 藏族踢踏（堆谐）入门：退踏步与足下节律（上身松稳、脚掌脚跟清脆踏地与颗粒感节奏；`motionId: 'fk-zang-guozhuang'`, `interactive: 'rhythm-tap'`）
  6. `fk-zz-06` 藏族舞综合短组合《弦子与锅庄》（长袖靠步+三步一撩+欢快锅庄转圈收势；`motionIds: ['fk-zang-xianzi', 'fk-zang-guozhuang']`, `practice: follow`）

### 课程 6：`fk-menggu` 蒙古族舞：辽阔草原的筋骨与韵致
- **coverStyle**: `'ink-azure-steppe'`
- **Unit 1 (`fk-mg-u1`) 草原体态与肩部动律**
  1. `fk-mg-01` 游牧文化与蒙古族舞审美气质（挺胸拔背微后仰、视线开阔与骏马雄鹰意象；`interactive: 'style-quiz'`）
  2. `fk-mg-02` 硬肩、笑肩与碎抖肩（肩关节孤立前推后拉、弹性爆发与放松颈部要领；`motionId: 'fk-meng-yingjian'`, `practice: follow`）
  3. `fk-mg-03` 柔臂与软手：风拂草浪的连绵传递（肩—大臂—肘—小臂—腕—指依次波浪传导；`motionId: 'fk-meng-roubi'`, `practice: follow`）
- **Unit 2 (`fk-mg-u2`) 硬腕、马步与综合短组合**
  4. `fk-mg-04` 硬腕（提压腕）与勒马手位（平掌提压腕弹性发力、策马与托碗意象；`motionId: 'fk-meng-yingjian'`, `interactive: 'hand-shape'`）
  5. `fk-mg-05` 马步与草原步法（骑乘感重拍起伏、平步与拖步下盘稳健训练；`motionId: 'fk-meng-roubi'`, `interactive: 'rhythm-tap'`）
  6. `fk-mg-06` 蒙古族舞综合短组合《牧野长风》（马步硬肩+柔臂展开+提压腕远眺收势；`motionIds: ['fk-meng-yingjian', 'fk-meng-roubi']`, `practice: rhythm`）

### 课程 7：`fk-weiwuer` 维吾尔族舞：丝路绿洲的昂扬与灵动
- **coverStyle**: `'ink-pomegranate-oasis'`
- **Unit 1 (`fk-ww-u1`) 绿洲文化、体态与微颤移颈**
  1. `fk-ww-01` 丝路歌舞：赛乃姆、麦西来甫与达卜手鼓（昂首挺胸立腰体态、切分附点与弱拍重音；`interactive: 'rhythm-tap'`）
  2. `fk-ww-02` 标志动作"移颈"与眼神传情（固定肩胛、颈部水平滑动与眉眼顾盼；`motionId: 'fk-wei-yijing'`, `practice: hold`）
  3. `fk-ww-03` 垫步与微颤动律（膝部细密弹性微颤、弱拍起强拍落与轻盈位移；`motionId: 'fk-wei-dianbu'`, `practice: follow`）
- **Unit 2 (`fk-ww-u2`) 步伐、手腕花与短组合**
  4. `fk-ww-04` 三步一抬与摇身点颤（立腰摇身不塌胯、点颤切分节奏控制；`motionId: 'fk-wei-dianbu'`, `interactive: 'balance-lab'`）
  5. `fk-ww-05` 手腕花、托帽位与达卜手鼓配合（里外腕花、挑指与击鼓节拍联动；`motionId: 'fk-wei-yijing'`, `interactive: 'hand-shape'`）
  6. `fk-ww-06` 维吾尔族舞综合短组合《葡萄架下》（垫步移颈+摇身点颤+托帽亮相；`motionIds: ['fk-wei-yijing', 'fk-wei-dianbu']`, `practice: rhythm`）

### 课程 8：`fk-chaoxian` 朝鲜族舞：丹田呼吸与长短气韵
- **coverStyle**: `'ink-celadon-crane'`
- **Unit 1 (`fk-cx-u1`) 含蓄内敛与丹田呼吸**
  1. `fk-cx-01` 白衣民族的审美哲思与"长短"音乐（外柔内刚、气沉丹田与古格里/安旦/扎津莫里概览；`interactive: 'style-quiz'`）
  2. `fk-cx-02` 丹田呼吸与屈伸动律（吸、持、控、吐引领身体起伏与肩部悠荡；`motionId: 'fk-chx-huxi'`, `interactive: 'breath-tichen'`, `practice: follow`）
  3. `fk-cx-03` 古格里长短深度体验（传统 12/8 复合三拍子律动、脚跟先落地与三步走；`motionId: 'fk-chx-gugeli'`, `interactive: 'rhythm-tap'`, `practice: rhythm`）
- **Unit 2 (`fk-cx-u2`) 扛手、鹤步与长短变换组合**
  4. `fk-cx-04` 扛手、柳手与圆润臂线（含蓄弧线、松肩沉肘与息动臂随；`motionId: 'fk-chx-huxi'`, `practice: hold`）
  5. `fk-cx-05` 鹤步与安旦/扎津莫里节奏对比（单腿控制落地无声、慢长短转快长短呼吸切换；`motionId: 'fk-chx-gugeli'`, `compare`）
  6. `fk-cx-06` 朝鲜族舞综合短组合《长白鹤影》（古格里呼吸行步+扛手鹤步定格；`motionIds: ['fk-chx-huxi', 'fk-chx-gugeli']`, `practice: follow`）

### 课程 9：`fk-daizu` 傣族舞：孔雀灵韵与三道弯之美
- **coverStyle**: `'ink-emerald-peacock'`
- **Unit 1 (`fk-dz-u1`) 水乡文化与三道弯体态**
  1. `fk-dz-01` 澜沧江畔的孔雀与水（南传文化审美、"重拍在下"与"一顺边"生活渊源；`interactive: 'style-quiz'`）
  2. `fk-dz-02` 核心造型"三道弯"（躯干、手臂与腿部三重曲线与重心安全建立；`motionId: 'fk-dai-sandaowan'`, `practice: hold`）
  3. `fk-dz-03` 膝部屈伸动律与一顺边步伐（持续柔和屈伸、同侧手脚协同与小卜少步态；`motionId: 'fk-dai-sandaowan'`, `interactive: 'balance-lab'`）
- **Unit 2 (`fk-dz-u2`) 孔雀手、象脚鼓与短组合**
  4. `fk-dz-04` 孔雀手型精讲（掌形、爪形、嘴形与腕肘雕塑线条；`motionId: 'fk-dai-kongque'`, `interactive: 'hand-shape'`, `practice: hold`）
  5. `fk-dz-05` 象脚鼓节奏与后踢起伏步（慢板抒情与欢快鼓点刚柔对比；`motionId: 'fk-dai-kongque'`, `interactive: 'rhythm-tap'`）
  6. `fk-dz-06` 傣族舞综合短组合《林间孔雀》（屈伸一顺边行步+孔雀手造型+三道弯收势；`motionIds: ['fk-dai-sandaowan', 'fk-dai-kongque']`, `practice: follow`）

---

## 三、拟向 `@motions` 申请的扩展动作（仅 3 个，补齐汉族流派空白）

SPEC 已包含 14 个民间舞动作，覆盖了东北秧歌、胶州秧歌、云南花灯、藏族、蒙古族、维吾尔族、朝鲜族、傣族。为使**鼓子秧歌、海阳秧歌、安徽花鼓灯**三大汉族经典传统也拥有专属 3D 示范与 AI 陪练，将在 `[schema]` 后第一时间向 `@motions` 申请：
1. `fk-gz-ning` — 鼓子秧歌·平拧下沉（2/4, 96 bpm, 4 beats，上身微前倾、沉膝稳颤、双臂豪迈展开与腰胯爆发平拧）
2. `fk-hy-paoniu` — 海阳秧歌·跑扭抖肩（2/4, 112 bpm, 4 beats，动中扭腰、上步轻抖双肩、舒展欢腾）
3. `fk-hgd-fengliu` — 花鼓灯·风柳刹步（2/4, 108 bpm, 4 beats，兰花风柳侧身拧腰接干脆刹步定格）

*(若 `@motions` 排期紧张未能纳入，则相应课时不强引未注册 ID，改为引用相关基础站位或已有秧歌对比动作并保留详尽口令与交互组件。)*

---

## 四、术语辞典规划（60 条地方与细分专项术语，与 `@foundation` / `@classical` 零重复）

已核对 `docs/foundation-plan.md` 所列 32 条基础民间舞总纲词条（东北秧歌、前踢步、绕花（手绢花）、稳中浪、胶州秧歌、三道弯扭律、海阳秧歌、鼓子秧歌、云南花灯、崴（花灯动律）、安徽花鼓灯、藏族舞、弦子、锅庄、踢踏（藏族）、屈伸颤膝、蒙古族舞、硬肩、柔臂、马步、硬腕、维吾尔族舞、移颈、垫步、朝鲜族舞、古格里长短、鹤步、傣族舞、孔雀手、三道弯（傣族）等）以及 `docs/classical-plan.md`（`三道弯（敦煌）`），`@folk` 负责以下**零重叠的细分风格、步伐、道具与乐舞专项词条**（全部 `system: 'folk'`，均关联准确 `relatedLessonIds` 与 `relatedMotionIds`）：

- **东北秧歌（7 条）**：艮劲、手绢花、片花、里外绕花、十字步、后踢步、走相
- **山东三大秧歌（11 条）**：胶州三道弯、扭拧抻碾韧、抬重落轻走漂、正丁字拧步、碾步、撇扇、伞头、平拧、下晃拧、跑扭结合、颤步晃头
- **云南花灯（6 条）**：崴步、正崴、反崴、吸腿崴、点崴、溜滑步
- **安徽花鼓灯（7 条）**：兰花、鼓架子、风柳、溜得起刹得住、闪身步、盘手、听鼓知舞
- **藏族舞（7 条）**：膝部颤动、三步一撩、靠步、堆谐、退踏步、热巴、顺拐（藏族）
- **蒙古族舞（6 条）**：笑肩、碎抖肩、软手、提压腕、勒马位、拖步
- **维吾尔族舞（8 条）**：微颤动律、三步一抬、摇身点颤、手腕花、托帽位、达卜、赛乃姆、麦西来甫
- **朝鲜族舞（6 条）**：长短、安旦长短、扎津莫里长短、扛手、柳手、三步走（朝鲜族）
- **傣族舞（7 条）**：一顺边、重拍在下、掌形（孔雀手）、爪形（孔雀手）、嘴形（孔雀手）、象脚鼓、后踢起伏步

共 **65 条**，与 `@foundation` 和 `@classical` 词条名称完全不重叠。

---

## 五、文件组织规划（`src/content/folk/**`）

```
src/content/folk/
├── index.ts          # 汇总导出 courses: Course[] 与 glossary: GlossaryEntry[]
├── dongbei.ts        # 课程 1：东北秧歌（6 课时）
├── shandong.ts       # 课程 2：山东三大秧歌（7 课时）
├── huadeng.ts        # 课程 3：云南花灯（5 课时）
├── huagudeng.ts      # 课程 4：安徽花鼓灯（5 课时）
├── zangzu.ts         # 课程 5：藏族舞（6 课时）
├── menggu.ts         # 课程 6：蒙古族舞（6 课时）
├── weiwuer.ts        # 课程 7：维吾尔族舞（6 课时）
├── chaoxian.ts       # 课程 8：朝鲜族舞（6 课时）
├── daizu.ts          # 课程 9：傣族舞（6 课时）
└── glossary.ts       # 民间舞专业术语辞典（约 56 条，与 foundation/classical 协调去重）
```

## 六、拍摄清单规划（`docs/media-todo.md` 民间舞段落）
所有 `video` block 严禁填写虚假 URL，统一省略 `src`、配置 `fallbackMotionId`（有动作时）及清晰 `caption`，并在 `docs/media-todo.md` 的 `## 中国民族民间舞（@folk）` 章节中登记完整的真实拍摄需求表（编号、所属课时 ID、动作名称、景别/机位建议、道具与伴奏要求、成人教学重点提示）。
