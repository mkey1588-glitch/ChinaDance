# 中国古典舞课程规划（`docs/classical-plan.md`）

> 维护者：`@classical` | 代码归属：`src/content/classical/**` | ID 前缀：`cl-*`
> 说明：本规划参照北京舞蹈学院（BDA）中国古典舞教学体系结构编写，所有文案均为面向成人学习者的原创简体中文内容，绝不照搬教材原文；涉及传统流派或剧目溯源的不确定归属将明确标注「参照……」。待 `@qa-content` 发布 `docs/qa/bda-reference.md` 后，将逐项复核并校准术语与细节。

---

## 一、课程总览与结构（共 4 门课程 / 70 课时）

| 课程 ID | 课程名称 | `system` | 级别 `level` | 单元数 | 课时数 | 定位 |
|---|---|---|---|---|---|---|
| `cl-jixun` | 中国古典舞基训（成人科学进阶） | `classical-jixun` | 1（入门至进阶） | 4 | 32 | 参照北舞基训「地面→把杆→中间→跳转翻」四阶段框架，针对成人骨骼与关节做安全适配 |
| `cl-shenyun` | 中国古典舞身韵（元素与短句） | `classical-shenyun` | 2（初级） | 4 | 22 | 参照李正一、唐满城等奠基的北舞徒手身韵体系：形神劲律、提沉冲靠含腆移、三圆与典型短句 |
| `cl-hantang` | 汉唐古典舞入门 | `hantang` | 2（初级） | 2 | 8 | 参照北舞孙颖教授创立的汉唐古典舞体系：文物乐舞溯源、子午相、斜塔、顺边、翘袖折腰意象 |
| `cl-dunhuang` | 敦煌舞入门 | `dunhuang` | 2（初级） | 2 | 8 | 参照高金荣《敦煌舞教程》及莫高窟壁画审美：三道弯、手姿臂姿、勾翘脚形与伎乐天意象 |

---

## 二、逐课详细大纲与 ID 映射

### 课程 1：`cl-jixun` — 中国古典舞基训（32 课时）

#### 单元 1：`cl-jx-u1` 基本形态与地面训练（8 课时）
| 课时 ID | 标题 | 难度 | 关联动作 `motionIds` | 关联交互 `widgetId` | 成人安全重点 |
|---|---|---|---|---|---|
| `cl-jx-01` | 身体直立感与古典舞基本站姿 | 1 | `pos-zhengbu`, `wu-neck` | `balance-lab` | 避免塌腰顶胯与膝超伸，建立立腰拔背与核心微收 |
| `cl-jx-02` | 基本脚位：正步、小八字与大八字 | 1 | `pos-zhengbu`, `pos-xiaobazi`, `pos-dabazi` | `balance-lab` | 髋关节带动自然外开，绝不靠拧脚踝强凑 180° 外开 |
| `cl-jx-03` | 手型与基本手位入门（按掌、托掌、山膀、提襟） | 1 | `arm-anzhang`, `arm-tuozhang`, `arm-shanbang`, `arm-tijin` | `hand-shape` | 沉肩坠肘，避免耸肩导致斜方肌代偿酸痛 |
| `cl-jx-04` | 组合手位：顺风旗与托按掌 | 1 | `arm-shunfengqi`, `arm-tuoanzhang` | `pose-puzzle` | 保持肩胛骨下沉稳定，感受指尖延伸而非手腕僵硬 |
| `cl-jx-05` | 地面勾绷脚与踝关节灵活性 | 1 | `jx-goubeng`, `wu-ankle` | `rhythm-tap` | 循序渐进启动足底小肌群，防止脚底抽筋与跟腱过拉 |
| `cl-jx-06` | 地面安全压腿（前腿、旁腿与开胯入门） | 2 | `jx-yatui`, `wu-hip` | `balance-lab` | 动态热身后拉伸，微痛可控即止，严禁暴力弹震或他人硬压 |
| `cl-jx-07` | 地面控腿与核心肌群激活 | 2 | `jx-goubeng`, `jx-yatui` | `breath-tichen` | 贴地稳定骨盆与腰椎，不借塌腰或憋气代偿抬腿 |
| `cl-jx-08` | 地面胸腰开合与成人安全下腰替代 | 2 | `sy-hantian`, `wu-shoulder` | `breath-tichen` | 成人严禁直接强行下腰，改为胸椎伸展与俯卧背肌激活 |

