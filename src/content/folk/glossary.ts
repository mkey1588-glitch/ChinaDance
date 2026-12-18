import type { GlossaryEntry } from '@/core/types';

/**
 * 中国民族民间舞专项术语辞典（65 条）
 * 已与 @foundation 核心总纲词典（181 条）及 @classical 专项词典严格去重，确保全站零重名。
 */
export const glossary: GlossaryEntry[] = [
  // ── 东北秧歌（7 条） ────────────────────────────────────────────
  {
    term: '艮劲',
    pinyin: 'gèn jìn',
    system: 'folk',
    definition:
      '东北秧歌核心质感之一，指动作内含韧性与弹性顿点，收放干脆利落却留有余味，刚而不僵、柔而不散，展现关东人的爽朗与耐品风韵。',
    relatedMotionIds: ['fk-db-qiantibu', 'fk-db-raohua'],
    relatedLessonIds: ['fk-db-01', 'fk-db-05'],
  },
  {
    term: '手绢花',
    pinyin: 'shǒu juàn huā',
    system: 'folk',
    definition:
      '东北秧歌标志性道具技巧统称，借助手腕松弛画圆与指尖灵巧拨动，使八角红绸手绢呈现出片花、绕花、抛花、掖花等丰富视觉造型。',
    relatedMotionIds: ['fk-db-raohua'],
    relatedLessonIds: ['fk-db-04', 'fk-db-06'],
  },
  {
    term: '片花',
    pinyin: 'piàn huā',
    system: 'folk',
    definition:
      '手绢花基础技法之一，指手指轻托或轻捻手绢中心，通过手腕水平画小圆产生均匀离心力，使手绢在水平面平展成圆盘般连续旋转。',
    relatedMotionIds: ['fk-db-raohua'],
    relatedLessonIds: ['fk-db-04'],
  },
  {
    term: '里外绕花',
    pinyin: 'lǐ wài rào huā',
    system: 'folk',
    definition:
      '东北秧歌手绢立体绕转技巧，以沉肩坠肘为基础，通过手腕由外向内（里绕）与由内向外（外绕）的连续 8 字翻转，带动手绢画出灵动立圆花纹。',
    relatedMotionIds: ['fk-db-raohua'],
    relatedLessonIds: ['fk-db-04', 'fk-db-06'],
  },
  {
    term: '十字步',
    pinyin: 'shí zì bù',
    system: 'folk',
    definition:
      '汉族民间舞经典四拍行进步伐，双脚依次完成迈前、斜前交叉、后撤、回并/点地，足迹形似「十」字，在东北与山东秧歌中用于走相铺垫与情绪渲染。',
    relatedMotionIds: ['fk-db-qiantibu'],
    relatedLessonIds: ['fk-db-03', 'fk-db-06'],
  },
  {
    term: '后踢步',
    pinyin: 'hòu tī bù',
    system: 'folk',
    definition:
      '东北秧歌踢步家族成员之一，主力腿弹性颤膝，动力腿向后轻快小幅勾踢并配合上身微前迎，表现出泼辣机灵的俏皮神采。',
    relatedMotionIds: ['fk-db-qiantibu'],
    relatedLessonIds: ['fk-db-02'],
  },
  {
    term: '走相',
    pinyin: 'zǒu xiàng',
    system: 'folk',
    definition:
      '东北秧歌中融汇地域性格、腰胯晃动、肩胸呼应与生动眼神的行进姿态，强调脚稳腰浪、神态鲜活，使普通步伐充满关东生活气息。',
    relatedMotionIds: ['fk-db-qiantibu'],
    relatedLessonIds: ['fk-db-03'],
  },

  // ── 山东三大秧歌（11 条） ────────────────────────────────────────
  {
    term: '胶州三道弯',
    pinyin: 'jiāo zhōu sān dào wān',
    system: 'folk',
    definition:
      '山东胶州秧歌特有的北方风味「S」形身体曲线，以腰为轴使脚膝、胯部与胸头形成逆向拧转，融含蓄、泼辣与风摆荷叶般的韧劲于一体。',
    relatedMotionIds: ['fk-jz-niu'],
    relatedLessonIds: ['fk-sd-02', 'fk-sd-06'],
  },
  {
    term: '扭拧抻碾韧',
    pinyin: 'niǔ nǐng chēn niǎn rèn',
    system: 'folk',
    definition:
      '胶州秧歌五大核心动律密码：以足底「碾」地为起点，引发腰胯螺旋「拧」转与全身「扭」动，末端保持绵长拉「抻」与充满弹性的「韧」劲。',
    relatedMotionIds: ['fk-jz-niu'],
    relatedLessonIds: ['fk-sd-02', 'fk-sd-07'],
  },
  {
    term: '抬重落轻走漂',
    pinyin: 'tái zhòng luò qīng zǒu piāo',
    system: 'folk',
    definition:
      '对胶州秧歌步法韵味的经典概括：抬腿起势沉实蓄劲，落脚瞬间轻盈柔和无重砸，行进间上身如风摆荷叶般流畅飘逸。',
    relatedMotionIds: ['fk-jz-niu'],
    relatedLessonIds: ['fk-sd-02', 'fk-sd-07'],
  },
  {
    term: '正丁字拧步',
    pinyin: 'zhèng dīng zì nǐng bù',
    system: 'folk',
    definition:
      '胶州秧歌代表性行进步伐，由迈步碾地过渡至后脚轻靠前脚窝收成丁字步，同步伴随腰胯逆向拧抻，步步连绵画出优雅曲线。',
    relatedMotionIds: ['fk-jz-niu'],
    relatedLessonIds: ['fk-sd-03', 'fk-sd-07'],
  },
  {
    term: '碾步',
    pinyin: 'niǎn bù',
    system: 'folk',
    definition:
      '以前脚掌或脚跟在地面顺滑轻碾转动，带动膝髋同步旋转以实现方向切换或蓄力拉抻的秧歌步伐，练习时须微减该脚负荷以防拧伤膝盖。',
    relatedMotionIds: ['fk-jz-niu'],
    relatedLessonIds: ['fk-sd-03', 'fk-sd-07'],
  },
  {
    term: '撇扇',
    pinyin: 'piě shàn',
    system: 'folk',
    definition:
      '胶州秧歌经典扇花技巧，由腰部拧转引领手臂与手腕，饱含「抻与韧」的弹性张力将扇面从胸前柔韧向外斜上方推撇舒展。',
    relatedMotionIds: ['fk-jz-niu'],
    relatedLessonIds: ['fk-sd-03', 'fk-sd-07'],
  },
  {
    term: '伞头',
    pinyin: 'sǎn tóu',
    system: 'folk',
    definition:
      '鲁北商河鼓子秧歌五大传统行当（伞、鼓、棒、花、丑）之首，手执花伞领阵指挥，以推伞、转伞统领全队阵法变换与情绪起伏。',
    relatedMotionIds: ['fk-gz-ning'],
    relatedLessonIds: ['fk-sd-01', 'fk-sd-04'],
  },
  {
    term: '平拧',
    pinyin: 'píng nǐng',
    system: 'folk',
    definition:
      '鼓子秧歌核心发力动律之一，在宽稳半蹲、立背微前倾的根基上，核心内聚后以干脆爆发力驱动胸肩水平拧展，尽显鲁北汉子的威武雄风。',
    relatedMotionIds: ['fk-gz-ning'],
    relatedLessonIds: ['fk-sd-04', 'fk-sd-06'],
  },
  {
    term: '下晃拧',
    pinyin: 'xià huàng nǐng',
    system: 'folk',
    definition:
      '鼓子秧歌腰部复合发力动律，上身在深沉重心基础上经下方厚重弧线晃动并衔接爆发拧转，常配合挥槌击鼓展现浑厚张力。',
    relatedMotionIds: ['fk-gz-ning'],
    relatedLessonIds: ['fk-sd-04'],
  },
  {
    term: '跑扭结合',
    pinyin: 'pǎo niǔ jié hé',
    system: 'folk',
    definition:
      '胶东海阳大秧歌标志性动态风格，打破原地舞动局限，在明快弹性的流动跑动步伐中同步融入大开大合的腰部摆扭与热烈情绪。',
    relatedMotionIds: ['fk-hy-paoniu'],
    relatedLessonIds: ['fk-sd-05', 'fk-sd-06'],
  },
  {
    term: '颤步晃头',
    pinyin: 'chàn bù huàng tóu',
    system: 'folk',
    definition:
      '海阳秧歌男角及欢快段落常用语汇，下肢以富有弹性的轻快颤步行进，配合松弛诙谐的小幅晃头与挥臂换肩，展现胶东海滨的直爽风趣。',
    relatedMotionIds: ['fk-hy-paoniu'],
    relatedLessonIds: ['fk-sd-05'],
  },

  // ── 云南花灯（6 条） ─────────────────────────────────────────────
  {
    term: '崴步',
    pinyin: 'wǎi bù',
    system: 'folk',
    definition:
      '云南花灯灵魂步法与动律（「不崴不成灯」），依靠主力脚掌稳健承重与膝踝柔和屈伸带动腰胯轻巧侧倾拧收，呈现「小、快、灵、俏」风韵，绝非扭伤脚踝。',
    relatedMotionIds: ['fk-hd-wai'],
    relatedLessonIds: ['fk-hd-01', 'fk-hd-02'],
  },
  {
    term: '正崴',
    pinyin: 'zhèng wǎi',
    system: 'folk',
    definition:
      '云南花灯基础崴法之一，重拍落于主力腿微屈下沉，骨盆与上身顺势向主力腿同侧柔和微送，动力脚轻点旁侧，线条流畅灵动。',
    relatedMotionIds: ['fk-hd-wai'],
    relatedLessonIds: ['fk-hd-02', 'fk-hd-05'],
  },
  {
    term: '反崴',
    pinyin: 'fǎn wǎi',
    system: 'folk',
    definition:
      '云南花灯极富俏皮张力的崴法，下盘迈向一侧落步微屈的同时，上身胸肋与视线向反方向轻轻回留半寸，形成欲去还留的戏曲意趣。',
    relatedMotionIds: ['fk-hd-wai'],
    relatedLessonIds: ['fk-hd-02', 'fk-hd-05'],
  },
  {
    term: '吸腿崴',
    pinyin: 'xī tuǐ wǎi',
    system: 'folk',
    definition:
      '云南花灯灵巧单腿步伐，主力腿弹性微蹲稳控，动力腿向旁前上方小幅轻盈勾吸离地，配合腰胯微崴与亮眼定格，如林雀轻跃。',
    relatedMotionIds: ['fk-hd-wai'],
    relatedLessonIds: ['fk-hd-03', 'fk-hd-05'],
  },
  {
    term: '点崴',
    pinyin: 'diǎn wǎi',
    system: 'folk',
    definition:
      '云南花灯轻盈点地步法，主力腿承担九成以上重量并保持细腻微颤，动力脚前脚掌或脚尖在前旁斜后蜻蜓点水般轻触地面即起。',
    relatedMotionIds: ['fk-hd-wai'],
    relatedLessonIds: ['fk-hd-03', 'fk-hd-05'],
  },
  {
    term: '溜滑步',
    pinyin: 'liū huá bù',
    system: 'folk',
    definition:
      '云南花灯行进碎步技巧，双膝维持同一舒适微屈高度不上下颠簸，靠前脚掌贴地轻快交替滑移，使上身如花灯平顺飘行水面。',
    relatedMotionIds: ['fk-hd-wai'],
    relatedLessonIds: ['fk-hd-03', 'fk-hd-05'],
  },

  // ── 安徽花鼓灯（7 条） ───────────────────────────────────────────
  {
    term: '兰花',
    pinyin: 'lán huā',
    system: 'folk',
    definition:
      '安徽花鼓灯中对女角行当的传统美称，融淮河水乡的婀娜柔美与机敏泼辣于一体，常持折扇与手帕，以风柳身段和轻捷步法著称。',
    relatedMotionIds: ['fk-hgd-fengliu'],
    relatedLessonIds: ['fk-hgd-01', 'fk-hgd-05'],
  },
  {
    term: '鼓架子',
    pinyin: 'gǔ jià zi',
    system: 'folk',
    definition:
      '安徽花鼓灯中对男角行当的传统统称，风格粗犷敏捷、爆发力强，常斜背小花鼓或执扇伞演绎矫健步伐与高难技巧，与「兰花」刚柔相映。',
    relatedMotionIds: ['fk-hgd-fengliu'],
    relatedLessonIds: ['fk-hgd-01'],
  },
  {
    term: '风柳',
    pinyin: 'fēng liǔ',
    system: 'folk',
    definition:
      '安徽花鼓灯兰花标志性身段与动律，头、肩胸、腰胯「三节」协调流动，宛如淮河春风中摇曳生姿却内含韧劲的垂柳。',
    relatedMotionIds: ['fk-hgd-fengliu'],
    relatedLessonIds: ['fk-hgd-02', 'fk-hgd-05'],
  },
  {
    term: '溜得起刹得住',
    pinyin: 'liū de qǐ shā de zhù',
    system: 'folk',
    definition:
      '安徽花鼓灯动力学精髓：高速行进时如行云流水般轻捷流畅（「溜得起」），遇锣鼓骤停则靠屈膝缓冲与核心制动瞬间定若雕塑（「刹得住」）。',
    relatedMotionIds: ['fk-hgd-fengliu'],
    relatedLessonIds: ['fk-hgd-02', 'fk-hgd-05'],
  },
  {
    term: '闪身步',
    pinyin: 'shǎn shēn bù',
    system: 'folk',
    definition:
      '安徽花鼓灯极富水乡生活智慧的经典步伐，源自雨后湿滑田埂上脚滑瞬间以腰胯敏捷侧闪并控稳重心的本能动作，虚实相生、灵动巧妙。',
    relatedMotionIds: ['fk-hgd-fengliu'],
    relatedLessonIds: ['fk-hgd-03', 'fk-hgd-05'],
  },
  {
    term: '盘手',
    pinyin: 'pán shǒu',
    system: 'folk',
    definition:
      '安徽花鼓灯及部分汉族民间舞中柔韧细腻的手腕技巧，以腕为轴、兰花指领劲在胸前与颊侧划里外流畅圆弧，常衔接寸劲亮扇。',
    relatedMotionIds: ['fk-hgd-fengliu'],
    relatedLessonIds: ['fk-hgd-04', 'fk-hgd-05'],
  },
  {
    term: '听鼓知舞',
    pinyin: 'tīng gǔ zhī wǔ',
    system: 'folk',
    definition:
      '安徽花鼓灯「乐舞交融」的最高配合境界，舞者熟谙淮河锣鼓经的急缓疏密与骤停信号，以鼓催舞、步随鼓变，形成高度默契的即兴对话。',
    relatedMotionIds: ['fk-hgd-fengliu'],
    relatedLessonIds: ['fk-hgd-01', 'fk-hgd-03'],
  },

  // ── 藏族舞（7 条） ───────────────────────────────────────────────
  {
    term: '膝部颤动',
    pinyin: 'xī bù chàn dòng',
    system: 'folk',
    definition:
      '藏族民间舞一切风格的动力引擎（又称颤膝），以「重拍在下」为准则，膝盖连绵柔和地屈伸下沉而不锁直，带动全身高原韵律起伏。',
    relatedMotionIds: ['fk-zang-xianzi', 'fk-zang-guozhuang'],
    relatedLessonIds: ['fk-zz-02', 'fk-zz-06'],
  },
  {
    term: '三步一撩',
    pinyin: 'sān bù yī liāo',
    system: 'folk',
    definition:
      '藏族弦子与锅庄中极为经典的复合步法：连续三步稳健行进配膝部颤动，第四拍主力稳立、动力腿向前斜下方轻柔撩起并伴长袖舒展划弧。',
    relatedMotionIds: ['fk-zang-xianzi'],
    relatedLessonIds: ['fk-zz-03', 'fk-zz-06'],
  },
  {
    term: '靠步',
    pinyin: 'kào bù',
    system: 'folk',
    definition:
      '藏族民间舞基础接地气步伐，一脚前迈下沉承重后，另一脚贴近地面柔和跟靠并伴膝部细微颤动，步伐沉稳舒展、连绵不断。',
    relatedMotionIds: ['fk-zang-xianzi'],
    relatedLessonIds: ['fk-zz-03', 'fk-zz-06'],
  },
  {
    term: '堆谐',
    pinyin: 'duī xié',
    system: 'folk',
    definition:
      '藏族三大主流民间舞之一（又称藏族踢踏），源于雅鲁藏布江上游高地并盛行于拉萨，以扎木聂（六弦琴）伴奏，特征为上身松稳、足底清脆踏击出繁复节奏。',
    relatedMotionIds: ['fk-zang-guozhuang'],
    relatedLessonIds: ['fk-zz-01', 'fk-zz-05'],
  },
  {
    term: '退踏步',
    pinyin: 'tuì tà bù',
    system: 'folk',
    definition:
      '藏族堆谐（踢踏舞）代表性入门步伐，一脚向后轻快小步退踏踩实，前脚敏捷点踏收拢，强调踝关节松活与清晰的足下节奏颗粒感。',
    relatedMotionIds: ['fk-zang-guozhuang'],
    relatedLessonIds: ['fk-zz-05', 'fk-zz-06'],
  },
  {
    term: '热巴',
    pinyin: 'rè bā',
    system: 'folk',
    definition:
      '流传于昌都、那曲等藏区的传统流浪艺人铃鼓歌舞形式，以女子手持单面手鼓、男子摇铃配高难旋转跳跃与激昂节奏著称。',
    relatedMotionIds: ['fk-zang-guozhuang'],
    relatedLessonIds: ['fk-zz-01'],
  },
  {
    term: '顺拐（藏族）',
    pinyin: 'shùn guǎi (zàng zú)',
    system: 'folk',
    definition:
      '藏族民间舞常见的顺边协调特征，源于高原负重行走与斜披长袖藏袍的生活习惯，同侧手脚顺势自然协同，呈现质朴浑厚的雪域美感。',
    relatedMotionIds: ['fk-zang-xianzi'],
    relatedLessonIds: ['fk-zz-01', 'fk-zz-02'],
  },

  // ── 蒙古族舞（6 条） ─────────────────────────────────────────────
  {
    term: '笑肩',
    pinyin: 'xiào jiān',
    system: 'folk',
    definition:
      '蒙古族肩部动律之一，双肩在松弛沉稳基础上做轻快柔和的小幅度上下微耸，传递发自内心的爽朗笑意与草原欢聚喜悦。',
    relatedMotionIds: ['fk-meng-yingjian'],
    relatedLessonIds: ['fk-mg-02', 'fk-mg-06'],
  },
  {
    term: '碎抖肩',
    pinyin: 'suì dǒu jiān',
    system: 'folk',
    definition:
      '蒙古族高频肩部技巧，头部与核心稳如泰山，双肩以极快频率做小幅度紧密水平前后微抖，常用于高潮段落抒发激动与灵动情绪。',
    relatedMotionIds: ['fk-meng-yingjian'],
    relatedLessonIds: ['fk-mg-02', 'fk-mg-06'],
  },
  {
    term: '软手',
    pinyin: 'ruǎn shǒu',
    system: 'folk',
    definition:
      '蒙古族柔臂末端的柔韧手腕与指尖延展形态，如长风轻拂草浪般温润连绵，与刚劲硬腕形成鲜明的刚柔美学对照。',
    relatedMotionIds: ['fk-meng-roubi'],
    relatedLessonIds: ['fk-mg-03', 'fk-mg-04'],
  },
  {
    term: '提压腕',
    pinyin: 'tí yā wàn',
    system: 'folk',
    definition:
      '蒙古族「硬腕」的核心发力手法：保持手掌平直有骨力，以手腕干脆而富弹韧性地向上折提与向下按压，到位咬拍清晰，尽显骑士英姿。',
    relatedMotionIds: ['fk-meng-yingjian'],
    relatedLessonIds: ['fk-mg-04', 'fk-mg-06'],
  },
  {
    term: '勒马位',
    pinyin: 'lè mǎ wèi',
    system: 'folk',
    definition:
      '蒙古族经典意象手位造型，一手提腕高举如勒紧马缰、一手沉压胸腹或胯侧，配以立腰开胸微后仰与远眺眼神，勾勒骏马驻足草原之气概。',
    relatedMotionIds: ['fk-meng-yingjian'],
    relatedLessonIds: ['fk-mg-04', 'fk-mg-06'],
  },
  {
    term: '拖步',
    pinyin: 'tuō bù',
    system: 'folk',
    definition:
      '蒙古族质朴稳健的草原行进步法，前脚稳迈下沉踩实后，后脚脚掌轻贴地面顺势拖蹭跟进，沉实大方且充满游牧风骨。',
    relatedMotionIds: ['fk-meng-roubi'],
    relatedLessonIds: ['fk-mg-05', 'fk-mg-06'],
  },

  // ── 维吾尔族舞（8 条） ───────────────────────────────────────────
  {
    term: '微颤动律',
    pinyin: 'wēi chàn dòng lǜ',
    system: 'folk',
    definition:
      '贯穿维吾尔族民间舞的基础韵律，在上身昂首挺胸立腰稳挺的前提下，双膝自然柔和靠拢并做连续细密的弹性轻颤，令舞姿静中有动。',
    relatedMotionIds: ['fk-wei-dianbu'],
    relatedLessonIds: ['fk-ww-01', 'fk-ww-03'],
  },
  {
    term: '三步一抬',
    pinyin: 'sān bù yī tái',
    system: 'folk',
    definition:
      '维吾尔族极具代表性的四拍行进步伐（常含剪子步韵味），轻快连迈三步配微颤，第四拍主力稳立、动力腿俏皮轻抬并伴偏头亮眼定格。',
    relatedMotionIds: ['fk-wei-dianbu'],
    relatedLessonIds: ['fk-ww-04', 'fk-ww-06'],
  },
  {
    term: '摇身点颤',
    pinyin: 'yáo shēn diǎn chàn',
    system: 'folk',
    definition:
      '维吾尔族立体身法与步伐结合动律：在立腰拔背不塌胯的基础上，胸腰向左右斜上方优雅摇展，同步配合脚下轻盈弹性的切分点颤。',
    relatedMotionIds: ['fk-wei-dianbu'],
    relatedLessonIds: ['fk-ww-04', 'fk-ww-06'],
  },
  {
    term: '手腕花',
    pinyin: 'shǒu wàn huā',
    system: 'folk',
    definition:
      '维吾尔族经典手部装饰技法，分里腕花与外腕花，沉肩稳臂、以松活手腕画圆翻转并在末端辅以柔韧「挑指」，如石榴花开般灵动绚丽。',
    relatedMotionIds: ['fk-wei-yijing'],
    relatedLessonIds: ['fk-ww-05', 'fk-ww-06'],
  },
  {
    term: '托帽位',
    pinyin: 'tuō mào wèi',
    system: 'folk',
    definition:
      '维吾尔族标志性经典手位（常称三位托帽手），源于佩戴花帽习俗：一手沿圆弧举于额前斜上方约一至两拳处，沉肩圆肘，为头颈移颈搭出高雅画框。',
    relatedMotionIds: ['fk-wei-yijing'],
    relatedLessonIds: ['fk-ww-05', 'fk-ww-06'],
  },
  {
    term: '达卜',
    pinyin: 'dá bǔ',
    system: 'folk',
    definition:
      '维吾尔族手鼓（亦音译作达甫），歌舞伴奏的节奏灵魂，以掌击与指弹敲出鲜明的附点、切分与弱拍重音，统领赛乃姆与麦西热甫的律动脉搏。',
    relatedMotionIds: ['fk-wei-dianbu'],
    relatedLessonIds: ['fk-ww-01', 'fk-ww-05'],
  },
  {
    term: '赛乃姆',
    pinyin: 'sài nǎi mǔ',
    system: 'folk',
    definition:
      '新疆维吾尔族流传最广的传统民间歌舞形式，融歌、舞、乐与即兴表演于一体，常由稳重抒情慢板逐步推向欢腾热烈的旋转高潮。',
    relatedMotionIds: ['fk-wei-dianbu', 'fk-wei-yijing'],
    relatedLessonIds: ['fk-ww-01', 'fk-ww-06'],
  },
  {
    term: '麦西来甫',
    pinyin: 'mài xī lái fǔ',
    system: 'folk',
    definition:
      '亦音译作「麦西热甫」，维吾尔语意为「聚会、场所」，是融合赛乃姆歌舞、达卜鼓乐、民俗礼仪与群体欢庆的大型传统非遗文化空间。',
    relatedMotionIds: ['fk-wei-dianbu'],
    relatedLessonIds: ['fk-ww-01'],
  },

  // ── 朝鲜族舞（6 条） ─────────────────────────────────────────────
  {
    term: '长短',
    pinyin: 'cháng duǎn',
    system: 'folk',
    definition:
      '朝鲜族传统打击乐（以长鼓为核心）敲击出的特定循环节奏型（韩语 Jangdan），兼具拍号、速度、重音与情感属性，统领舞者丹田呼吸与步伐质感。',
    relatedMotionIds: ['fk-chx-gugeli', 'fk-chx-huxi'],
    relatedLessonIds: ['fk-cx-01', 'fk-cx-03'],
  },
  {
    term: '安旦长短',
    pinyin: 'ān dàn cháng duǎn',
    system: 'folk',
    definition:
      '朝鲜族明快欢跃的传统长短节奏型之一（常以 4/4 或 2/4 拍欢快节拍呈现），情绪开朗喜悦，多配合清脆拍打动作与活泼步法。',
    relatedMotionIds: ['fk-chx-gugeli'],
    relatedLessonIds: ['fk-cx-01', 'fk-cx-05'],
  },
  {
    term: '扎津莫里长短',
    pinyin: 'zhā jīn mò lǐ cháng duǎn',
    system: 'folk',
    definition:
      '朝鲜族快速 12/8 拍传统长短节奏型，延续复合三连音韵味但速度轻快跳跃、颗粒感强，常与舒缓的古格里形成强烈动静反差。',
    relatedMotionIds: ['fk-chx-gugeli'],
    relatedLessonIds: ['fk-cx-01', 'fk-cx-05'],
  },
  {
    term: '扛手',
    pinyin: 'káng shǒu',
    system: 'folk',
    definition:
      '朝鲜族经典优雅手位，由丹田吸气推送手臂画圆弧抬至头肩侧斜上方，沉肩坠肘、手腕松柔含蓄，呈现白鹤展翼般的高雅气度。',
    relatedMotionIds: ['fk-chx-huxi'],
    relatedLessonIds: ['fk-cx-04', 'fk-cx-06'],
  },
  {
    term: '柳手',
    pinyin: 'liǔ shǒu',
    system: 'folk',
    definition:
      '朝鲜族舞柔美含蓄的基本手型，四指自然微并呈轻柔弧度、大拇指轻向掌心内收、手腕松软如垂柳拂水，随呼吸绵延舒展。',
    relatedMotionIds: ['fk-chx-huxi'],
    relatedLessonIds: ['fk-cx-04', 'fk-cx-06'],
  },
  {
    term: '三步走（朝鲜族）',
    pinyin: 'sān bù zǒu (cháo xiǎn zú)',
    system: 'folk',
    definition:
      '朝鲜族在古格里 12/8 长短中极具代表性的基础行步，讲究脚跟轻柔无声先落地、经足弓平稳滚动至全脚掌，配合深沉绵长的丹田呼吸起伏。',
    relatedMotionIds: ['fk-chx-gugeli'],
    relatedLessonIds: ['fk-cx-03', 'fk-cx-06'],
  },

  // ── 傣族舞（7 条） ───────────────────────────────────────────────
  {
    term: '一顺边',
    pinyin: 'yī shùn biān',
    system: 'folk',
    definition:
      '傣族舞核心协调美学，指迈出同侧脚时同步顺势摆动同侧手臂与肩肋（同手同脚），源于水乡挑水劳作的自然形态，温润质朴、浑然天成。',
    relatedMotionIds: ['fk-dai-sandaowan'],
    relatedLessonIds: ['fk-dz-01', 'fk-dz-03', 'fk-dz-06'],
  },
  {
    term: '重拍在下',
    pinyin: 'zhòng pāi zài xià',
    system: 'folk',
    definition:
      '包括傣族、藏族及多数中国民族民间舞在内的重要节奏美学：将动作强拍沉稳柔和地落于向下的膝部屈伸，传递亲近大地的安详与稳健力量。',
    relatedMotionIds: ['fk-dai-sandaowan', 'fk-zang-xianzi'],
    relatedLessonIds: ['fk-dz-01', 'fk-dz-03', 'fk-zz-01'],
  },
  {
    term: '掌形（孔雀手）',
    pinyin: 'zhǎng xíng (kǒng què shǒu)',
    system: 'folk',
    definition:
      '傣族孔雀手三大基本手型之一：四指并拢柔和伸展（指尖略微翘弧）、大拇指内扣轻贴掌心、手腕清晰柔折，用于表现孔雀开屏尾羽与水波流韵。',
    relatedMotionIds: ['fk-dai-kongque'],
    relatedLessonIds: ['fk-dz-04', 'fk-dz-06'],
  },
  {
    term: '爪形（孔雀手）',
    pinyin: 'zhǎo xíng (kǒng què shǒu)',
    system: 'folk',
    definition:
      '傣族孔雀手三大基本手型之一：五指自然分开、指节富有弹性地微微扣拢，模拟孔雀轻踏枝头的灵巧脚爪，增添力量与警觉生机。',
    relatedMotionIds: ['fk-dai-kongque'],
    relatedLessonIds: ['fk-dz-04'],
  },
  {
    term: '嘴形（孔雀手）',
    pinyin: 'zuǐ xíng (kǒng què shǒu)',
    system: 'folk',
    definition:
      '傣族最具辨识度的拟态孔雀手型：拇指与食指指腹相抵向前延伸如尖喙，其余三指呈扇形错落微翘如羽冠，配合手腕柔折垂落勾勒出修长孔雀头颈。',
    relatedMotionIds: ['fk-dai-kongque'],
    relatedLessonIds: ['fk-dz-04', 'fk-dz-06'],
  },
  {
    term: '象脚鼓',
    pinyin: 'xiàng jiǎo gǔ',
    system: 'folk',
    definition:
      '傣族标志性传统打击乐器与男子舞蹈道具，因鼓身修长、下端宽大形似象脚而得名；常与铓锣合奏，男子斜挎击鼓起舞展现刚柔相济的节庆风采。',
    relatedMotionIds: ['fk-dai-kongque'],
    relatedLessonIds: ['fk-dz-01', 'fk-dz-05'],
  },
  {
    term: '后踢起伏步',
    pinyin: 'hòu tī qǐ fú bù',
    system: 'folk',
    definition:
      '傣族舞轻快欢悦的特色步法，主力腿柔稳屈膝承重，动力小腿向后上方小幅轻快勾踢并平稳柔和落步，体现「踢起轻快、落地稳重」的水乡灵韵。',
    relatedMotionIds: ['fk-dai-kongque'],
    relatedLessonIds: ['fk-dz-05', 'fk-dz-06'],
  },
];
