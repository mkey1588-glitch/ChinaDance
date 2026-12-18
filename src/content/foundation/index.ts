import type { Course, GlossaryEntry, LearningPath } from '@/core/types';
import { adultScienceCourse } from './adultScience';
import { glossary as foundationGlossary } from './glossary';
import { gradingSystemCourse } from './gradingSystem';
import { learningPaths as foundationLearningPaths } from './learningPaths';
import { musicRhythmCourse } from './musicRhythm';
import { theoryBdaCourse } from './theoryBda';

export const courses: Course[] = [
  adultScienceCourse,
  theoryBdaCourse,
  musicRhythmCourse,
  gradingSystemCourse,
];

export const glossary: GlossaryEntry[] = foundationGlossary;

export const learningPaths: LearningPath[] = foundationLearningPaths;