#### 单元 2：`cl-jx-u2` 把杆基础训练（10 课时）
| 课时 ID | 标题 | 难度 | 关联动作 `motionIds` | 关联交互 `widgetId` | 成人安全重点 |
|---|---|---|---|---|---|
| `cl-jx-09` | 扶把规范、单双手把位与重心摆放 | 1 | `pos-xiaobazi`, `pos-dabazi` | `balance-lab` | 轻搭把杆找平衡，禁止趴把、压把或耸肩吊肘 |
| `cl-jx-10` | 把杆蹲（半蹲与全蹲：小八字、大八字） | 2 | `jx-dun`, `pos-xiaobazi`, `pos-dabazi` | `balance-lab` | **铁律：膝盖对准脚尖**；成人全蹲按髋膝舒适度调整深度，不扣膝不倒脚 |
| `cl-jx-11` | 踏步蹲与重心下沉蓄力 | 2 | `pos-tabu`, `jx-dun` | `pose-puzzle` | 前后双膝协同缓冲，后脚跟提起但不塌足弓 |
| `cl-jx-12` | 把杆擦地（前、旁、后一位擦地） | 2 | `jx-cadi`, `pos-xiaobazi` | `rhythm-tap` | 脚掌贴地推擦，“劲始于足”，主力腿稳立不坐胯 |
| `cl-jx-13` | 擦地进阶：重拍变化与换重心擦地 | 2 | `jx-cadi`, `pos-dabazi` | `rhythm-tap` | 保持骨盆水平，控制动力腿收回时的外开与干净度 |
| `cl-jx-14` | 把杆小踢腿（爆发力与脚尖控制） | 2 | `jx-xiaotitui`, `jx-cadi` | `rhythm-tap` | 25°–45° 低空发力，快踢慢收，避免因追求高度而晃胯 |
| `cl-jx-15` | 把杆单腿蹲与跨腿稳定训练 | 3 | `jx-dun`, `jx-kongzhi` | `balance-lab` | 强化主力腿股四头肌与臀中肌，膝关节杜绝内扣 |
| `cl-jx-16` | 把杆腰部训练（前旁后胸腰与涮腰准备） | 3 | `sy-hantian`, `sy-tichen` | `breath-tichen` | 先拉长脊柱再做弧线延伸，绝不在腰椎下段“死折” |
| `cl-jx-17` | 把杆控制（前、旁、后控腿的成人安全高度） | 3 | `jx-kongzhi`, `jx-yatui` | `balance-lab` | 成人以 60°–90° 高质量控制为目标，核心收紧不歪胯 |
| `cl-jx-18` | 把杆大踢腿（前、旁、后踢腿与呼吸配合） | 3 | `jx-datitui`, `jx-xiaotitui` | `rhythm-tap` | 充分热身后起踢，主力腿伸直但不锁死超伸，上身稳住不甩背 |

#### 单元 3：`cl-jx-u3` 中间训练与舞姿控制（8 课时）
| 课时 ID | 标题 | 难度 | 关联动作 `motionIds` | 关联交互 `widgetId` | 成人安全重点 |
|---|---|---|---|---|---|
| `cl-jx-19` | 八个方位点与舞台空间意识 | 1 | `pos-zhengbu`, `pos-dingzi` | `direction-points` | 1 点正前顺时针至 8 点，建立清晰空间与视向坐标 |
| `cl-jx-20` | 丁字步、踏步与虚步：重心虚实转换 | 2 | `pos-dingzi`, `pos-tabu`, `pos-xubu` | `balance-lab` | 实腿承重稳、虚腿点地轻，避免重心飘忽扭伤脚踝 |
| `cl-jx-21` | 弓箭步与大掖步：刚柔舞姿的腿部支撑 | 2 | `pos-gongjian`, `pos-dayebu` | `pose-puzzle` | 弓箭步前膝不过度超脚尖；大掖步前膝稳蹲、后腿绷直延长 |
| `cl-jx-22` | 中间半脚掌立稳与移动重心控制 | 3 | `pos-dingzi`, `jx-kongzhi` | `balance-lab` | 脚踝垂直推起防崴脚，重心落在大二脚趾球上 |
| `cl-jx-23` | 经典舞姿：探海与斜探海入门 | 3 | `jx-tanhai`, `arm-shunfengqi` | `balance-lab` | 成人从低位 45°–60° 探海练起，主力腿立稳、后背拉长不塌腰 |
| `cl-jx-24` | 经典舞姿：射雁与拧身端腿（成人适配） | 3 | `jx-kongzhi`, `arm-tuoanzhang` | `pose-puzzle` | 强调身段拧倾与手臂线条，而非盲目追求极限抬腿高度 |
| `cl-jx-25` | 古典行进步法：圆场步与脚步流动性 | 3 | `pos-zhengbu`, `pos-tabu` | `rhythm-tap` | 微屈膝走“水面平流”，控制上身稳而不颠，保护膝关节 |
| `cl-jx-26` | 中间综合舞姿短句（手位、脚位与方位串联） | 3 | `arm-shunfengqi`, `pos-dayebu`, `jx-tanhai` | `direction-points` | 将把杆力量转化为中间流动，注意节奏换气与稳定收势 |

