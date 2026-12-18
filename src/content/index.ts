import type { Course, GlossaryEntry, LearningPath, Lesson, Unit } from '@/core/types';
import { courses as classicalCourses, glossary as classicalGlossary } from './classical';
import { courses as folkCourses, glossary as folkGlossary } from './folk';
import {
  courses as foundationCourses,
  glossary as foundationGlossary,
  learningPaths as foundationLearningPaths,
} from './foundation';

export const courses: Course[] = [
  ...foundationCourses,
  ...classicalCourses,
  ...folkCourses,
];

export const learningPaths: LearningPath[] = [...foundationLearningPaths];

const glossaryMap = new Map<string, GlossaryEntry>();
for (const entry of [...foundationGlossary, ...classicalGlossary, ...folkGlossary]) {
  if (!glossaryMap.has(entry.term)) {
    glossaryMap.set(entry.term, entry);
  }
}
export const glossary: GlossaryEntry[] = Array.from(glossaryMap.values());

const courseById = new Map<string, Course>();
const lessonLookup = new Map<string, { course: Course; unit: Unit; lesson: Lesson }>();

for (const course of courses) {
  courseById.set(course.id, course);
  for (const unit of course.units) {
    for (const lesson of unit.lessons) {
      lessonLookup.set(lesson.id, { course, unit, lesson });
    }
  }
}

export function getCourse(id: string): Course | undefined {
  return courseById.get(id);
}

export function getLesson(
  lessonId: string,
): { course: Course; unit: Unit; lesson: Lesson } | undefined {
  return lessonLookup.get(lessonId);
}
