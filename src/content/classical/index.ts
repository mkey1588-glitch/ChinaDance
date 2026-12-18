import type { Course, GlossaryEntry } from '@/core/types';
import { jixunCourse } from './jixun';
import { shenyunCourse } from './shenyun';
import { hantangCourse } from './hantang';
import { dunhuangCourse } from './dunhuang';
import { classicalGlossary } from './glossary';

export const courses: Course[] = [
  jixunCourse,
  shenyunCourse,
  hantangCourse,
  dunhuangCourse,
];

export const glossary: GlossaryEntry[] = classicalGlossary;

export {
  jixunCourse,
  shenyunCourse,
  hantangCourse,
  dunhuangCourse,
  classicalGlossary,
};