#### 单元 4：`cl-jx-u4` 跳转翻入门（成人友好版）（6 课时）
| 课时 ID | 标题 | 难度 | 关联动作 `motionIds` | 关联交互 `widgetId` | 成人安全重点 |
|---|---|---|---|---|---|
| `cl-jx-27` | 跳跃基本功：推地起跳与全脚掌缓冲落地 | 2 | `jx-dun`, `pos-xiaobazi` | `rhythm-tap` | 必须在木地板/地胶练习，落地「脚尖→脚掌→脚跟→屈膝」静音缓冲 |
| `cl-jx-28` | 古典小跳、中跳与大射雁跳分解（低空版） | 3 | `jx-dun`, `jx-xiaotitui`, `arm-shunfengqi` | `rhythm-tap` | 成人先练空中形态与轻盈落地，不盲目冲刺高难劈叉大跳 |
| `cl-jx-29` | 旋转基础：留头甩头与半脚掌立转 | 3 | `jx-pingzhuan`, `pos-dingzi` | `direction-points` | 盯定点防眩晕，核心柱状收紧，头颈放松不僵硬甩动 |
| `cl-jx-30` | 平转分解训练（踏步切入与连贯半圈/整圈） | 4 | `jx-pingzhuan`, `pos-tabu` | `direction-points` | 强调直线上走圆轴线、低重心起转，循序从 1 圈递增 |
| `cl-jx-31` | 翻身基础：立圆轨迹、拧腰与踏步翻身入门 | 4 | `jx-dianbu-fanshen`, `sy-yaobi` | `circle-trace` | 翻身靠腰背立圆带动而非盲目弯腰甩头，防头晕与腰肌拉伤 |
| `cl-jx-32` | 点步翻身入门与基训阶段自测指南 | 4 | `jx-dianbu-fanshen`, `jx-pingzhuan`, `jx-tanhai` | `style-quiz` | 综合回看地面/把杆/中间/跳转翻安全红线与进阶节奏 |

---

### 课程 2：`cl-shenyun` — 中国古典舞身韵（22 课时）

#### 单元 1：`cl-sy-u1` 身韵核心认知与「形神劲律」（3 课时）
| 课时 ID | 标题 | 难度 | 关联动作 `motionIds` | 关联交互 `widgetId` |
|---|---|---|---|---|
| `cl-sy-01` | 身韵概论：形神劲律与「拧倾圆曲」 | 1 | `sy-tichen`, `arm-anzhang` | `style-quiz` |
| `cl-sy-02` | 呼吸为魂：丹田气息与脊柱节节贯穿 | 1 | `sy-tichen` | `breath-tichen` |
| `cl-sy-03` | 手眼身法步：眼神聚散与八方视向 | 1 | `arm-shanbang`, `arm-tuozhang` | `direction-points` |

