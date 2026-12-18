import type { GlossaryEntry } from '@/core/types';

export const glossary: GlossaryEntry[] = [
  // =========================================================================
  // 1. foundation — 身体科学、安全热身、音乐节拍、舞台方位与舞蹈史概论 (50 条)
  // =========================================================================
  {
    term: '身体中立位',
    pinyin: 'shēntǐ zhōnglìwèi',
    system: 'foundation',
    definition:
      '站立或动作中耳垂、肩峰、大转子、膝关节中心与外踝前侧落于同一垂直重力线的健康排列，骨骼承重、腰椎保持温和生理曲度而不塌腰含胸。',
    relatedMotionIds: ['pos-zhengbu', 'pos-xiaobazi'],
    relatedLessonIds: ['fd-posture-check', 'cl-jx-01'],
  },
  {
    term: '舞台八方位',
    pinyin: 'wǔtái bā fāngwèi',
    system: 'foundation',
    definition:
      '北舞中国舞空间坐标规范：以舞者自身为中心、面向观众正前为 1 点，按顺时针每 45° 递增至 8 点（1 正前、2 右前、3 正右、4 右后、5 正后、6 左后、7 正左、8 左前）。',
    relatedMotionIds: ['pos-zhengbu', 'pos-dingzi'],
    relatedLessonIds: ['fd-stage-positions', 'cl-jx-19'],
  },
  {
    term: '动态热身',
    pinyin: 'dòngtài rèshēn',
    system: 'foundation',
    definition:
      '练舞前通过温和有氧升温、关节多平面绕环与动中伸展唤醒体温与关节滑液的热身方式，安全降低肌肉粘滞性，严禁以冷肌静力硬压替代。',
    relatedMotionIds: ['wu-neck', 'wu-shoulder', 'wu-hip', 'wu-ankle'],
    relatedLessonIds: ['fd-safe-warmup'],
  },
  {
    term: '静态拉伸',
    pinyin: 'jìngtài lāshēn',
    system: 'foundation',
    definition:
      '在充分热身后或课后冷身阶段，缓慢将肌肉延展至温和酸胀区并保持 20–30 秒配深呼气的拉伸方法，有助恢复肌肉静息长度与缓解僵硬。',
    relatedMotionIds: ['jx-yatui', 'wu-hip'],
    relatedLessonIds: ['fd-adult-flexibility', 'fd-injury-recovery'],
  },
  {
    term: 'PNF拉伸',
    pinyin: 'PNF lāshēn',
    system: 'foundation',
    definition:
      '本体感觉神经肌肉促进法（常用收缩—放松模式）：在温和拉伸位先做 5–6 秒轻柔等长对抗，随后呼气彻底放松并顺势小幅延伸，非常适合成人安全提升柔韧。',
    relatedMotionIds: ['jx-yatui', 'jx-goubeng'],
    relatedLessonIds: ['fd-adult-flexibility'],
  },
  {
    term: '核心稳定',
    pinyin: 'héxīn wěndìng',
    system: 'foundation',
    definition:
      '由腹横肌、盆底肌、多裂肌与膈肌协同构成的 360° 躯干深层支撑，在保持顺畅呼吸的前提下稳固骨盆与腰椎，是旋转、控腿与安全后弯的底座。',
    relatedMotionIds: ['jx-dun', 'jx-kongzhi'],
    relatedLessonIds: ['fd-core-strength', 'cl-jx-07'],
  },
  {
    term: '骨盆前倾',
    pinyin: 'gǔpén qiánqīng',
    system: 'foundation',
    definition:
      '久坐人群常见体态代偿：髂腰肌紧张伴腹臀薄弱导致骨盆向前倾倒、下腰明显塌陷（翘臀顶胸），易在控腿与后弯中引发下腰痛。',
    relatedMotionIds: ['pos-zhengbu'],
    relatedLessonIds: ['fd-posture-check', 'fd-core-strength'],
  },
  {
    term: '骨盆后倾',
    pinyin: 'gǔpén hòuqīng',
    system: 'foundation',
    definition:
      '尾骨过度前卷导致腰椎生理前凸变平的姿态偏移，常伴随含胸圆肩与腘绳肌紧张，会削弱下肢推地弹性与脊柱延展线条。',
    relatedMotionIds: ['pos-zhengbu'],
    relatedLessonIds: ['fd-posture-check'],
  },
  {
    term: '膝内扣',
    pinyin: 'xī nèikòu',
    system: 'foundation',
    definition:
      '下蹲、弓箭步或落地时膝关节向中线塌陷而脚尖朝外（X 形力线错位），会给半月板与交叉韧带施加高危剪切力，须以“膝盖对准二三脚趾”原则严格纠正。',
    relatedMotionIds: ['jx-dun', 'pos-xiaobazi'],
    relatedLessonIds: ['fd-core-strength', 'fd-injury-recovery', 'cl-jx-10'],
  },
  {
    term: '足弓塌陷',
    pinyin: 'zúgōng tāxiàn',
    system: 'foundation',
    definition:
      '站立或外开时足底内侧过度贴地（倒脚），导致踝关节失稳、足底筋膜牵拉及膝内扣；需通过大脚趾球、小脚趾球与脚跟三点稳踩与足底抓地改善。',
    relatedMotionIds: ['pos-xiaobazi', 'wu-ankle'],
    relatedLessonIds: ['fd-posture-check', 'fd-injury-recovery'],
  },
  {
    term: '髋外旋',
    pinyin: 'kuān wàixuán',
    system: 'foundation',
    definition:
      '股骨头在髋臼内由臀深层外旋肌主导的自然向外旋转，是小八字步、大八字步与把杆外开的正确解剖发力来源，绝不可靠拧脚踝膝盖强凑。',
    relatedMotionIds: ['pos-xiaobazi', 'pos-dabazi', 'wu-hip'],
    relatedLessonIds: ['fd-stage-positions', 'fd-adult-flexibility', 'cl-jx-02'],
  },
  {
    term: '主动柔韧',
    pinyin: 'zhǔdòng róurèn',
    system: 'foundation',
    definition:
      '完全依靠自身肌肉力量将肢体抬起或延展并稳定保持的活动度（如控腿高度），代表“力量保护下的安全柔韧”，比纯被动压下去更具舞蹈实用价值。',
    relatedMotionIds: ['jx-kongzhi', 'jx-yatui'],
    relatedLessonIds: ['fd-adult-flexibility', 'fd-core-strength'],
  },
  {
    term: '被动柔韧',
    pinyin: 'bèidòng róurèn',
    system: 'foundation',
    definition:
      '借助重力、把杆或地面对抗所达到的关节延展幅度（如坐地压腿）。被动柔韧若远超主动控制力，容易在起舞发力瞬间发生拉伤。',
    relatedMotionIds: ['jx-yatui'],
    relatedLessonIds: ['fd-adult-flexibility'],
  },
  {
    term: '渐进超负荷',
    pinyin: 'jiànjìn chāofùhè',
    system: 'foundation',
    definition:
      '运动科学核心原则：循序小幅增加训练时长或难度（成人建议每周增量不超过 10%），留足肌腱韧带与骨骼的适应周期，避免突击过劳伤。',
    relatedLessonIds: ['fd-injury-recovery', 'fd-mindset-planning'],
  },
  {
    term: '本体感觉',
    pinyin: 'běntǐ gǎnjué',
    system: 'foundation',
    definition:
      '无需照镜子也能感知自身关节角度、肌肉张力与重心落点的内在神经觉知能力，是脱离镜面独立起舞与精准控制舞姿的基础。',
    relatedMotionIds: ['pos-zhengbu', 'pos-gongjian'],
    relatedLessonIds: ['fd-posture-check', 'fd-grading-prep-plan'],
  },
  {
    term: '肌肉粘滞性',
    pinyin: 'jīròu niánzhìxìng',
    system: 'foundation',
    definition:
      '肌肉内部纤维滑动时的摩擦阻力；冷肌状态粘滞性高易拉伤，经 15–20 分钟动态热身升温后显著下降，动作更顺滑安全。',
    relatedMotionIds: ['wu-shoulder', 'wu-hip'],
    relatedLessonIds: ['fd-safe-warmup'],
  },
  {
    term: '延迟性肌肉酸痛',
    pinyin: 'yánchíxìng jīròu suāntòng',
    system: 'foundation',
    definition:
      '英文简称 DOMS，指新强度训练后 12–48 小时出现的双侧对称肌肉酸胀感，活动微热后缓解且 2–3 天消退，需与单侧关节锐痛等损伤信号严格区分。',
    relatedLessonIds: ['fd-injury-recovery'],
  },
  {
    term: '冷身恢复',
    pinyin: 'lěngshēn huīfù',
    system: 'foundation',
    definition:
      '课程结束前的 5–10 分钟降心率漫步、温和静态拉伸与深呼吸流程，促进血液回流、舒缓肌肉张力并预防舞后受凉僵硬。',
    relatedMotionIds: ['wu-ankle', 'wu-hip'],
    relatedLessonIds: ['fd-injury-recovery'],
  },
  {
    term: '腹式呼吸',
    pinyin: 'fùshì hūxī',
    system: 'foundation',
    definition:
      '以膈肌下沉为主导、吸气时下肋与腹部自然饱满扩张、呼气时腰腹柔和收束的深层呼吸模式，是古典舞丹田运气的生理基础。',
    relatedMotionIds: ['sy-tichen'],
    relatedLessonIds: ['fd-posture-check', 'fd-core-strength', 'cl-sy-02'],
  },
  {
    term: '重心垂直线',
    pinyin: 'zhòngxīn chuízhíxiàn',
    system: 'foundation',
    definition:
      '身体质量中心向支撑面的垂直投影线；静立与转体时重心线须稳定落于支撑足底区域内，移动步伐则通过主动推离与接住重心线实现流畅流动。',
    relatedMotionIds: ['pos-zhengbu', 'pos-gongjian', 'jx-dun'],
    relatedLessonIds: ['fd-posture-check', 'fd-core-strength'],
  },
  {
    term: '踝关节稳定性',
    pinyin: 'huáiguānjié wěndìngxìng',
    system: 'foundation',
    definition:
      '踝周肌群与足底小肌群在立半脚掌、单腿支撑与落地缓冲时保持脚踝不内翻不外撇的控制能力，是预防崴脚的核心防线。',
    relatedMotionIds: ['wu-ankle', 'jx-goubeng'],
    relatedLessonIds: ['fd-safe-warmup', 'fd-injury-recovery'],
  },
  {
    term: '胸椎伸展',
    pinyin: 'xiōngzhuī shēnzhǎn',
    system: 'foundation',
    definition:
      '以中上背部（胸椎段）向上向后拉长打开为核心的后弯发力方式，是成人安全练习古典舞“腆/仰”与替代高危地面折腰的关键解剖保护策略。',
    relatedMotionIds: ['sy-hantian', 'wu-shoulder'],
    relatedLessonIds: ['fd-adult-flexibility', 'cl-jx-08'],
  },
  {
    term: '拍号',
    pinyin: 'pāihào',
    system: 'foundation',
    definition:
      '记于乐谱开头的分数标记（如 2/4、3/4、4/4、12/8），分子指示每小节拍数、分母指示以何种音符为一拍，决定舞曲的强弱循环骨架。',
    relatedLessonIds: ['fd-music-meters'],
  },
  {
    term: '2/4拍',
    pinyin: 'èr sì pāi',
    system: 'foundation',
    definition:
      '以四分音符为一拍、每小节两拍的“强—弱”交替节拍，推进明快利落，广泛用于东北秧歌、蒙古族马步、藏族锅庄及明快基训组合。',
    relatedMotionIds: ['fk-db-qiantibu', 'fk-meng-yingjian'],
    relatedLessonIds: ['fd-music-meters'],
  },
  {
    term: '3/4拍',
    pinyin: 'sān sì pāi',
    system: 'foundation',
    definition:
      '以四分音符为一拍、每小节三拍的“强—弱—弱”循环节拍，自带优雅摆荡与旋转弧线感，常用于柔美抒情的古典舞圆韵短句与部分抒情民间舞。',
    relatedMotionIds: ['fk-zang-xianzi'],
    relatedLessonIds: ['fd-music-meters'],
  },
  {
    term: '4/4拍',
    pinyin: 'sì sì pāi',
    system: 'foundation',
    definition:
      '以四分音符为一拍、每小节四拍的“强—弱—次强—弱”节拍，结构宽广平稳、呼吸空间充裕，常用于把杆基础训练、慢板身韵与恢宏叙事舞段。',
    relatedMotionIds: ['sy-tichen', 'jx-cadi'],
    relatedLessonIds: ['fd-music-meters', 'fd-counting-beats'],
  },
  {
    term: '板眼',
    pinyin: 'bǎnyǎn',
    system: 'foundation',
    definition:
      '中国传统戏曲与民族音乐的节拍体系，以檀板击强拍称“板”、以鼓签点弱拍/次强拍称“眼”，带有富于呼吸弹性的节奏韵味。',
    relatedLessonIds: ['fd-breath-phrasing'],
  },
  {
    term: '一板三眼',
    pinyin: 'yībǎn sānyǎn',
    system: 'foundation',
    definition:
      '由“头板、头眼、中眼、末眼”构成的四拍传统板式，对应现代 4/4 拍，节奏从容舒展，极为契合中国古典舞慢板身韵的吐纳句法。',
    relatedMotionIds: ['sy-tichen', 'sy-hantian'],
    relatedLessonIds: ['fd-breath-phrasing'],
  },
  {
    term: '散板',
    pinyin: 'sǎnbǎn',
    system: 'foundation',
    definition:
      '中国传统音乐中无固定规整小节线与恒定拍速的自由节拍形态，常用于古典舞引子、亮相或高潮留白，此时舞者的内在呼吸即为时间尺标。',
    relatedMotionIds: ['sy-tichen'],
    relatedLessonIds: ['fd-breath-phrasing'],
  },
  {
    term: '紧打慢唱',
    pinyin: 'jǐndǎ mànchàng',
    system: 'foundation',
    definition:
      '源自戏曲音乐的经典速度对位手法：伴奏锣鼓弦乐急促紧凑，而舞者动作或唱腔沉稳舒缓，营造外急内静、极具张力的舞台氛围。',
    relatedLessonIds: ['fd-breath-phrasing'],
  },
  {
    term: '预备拍',
    pinyin: 'yùbèipāi',
    system: 'foundation',
    definition:
      '正式起舞前由音乐前奏或口令“5-6-7-8”给出的定速引导拍，舞者借最后 1 拍轻吸气蓄势，以确保在第 1 拍精准同步起动、杜绝抢拍。',
    relatedMotionIds: ['jx-cadi'],
    relatedLessonIds: ['fd-counting-beats'],
  },
  {
    term: '切分节奏',
    pinyin: 'qiēfēn jiézòu',
    system: 'foundation',
    definition:
      '打破常规强弱规律、将重音移至弱拍或拍中后半拍的节奏形态，赋予维吾尔族手鼓、东北秧歌反点与胶州秧歌俏皮灵动的弹性张力。',
    relatedMotionIds: ['fk-wei-dianbu', 'fk-db-qiantibu'],
    relatedLessonIds: ['fd-regional-rhythms'],
  },
  {
    term: '附点节奏',
    pinyin: 'fùdiǎn jiézòu',
    system: 'foundation',
    definition:
      '延长主音一半时值并与后续短音形成“前长后短”推进感的节奏型，常见于维吾尔族舞蹈与藏族踢踏步伐，极富跳跃活力。',
    relatedMotionIds: ['fk-wei-dianbu', 'fk-zang-guozhuang'],
    relatedLessonIds: ['fd-regional-rhythms'],
  },
  {
    term: '乐句',
    pinyin: 'yuèjù',
    system: 'foundation',
    definition:
      '音乐中表达完整意思的呼吸段落，舞蹈教学中通常以“一个八拍（1–8 拍）”或两个八拍对应一个乐句，是拆解与记忆组合的基本单元。',
    relatedLessonIds: ['fd-counting-beats', 'fd-grading-prep-plan'],
  },
  {
    term: '强弱规律',
    pinyin: 'qiángruò guīlǜ',
    system: 'foundation',
    definition:
      '不同拍号内部强拍、次强拍与弱拍周期性循环的动力秩序；顺应强弱规律调配动作发力与松弛，是告别机械广播操感的关键。',
    relatedLessonIds: ['fd-music-meters'],
  },
  {
    term: '呼吸句法',
    pinyin: 'hūxī jùfǎ',
    system: 'foundation',
    definition:
      '以吸气起势、憋气/持气延伸、呼气沉降与乐句尾音“气口”换气来组织舞蹈段落的处理方法，实现“气先于形、声断气连”。',
    relatedMotionIds: ['sy-tichen', 'sy-yunshou'],
    relatedLessonIds: ['fd-breath-phrasing'],
  },
  {
    term: '中国舞',
    pinyin: 'Zhōngguówǔ',
    system: 'foundation',
    definition:
      '植根于中华历史文化与多民族风土的舞蹈艺术总称，在当代专业教学体系中以“中国古典舞”与“中国民族民间舞”为两大核心支柱。',
    relatedLessonIds: ['fd-dance-taxonomy'],
  },
  {
    term: '原始乐舞',
    pinyin: 'yuánshǐ yuèwǔ',
    system: 'foundation',
    definition:
      '远古时期诗、歌、舞三位一体的集体身体艺术，与狩猎、农耕、祈福及图腾崇拜密不可分，是中华数千年舞蹈史的源头。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '雅乐',
    pinyin: 'yǎyuè',
    system: 'foundation',
    definition:
      '西周礼乐制度确立并延续至后世宗庙祭祀与大典的正统宫廷乐舞，分为文舞与武舞，强调等级仪轨、端庄肃穆与道德教化。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '燕乐',
    pinyin: 'yànyuè',
    system: 'foundation',
    definition:
      '“燕”通“宴”，指古代宫廷宴飨娱乐及世俗观赏的表演性乐舞，在隋唐达到辉煌巅峰，融汇中原与西域多民族乐舞精华。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '文舞',
    pinyin: 'wénwǔ',
    system: 'foundation',
    definition:
      '古代雅乐两大分类之一，舞者左手执龠（羽笛）、右手执翟（雉羽），动作温润端方，用以歌颂文治教化与仁德风范。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '武舞',
    pinyin: 'wǔwǔ',
    system: 'foundation',
    definition:
      '古代雅乐两大分类之一，舞者手持干（盾）与戚（斧钺），阵势威严雄健，用以颂扬开疆定乱的武功与阳刚之气。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '坐部伎',
    pinyin: 'zuòbùjì',
    system: 'foundation',
    definition:
      '唐代宫廷燕乐按表演场地与技艺规模所设的编制之一，于堂上室内坐席奏乐伴舞，人数精炼、动作细腻高超、艺术造诣极高。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '立部伎',
    pinyin: 'lìbùjì',
    system: 'foundation',
    definition:
      '唐代宫廷燕乐与坐部伎相对的大型演出编制，于堂下室外立奏表演，人数众多、仪仗气势恢宏，多演大型健舞与庆典乐舞。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '十部乐',
    pinyin: 'shíbùyuè',
    system: 'foundation',
    definition:
      '唐初在隋代九部乐基础上定型的宫廷大型乐舞总汇，囊括燕乐、清商乐及龟兹、西凉、高丽、天竺等多元乐舞，见证盛唐开放气度。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '健舞',
    pinyin: 'jiànwǔ',
    system: 'foundation',
    definition:
      '唐代燕乐舞蹈两大风格支脉之一，动作矫健迅疾、节奏明快昂扬，代表如《胡旋舞》《胡腾舞》《剑器舞》等。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '软舞',
    pinyin: 'ruǎnwǔ',
    system: 'foundation',
    definition:
      '唐代燕乐舞蹈两大风格支脉之一，动作舒展婉约、袖姿飘逸、旋律柔美抒情，代表如《霓裳羽衣舞》《绿腰》等。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '戏曲舞蹈',
    pinyin: 'xìqǔ wǔdǎo',
    system: 'foundation',
    definition:
      '宋元明清时期由古代乐舞融入戏剧而成熟的高度程式化表演体系，借水袖、圆场、盘腕与刀枪身段“以歌舞演故事”，为当代中国古典舞保存了宝贵基因。',
    relatedMotionIds: ['sy-panwan', 'arm-shanbang'],
    relatedLessonIds: ['fd-opera-to-modern'],
  },
  {
    term: '一体多元',
    pinyin: 'yītǐ duōyuán',
    system: 'foundation',
    definition:
      '北京舞蹈学院中国古典舞学科当代专业建设指导理念：以中华文化审美与核心训练为“一体”，兼容并蓄身韵、汉唐及引入研习的敦煌等多元古典舞流派。',
    relatedLessonIds: ['fd-bda-classical-overview', 'fd-bda-hantang-dunhuang'],
  },
  {
    term: '乐舞文化',
    pinyin: 'yuèwǔ wénhuà',
    system: 'foundation',
    definition:
      '中华文明中音乐、诗词歌赋与肢体舞蹈共生共荣的传统艺术形态，强调“声容俱佳、礼乐相和”，赋予中国舞深沉的历史人文底蕴。',
    relatedLessonIds: ['fd-ancient-history', 'fd-opera-to-modern'],
  },

  // =========================================================================
  // 2. grading — 北舞中国舞考级体系与成人进阶 (22 条)
  // =========================================================================
  {
    term: '中国舞等级考试',
    pinyin: 'Zhōngguówǔ děngjí kǎoshì',
    system: 'grading',
    definition:
      '由北京舞蹈学院舞蹈考级院主办、孙光言教授主编的 1–13 级校外舞蹈素质教育标准化体系（1–10 级普及型 + 11–13 级半专业型，不含表演级）。',
    relatedLessonIds: ['fd-grading-overview'],
  },
  {
    term: '普及型课程',
    pinyin: 'pǔjíxíng kèchéng',
    system: 'grading',
    definition:
      '参照北舞《中国舞等级考试》体系划分的 1–10 级阶段（面向约 4–15 岁少儿及青少年），融身体素质、古典舞与多民族民间舞于一体，第 10 级接近北舞附中低年级标准。',
    relatedLessonIds: ['fd-grading-overview', 'fd-grading-levels-1-10'],
  },
  {
    term: '半专业型课程',
    pinyin: 'bànzhuānyèxíng kèchéng',
    system: 'grading',
    definition:
      '参照北舞《中国舞等级考试》体系划分的 11–13 级高级阶段（面向约 14–18 岁及以上），通俗化衔接北舞附中专业训练框架，对控制、技巧与风格表现力要求极高。',
    relatedLessonIds: ['fd-grading-overview', 'fd-grading-levels-11-13'],
  },
  {
    term: '启蒙阶段（1-3级）',
    pinyin: 'qǐméng jiēduàn',
    system: 'grading',
    definition:
      '北舞考级体系 1–3 级（约 4–6 岁），以载歌载舞的趣味形式培养身体部位认知、左右方向、节奏反应与舞蹈兴趣；成人入门可借鉴其基础感知逻辑。',
    relatedMotionIds: ['jx-goubeng'],
    relatedLessonIds: ['fd-grading-levels-1-10'],
  },
  {
    term: '初级阶段（4-6级）',
    pinyin: 'chūjí jiēduàn',
    system: 'grading',
    definition:
      '北舞考级体系 4–6 级（约 7–9 岁），系统建立基本手脚位、舞台方位与地面素质规范，并初步接触古典舞及代表性中国民族民间舞风格元素。',
    relatedMotionIds: ['pos-dingzi', 'pos-xiaobazi'],
    relatedLessonIds: ['fd-grading-levels-1-10'],
  },
  {
    term: '中级阶段（7-10级）',
    pinyin: 'zhōngjí jiēduàn',
    system: 'grading',
    definition:
      '北舞考级体系 7–10 级（约 10–15 岁），深化古典舞身韵、规范基训与多民族民间舞风格组合，融入初中级技术技巧与舞台表现力培养。',
    relatedMotionIds: ['fk-db-raohua', 'sy-tichen'],
    relatedLessonIds: ['fd-grading-levels-1-10'],
  },
  {
    term: '高级阶段（11-13级）',
    pinyin: 'gāojí jiēduàn',
    system: 'grading',
    definition:
      '北舞考级体系 11–13 级半专业阶段，全面提升高阶基训控制、多元民族风格演绎、身韵贯通及剧目级艺术素养。',
    relatedMotionIds: ['sy-fenghuolun', 'jx-pingzhuan'],
    relatedLessonIds: ['fd-grading-levels-11-13'],
  },
  {
    term: '软开度抽查',
    pinyin: 'ruǎnkāidù chōuchá',
    system: 'grading',
    definition:
      '参照北舞考级 2018 版修订标准强化的考核环节，用于检验学员基本功与关节柔韧规范；成人日常进阶应严守安全红线，绝不盲目照搬少儿硬压指标。',
    relatedMotionIds: ['jx-yatui'],
    relatedLessonIds: ['fd-grading-overview', 'fd-grading-prep-plan'],
  },
  {
    term: '抽签考核制',
    pinyin: 'chōuqiān kǎohézhì',
    system: 'grading',
    definition:
      '参照北舞《中国舞等级考试》2018 版执行标准采用的 A/B/C 多套考题现场抽签模式，全面考查学习者对整级教学内容的扎实掌握度。',
    relatedLessonIds: ['fd-grading-overview'],
  },
  {
    term: '教学组合',
    pinyin: 'jiàoxué zǔhé',
    system: 'grading',
    definition:
      '围绕某一特定训练目标（如勾绷脚、身韵提沉或东北秧歌绕花）编排的短小连贯舞蹈段落，是连接单一元素与完整剧目的核心教学形态。',
    relatedLessonIds: ['fd-grading-levels-1-10', 'fd-grading-prep-plan'],
  },
  {
    term: '地面素质训练',
    pinyin: 'dìmiàn sùzhì xùnliàn',
    system: 'grading',
    definition:
      '在坐姿、仰卧或俯卧等低重力负荷条件下进行的足踝、腿部柔韧、核心稳定与脊柱柔韧基础训练，既用于各级别考级筑基，也极适合成人安全入门。',
    relatedMotionIds: ['jx-goubeng', 'jx-yatui'],
    relatedLessonIds: ['fd-grading-levels-1-10', 'cl-jx-05'],
  },
  {
    term: '中间综合训练',
    pinyin: 'zhōngjiān zōnghé xùnliàn',
    system: 'grading',
    definition:
      '脱离把杆在场地中央完成的步法、方位调度、舞姿控制、转翻跳及风格组合训练，综合检验平衡力、音乐感与空间表现力。',
    relatedMotionIds: ['pos-dingzi', 'jx-pingzhuan'],
    relatedLessonIds: ['fd-grading-levels-11-13', 'cl-jx-26'],
  },
  {
    term: '节奏与音乐反应',
    pinyin: 'jiézòu yǔ yīnyuè fǎnyìng',
    system: 'grading',
    definition:
      '听辨拍号强弱、乐句起落与速度变化并由肢体准确即时呼应的能力，贯穿中国舞从启蒙到半专业全阶段评估维度。',
    relatedLessonIds: ['fd-music-meters', 'fd-adult-self-assessment'],
  },
  {
    term: '丽人乐舞',
    pinyin: 'Lìrén Yuèwǔ',
    system: 'grading',
    definition:
      '北京舞蹈学院舞蹈考级院专门面向非专业成年女性舞蹈爱好者推出的成人美育与教学等级课程体系，理念强调“舞以修身、韵以养心”。',
    relatedLessonIds: ['fd-grading-overview', 'fd-adult-grading-mapping'],
  },
  {
    term: '成人中国舞美育',
    pinyin: 'chéngrén Zhōngguówǔ měiyù',
    system: 'grading',
    definition:
      '以科学体态塑形、东方气韵涵养与传统文化审美体验为核心的成人舞蹈教育方向，注重身心愉悦、零伤痛坚持与优雅表达而非高危杂技技巧。',
    relatedLessonIds: ['fd-adult-grading-mapping', 'fd-mindset-planning'],
  },
  {
    term: '中国舞师资认证',
    pinyin: 'Zhōngguówǔ shīzī rènzhèng',
    system: 'grading',
    definition:
      '面向年满 16/18 周岁以上学习者的官方教师资格分级培训与考核路径（参照北舞考级院规定，16–18 岁先发教学实习证，满 18 岁换发正式教学等级证，须逐级报考）。',
    relatedLessonIds: ['fd-grading-overview', 'fd-adult-grading-mapping'],
  },
  {
    term: '动作规范性',
    pinyin: 'dòngzuò guīfànxìng',
    system: 'grading',
    definition:
      '手型、脚位、舞台方位、主力腿支撑与关节力线符合学科标准要求的程度，是保障动作既美观又安全的第一基石。',
    relatedMotionIds: ['pos-zhengbu', 'pos-xiaobazi', 'jx-dun'],
    relatedLessonIds: ['fd-adult-self-assessment'],
  },
  {
    term: '风格把握',
    pinyin: 'fēnggé bǎwò',
    system: 'grading',
    definition:
      '准确呈现不同舞种（古典身韵、汉唐、敦煌及各大民族民间舞）独特体态、发力质感、重拍习惯与情感气质的能力。',
    relatedLessonIds: ['fd-adult-self-assessment', 'fd-grading-levels-11-13'],
  },
  {
    term: '舞台表现力',
    pinyin: 'wǔtái biǎoxiànlì',
    system: 'grading',
    definition:
      '透过眼神交流、呼吸张力、音乐情感层次与自信气场打动观者的综合艺术感染力，是高阶评估与舞台呈现的灵魂。',
    relatedMotionIds: ['fk-zang-guozhuang', 'sy-xiaowuhua'],
    relatedLessonIds: ['fd-grading-levels-11-13', 'fd-grading-prep-plan'],
  },
  {
    term: '动作记忆力',
    pinyin: 'dòngzuò jìyìlì',
    system: 'grading',
    definition:
      '通过音乐乐句划分、画面口令与肌肉本体感觉快速记牢并独立流畅再现舞蹈组合的能力，可通过脱镜练习与表象演练显著提升。',
    relatedLessonIds: ['fd-grading-prep-plan'],
  },
  {
    term: '阶梯式进阶',
    pinyin: 'jiētīshì jìnjiē',
    system: 'grading',
    definition:
      '参照北舞能力维度设计的成人四阶递进模式（舒筋正姿 → 固本养韵 → 韵通百态 → 形神合一），坚持逐级稳扎、杜绝冒进跳级。',
    relatedLessonIds: ['fd-adult-grading-mapping'],
  },
  {
    term: '素质教育舞蹈',
    pinyin: 'sùzhì jiàoyù wǔdǎo',
    system: 'grading',
    definition:
      '以“普及舞蹈教育、提高国民素质”为宗旨、面向大众而非单一培养职业演员的科学化、体系化国民美育舞蹈教育。',
    relatedLessonIds: ['fd-grading-overview'],
  },

  // =========================================================================
  // 3. classical-jixun — 古典舞基训核心基础位与基本概念 (26 条，零重叠 @classical §4)
  // =========================================================================
  {
    term: '正步',
    pinyin: 'zhèngbù',
    system: 'classical-jixun',
    definition:
      '中国古典舞最基础站立脚位：两脚并拢靠紧、脚尖脚跟对齐正对 1 点，膝盖直而不锁、立腰收腹沉肩，重心均匀落于双脚。',
    relatedMotionIds: ['pos-zhengbu'],
    relatedLessonIds: ['fd-posture-check', 'fd-stage-positions', 'cl-jx-02'],
  },
  {
    term: '小八字步',
    pinyin: 'xiǎobāzìbù',
    system: 'classical-jixun',
    definition:
      '两脚跟轻靠、两脚尖由髋关节自然外旋打开呈约 90° 的“八”字基本脚位；成人按髋外旋舒适度调整角度，严禁拧膝倒脚。',
    relatedMotionIds: ['pos-xiaobazi'],
    relatedLessonIds: ['fd-stage-positions', 'cl-jx-02'],
  },
  {
    term: '大八字步',
    pinyin: 'dàbāzìbù',
    system: 'classical-jixun',
    definition:
      '在小八字步基础上向旁横移约一脚至一脚半距离的开立脚位，两脚尖外开角度对称，重心居中，半蹲时膝盖严格对准脚尖。',
    relatedMotionIds: ['pos-dabazi'],
    relatedLessonIds: ['fd-stage-positions', 'cl-jx-02'],
  },
  {
    term: '丁字步',
    pinyin: 'dīngzìbù',
    system: 'classical-jixun',
    definition:
      '一脚脚跟紧靠另一脚脚窝（足弓内侧）构成“丁”字形的古典基本脚位，前脚尖正前或微斜、后脚外开，常与子午相及基本手位配合。',
    relatedMotionIds: ['pos-dingzi'],
    relatedLessonIds: ['fd-stage-positions', 'cl-jx-20'],
  },
  {
    term: '踏步',
    pinyin: 'tàbù',
    system: 'classical-jixun',
    definition:
      '中国古典舞典型交叉脚位（非普通走步）：前脚全脚掌着地伸直承重，后脚撤至前脚后旁以小趾侧虚踏地面、两膝相靠，是踏步蹲与踏步翻身的根基。',
    relatedMotionIds: ['pos-tabu'],
    relatedLessonIds: ['fd-counting-beats', 'cl-jx-11', 'cl-jx-20'],
  },
  {
    term: '弓箭步',
    pinyin: 'gōngjiànbù',
    system: 'classical-jixun',
    definition:
      '前腿屈膝呈弓（膝盖对准脚尖、不过度冲前）、后腿伸直蹬稳、躯干中轴挺拔立直的下肢基本支撑脚位。',
    relatedMotionIds: ['pos-gongjian'],
    relatedLessonIds: ['fd-core-strength', 'cl-jx-21'],
  },
  {
    term: '虚步',
    pinyin: 'xūbù',
    system: 'classical-jixun',
    definition:
      '两脚前后开立、重心稳坐于屈膝承重的后实腿、前腿轻伸以脚尖或脚跟虚点地面的古典脚位，凸显虚实对比与蓄势张力。',
    relatedMotionIds: ['pos-xubu'],
    relatedLessonIds: ['cl-jx-20'],
  },
  {
    term: '山膀',
    pinyin: 'shānbǎng',
    system: 'classical-jixun',
    definition:
      '古典舞基本手位：手臂微曲成饱满长弧向旁侧平举约与肩平、开度与胸齐，讲究沉肩、松肘、推手，掌心朝外或斜外，忌耸肩折腕。',
    relatedMotionIds: ['arm-shanbang'],
    relatedLessonIds: ['fd-mindset-planning', 'cl-jx-03'],
  },
  {
    term: '按掌',
    pinyin: 'ànzhǎng',
    system: 'classical-jixun',
    definition:
      '古典舞基本手位：沉肩圆肘，小臂屈回与大臂呈柔和圆弧置于胸腹前（约胃部高度、距身一至两拳），掌心向下，端庄沉稳。',
    relatedMotionIds: ['arm-anzhang'],
    relatedLessonIds: ['fd-home-practice-guide', 'cl-jx-03'],
  },
  {
    term: '提襟',
    pinyin: 'tíjīn',
    system: 'classical-jixun',
    definition:
      '古典舞基本手位（绝非躯干呼吸“提沉”）：男女以各自拳形，手臂成圆弧置于体侧斜前方、与胯部大体持平，虎口相对髋部、距身约一尺。',
    relatedMotionIds: ['arm-tijin'],
    relatedLessonIds: ['fd-bda-classical-overview', 'cl-jx-03'],
  },
  {
    term: '托掌',
    pinyin: 'tuōzhǎng',
    system: 'classical-jixun',
    definition:
      '古典舞基本手位：手臂外旋呈柔和长弧举于额前斜上方，掌心斜向上，沉肩松肘、肘微向旁撑开，忌端肩或死折手腕。',
    relatedMotionIds: ['arm-tuozhang'],
    relatedLessonIds: ['fd-ancient-history', 'cl-jx-03'],
  },
  {
    term: '顺风旗',
    pinyin: 'shùnfēngqí',
    system: 'classical-jixun',
    definition:
      '古典舞经典组合手位：一手高举成托掌、另一手向旁展成山膀，一高一低打破机械对称，营造开阔流动的斜向空间延伸感。',
    relatedMotionIds: ['arm-shunfengqi'],
    relatedLessonIds: ['fd-ancient-history', 'cl-jx-04'],
  },
  {
    term: '托按掌',
    pinyin: 'tuō’ànzhǎng',
    system: 'classical-jixun',
    definition:
      '古典舞经典组合手位：一手额前斜上方托掌、另一手胸腹前按掌，呈现“上托下按、阴阳相济”的纵向典雅层次。',
    relatedMotionIds: ['arm-tuoanzhang'],
    relatedLessonIds: ['fd-bda-hantang-dunhuang', 'fd-adult-grading-mapping', 'cl-jx-04'],
  },
  {
    term: '勾绷脚',
    pinyin: 'gōubēngjiǎo',
    system: 'classical-jixun',
    definition:
      '基训地面入门第一功：勾脚时脚尖回勾、脚跟远蹬拉长小腿后侧；绷脚时由脚踝带动脚背与脚趾逐节延伸，训练足踝力量与“劲始于足”意识。',
    relatedMotionIds: ['jx-goubeng'],
    relatedLessonIds: ['fd-adult-flexibility', 'cl-jx-05'],
  },
  {
    term: '压腿',
    pinyin: 'yātuǐ',
    system: 'classical-jixun',
    definition:
      '拉长下肢后侧与内侧肌群的基础柔韧训练（含前、旁、后压腿）；成人务必热身后以髋折叠、立腰延展配合呼吸或 PNF 缓进，严禁弓背硬压。',
    relatedMotionIds: ['jx-yatui'],
    relatedLessonIds: ['fd-adult-flexibility', 'cl-jx-06'],
  },
  {
    term: '立半脚掌',
    pinyin: 'lì bànjiǎozhǎng',
    system: 'classical-jixun',
    definition:
      '脚跟垂直向上推起、重心稳落于前脚掌第一二脚趾球之上的提踵支撑技术，要求踝关节直立不倒脚、核心上拔，是旋转与行步根基。',
    relatedMotionIds: ['wu-ankle', 'pos-dingzi'],
    relatedLessonIds: ['cl-jx-22'],
  },
  {
    term: '主力腿',
    pinyin: 'zhǔlìtuǐ',
    system: 'classical-jixun',
    definition:
      '单腿动作（如擦地、踢腿、控腿、探海）中承担全身重量的支撑腿，要求直而不锁、髋部上提不坐胯、脚底三点稳稳扎地。',
    relatedMotionIds: ['jx-cadi', 'jx-kongzhi'],
    relatedLessonIds: ['fd-core-strength', 'cl-jx-12'],
  },
  {
    term: '动力腿',
    pinyin: 'dònglìtuǐ',
    system: 'classical-jixun',
    definition:
      '单腿动作中脱离地面或贴地延伸、负责完成擦地、踢腿、控腿或舞姿造型的活动腿，须与稳定的主力腿协同发力。',
    relatedMotionIds: ['jx-cadi', 'jx-xiaotitui'],
    relatedLessonIds: ['cl-jx-12', 'cl-jx-14'],
  },
  {
    term: '把杆训练',
    pinyin: 'bǎgān xùnliàn',
    system: 'classical-jixun',
    definition:
      '轻扶把杆借外力辅助校准垂直力线、系统训练擦地、蹲、小踢腿、控腿与大踢腿的核心基训模块，强调轻搭不压把、逐步过渡至离把。',
    relatedMotionIds: ['jx-dun', 'jx-cadi'],
    relatedLessonIds: ['fd-bda-classical-overview', 'cl-jx-09'],
  },
  {
    term: '地面基训',
    pinyin: 'dìmiàn jīxùn',
    system: 'classical-jixun',
    definition:
      '北舞古典舞基训四大板块之首，在坐卧姿卸载重力状态下完成勾绷脚、安全压腿、开胯、核心与胸腰启蒙，最适合零基础成人安全起步。',
    relatedMotionIds: ['jx-goubeng', 'jx-yatui'],
    relatedLessonIds: ['fd-bda-classical-overview', 'cl-jx-05'],
  },
  {
    term: '吸腿',
    pinyin: 'xītuǐ',
    system: 'classical-jixun',
    definition:
      '动力腿屈膝沿主力腿内侧或前旁向上提起、脚背绷直靠拢膝侧的基本下肢形态，常作为控腿、转体与跳跃的过渡造型。',
    relatedMotionIds: ['jx-kongzhi'],
    relatedLessonIds: ['cl-jx-17'],
  },
  {
    term: '搬腿',
    pinyin: 'bāntuǐ',
    system: 'classical-jixun',
    definition:
      '手扶动力腿脚踝或脚掌辅助伸展控腿（前搬、旁搬、后搬）的进阶软开与平衡训练；零基础成人应先以低位主动控腿打底，切勿强拽伤腰。',
    relatedMotionIds: ['jx-kongzhi'],
    relatedLessonIds: ['fd-adult-flexibility', 'cl-jx-17'],
  },
  {
    term: '涮腰',
    pinyin: 'shuànyāo',
    system: 'classical-jixun',
    definition:
      '以骨盆稳定为基座、带动腰胸沿前—旁—后—旁立体划大圆的古典舞腰部训练；成人练习须先拉长脊柱、核心护腰并控制后弯幅度，练毕反向放松。',
    relatedMotionIds: ['sy-hantian'],
    relatedLessonIds: ['cl-jx-16'],
  },
  {
    term: '耗腿',
    pinyin: 'hàotuǐ',
    system: 'classical-jixun',
    definition:
      '将腿保持于把杆或地面适度拉伸位静力停留的柔韧练习；成人每次耗腿宜控制在 20–30 秒温和酸胀区配深呼吸，切忌长时间死耗致麻木。',
    relatedMotionIds: ['jx-yatui'],
    relatedLessonIds: ['fd-adult-flexibility'],
  },
  {
    term: '沉肩坠肘',
    pinyin: 'chénjiān zhuìzhǒu',
    system: 'classical-jixun',
    definition:
      '古典舞手位与上身姿态第一铁律：肩胛骨沿背部自然下沉、肘关节微微下坠松弛、由背部力量承托手臂，彻底杜绝紧张端肩。',
    relatedMotionIds: ['arm-shanbang', 'arm-anzhang'],
    relatedLessonIds: ['fd-posture-check', 'cl-jx-03'],
  },
  {
    term: '立腰拔背',
    pinyin: 'lìyāo bábèi',
    system: 'classical-jixun',
    definition:
      '收束核心、脊柱自尾骨至头顶节节向上延伸的垂直挺拔体态，使舞者既显修长端庄又为身韵呼吸与旋转建立稳固中轴。',
    relatedMotionIds: ['pos-zhengbu'],
    relatedLessonIds: ['fd-posture-check', 'cl-jx-01'],
  },

  // =========================================================================
  // 4. classical-shenyun — 身韵基础概念与核心手型 (22 条，零重叠 @classical §4)
  // =========================================================================
  {
    term: '身韵',
    pinyin: 'shēnyùn',
    system: 'classical-shenyun',
    definition:
      '“身法”与“韵律”的合称，由北京舞蹈学院李正一、唐满城等前辈于 20 世纪 70 年代末至 80 年代初创立，是中国古典舞核心美学与呼吸动律灵魂。',
    relatedMotionIds: ['sy-tichen', 'sy-yunshou'],
    relatedLessonIds: ['fd-bda-classical-overview', 'cl-sy-01'],
  },
  {
    term: '手眼身法步',
    pinyin: 'shǒu yǎn shēn fǎ bù',
    system: 'classical-shenyun',
    definition:
      '中国传统表演艺术五大综合法则：手姿、眼神、躯干身段、动律技法与脚下步法高度协调统一，强调“眼随手走、以身带手、气贯全身”。',
    relatedMotionIds: ['arm-shanbang', 'sy-yunshou'],
    relatedLessonIds: ['fd-opera-to-modern', 'cl-sy-03'],
  },
  {
    term: '兰花掌',
    pinyin: 'lánhuāzhǎng',
    system: 'classical-shenyun',
    definition:
      '中国古典舞女子经典基本手型：大拇指轻贴中指指节、虎口合拢，中指领劲微下沉，食指、无名指、小指自然错落微翘，修长柔美。',
    relatedMotionIds: ['arm-shanbang', 'sy-panwan'],
    relatedLessonIds: ['cl-jx-03', 'cl-sy-12'],
  },
  {
    term: '兰花指',
    pinyin: 'lánhuāzhǐ',
    system: 'classical-shenyun',
    definition:
      '中国古典舞女子精巧手型：拇指与中指指腹轻捏成环，食指、无名指与小指依次舒展微翘，忌用力攥死僵直，常用于细腻传神之处。',
    relatedMotionIds: ['sy-xiaowuhua'],
    relatedLessonIds: ['cl-jx-03', 'cl-sy-16'],
  },
  {
    term: '虎口掌',
    pinyin: 'hǔkǒuzhǎng',
    system: 'classical-shenyun',
    definition:
      '中国古典舞男子代表性基本手型：虎口大方撑开、四指微并拢、掌心微含成涡形、力贯指尖，挺拔刚劲且不失圆润。',
    relatedMotionIds: ['arm-tuozhang'],
    relatedLessonIds: ['cl-jx-03'],
  },
  {
    term: '剑指',
    pinyin: 'jiànzhǐ',
    system: 'classical-shenyun',
    definition:
      '武舞与古典舞常见手型：食指与中指并拢挺直延伸、无名指与小指屈扣掌心、拇指轻压无名指指节，常用于剑舞与飒爽英气身段。',
    relatedLessonIds: ['cl-jx-03'],
  },
  {
    term: '丹田气',
    pinyin: 'dāntiánqì',
    system: 'classical-shenyun',
    definition:
      '古典舞身韵的呼吸发力中枢（约脐下三指深层核心处），一切提沉吐纳与肢体发力皆由此生发、再沿脊柱传导至指尖梢节。',
    relatedMotionIds: ['sy-tichen'],
    relatedLessonIds: ['fd-bda-classical-overview', 'cl-sy-02'],
  },
  {
    term: '寸劲',
    pinyin: 'cùnjìn',
    system: 'classical-shenyun',
    definition:
      '在极短空间距离内蓄力并果断释放的干脆弹性劲力，常用于古典舞亮相定格、眼神聚焦与腕指小巧点位，使柔美舞姿兼具筋骨。',
    relatedMotionIds: ['sy-xiaowuhua', 'arm-shanbang'],
    relatedLessonIds: ['fd-chinese-instruments', 'cl-sy-01'],
  },
  {
    term: '亮相',
    pinyin: 'liàngxiàng',
    system: 'classical-shenyun',
    definition:
      '源自传统戏曲的瞬间凝练定格：在一连串流动动作尾声由留头甩头、眼神聚焦与饱满舞姿戛然而止，如水墨画落款印章般定神。',
    relatedMotionIds: ['arm-shunfengqi', 'pos-dayebu'],
    relatedLessonIds: ['fd-opera-to-modern', 'cl-sy-03'],
  },
  {
    term: '眼法',
    pinyin: 'yǎnfǎ',
    system: 'classical-shenyun',
    definition:
      '眼神的聚散、追随、远眺、留视与转瞬定焦技巧；中国舞讲“眼为心苗”，眼法生动方能让手位与身段真正“活”起来。',
    relatedMotionIds: ['arm-shanbang'],
    relatedLessonIds: ['fd-bda-classical-overview', 'cl-sy-03'],
  },
  {
    term: '平圆',
    pinyin: 'píngyuán',
    system: 'classical-shenyun',
    definition:
      '在水平横截面运行的圆弧轨迹（如云手手臂流转与水平绕腰），赋予古典舞宽阔绵延、如波纹荡漾的横向流动感。',
    relatedMotionIds: ['sy-yunshou'],
    relatedLessonIds: ['fd-opera-to-modern', 'cl-sy-10', 'cl-sy-14'],
  },
  {
    term: '立圆',
    pinyin: 'lìyuán',
    system: 'classical-shenyun',
    definition:
      '在垂直纵截面运行的圆弧轨迹（如风火轮、摇臂与大立圆划臂），赋予动作上下起伏、气势舒展的纵深张力。',
    relatedMotionIds: ['sy-fenghuolun', 'sy-yaobi'],
    relatedLessonIds: ['fd-grading-levels-11-13', 'cl-sy-10', 'cl-sy-18'],
  },
  {
    term: '8字圆',
    pinyin: 'bāzìyuán',
    system: 'classical-shenyun',
    definition:
      '由两个反向相连的圆弧交错构成的“∞”字空间轨迹（常见于双晃手、盘腕与云手过渡），集中体现中国舞终始往复、生生不息的曲线哲学。',
    relatedMotionIds: ['sy-huangshou', 'sy-panwan'],
    relatedLessonIds: ['cl-sy-10', 'cl-sy-15'],
  },
  {
    term: '起法儿',
    pinyin: 'qǐfǎr',
    system: 'classical-shenyun',
    definition:
      '正式动作发生之前由气息引领、往往朝反方向或下沉处做的微小预备动势（如欲升先沉、欲左先右），是消除动作突兀僵硬的秘密钥匙。',
    relatedMotionIds: ['sy-tichen'],
    relatedLessonIds: ['fd-counting-beats', 'cl-sy-02'],
  },
  {
    term: '子午线',
    pinyin: 'zǐwǔxiàn',
    system: 'classical-shenyun',
    definition:
      '舞台与身体斜角对称交错的美学轴线，常用于指导躯干面向 2 点/8 点而视线反向呼应的立体空间构图。',
    relatedMotionIds: ['pos-dingzi'],
    relatedLessonIds: ['fd-stage-positions', 'cl-sy-03'],
  },
  {
    term: '含胸收肋',
    pinyin: 'hánxiōng shōulèi',
    system: 'classical-shenyun',
    definition:
      '胸骨微向内涵养、下肋轻收而不僵硬耸肩驼背的上躯状态，既避免肋骨外翻塌腰，又为身韵“含、沉”蓄积舒展空间。',
    relatedMotionIds: ['sy-hantian'],
    relatedLessonIds: ['fd-posture-check', 'cl-sy-06'],
  },
  {
    term: '气口',
    pinyin: 'qìkǒu',
    system: 'classical-shenyun',
    definition:
      '乐句与动作转换之际短暂而清晰的内在换气停顿，宛如书法行笔间的提按顿挫，让整段舞蹈疏密有致、耐人寻味。',
    relatedMotionIds: ['sy-tichen', 'sy-yunshou'],
    relatedLessonIds: ['fd-breath-phrasing'],
  },
  {
    term: '韵律感',
    pinyin: 'yùnlǜgǎn',
    system: 'classical-shenyun',
    definition:
      '呼吸、劲头、快慢伸缩与音乐情绪高度契合所生发的内在流动美感，是从“会做体操动作”跨入“跳出中国舞”的关键分界。',
    relatedLessonIds: ['fd-breath-phrasing', 'cl-sy-01'],
  },
  {
    term: '行云流水',
    pinyin: 'xíngyún liúshuǐ',
    system: 'classical-shenyun',
    definition:
      '形容中国古典舞动作绵延圆润、起承转合无雕琢痕迹的高阶流畅质感，依靠腰轴旋转与连续呼吸贯通全身。',
    relatedMotionIds: ['sy-yunshou', 'sy-huangshou'],
    relatedLessonIds: ['cl-sy-14', 'cl-sy-21'],
  },
  {
    term: '刚柔相济',
    pinyin: 'gāngróu xiāngjì',
    system: 'classical-shenyun',
    definition:
      '中国舞核心劲力美学：柔中有骨不软塌，刚中有韧不僵硬，在一放一收、一冲一靠的张力对比中展现东方气度。',
    relatedMotionIds: ['sy-chongkao', 'sy-fenghuolun'],
    relatedLessonIds: ['fd-bda-classical-overview', 'cl-sy-20'],
  },
  {
    term: '移',
    pinyin: 'yí',
    system: 'classical-shenyun',
    definition:
      '身韵七大核心元素之一：骨盆下盘稳住不动，以腰为轴带动胸腔与上身沿水平线向左右平行轻移，如垂柳拂风。',
    relatedMotionIds: ['sy-yi'],
    relatedLessonIds: ['cl-sy-07'],
  },
  {
    term: '拳（古典舞）',
    pinyin: 'quán',
    system: 'classical-shenyun',
    definition:
      '中国古典舞男女有别的基本手型：女拳空心轻握（拇指食指相搭、余指内扣）；男拳四指紧握、拇指压于食指中节、腕微里扣，常用于提襟手位。',
    relatedMotionIds: ['arm-tijin'],
    relatedLessonIds: ['fd-bda-classical-overview', 'cl-jx-03'],
  },

  // =========================================================================
  // 5. hantang — 汉唐古典舞历史与基础语汇 (12 条，零重叠 @classical §4)
  // =========================================================================
  {
    term: '盘鼓舞',
    pinyin: 'pángǔwǔ',
    system: 'hantang',
    definition:
      '汉代极具代表性的宫廷与百戏乐舞，舞者在置地的盘、鼓之上踏步腾跃、长袖翻飞，成为当代汉唐古典舞创作的重要历史文物灵感。',
    relatedLessonIds: ['fd-ancient-history', 'cl-ht-01'],
  },
  {
    term: '汉代百戏',
    pinyin: 'Hàndài bǎixì',
    system: 'hantang',
    definition:
      '秦汉兴盛的综合性民间与宫廷表演艺术，融合乐舞、杂技、武术与幻术，其长袖舞、巾舞与盘鼓舞极大拓展了古代舞蹈技巧疆界。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '盛唐乐舞',
    pinyin: 'Shèngtáng yuèwǔ',
    system: 'hantang',
    definition:
      '隋唐时期兼收中原礼乐与西域胡风而达到古代艺术巅峰的乐舞总貌，雍容豪迈、开放流丽，是汉唐古典舞美学溯源的核心高峰。',
    relatedLessonIds: ['fd-ancient-history', 'fd-bda-hantang-dunhuang'],
  },
  {
    term: '长袖舞',
    pinyin: 'chángxiùwǔ',
    system: 'hantang',
    definition:
      '以修长丝绸衣袖延展手臂空间线条的汉唐经典舞种，借甩、扬、绕、搭之袖姿放大呼吸韵律，素有“长袖善舞”之美誉。',
    relatedLessonIds: ['fd-bda-hantang-dunhuang', 'cl-ht-07'],
  },
  {
    term: '折腰',
    pinyin: 'zhéyāo',
    system: 'hantang',
    definition:
      '汉代乐舞文献与陶俑中频繁记载的经典腰部屈伸倾斜美态（如“翘袖折腰”）；成人入门学习应重胸腰斜线意韵而非强折下腰椎。',
    relatedLessonIds: ['fd-bda-hantang-dunhuang', 'cl-ht-07'],
  },
  {
    term: '平踏步',
    pinyin: 'píngtàbù',
    system: 'hantang',
    definition:
      '汉唐古典舞中松膝沉稳、脚掌踏实触地前行的古朴行步方式，打破芭蕾式向上拔高，传递大汉沉雄端雅的地面质感。',
    relatedMotionIds: ['pos-tabu'],
    relatedLessonIds: ['cl-ht-06'],
  },
  {
    term: '垂手立',
    pinyin: 'chuíshǒulì',
    system: 'hantang',
    definition:
      '垂肩含胸、双臂松弛垂落而指尖含韵的古朴站姿审美，映照汉代陶俑沉静内敛的雕塑气韵。',
    relatedLessonIds: ['cl-ht-02'],
  },
  {
    term: '托天掌',
    pinyin: 'tuōtiānzhǎng',
    system: 'hantang',
    definition:
      '掌心向上徐徐舒展擎举的古雅臂姿意象，体现汉唐乐舞仰观天宇、大气雍容的礼乐格局。',
    relatedMotionIds: ['arm-tuozhang'],
    relatedLessonIds: ['fd-ancient-history', 'cl-ht-04'],
  },
  {
    term: '陶俑舞姿',
    pinyin: 'táoyǒng wǔzī',
    system: 'hantang',
    definition:
      '出土汉唐彩绘舞俑定格的弯腰、扬袖、侧倾与踏步瞬态，是孙颖教授创立汉唐古典舞体系时进行历史动态破译的关键实物依据。',
    relatedLessonIds: ['fd-bda-hantang-dunhuang', 'cl-ht-01'],
  },
  {
    term: '画像石乐舞',
    pinyin: 'huàxiàngshí yuèwǔ',
    system: 'hantang',
    definition:
      '镌刻于汉代石阙与墓室壁面的百戏乐舞石刻图景，真实记录了建鼓、盘鼓、长袖与七盘舞等汉代经典动态构图。',
    relatedLessonIds: ['fd-ancient-history', 'fd-bda-hantang-dunhuang'],
  },
  {
    term: '霓裳羽衣舞',
    pinyin: 'Nícháng Yǔyī Wǔ',
    system: 'hantang',
    definition:
      '唐代最负盛名的宫廷软舞大曲，融中原雅韵与西域婆罗门曲调，以羽衣飘逸、乐段由散序渐入急拍著称，白居易曾作长诗详记。',
    relatedLessonIds: ['fd-ancient-history'],
  },
  {
    term: '楚腰',
    pinyin: 'Chǔyāo',
    system: 'hantang',
    definition:
      '源于先秦楚地至汉代“细腰善舞”的审美传统与当代汉唐古典舞经典舞姿意象，展现柔韧纤秀而充满内在控制的躯干曲线。',
    relatedLessonIds: ['fd-bda-hantang-dunhuang', 'cl-ht-07'],
  },

  // =========================================================================
  // 6. dunhuang — 敦煌舞源流与壁画语汇 (12 条，零重叠 @classical §4)
  // =========================================================================
  {
    term: '飞天',
    pinyin: 'fēitiān',
    system: 'dunhuang',
    definition:
      '敦煌莫高窟壁画中凌空散花、奏乐飞翔的经典艺术形象，衣袂飘带凌风卷舒，是高金荣教授破译敦煌舞空灵美学的核心原型之一。',
    relatedLessonIds: ['fd-bda-hantang-dunhuang', 'cl-dh-01'],
  },
  {
    term: '莫高窟壁画',
    pinyin: 'Mògāokū bìhuà',
    system: 'dunhuang',
    definition:
      '甘肃敦煌莫高窟绵延千年的石窟艺术宝库，保存了数千身飞天、伎乐天与经变乐舞图像，构成敦煌舞教学体系最直接的视觉源泉。',
    relatedLessonIds: ['fd-bda-hantang-dunhuang', 'cl-dh-01'],
  },
  {
    term: '经变画乐舞',
    pinyin: 'jīngbiànhuà yuèwǔ',
    system: 'dunhuang',
    definition:
      '莫高窟盛唐壁画中宏大净土经变场景里的中心舞伎与天宫乐队图像，生动记录了胡旋、长绸与反弹琵琶等盛唐丝路乐舞奇观。',
    relatedLessonIds: ['fd-bda-hantang-dunhuang', 'cl-dh-01'],
  },
  {
    term: '长绸舞',
    pinyin: 'chángchóuwǔ',
    system: 'dunhuang',
    definition:
      '借数米飘逸彩绸在空中甩绕出流云弧线的敦煌舞经典道具形式，以动写静、化壁画静态飘带为舞台流动的视觉诗篇。',
    relatedLessonIds: ['fd-bda-hantang-dunhuang'],
  },
  {
    term: '莲花手姿',
    pinyin: 'liánhuā shǒuzī',
    system: 'dunhuang',
    definition:
      '参照敦煌舞手姿谱系及佛教壁画印相提炼的柔美指掌造型，手指错落如初绽莲瓣、腕部棱角清晰，传递慈悲端庄与空灵神性。',
    relatedLessonIds: ['cl-dh-03'],
  },
  {
    term: '金刚力士',
    pinyin: 'jīngāng lìshì',
    system: 'dunhuang',
    definition:
      '莫高窟彩塑与壁画中的护法力士形象，宽肩怒目、筋骨雄浑，启发了敦煌舞男子教材中刚健威武的棱角体态与爆发劲力。',
    relatedLessonIds: ['cl-dh-01'],
  },
  {
    term: '供养人舞姿',
    pinyin: 'gòngyǎngrén wǔzī',
    system: 'dunhuang',
    definition:
      '源自石窟中虔诚献花、礼拜的供养人图像，动作克制端庄、眼神低垂恬静，展现敦煌舞除热烈伎乐之外沉静典雅的一面。',
    relatedLessonIds: ['cl-dh-01'],
  },
  {
    term: '壁画动态破译',
    pinyin: 'bìhuà dòngtài pòyì',
    system: 'dunhuang',
    definition:
      '高金荣教授于 1980 年在甘肃省艺术学校创立敦煌舞时的核心方法论：将石窟静态瞬间的头、手、腰、胯、脚形态还原为符合人体规律的连贯动态教材。',
    relatedLessonIds: ['fd-bda-hantang-dunhuang', 'cl-dh-01'],
  },
  {
    term: '丝路乐舞',
    pinyin: 'sīlù yuèwǔ',
    system: 'dunhuang',
    definition:
      '古代丝绸之路上中原礼乐与西域、印度、中亚音乐舞蹈深度交融的璀璨结晶，孕育了敦煌壁画多姿多彩、开放包容的肢体语言。',
    relatedLessonIds: ['fd-ancient-history', 'fd-bda-hantang-dunhuang'],
  },
  {
    term: '多棱多角',
    pinyin: 'duōléng duōjiǎo',
    system: 'dunhuang',
    definition:
      '敦煌舞极具辨识度的手臂与腕肘造型特征：与身韵纯圆滑弧线不同，常通过屈肘、折腕与棱角分明的几何线条复刻壁画异域神采。',
    relatedLessonIds: ['cl-dh-04'],
  },
  {
    term: '垂腿坐姿',
    pinyin: 'chuítuǐ zuòzī',
    system: 'dunhuang',
    definition:
      '敦煌壁画菩萨与伎乐天常见的优雅高坐与半跏趺意象，双腿错落舒展配合微倾躯干，呈现从容慈和的石窟雕塑感。',
    relatedLessonIds: ['cl-dh-02'],
  },
  {
    term: '翘趾勾脚',
    pinyin: 'qiàozhǐ gōujiǎo',
    system: 'dunhuang',
    definition:
      '敦煌舞赤足训练中的典型足部神态：脚踝回勾同时脚趾灵敏上翘，刻意打破常规绷直脚背的平滑线条，精准贴合敦煌壁画韵致。',
    relatedMotionIds: ['jx-goubeng'],
    relatedLessonIds: ['fd-bda-hantang-dunhuang', 'cl-dh-05'],
  },

  // =========================================================================
  // 7. folk — 民族民间舞总纲、流派总称与标志乐器 (22 条，零重叠 @folk §4)
  // =========================================================================
  {
    term: '中国民族民间舞',
    pinyin: 'Zhōngguó mínzú mínjiānwǔ',
    system: 'folk',
    definition:
      '扎根中华 56 个民族与各地风土民俗的活态传统舞蹈体系，经北京舞蹈学院潘志涛等几代专家采风整理，形成汉族与多少数民族并重的学院经典教材。',
    relatedLessonIds: ['fd-dance-taxonomy', 'fd-bda-folk-grading-overview'],
  },
  {
    term: '元素教学法',
    pinyin: 'yuánsù jiàoxuéfǎ',
    system: 'folk',
    definition:
      '北京舞蹈学院中国民族民间舞系核心教学法：把各民族最具代表性的动律、体态与步伐拆解提炼为独立元素单元，由简入繁过渡至组合与剧目。',
    relatedLessonIds: ['fd-bda-folk-grading-overview'],
  },
  {
    term: '田野采风',
    pinyin: 'tiányě cǎifēng',
    system: 'folk',
    definition:
      '舞蹈教育与编创者深入乡村、高原、草原与节庆现场向民间老艺人学习采录原生态舞步与民俗文化的研究实践，是北舞“从民间来，到民间去”的根基。',
    relatedLessonIds: ['fd-bda-folk-grading-overview'],
  },
  {
    term: '东北秧歌',
    pinyin: 'Dōngběi yāngge',
    system: 'folk',
    definition:
      '流传于辽、吉、黑三省的汉族代表性民间舞，以“稳中浪、浪中俏、艮劲儿”与精巧红手绢花闻名，2/4 拍唢呐锣鼓欢快泼辣。',
    relatedMotionIds: ['fk-db-qiantibu', 'fk-db-raohua'],
    relatedLessonIds: ['fd-bda-folk-grading-overview', 'fk-db-01'],
  },
  {
    term: '胶州秧歌',
    pinyin: 'Jiāozhōu yāngge',
    system: 'folk',
    definition:
      '山东三大秧歌之一，流传于山东胶州一带，以“拧、碾、抻、韧、扭”动律与含蓄泼辣的北方“三道弯”体态著称，常用折扇与手绢。',
    relatedMotionIds: ['fk-jz-niu'],
    relatedLessonIds: ['fk-sd-01', 'fk-sd-02'],
  },
  {
    term: '云南花灯',
    pinyin: 'Yúnnán huādēng',
    system: 'folk',
    definition:
      '流传于云南各地的汉族与西南多民族文化交融民间舞，讲求“不崴不成灯”，以轻盈细碎步法、小扇手帕与俏皮眉眼顾盼著称。',
    relatedMotionIds: ['fk-hd-wai'],
    relatedLessonIds: ['fk-hd-01', 'fk-hd-02'],
  },
  {
    term: '安徽花鼓灯',
    pinyin: 'Ānhuī huāgǔdēng',
    system: 'folk',
    definition:
      '流传于淮河两岸、被誉为“东方芭蕾”的汉族民间舞，分女角“兰花”与男角“鼓架子”，以急缓对比鲜明、倾拧灵动与“溜得起、刹得住”闻名。',
    relatedLessonIds: ['fk-hgd-01', 'fk-hgd-02'],
  },
  {
    term: '藏族舞',
    pinyin: 'Zàngzúwǔ',
    system: 'folk',
    definition:
      '孕育于青藏高原的民族舞蹈，以微前倾松胯体态、重拍在下的弹性膝部颤动为根基，三大主流形式为弦子、锅庄与堆谐（藏族踢踏）。',
    relatedMotionIds: ['fk-zang-xianzi', 'fk-zang-guozhuang'],
    relatedLessonIds: ['fd-bda-folk-grading-overview', 'fk-zz-01'],
  },
  {
    term: '蒙古族舞',
    pinyin: 'Ménggǔzúwǔ',
    system: 'folk',
    definition:
      '源自草原游牧与马背生活的民族舞蹈，体态挺胸拔背微后仰、豪迈开阔，以肩部（硬肩/柔肩/抖肩）、柔臂、硬腕与矫健马步最具辨识度。',
    relatedMotionIds: ['fk-meng-yingjian', 'fk-meng-roubi'],
    relatedLessonIds: ['fd-bda-folk-grading-overview', 'fk-mg-01'],
  },
  {
    term: '维吾尔族舞',
    pinyin: 'Wéiwú’ěrzúwǔ',
    system: 'folk',
    definition:
      '丝路绿洲的明快歌舞艺术，昂首挺胸立腰微仰、眼神传情，以达卜手鼓附点切分节奏配移颈、微颤垫步、摇身点颤与手腕花闻名。',
    relatedMotionIds: ['fk-wei-yijing', 'fk-wei-dianbu'],
    relatedLessonIds: ['fd-regional-rhythms', 'fk-ww-01'],
  },
  {
    term: '朝鲜族舞',
    pinyin: 'Cháoxiǎnzúwǔ',
    system: 'folk',
    definition:
      '崇尚外柔内刚、含蓄圆润的民族舞蹈，以丹田呼吸引领全身（“无呼吸不动作”），严格随古格里（12/8 拍）等传统“长短”节奏起落。',
    relatedMotionIds: ['fk-chx-huxi', 'fk-chx-gugeli'],
    relatedLessonIds: ['fd-regional-rhythms', 'fk-cx-01'],
  },
  {
    term: '傣族舞',
    pinyin: 'Dǎizúwǔ',
    system: 'folk',
    definition:
      '澜沧江畔水乡孕育的柔美舞种，以重拍在下的柔和膝部屈伸、一顺边步态、孔雀手型与热带自然灵动的傣族三道弯蜚声中外。',
    relatedMotionIds: ['fk-dai-sandaowan', 'fk-dai-kongque'],
    relatedLessonIds: ['fd-dance-taxonomy', 'fk-dz-01'],
  },
  {
    term: '动律',
    pinyin: 'dònglǜ',
    system: 'folk',
    definition:
      '决定某一民族民间舞独特韵味的底层周期性发力与身体波动规律（如藏族膝颤、云南花灯的崴、朝鲜族呼吸屈伸、维族细密微颤）。',
    relatedLessonIds: ['fd-bda-folk-grading-overview'],
  },
  {
    term: '道具舞',
    pinyin: 'dàojùwǔ',
    system: 'folk',
    definition:
      '借手绢、折扇、长袖、鼓棒、酒盅、筷子、长鼓等生活或礼俗器物延伸肢体表现力的民间舞形态，强调“人物合一、以身带器”。',
    relatedMotionIds: ['fk-db-raohua'],
    relatedLessonIds: ['fd-bda-folk-grading-overview', 'fk-db-04'],
  },
  {
    term: '民俗文化',
    pinyin: 'mínsú wénhuà',
    system: 'folk',
    definition:
      '涵盖地理气候、服饰鞋履、农牧劳作、岁时节庆与礼仪信仰的生活土壤；理解民俗背景是跳准民族民间舞体态与神韵的源头活水。',
    relatedLessonIds: ['fd-bda-folk-grading-overview'],
  },
  {
    term: '唢呐',
    pinyin: 'suǒnà',
    system: 'folk',
    definition:
      '音色高亢嘹亮、穿透力极强的中国传统双簧吹管乐器，与堂鼓锣镲相配，是东北秧歌与山东秧歌等北方社火庆典不可或缺的灵魂之声。',
    relatedLessonIds: ['fd-chinese-instruments'],
  },
  {
    term: '马头琴',
    pinyin: 'mǎtóuqín',
    system: 'folk',
    definition:
      '蒙古族最具代表性的拉弦乐器，琴首雕马头、音色浑厚苍茫如草原长风，既可奏悠长舒缓的长调，也能拉出骏马驰骋的矫健节奏。',
    relatedMotionIds: ['fk-meng-roubi'],
    relatedLessonIds: ['fd-chinese-instruments', 'fk-mg-01'],
  },
  {
    term: '长鼓',
    pinyin: 'chánggǔ',
    system: 'folk',
    definition:
      '朝鲜族传统双面细腰打击乐器（又称杖鼓），左手拍鼓面低沉浑厚、右手持细竹鞭击鼓边清脆灵动，精准掌控古格里等“长短”呼吸脉搏。',
    relatedMotionIds: ['fk-chx-gugeli'],
    relatedLessonIds: ['fd-chinese-instruments', 'fk-cx-01'],
  },
  {
    term: '葫芦丝',
    pinyin: 'húlusī',
    system: 'folk',
    definition:
      '西南地区尤其是傣族极具代表性的簧管吹奏乐器，音色圆润柔美、如溪水轻淌，常与象脚鼓、铓锣合奏衬托傣族舞的宁静灵动。',
    relatedMotionIds: ['fk-dai-sandaowan'],
    relatedLessonIds: ['fd-chinese-instruments', 'fk-dz-01'],
  },
  {
    term: '热巴鼓',
    pinyin: 'rèbāgǔ',
    system: 'folk',
    definition:
      '藏族“热巴”流浪艺人歌舞中使用的单柄扁圆铃鼓，舞者左手持鼓、右手挥弯槌边击边舞，融鼓技、旋转与欢快步法于一体。',
    relatedLessonIds: ['fk-zz-01'],
  },
  {
    term: '跑马步',
    pinyin: 'pǎomǎbù',
    system: 'folk',
    definition:
      '蒙古族舞模拟骏马驰骋的欢快行进步法，下盘稳健弹跳、上身挺拔稳如骑手、脚步切分感鲜明，多配合 2/4 拍明快伴奏。',
    relatedMotionIds: ['fk-meng-yingjian'],
    relatedLessonIds: ['fd-music-meters', 'fk-mg-05'],
  },
  {
    term: '前踢步',
    pinyin: 'qiántībù',
    system: 'folk',
    definition:
      '东北秧歌最具代表性的基本步伐：以膝部弹性微颤为动律根基，动力脚在 2/4 拍明快重音下脆亮向前踢出，上身松弛微倾、透出“稳中浪”质感。',
    relatedMotionIds: ['fk-db-qiantibu'],
    relatedLessonIds: ['fd-bda-folk-grading-overview', 'fk-db-02'],
  },
  {
    term: '稳中浪',
    pinyin: 'wěn zhōng làng',
    system: 'folk',
    definition:
      '东北秧歌的核心审美动律口诀：脚下稳健扎根大地，腰胯与上身在膝部颤动中泛起俏皮舒展的浪劲儿，做到“稳中浪、浪中俏”。',
    relatedMotionIds: ['fk-db-qiantibu', 'fk-db-raohua'],
    relatedLessonIds: ['fk-db-01'],
  },
  {
    term: '鼓子秧歌',
    pinyin: 'Gǔzi yāngge',
    system: 'folk',
    definition:
      '山东三大秧歌之一，盛行于鲁北商河一带，设伞、鼓、棒、花、丑五大行当，体态粗犷下沉，讲究“稳、沉、伸、韧”，阳刚气势磅礴。',
    relatedLessonIds: ['fk-sd-01', 'fk-sd-04'],
  },
  {
    term: '海阳秧歌',
    pinyin: 'Hǎiyáng yāngge',
    system: 'folk',
    definition:
      '山东三大秧歌之一，流传于胶东海阳沿海地区，体态挺拔开阔、大开大合、跑扭结合，兼具海滨节庆的欢腾豪放与武术动势。',
    relatedLessonIds: ['fk-sd-01', 'fk-sd-05'],
  },
  {
    term: '弦子',
    pinyin: 'xiánzi',
    system: 'folk',
    definition:
      '藏族三大主流歌舞形式之一（以巴塘、芒康弦子最具代表），伴牛角胡或二胡悠扬拉奏，舞步拖靠连绵、长袖柔和甩撩，优雅舒展。',
    relatedMotionIds: ['fk-zang-xianzi'],
    relatedLessonIds: ['fd-bda-folk-grading-overview', 'fk-zz-03'],
  },
  {
    term: '锅庄',
    pinyin: 'guōzhuāng',
    system: 'folk',
    definition:
      '藏族三大主流歌舞形式之一，意为“圆圈歌舞”，农区牧区广为流传，分慢板抒情与快板欢腾，步伐踏实粗犷、甩袖豪迈热情。',
    relatedMotionIds: ['fk-zang-guozhuang'],
    relatedLessonIds: ['fd-grading-levels-11-13', 'fk-zz-04'],
  },
  {
    term: '硬肩',
    pinyin: 'yìngjiān',
    system: 'folk',
    definition:
      '蒙古族舞最具辨识度的核心肩部元素：颈部与躯干稳立不动，单侧或双侧肩关节短促果断地向前弹推、向后弹性收回，尽显草原筋骨与豪迈。',
    relatedMotionIds: ['fk-meng-yingjian'],
    relatedLessonIds: ['fd-bda-folk-grading-overview', 'fk-mg-02'],
  },
  {
    term: '柔臂',
    pinyin: 'róubì',
    system: 'folk',
    definition:
      '蒙古族舞标志性上肢动律：由肩发力依次经大臂、肘、小臂、手腕传导至指尖，如风拂草浪与鸿雁展翅般连绵起伏。',
    relatedMotionIds: ['fk-meng-roubi'],
    relatedLessonIds: ['fk-mg-03'],
  },
  {
    term: '马步',
    pinyin: 'mǎbù',
    system: 'folk',
    definition:
      '蒙古族舞模拟骑马驰骋与勒马姿态的基础步伐与下盘形态，强调重拍稳健起伏、膝踝富有弹性且上身端庄挺拔。',
    relatedMotionIds: ['fk-meng-yingjian'],
    relatedLessonIds: ['fk-mg-05'],
  },
  {
    term: '硬腕',
    pinyin: 'yìngwàn',
    system: 'folk',
    definition:
      '蒙古族舞经典腕部元素（常配提压腕发力）：平掌发力干脆利落、腕关节清晰提压弹动，常用于策马扬鞭与端酒托碗等生活化舞姿。',
    relatedMotionIds: ['fk-meng-yingjian'],
    relatedLessonIds: ['fk-mg-04'],
  },
  {
    term: '移颈',
    pinyin: 'yíjǐng',
    system: 'folk',
    definition:
      '维吾尔族舞最富魅力的招牌技巧：双肩稳定下沉不动，头部沿水平面精准左右平移（不可歪头斜脑），配合明媚眼神顾盼生辉。',
    relatedMotionIds: ['fk-wei-yijing'],
    relatedLessonIds: ['fk-ww-02'],
  },
  {
    term: '垫步',
    pinyin: 'diànbù',
    system: 'folk',
    definition:
      '维吾尔族舞核心行进步法：双膝靠拢伴细密弹性微颤，契合达卜手鼓弱拍起、强拍落的切分鼓点轻盈前行，上身昂首稳立。',
    relatedMotionIds: ['fk-wei-dianbu'],
    relatedLessonIds: ['fd-chinese-instruments', 'fk-ww-03'],
  },
  {
    term: '古格里长短',
    pinyin: 'gǔgélǐ chángduǎn',
    system: 'folk',
    definition:
      '朝鲜族舞最经典的传统“长短（장단）”节奏之一（绝非藏族）：传统拍号为 12/8 拍复合四拍，每大拍含柔和三连音呼吸起伏，端庄圆润。',
    relatedMotionIds: ['fk-chx-gugeli'],
    relatedLessonIds: ['fd-regional-rhythms', 'fk-cx-03'],
  },
  {
    term: '鹤步',
    pinyin: 'hèbù',
    system: 'folk',
    definition:
      '朝鲜族舞代表性高雅步法：吸气提膝轻步前伸、脚跟先柔和触地再由全脚掌滚动过渡重心，如白鹤涉水般沉静轻盈。',
    relatedMotionIds: ['fk-chx-gugeli'],
    relatedLessonIds: ['fk-cx-05'],
  },
  {
    term: '孔雀手',
    pinyin: 'kǒngquèshǒu',
    system: 'folk',
    definition:
      '傣族舞核心雕塑手型：以拇指与食指轻抵或屈折配合其余三指舒展如羽，演化出掌形、嘴形、爪形等灵动变化，活现孔雀神韵。',
    relatedMotionIds: ['fk-dai-kongque'],
    relatedLessonIds: ['fk-dz-04'],
  },
  {
    term: '三道弯（傣族）',
    pinyin: 'sāndàowān (Dǎizú)',
    system: 'folk',
    definition:
      '傣族舞标志性曲线体态：在一顺边与重拍在下的柔和屈伸基础上，借头倾、胸移、胯顶形成宛若孔雀与流水般的自然热带 S 形美态。',
    relatedMotionIds: ['fk-dai-sandaowan'],
    relatedLessonIds: ['fd-dance-taxonomy', 'fk-dz-02'],
  },
];
