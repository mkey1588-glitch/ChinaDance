import type { Course, Lesson, Unit } from '@/core/types';
import { getMotion } from '@/content/motions';

export interface LessonMotionRef {
  motionId: string;
  label: string;
  view?: 'front' | 'side' | 'back' | 'top';
  t?: number;
  source: 'lesson' | 'model3d' | 'video' | 'steps' | 'figure' | 'practice';
}

export interface FlatCourseLesson {
  unit: Unit;
  unitIndex: number;
  lesson: Lesson;
  lessonIndexInUnit: number;
  flatIndex: number;
}

export function getCourseLessonsFlat(course: Course): FlatCourseLesson[] {
  const result: FlatCourseLesson[] = [];
  let flatIndex = 0;
  course.units.forEach((unit, unitIndex) => {
    unit.lessons.forEach((lesson, lessonIndexInUnit) => {
      result.push({ unit, unitIndex, lesson, lessonIndexInUnit, flatIndex });
      flatIndex += 1;
    });
  });
  return result;
}

export function getCourseStats(course: Course, completedSet: Set<string>) {
  const flat = getCourseLessonsFlat(course);
  const totalLessons = flat.length;
  const completedCount = flat.filter((item) => completedSet.has(item.lesson.id)).length;
  const totalMinutes = flat.reduce((acc, item) => acc + (item.lesson.durationMin || 0), 0);
  const percent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
  const nextUnfinished = flat.find((item) => !completedSet.has(item.lesson.id)) ?? flat[0];
  return {
    flat,
    totalLessons,
    completedCount,
    totalMinutes,
    percent,
    nextUnfinished,
  };
}

export function collectLessonMotionRefs(lesson: Lesson): LessonMotionRef[] {
  const seen = new Map<string, LessonMotionRef>();

  const register = (
    motionId: string | undefined,
    source: LessonMotionRef['source'],
    view?: 'front' | 'side' | 'back' | 'top',
    t?: number,
  ) => {
    if (!motionId) return;
    const motion = getMotion(motionId);
    const label = motion?.name ?? motionId;
    const existing = seen.get(motionId);
    if (!existing) {
      seen.set(motionId, { motionId, label, view, t, source });
    } else if (!existing.view && view) {
      existing.view = view;
    }
  };

  for (const id of lesson.motionIds ?? []) {
    register(id, 'lesson');
  }

  for (const block of lesson.blocks) {
    if (block.type === 'model3d') {
      register(block.motionId, 'model3d', block.view);
    } else if (block.type === 'video' && !block.src && block.fallbackMotionId) {
      register(block.fallbackMotionId, 'video');
    } else if (block.type === 'figure') {
      register(block.motionId, 'figure', undefined, block.t);
    } else if (block.type === 'steps') {
      for (const step of block.steps) {
        if (step.motionId) {
          register(step.motionId, 'steps', undefined, step.t);
        }
      }
    }
  }

  if (lesson.practice?.motionId) {
    register(lesson.practice.motionId, 'practice');
  }

  return Array.from(seen.values());
}