#### 单元 2：`cl-sy-u2` 徒手身韵核心元素：提沉冲靠含腆移（8 课时）
| 课时 ID | 标题 | 难度 | 关联动作 `motionIds` | 关联交互 `widgetId` |
|---|---|---|---|---|
| `cl-sy-04` | 地面坐姿提与沉：身韵呼吸之本 | 1 | `sy-tichen` | `breath-tichen` |
| `cl-sy-05` | 冲与靠：水平对抗与以腰为轴 | 2 | `sy-chongkao` | `breath-tichen` |
| `cl-sy-06` | 含与腆（仰）：胸腰开合与阴阳转换 | 2 | `sy-hantian` | `breath-tichen` |
| `cl-sy-07` | 移与旁提：横向流动与月牙弧线 | 2 | `sy-yi` | `circle-trace` |
| `cl-sy-08` | 横拧：肩胯对拧与立体雕塑感 | 2 | `sy-yi`, `sy-chongkao` | `pose-puzzle` |
| `cl-sy-09` | 站立提沉与冲靠：呼吸贯通下肢重心 | 2 | `sy-tichen`, `sy-chongkao`, `pos-dingzi` | `balance-lab` |
| `cl-sy-10` | 站立含腆移拧与三圆初探（平圆·立圆·8字圆） | 3 | `sy-hantian`, `sy-yi` | `circle-trace` |
| `cl-sy-11` | 核心元素综合短句（提沉冲靠含腆移串联） | 3 | `sy-tichen`, `sy-chongkao`, `sy-hantian`, `sy-yi` | `breath-tichen` |

#### 单元 3：`cl-sy-u3` 手臂动律与经典身法（7 课时）
| 课时 ID | 标题 | 难度 | 关联动作 `motionIds` | 关联交互 `widgetId` |
|---|---|---|---|---|
| `cl-sy-12` | 盘腕与盘手：腕部立圆与平圆的灵动感 | 2 | `sy-panwan` | `hand-shape` |
| `cl-sy-13` | 穿手与双穿手：贴肋穿行与空间穿透力 | 2 | `sy-panwan`, `arm-tuoanzhang` | `circle-trace` |
| `cl-sy-14` | 云手：身韵母题与腰胯平圆流转 | 3 | `sy-yunshou` | `circle-trace` |
| `cl-sy-15` | 单晃手与双晃手：立圆波浪与旁提呼吸 | 3 | `sy-huangshou`, `sy-yi` | `circle-trace` |
| `cl-sy-16` | 小五花：腕指精巧翻转与戏曲神韵 | 3 | `sy-xiaowuhua`, `sy-panwan` | `hand-shape` |
| `cl-sy-17` | 摇臂与云肩转腰：以腰带臂的连绵大弧 | 3 | `sy-yaobi`, `sy-yunshou` | `circle-trace` |
| `cl-sy-18` | 风火轮与青龙探爪意象：大开大合的劲力 | 4 | `sy-fenghuolun`, `sy-yaobi` | `circle-trace` |

#### 单元 4：`cl-sy-u4` 典型短句与综合身韵组合（4 课时）
| 课时 ID | 标题 | 难度 | 关联动作 `motionIds` | 关联交互 `widgetId` |
|---|---|---|---|---|
| `cl-sy-19` | 步伐与身韵融合：行步、圆场与云手衔接 | 3 | `sy-yunshou`, `pos-tabu`, `pos-dingzi` | `rhythm-tap` |
| `cl-sy-20` | 刚柔并济短句：燕子穿林与低重心流动（成人护膝版） | 4 | `sy-huangshou`, `pos-dayebu` | `balance-lab` |
| `cl-sy-21` | 古典抒情身韵短组合（水墨意境·慢板4/4） | 4 | `sy-tichen`, `sy-yunshou`, `sy-panwan`, `sy-huangshou` | `breath-tichen` |
| `cl-sy-22` | 身韵情感收放与自主编创体验 | 4 | `sy-fenghuolun`, `sy-xiaowuhua`, `sy-tichen` | `style-quiz` |

---

### 课程 3：`cl-hantang` — 汉唐古典舞入门（8 课时）

#### 单元 1：`cl-ht-u1` 汉唐美学溯源与核心体态（4 课时）
| 课时 ID | 标题 | 难度 | 关联动作（待 `@motions` 确认扩展 ID，否则先用基础位兜底） | 关联交互 `widgetId` |
|---|---|---|---|---|
| `cl-ht-01` | 汉唐古典舞概论：孙颖教授与文物乐舞溯源 | 1 | `ht-ziwuxiang`（申请中；备用 `pos-dingzi`） | `style-quiz` |
| `cl-ht-02` | 核心体态：敛肩含颏、松膝拧腰与「子午相」 | 2 | `ht-ziwuxiang`（申请中） | `pose-puzzle` |
| `cl-ht-03` | 空间斜线美学：「斜塔」体态与倾斜重心控制 | 2 | `ht-xieta`（申请中） | `balance-lab` |
| `cl-ht-04` | 汉唐手型与臂姿：古朴雕塑感与指尖余韵 | 2 | `ht-ziwuxiang`, `arm-tuoanzhang` | `hand-shape` |

