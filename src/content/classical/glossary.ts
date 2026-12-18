import type { GlossaryEntry } from '@/core/types';

export const classicalGlossary: GlossaryEntry[] = [
  // ========================
  // 中国古典舞基训（22 条）
  // ========================
  {
    term: '开绷直立',
    pinyin: 'kāi bēng zhí lì',
    system: 'classical-jixun',
    definition:
      '中国古典舞基本功训练吸收芭蕾解剖规范形成的基础形态要求：髋关节自然外开、膝与脚背绷直延伸、脊柱垂直拔立；成人练习须以髋外旋安全限度为准，杜绝拧膝与膝超伸。',
    relatedMotionIds: ['pos-xiaobazi', 'jx-goubeng'],
    relatedLessonIds: ['cl-jx-01', 'cl-jx-02'],
  },
  {
    term: '膝超伸',
    pinyin: 'xī chāo shēn',
    system: 'classical-jixun',
    definition:
      '站立或直腿时将膝关节过度向后顶死锁直（超过 180°）的代偿形态，会把压力压在膝后关节囊与韧带上；成人基训须通过大腿股四头肌主动上提伸直腿部而非向后顶死关节。',
    relatedMotionIds: ['pos-zhengbu'],
    relatedLessonIds: ['cl-jx-01', 'cl-jx-18'],
  },
  {
    term: '半蹲',
    pinyin: 'bàn dūn',
    system: 'classical-jixun',
    definition:
      '在正步、小八字、大八字等脚位下保持双脚跟始终压实地面不离地，双膝沿脚尖方向柔和屈伸的基础把杆训练，是跳跃起落缓冲与腿部弹性的核心根基。',
    relatedMotionIds: ['jx-dun', 'pos-xiaobazi'],
    relatedLessonIds: ['cl-jx-10', 'cl-jx-27'],
  },
  {
    term: '全蹲',
    pinyin: 'quán dūn',
    system: 'classical-jixun',
    definition:
      '经半蹲继续垂直下沉至深度的下肢柔韧与离心控制训练（大八字全蹲脚跟贴地，小八字全蹲跟腱拉满后脚跟自然离地）；膝部敏感的成人可用深半蹲安全替代。',
    relatedMotionIds: ['jx-dun', 'pos-dabazi'],
    relatedLessonIds: ['cl-jx-10'],
  },
  {
    term: '踏步蹲',
    pinyin: 'tà bù dūn',
    system: 'classical-jixun',
    definition:
      '在古典舞踏步位（前脚全掌实踩、后脚撤后以前脚掌外侧虚踏、两膝相靠）基础上前后双膝协同屈伸下沉的招牌动作，常作为旋转、翻身及大掖步的蓄力起势。',
    relatedMotionIds: ['pos-tabu', 'jx-dun'],
    relatedLessonIds: ['cl-jx-11'],
  },
  {
    term: '擦地',
    pinyin: 'cā dì',
    system: 'classical-jixun',
    definition:
      '把杆基本功核心训练之一：主力腿垂直稳立不坐胯，动力脚依次经脚跟、脚心、半脚掌紧贴地板向外推擦至脚尖绷直点地，再沿原路摩挲收回，体现“劲始于足”。',
    relatedMotionIds: ['jx-cadi'],
    relatedLessonIds: ['cl-jx-12', 'cl-jx-13'],
  },
  {
    term: '小踢腿',
    pinyin: 'xiǎo tī tuǐ',
    system: 'classical-jixun',
    definition:
      '擦地的离地加速延伸：脚掌贴地摩擦推出借爆发力顺势弹离地面约 25°–45° 短暂停顿，随后轻落擦回；重点训练脚踝灵敏度、下肢脆劲与骨盆稳固。',
    relatedMotionIds: ['jx-xiaotitui', 'jx-cadi'],
    relatedLessonIds: ['cl-jx-14'],
  },
  {
    term: '单腿蹲',
    pinyin: 'dān tuǐ dūn',
    system: 'classical-jixun',
    definition:
      '一腿主力支撑完成可控屈伸、另一动力腿轻贴主力脚踝或低位伸展的把杆强化训练，重点锻造主力侧臀中肌、股四头肌耐力与单腿平衡稳定性。',
    relatedMotionIds: ['jx-dun', 'jx-kongzhi'],
    relatedLessonIds: ['cl-jx-15'],
  },
  {
    term: '控制（古典舞）',
    pinyin: 'kòng zhì',
    system: 'classical-jixun',
    definition:
      '将动力腿经吸腿或擦起缓慢推展至空中一定高度（成人以 60°–90° 骨盆端正高质量为优）并保持平稳呼吸定格的慢板力量与主动柔韧训练。',
    relatedMotionIds: ['jx-kongzhi'],
    relatedLessonIds: ['cl-jx-17'],
  },
  {
    term: '大踢腿',
    pinyin: 'dà tī tuǐ',
    system: 'classical-jixun',
    definition:
      '把杆后段高潮训练：经充分热身后由擦地加速将直膝动力腿向前、旁、后迅捷高踢并有控制轻落，讲究主力腿挺直、上身稳立不甩背。',
    relatedMotionIds: ['jx-datitui'],
    relatedLessonIds: ['cl-jx-18'],
  },
  {
    term: '大掖步',
    pinyin: 'dà yē bù',
    system: 'classical-jixun',
    definition:
      '中国古典舞极具辨识度的经典造型：前主力腿沉稳半蹲承重，后动力腿向后旁深度交叉绷直延伸点地（或内掖），配合合胯、上身大幅横拧倾斜与顺风旗形成饱满 S 形张力。',
    relatedMotionIds: ['pos-dayebu'],
    relatedLessonIds: ['cl-jx-21', 'cl-sy-20'],
  },
  {
    term: '探海',
    pinyin: 'tàn hǎi',
    system: 'classical-jixun',
    definition:
      '古典舞经典平衡舞姿：主力腿稳立，动力腿向正后方伸展抬起，上身向前平俯延伸如俯望沧海，二者形成双向对拉杠杆平衡，常配顺风旗或托按掌。',
    relatedMotionIds: ['jx-tanhai'],
    relatedLessonIds: ['cl-jx-23'],
  },
  {
    term: '斜探海',
    pinyin: 'xié tàn hǎi',
    system: 'classical-jixun',
    definition:
      '在正探海前俯后抬的平衡基础上，融入躯干拧胸、翻肋与斜向手臂舒展的高阶变化舞姿，进一步彰显中国古典舞“拧倾圆曲”的立体层次。',
    relatedMotionIds: ['jx-tanhai', 'arm-shunfengqi'],
    relatedLessonIds: ['cl-jx-23'],
  },
  {
    term: '射雁',
    pinyin: 'shè yàn',
    system: 'classical-jixun',
    definition:
      '取意挽弓射大雁的古典舞经典舞姿：主力腿稳立微蹲，动力腿向后或后旁扬展（可微屈呈柔美弧线），上身拧倾舒展双臂如拉满弓，目光凝聚望向高远目标。',
    relatedMotionIds: ['jx-sheyan'],
    relatedLessonIds: ['cl-jx-24'],
  },
  {
    term: '拧身端腿',
    pinyin: 'nǐng shēn duān tuǐ',
    system: 'classical-jixun',
    definition:
      '动力腿屈膝外开于体前上方、小腿尽量保持水平“端”平（成人可适配 45°–70° 高度），同时上身向反方向横拧配托按掌或山膀亮相的立体交叉舞姿。',
    relatedMotionIds: ['jx-kongzhi', 'arm-tuoanzhang'],
    relatedLessonIds: ['cl-jx-24'],
  },
  {
    term: '圆场步',
    pinyin: 'yuán chǎng bù',
    system: 'classical-jixun',
    definition:
      '源自传统戏曲的古典舞招牌行进步法：双膝保持柔和微屈减震，小步幅贴地由脚跟轻落迅捷滚掌交替前行，呈现“下盘疾走如流水、上身平稳如轻舟”的飘逸质感。',
    relatedMotionIds: ['jx-yuanchang'],
    relatedLessonIds: ['cl-jx-25', 'cl-sy-19'],
  },
  {
    term: '大射雁跳',
    pinyin: 'dà shè yàn tiào',
    system: 'classical-jixun',
    definition:
      '将射雁舞姿带入滞空瞬间的古典舞经典跳跃技巧：切入起跳后前腿前展、后腿屈扬、双臂展顺风旗昂首望远；成人练习可采用单步切入低空静音缓冲版安全体会。',
    relatedMotionIds: ['jx-sheyan', 'arm-shunfengqi'],
    relatedLessonIds: ['cl-jx-28'],
  },
  {
    term: '凌空跃',
    pinyin: 'líng kōng yuè',
    system: 'classical-jixun',
    definition:
      '中国古典舞专业高阶大跳技巧（空中前腿蹬展、后腿劈伸舒展如飞跃长空），对下肢爆发力、极限髋柔韧与弹性地板缓冲要求极高，成人业余学习多作鉴赏认知。',
    relatedMotionIds: ['jx-xiaotitui'],
    relatedLessonIds: ['cl-jx-28'],
  },
  {
    term: '留头甩头',
    pinyin: 'liú tóu shuǎi tóu',
    system: 'classical-jixun',
    definition:
      '舞蹈旋转防眩晕与提速的核心眼法技术：身体启动转动时目光紧盯定点尽量留头晚转，到达颈部极限瞬间头部抢先轻捷甩回再次盯住原定点，切忌僵硬蛮力扭颈。',
    relatedMotionIds: ['jx-pingzhuan'],
    relatedLessonIds: ['cl-jx-29', 'cl-jx-30'],
  },
  {
    term: '平转',
    pinyin: 'píng zhuǎn',
    system: 'classical-jixun',
    definition:
      '沿舞台直线或斜线快速行进的古典舞经典旋转技巧：双脚以紧凑步幅在半脚掌上反复交替完成 180°+180° 旋转，目光紧盯行进方向定点，立腰稳轴、走线笔直。',
    relatedMotionIds: ['jx-pingzhuan'],
    relatedLessonIds: ['cl-jx-29', 'cl-jx-30'],
  },
  {
    term: '踏步翻身',
    pinyin: 'tà bù fān shēn',
    system: 'classical-jixun',
    definition:
      '中国古典舞特有翻身技巧的基础形态：双脚稳立踏步位原地碾转，以腰为轴使躯干与对拉舒展的双臂在身体正前垂直面内完整翻转划出 360° 立圆。',
    relatedMotionIds: ['jx-dianbu-fanshen', 'pos-tabu'],
    relatedLessonIds: ['cl-jx-31'],
  },
  {
    term: '点步翻身',
    pinyin: 'diǎn bù fān shēn',
    system: 'classical-jixun',
    definition:
      '在踏步翻身立圆翻转基础上加入动力脚轻巧点地借势推转的经典主干翻身技巧，节奏轻灵连贯、可连续多翻或小幅游走，讲究“立如柱、翻如风、划立圆”。',
    relatedMotionIds: ['jx-dianbu-fanshen'],
    relatedLessonIds: ['cl-jx-32'],
  },

  // ========================
  // 中国古典舞身韵（22 条）
  // ========================
  {
    term: '形神劲律',
    pinyin: 'xíng shén jìn lǜ',
    system: 'classical-shenyun',
    definition:
      '北京舞蹈学院李正一、唐满城等教授确立的中国古典舞身韵核心美学总纲，分别指外部形态（形）、内在神采与眼神（神）、刚柔轻重的劲力处理（劲）以及内在运动规律（律）。',
    relatedMotionIds: ['sy-tichen'],
    relatedLessonIds: ['cl-sy-01'],
  },
  {
    term: '拧倾圆曲',
    pinyin: 'nǐng qīng yuán qū',
    system: 'classical-shenyun',
    definition:
      '高度凝练中国古典舞体态与运动美学的四字特征：躯干与关节的螺旋扭转（拧）、打破垂直对称的倾斜（倾）、空间三圆弧线（圆）与柔和曲线形态（曲）。',
    relatedMotionIds: ['sy-pangti', 'sy-yunshou'],
    relatedLessonIds: ['cl-sy-01', 'cl-sy-08'],
  },
  {
    term: '提沉',
    pinyin: 'tí chén',
    system: 'classical-shenyun',
    definition:
      '北舞徒手身韵万法之源：沉为呼气松腰、气息归落丹田、胸微含；提为吸气由丹田带动脊柱节节垂直拔起、头顶虚领、双肩下沉，是一切身韵呼吸与动律的总开关。',
    relatedMotionIds: ['sy-tichen'],
    relatedLessonIds: ['cl-sy-02', 'cl-sy-04', 'cl-sy-09'],
  },
  {
    term: '冲靠',
    pinyin: 'chōng kào',
    system: 'classical-shenyun',
    definition:
      '身韵基础对抗元素组合：冲为在沉气基础上肩胸以腰为轴向斜前方水平推出；靠为后肩背向斜后方稳健倾靠、目光常回望前斜方，体现“逢冲必靠”的斜向张力。',
    relatedMotionIds: ['sy-chongkao'],
    relatedLessonIds: ['cl-sy-05', 'cl-sy-09'],
  },
  {
    term: '含腆',
    pinyin: 'hán tiǎn',
    system: 'classical-shenyun',
    definition:
      '身韵胸腰前后开合的核心阴阳元素：含为呼气双肩前合、胸口内空、上背饱满圆弓；腆（常接仰）为吸气展胸舒阔、胸骨柄向前上方推送打开，忌折压下腰椎。',
    relatedMotionIds: ['sy-hantian'],
    relatedLessonIds: ['cl-sy-06', 'cl-sy-10'],
  },
  {
    term: '旁提',
    pinyin: 'páng tí',
    system: 'classical-shenyun',
    definition:
      '在垂直拔“提”基础上，以一侧胸肋引领向体侧斜上方拉出饱满月牙弧线的衍生核心元素，要求两侧腰先拔长再画弧不折塌，常衔接平圆与立圆身法。',
    relatedMotionIds: ['sy-pangti', 'sy-yi'],
    relatedLessonIds: ['cl-sy-07', 'cl-sy-15'],
  },
  {
    term: '横拧',
    pinyin: 'héng nǐng',
    system: 'classical-shenyun',
    definition:
      '固定骨盆下盘不动、先垂直拔长脊柱再由腹内外斜肌驱动胸肩绕纵轴水平旋转的立体动律，常形成鲜明“肩胯对拧”与子午相视觉张力。',
    relatedMotionIds: ['sy-pangti'],
    relatedLessonIds: ['cl-sy-08'],
  },
  {
    term: '三圆运动',
    pinyin: 'sān yuán yùn dòng',
    system: 'classical-shenyun',
    definition:
      '中国古典舞身韵统摄空间路线的几何法则，指人体躯干与肢体在水平面（平圆）、垂直面（立圆）以及双向交汇（8字圆）中连绵往复、化角为弧的圆润轨迹。',
    relatedMotionIds: ['sy-yunshou', 'sy-huangshou'],
    relatedLessonIds: ['cl-sy-10'],
  },
  {
    term: '云手',
    pinyin: 'yún shǒu',
    system: 'classical-shenyun',
    definition:
      '北京舞蹈学院身韵五大主干教材核心母题之一：双臂一高（齐眉）一低（护腹）在体前交替划平圆与立体 8 字圆并于体侧盘腕互换，强调“以腰为轴、肢为轮、眼随上手”。',
    relatedMotionIds: ['sy-yunshou'],
    relatedLessonIds: ['cl-sy-14', 'cl-sy-19'],
  },
  {
    term: '单晃手',
    pinyin: 'dān huàng shǒu',
    system: 'classical-shenyun',
    definition:
      '单臂在体前或体侧顺应气息与重力惯性划出柔和立圆或弧线摆动的身韵手臂教材，讲究肩松肘圆、腕指柔顺尾随，为双晃手打下立圆呼吸基础。',
    relatedMotionIds: ['sy-huangshou'],
    relatedLessonIds: ['cl-sy-15'],
  },
  {
    term: '双晃手',
    pinyin: 'shuāng huàng shǒu',
    system: 'classical-shenyun',
    definition:
      '双臂保持优雅间距错落，配合躯干含沉、左右旁提与微腆呼吸在身体正前立面同向荡出饱满大立圆的经典抒情身韵动作，温婉绵长、如梦似幻。',
    relatedMotionIds: ['sy-huangshou'],
    relatedLessonIds: ['cl-sy-15', 'cl-sy-21'],
  },
  {
    term: '盘腕',
    pinyin: 'pán wàn',
    system: 'classical-shenyun',
    definition:
      '古典舞身韵“手功”之本：在沉肩坠肘基础上，以腕关节为轴、中指领劲带动手掌作里盘、外盘、上盘、下盘的圆润翻转，做到形断意不断、力达指梢。',
    relatedMotionIds: ['sy-panwan'],
    relatedLessonIds: ['cl-sy-12'],
  },
  {
    term: '小五花',
    pinyin: 'xiǎo wǔ huā',
    system: 'classical-shenyun',
    definition:
      '源自传统戏曲的精致身韵手功：双腕在胸前或脸侧约 5–10 厘米的方寸间如齿轮咬合般交替作紧凑立圆翻绕并顺势绽放兰花掌/指，花团锦簇、灵巧俏丽。',
    relatedMotionIds: ['sy-xiaowuhua'],
    relatedLessonIds: ['cl-sy-16'],
  },
  {
    term: '穿手',
    pinyin: 'chuān shǒu',
    system: 'classical-shenyun',
    definition:
      '手臂先贴肋内含蓄力、再由指尖引领沿柔和 S 形路线穿过胸前或另臂下方斜向延展的经典动律，靠腰肋送劲产生极强的空间穿透力与流动性。',
    relatedMotionIds: ['sy-panwan', 'arm-tuoanzhang'],
    relatedLessonIds: ['cl-sy-13'],
  },
  {
    term: '风火轮',
    pinyin: 'fēng huǒ lún',
    system: 'classical-shenyun',
    definition:
      '身韵刚健大度代表教材：双臂伸展微留弧度在身体立面作 360° 大幅度连贯立圆高速绕环，配合腰背流畅俯拧与仰展，气势豪迈，常衔翻身或探爪定格。',
    relatedMotionIds: ['sy-fenghuolun'],
    relatedLessonIds: ['cl-sy-18'],
  },
  {
    term: '摇臂',
    pinyin: 'yáo bì',
    system: 'classical-shenyun',
    definition:
      '以肩为松活轴点、借腰部起伏与手臂自然下落重力惯性在体侧或斜前立面连绵荡出舒展大立圆的手臂动律，省力飘逸、宛如弱柳扶风。',
    relatedMotionIds: ['sy-yaobi'],
    relatedLessonIds: ['cl-sy-17'],
  },
  {
    term: '云肩转腰',
    pinyin: 'yún jiān zhuǎn yāo',
    system: 'classical-shenyun',
    definition:
      '北京舞蹈学院身韵平圆动律主干典范教材：下盘大八字稳沉转移重心，上身以腰为圆心作“磨盘式”饱满水平圆周转腰，双肩如浮云铺展带动手臂大弧流转。',
    relatedMotionIds: ['sy-yunshou', 'sy-yaobi'],
    relatedLessonIds: ['cl-sy-17'],
  },
  {
    term: '燕子穿林',
    pinyin: 'yàn zi chuān lín',
    system: 'classical-shenyun',
    definition:
      '北舞古典舞经典支干身法意象短句：融合穿手、敏捷横拧、低身穿梭与斜线垫步调度，如春燕在竹林枝叶间轻盈剪风穿行，动静灵敏。',
    relatedMotionIds: ['sy-huangshou'],
    relatedLessonIds: ['cl-sy-20'],
  },
  {
    term: '青龙探爪',
    pinyin: 'qīng lóng tàn zhǎo',
    system: 'classical-shenyun',
    definition:
      '融汇传统武术与戏曲武生神韵的刚劲身法动作：先沉腰拧身蓄势，骤然以虎口掌/爪形手配合“寸劲”向斜方凌厉探出定格，目光如炬，气势苍劲昂扬。',
    relatedMotionIds: ['sy-fenghuolun'],
    relatedLessonIds: ['cl-sy-18'],
  },
  {
    term: '卧鱼',
    pinyin: 'wò yú',
    system: 'classical-shenyun',
    definition:
      '古典舞标志性极低重心高难舞姿（由下沉拧身双腿交叉盘地卧伏如游鱼潜潭）；因对膝关节扭转压力极大，成人零基础推荐改用“半蹲大掖步配俯拧”安全替代。',
    relatedMotionIds: ['pos-dayebu'],
    relatedLessonIds: ['cl-sy-20'],
  },
  {
    term: '以腰为轴',
    pinyin: 'yǐ yāo wéi zhóu',
    system: 'classical-shenyun',
    definition:
      '中国古典舞身韵发力核心法则：一切手位、云手、晃手、摇臂与步法调度均发于丹田与腰椎中段，由腰带动肩臂四肢运动，彻底避免僵硬孤立挥舞手臂。',
    relatedMotionIds: ['sy-yunshou', 'sy-chongkao'],
    relatedLessonIds: ['cl-sy-05', 'cl-sy-14'],
  },
  {
    term: '欲左先右',
    pinyin: 'yù zuǒ xiān yòu',
    system: 'classical-shenyun',
    definition:
      '古典舞身韵最具辩证美感的“反律”法则（亦含欲前先后、欲上先下、逢开必合）：动作向目标方向运行前先向反方向含蓄微收蓄势，由此产生起伏张力与圆融韵味。',
    relatedMotionIds: ['sy-tichen', 'sy-chongkao'],
    relatedLessonIds: ['cl-sy-01', 'cl-sy-03'],
  },

  // ========================
  // 汉唐古典舞（8 条）
  // ========================
  {
    term: '汉唐古典舞',
    pinyin: 'hàn táng gǔ diǎn wǔ',
    system: 'hantang',
    definition:
      '由北京舞蹈学院建校元老孙颖教授于 20 世纪 80 年代在北舞创立的中国古典舞重要流派，以汉魏盛唐出土文物与诗乐文脉为根基，建有《中国汉唐古典舞基训教程》，气质雄浑古朴雍容。',
    relatedMotionIds: ['ht-ziwuxiang', 'ht-shunbian'],
    relatedLessonIds: ['cl-ht-01'],
  },
  {
    term: '子午相',
    pinyin: 'zǐ wǔ xiàng',
    system: 'hantang',
    definition:
      '汉唐古典舞及传统古典美学标志性立体身态：下盘骨盆、中段胸肩与头眼朝向形成非对称的斜向拧倾交错呼应，复原汉俑与壁画静止中藏流动的立体雕塑美。',
    relatedMotionIds: ['ht-ziwuxiang'],
    relatedLessonIds: ['cl-ht-02', 'cl-sy-08'],
  },
  {
    term: '斜塔',
    pinyin: 'xié tǎ',
    system: 'hantang',
    definition:
      '孙颖汉唐古典舞体系经典平衡与体态训练：以支撑脚踝为轴心，从腿、胯、腰到头顶保持一条直而不折的整体斜线倾斜，险而不倒，常自然顺势化出行步。',
    relatedMotionIds: ['ht-xieta'],
    relatedLessonIds: ['cl-ht-03'],
  },
  {
    term: '顺边（汉唐）',
    pinyin: 'shùn biān',
    system: 'hantang',
    definition:
      '汉唐古典舞中借鉴汉代画像石与《踏歌》等审美的同侧手脚协同动律（右脚配右手、左脚配左手），配合松膝微沉与腰头轻倾，呈现出古朴稚拙而流畅的乐舞风韵。',
    relatedMotionIds: ['ht-shunbian'],
    relatedLessonIds: ['cl-ht-05', 'cl-ht-08'],
  },
  {
    term: '翘袖折腰',
    pinyin: 'qiào xiù zhé yāo',
    system: 'hantang',
    definition:
      '源于汉代长袖舞俑与文献的千古乐舞美学符号：“翘袖”指广袖拂扬绕搭的凌空弧浪，“折腰”指腰肢柔韧曲折之态；成人练习宜以胸腰含腆、横拧与斜塔安全演绎。',
    relatedMotionIds: ['ht-xieta', 'sy-hantian'],
    relatedLessonIds: ['cl-ht-07'],
  },
  {
    term: '敛肩含颏',
    pinyin: 'liǎn jiān hán kē',
    system: 'hantang',
    definition:
      '汉唐古典舞核心上体体态规范：双肩温润下沉内敛不耸不后夹，下巴轻收使颈后修长挺拔，打破浮躁僵直的挺胸态，显出古人端庄矜持之风骨。',
    relatedMotionIds: ['ht-ziwuxiang'],
    relatedLessonIds: ['cl-ht-02'],
  },
  {
    term: '汉长袖',
    pinyin: 'hàn cháng xiù',
    system: 'hantang',
    definition:
      '汉唐古典舞极具代表性的服饰与道具延伸形态，通过腰催肩、腕催袖以及顶点微顿回拉技巧，在空中甩出宽阔凝练的长弧，居家可用轻柔长丝巾模拟体会。',
    relatedMotionIds: ['ht-xieta'],
    relatedLessonIds: ['cl-ht-04', 'cl-ht-07'],
  },
  {
    term: '踏歌意象',
    pinyin: 'tà gē yì xiàng',
    system: 'hantang',
    definition:
      '参照汉魏隋唐民间踏地为节、载歌载舞习俗及孙颖经典名作《踏歌》提炼的审美意境，以松膝顺边漫步、弹性轻踏顿足与春风恬淡欢欣为核心神采。',
    relatedMotionIds: ['ht-shunbian'],
    relatedLessonIds: ['cl-ht-06', 'cl-ht-08'],
  },

  // ========================
  // 敦煌舞（11 条）
  // ========================
  {
    term: '敦煌舞',
    pinyin: 'dūn huáng wǔ',
    system: 'dunhuang',
    definition:
      '由著名舞蹈教育家高金荣教授受《丝路花雨》启发、于 1980 年在甘肃省艺术学校潜心破译莫高窟壁画创立的古典舞流派，后经西北高校与北京舞蹈学院等全国学界引入研究，与身韵、汉唐并称三大流派。',
    relatedMotionIds: ['dh-sandaowan', 'dh-fantanpipa'],
    relatedLessonIds: ['cl-dh-01'],
  },
  {
    term: '三道弯（敦煌）',
    pinyin: 'sān dào wān',
    system: 'dunhuang',
    definition:
      '敦煌舞最具代表性的莫高窟壁画 S 形体态：头颈微倾、胸肋向反侧推移（冲身）、胯部再向对侧饱满顶出（出胯）并配转膝与勾翘脚形，雕塑感浓烈，须与傣族及胶州三道弯清晰区分。',
    relatedMotionIds: ['dh-sandaowan'],
    relatedLessonIds: ['cl-dh-02'],
  },
  {
    term: '反弹琵琶',
    pinyin: 'fǎn tán pí pa',
    system: 'dunhuang',
    definition:
      '取材于莫高窟第 112 窟千古名画的敦煌舞标志性经典舞姿：单腿屈蹲稳立、另腿外展屈吸勾脚、躯干呈三道弯、双臂举至脑后/头侧上方模拟反抱弹拨琵琶；成人可采用脚点地或低吸护肩安全版。',
    relatedMotionIds: ['dh-fantanpipa'],
    relatedLessonIds: ['cl-dh-07', 'cl-dh-08'],
  },
  {
    term: '伎乐天',
    pinyin: 'jì yuè tiān',
    system: 'dunhuang',
    definition:
      '敦煌壁画中奏乐散花、凌云起舞的香音神与乐舞天人形象，在敦煌舞教学中代表融三道弯、多棱手姿臂姿、灵动步法与空灵慈悲神韵于一体的综合风格化身。',
    relatedMotionIds: ['dh-jiyuetian'],
    relatedLessonIds: ['cl-dh-01', 'cl-dh-08'],
  },
  {
    term: '移肋推胯',
    pinyin: 'yí lèi tuī kuà',
    system: 'dunhuang',
    definition:
      '塑造敦煌舞 S 形三道弯的中下段核心隔离技法：在核心轻收、尾骨微卷防塌腰前提下，胸肋与骨盆在左右冠状面上作方向相反的清晰推移错位。',
    relatedMotionIds: ['dh-sandaowan'],
    relatedLessonIds: ['cl-dh-02'],
  },
  {
    term: '折腕立掌',
    pinyin: 'zhé wàn lì zhǎng',
    system: 'dunhuang',
    definition:
      '敦煌舞手姿与臂姿的基础发力形态：主动以腕部清晰向上立掌或向下柔折出鲜明几何棱角，配合翘三指、弯三指或佛手变化，沉肩放松、严禁暴力外力硬掰。',
    relatedMotionIds: ['dh-jiyuetian'],
    relatedLessonIds: ['cl-dh-03', 'cl-dh-04'],
  },
  {
    term: '菩萨步',
    pinyin: 'pú sà bù',
    system: 'dunhuang',
    definition:
      '参照高金荣敦煌舞教材的经典沉静慢步：出步前脚轻勾翘趾微探，脚跟轻落平稳滚掌踩实，配合柔缓沉膝、三道弯与低垂慈悲眼波，呈现步步生莲的庄严仪态。',
    relatedMotionIds: ['dh-jiyuetian'],
    relatedLessonIds: ['cl-dh-05'],
  },
  {
    term: '仙女步',
    pinyin: 'xiān nǚ bù',
    system: 'dunhuang',
    definition:
      '参照高金荣敦煌舞教材的轻盈平步：双膝微松保持平稳高度，步伐轻捷无声连绵平掠，配合舒展飞天折腕臂姿，营造踏云浮空的飘逸仙韵。',
    relatedMotionIds: ['dh-jiyuetian'],
    relatedLessonIds: ['cl-dh-05', 'cl-dh-08'],
  },
  {
    term: '童子步',
    pinyin: 'tóng zǐ bù',
    system: 'dunhuang',
    definition:
      '参照高金荣敦煌舞教材的活泼点靠步：主力腿弹性微屈起伏，动力脚轻巧勾脚向前或斜旁点地收靠，配歪头微笑与灵动折腕，表现壁画童子的天真欢悦。',
    relatedMotionIds: ['dh-jiyuetian'],
    relatedLessonIds: ['cl-dh-06'],
  },
  {
    term: '迦陵频迦步',
    pinyin: 'jiā líng pín jiā bù',
    system: 'dunhuang',
    definition:
      '参照高金荣敦煌舞教材模拟莫高窟妙音神鸟（人首鸟身）灵动神态的小斜步：沿斜向方位轻捷碎步前行接单腿微蹲吸勾脚顿停与折肘展翼，机敏俏丽。',
    relatedMotionIds: ['dh-jiyuetian'],
    relatedLessonIds: ['cl-dh-06'],
  },
  {
    term: '伎乐步',
    pinyin: 'jì yuè bù',
    system: 'dunhuang',
    definition:
      '参照高金荣敦煌舞教材表现壁画乐舞欢庆场面的横向交叉踏步：沿左右横线做迈步、后交叉踏、再迈步与勾点翘趾的节律移步，常配弹琵琶或击腰鼓手姿。',
    relatedMotionIds: ['dh-jiyuetian', 'pos-tabu'],
    relatedLessonIds: ['cl-dh-06', 'cl-dh-08'],
  },
];
