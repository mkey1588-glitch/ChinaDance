import type { Course } from '@/core/types';
import { shenyunUnit1Intro } from './unit1-intro';
import { shenyunUnit2Elements } from './unit2-elements';
import { shenyunUnit3Arms } from './unit3-arms';
import { shenyunUnit4Combos } from './unit4-combos';

export const shenyunCourse: Course = {
  id: 'cl-shenyun',
  title: '中国古典舞身韵（元素与短句）',
  subtitle: '形神劲律 · 提沉冲靠含腆移 · 三圆与经典组合｜22 课',
  system: 'classical-shenyun',
  level: 2,
  description:
    '参照北京舞蹈学院李正一、唐满城等教授创立的中国古典舞身韵教学体系，从丹田呼吸与手眼身法步入门，系统精修提沉冲靠含腆移、旁提横拧、平圆/立圆/8字圆以及盘腕、穿手、云手、晃手、小五花、摇臂、风火轮等主干教材，最终跳出 64 拍水墨抒情成品短组合。',
  coverStyle: 'ink-shenyun',
  units: [
    shenyunUnit1Intro,
    shenyunUnit2Elements,
    shenyunUnit3Arms,
    shenyunUnit4Combos,
  ],
};