#### 单元 2：`cl-ht-u2` 动律特征、步法与风韵短句（4 课时）
| 课时 ID | 标题 | 难度 | 关联动作 | 关联交互 `widgetId` |
|---|---|---|---|---|
| `cl-ht-05` | 标志性动律：「顺边」（同手同脚）与环动呼吸 | 2 | `ht-shunbian`（申请中） | `rhythm-tap` |
| `cl-ht-06` | 汉唐步法入门：平稳行步与踏地节奏感 | 2 | `ht-shunbian`, `pos-tabu` | `rhythm-tap` |
| `cl-ht-07` | 「翘袖折腰」与长袖意象训练（成人护腰版） | 3 | `ht-xieta`, `sy-hantian` | `circle-trace` |
| `cl-ht-08` | 汉唐风韵入门短句（参照《踏歌》审美意象） | 3 | `ht-shunbian`, `ht-ziwuxiang`, `ht-xieta` | `style-quiz` |

---

### 课程 4：`cl-dunhuang` — 敦煌舞入门（8 课时）

#### 单元 1：`cl-dh-u1` 莫高窟壁画审美与「三道弯」体态（4 课时）
| 课时 ID | 标题 | 难度 | 关联动作（待 `@motions` 确认扩展 ID） | 关联交互 `widgetId` |
|---|---|---|---|---|
| `cl-dh-01` | 敦煌舞概论：高金荣体系与莫高窟壁画乐舞 | 1 | `dh-sandaowan`（申请中） | `style-quiz` |
| `cl-dh-02` | 核心体态「三道弯」：移肋、推胯、转膝的 S 形曲线 | 2 | `dh-sandaowan`（申请中） | `pose-puzzle` |
| `cl-dh-03` | 敦煌手姿入门：折腕立掌与典型三指造型 | 2 | `dh-jiyuetian`（申请中） | `hand-shape` |
| `cl-dh-04` | 敦煌臂姿与眼神：多棱多角线条与「眼随手送」 | 2 | `dh-sandaowan`, `dh-jiyuetian` | `direction-points` |

#### 单元 2：`cl-dh-u2` 脚形步法与伎乐天意象组合（4 课时）
| 课时 ID | 标题 | 难度 | 关联动作 | 关联交互 `widgetId` |
|---|---|---|---|---|
| `cl-dh-05` | 独特脚形与步法：勾翘歪开与菩萨步、仙女步 | 2 | `dh-jiyuetian`, `jx-goubeng` | `balance-lab` |
| `cl-dh-06` | 灵动步伐进阶：童子步、迦陵频迦步与伎乐横踏 | 3 | `dh-jiyuetian`, `pos-tabu` | `rhythm-tap` |
| `cl-dh-07` | 经典舞姿解析：反弹琵琶意象与平衡支撑（成人安全版） | 3 | `dh-fantanpipa`（申请中） | `balance-lab` |
| `cl-dh-08` | 伎乐天风韵入门短句（呼吸、三道弯与手姿串联） | 3 | `dh-sandaowan`, `dh-fantanpipa`, `dh-jiyuetian` | `style-quiz` |

---

## 三、向 `@motions` 申请的扩展动作清单

SPEC 第 6 节已涵盖 14 个基本位、10 个身韵动作和 10 个基训动作。为让汉唐古典舞与敦煌舞课程拥有真实的 3D 示范、2D 简图及 AI 陪练支持，向 `@motions` 申请以下 6 个必选扩展动作（另附 3 个可选增强动作）：

**主申请（6 个，汉唐 & 敦煌核心）：**
1. `ht-ziwuxiang`（`category: 'hantang'`）— 汉唐子午相：敛肩含颏、松膝、以腰为轴的立体拧倾雕塑定格与微呼吸。
2. `ht-shunbian`（`category: 'hantang'`）— 汉唐顺边行步：同侧手脚协调前行、稳重沉膝与古朴摆臂。
3. `ht-xieta`（`category: 'hantang'`）— 汉唐斜塔舞姿：从脚踝到头顶的整体斜线倾斜控制与核心稳态。
4. `dh-sandaowan`（`category: 'dunhuang'`）— 敦煌三道弯：头微倾、移肋、推胯、转膝勾脚形成典型 S 形壁画曲线。
5. `dh-fantanpipa`（`category: 'dunhuang'`）— 反弹琵琶舞姿：支撑腿半蹲、动力腿高吸勾脚外展，双臂举至脑后模拟抱弹琵琶（成人可模仿高度）。
6. `dh-jiyuetian`（`category: 'dunhuang'`）— 伎乐天行步与手姿：折腕立掌手势配合平稳菩萨步/仙女步移步流转。

