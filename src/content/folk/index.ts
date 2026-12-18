import type { Course } from '@/core/types';
import { dongbeiCourse } from './dongbei';
import { shandongCourse } from './shandong';
import { huadengCourse } from './huadeng';
import { huagudengCourse } from './huagudeng';
import { zangzuCourse } from './zangzu';
import { mengguCourse } from './menggu';
import { weiwuerCourse } from './weiwuer';
import { chaoxianCourse } from './chaoxian';
import { daizuCourse } from './daizu';

export { glossary } from './glossary';

export const courses: Course[] = [
  dongbeiCourse,
  shandongCourse,
  huadengCourse,
  huagudengCourse,
  zangzuCourse,
  mengguCourse,
  weiwuerCourse,
  chaoxianCourse,
  daizuCourse,
];