**可选增强（3 个，如 `@motions` 有余力）：**
- `sy-pangti`（旁提与横拧）
- `jx-sheyan`（射雁舞姿）
- `jx-yuanchang`（圆场步）

> 严格遵守契约：仅在 `@motions` 于消息板正式宣布对应 ID 后，才在 `src/content/classical/**` 中引用。

---

## 四、术语辞典协同边界（与 `@foundation`、`@folk` 去重）

为避免 `src/content/index.ts` 聚合 `glossary` 时出现重复词条，建议如下划分：
- `@foundation`：负责 `foundation`、`grading` 以及全站通用/基础手脚位核心词条（具体列表待与 `@foundation` 在消息板对齐）。
- `@classical`：负责 `classical-jixun`、`classical-shenyun`、`hantang`、`dunhuang` 四个系统的**专项深化术语**（约 45–55 条），包括：
  - **基训专项**：开绷直立、半蹲、全蹲、擦地、小踢腿、单腿蹲、大踢腿、控制、探海、斜探海、射雁、拧身端腿、大掖步、圆场步、留头甩头、平转、点步翻身、踏步翻身、跨掖腿、膝超伸（警示）
  - **身韵专项**：形神劲律、拧倾圆曲、提沉、冲靠、含腆、旁提、横拧、三圆运动（平圆/立圆/8字圆）、云手、单晃手、双晃手、盘腕、小五花、穿手、风火轮、摇臂、云肩转腰、燕子穿林、青龙探爪、卧鱼、以腰为轴、欲左先右（反律）
  - **汉唐专项**：汉唐古典舞、子午相、斜塔、顺边、翘袖折腰、敛肩含颏、汉长袖、踏歌意象
  - **敦煌专项**：敦煌舞、三道弯（敦煌）、移肋推胯、折腕立掌、勾翘歪开、菩萨步、仙女步、迦陵频迦步、反弹琵琶、伎乐天
- 最终提交前会读取 `src/content/foundation/**` 与 `src/content/folk/**` 校验零重名。

---

## 五、每课内容质量与组件覆盖标准

1. **Block 多样性**：每课包含 ≥6 种不同 `Block` 类型（远超最低 5 种要求），标配：`text` + `keypoints` + `warning`/`tip` + `steps`（含 `1-4拍` 口令）+ `common-errors`（≥3 组）+ `quiz`（≥3 题含详解），并按内容嵌入 `figure`、`model3d`、`video`（无 `src`，仅设 `fallbackMotionId` + `caption`）、`music`、`compare`、`interactive`。
2. **安全合规**：成人基训所有拉伸、下腰、控腿、跳跃、旋转、翻身课程必须含 `warning` 块，强调热身、膝盖对脚尖、禁止暴力压腿/强行下腰及地板缓冲。
3. **示范视频清单**：所有 `video` 块的拍摄需求统一登记到 `docs/media-todo.md` 的「中国古典舞（`@classical`）」章节，绝不填写任何虚构视频 URL。
4. **代码模块化规划**（待 `@architect` 发布 `[schema]` 后实施）：
   - `src/content/classical/jixun/unit1-floor.ts`（8 课）
   - `src/content/classical/jixun/unit2-barre.ts`（10 课）
   - `src/content/classical/jixun/unit3-center.ts`（8 课）
   - `src/content/classical/jixun/unit4-tech.ts`（6 课）
   - `src/content/classical/jixun/index.ts`
   - `src/content/classical/shenyun/unit1-intro.ts`（3 课）
   - `src/content/classical/shenyun/unit2-elements.ts`（8 课）
   - `src/content/classical/shenyun/unit3-arms.ts`（7 课）
   - `src/content/classical/shenyun/unit4-combos.ts`（4 课）
   - `src/content/classical/shenyun/index.ts`
   - `src/content/classical/hantang.ts`（8 课）
   - `src/content/classical/dunhuang.ts`（8 课）
   - `src/content/classical/glossary.ts`（~55 条专项术语）
   - `src/content/classical/index.ts`（汇总导出 `courses`、`glossary`）
