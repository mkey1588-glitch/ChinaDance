import { describe, expect, it } from 'vitest';
import { courses, glossary } from './index';
import { motions } from '@/content/motions';
import { glossary as foundationGlossary } from '@/content/foundation';
import { glossary as folkGlossary } from '@/content/folk';

describe('Classical Dance Content Integrity', () => {
  const allLessons = courses.flatMap((c) => c.units.flatMap((u) => u.lessons));
  const allLessonIds = new Set(allLessons.map((l) => l.id));

  it('delivers all 4 required courses meeting minimum lesson counts', () => {
    expect(courses.length).toBe(4);
    const byId = Object.fromEntries(courses.map((c) => [c.id, c]));

    const countLessons = (courseId: string) =>
      byId[courseId].units.reduce((sum, u) => sum + u.lessons.length, 0);

    expect(countLessons('cl-jixun')).toBeGreaterThanOrEqual(30);
    expect(countLessons('cl-shenyun')).toBeGreaterThanOrEqual(20);
    expect(countLessons('cl-hantang')).toBeGreaterThanOrEqual(6);
    expect(countLessons('cl-dunhuang')).toBeGreaterThanOrEqual(6);
    expect(allLessons.length).toBe(70);
  });

  it('uses unique cl-* kebab-case IDs across courses, units, and lessons', () => {
    const seen = new Set<string>();
    const kebabCl = /^cl-[a-z0-9-]+$/;

    for (const c of courses) {
      expect(c.id).toMatch(kebabCl);
      expect(seen.has(c.id)).toBe(false);
      seen.add(c.id);
      for (const u of c.units) {
        expect(u.id).toMatch(kebabCl);
        expect(seen.has(u.id)).toBe(false);
        seen.add(u.id);
        for (const l of u.lessons) {
          expect(l.id).toMatch(kebabCl);
          expect(seen.has(l.id)).toBe(false);
          seen.add(l.id);
        }
      }
    }
  });

  it('meets all lesson schema, multimedia, quiz, and safety quality bars', () => {
    for (const lesson of allLessons) {
      expect(lesson.objectives.length, `${lesson.id} objectives`).toBeGreaterThanOrEqual(3);

      const blockTypes = new Set(lesson.blocks.map((b) => b.type));
      expect(blockTypes.size, `${lesson.id} distinct block types`).toBeGreaterThanOrEqual(5);
      expect(blockTypes.has('text'), `${lesson.id} text`).toBe(true);
      expect(blockTypes.has('steps'), `${lesson.id} steps`).toBe(true);
      expect(blockTypes.has('common-errors'), `${lesson.id} common-errors`).toBe(true);
      expect(blockTypes.has('quiz'), `${lesson.id} quiz`).toBe(true);

      for (const block of lesson.blocks) {
        if (block.type === 'quiz') {
          expect(block.questions.length, `${lesson.id} quiz count`).toBeGreaterThanOrEqual(3);
          for (const q of block.questions) {
            expect(q.options.length).toBeGreaterThanOrEqual(3);
            expect(q.answer).toBeGreaterThanOrEqual(0);
            expect(q.answer).toBeLessThan(q.options.length);
            expect(q.explain.length).toBeGreaterThan(5);
          }
        }
        if (block.type === 'video') {
          expect(block.src, `${lesson.id} video must NOT have fake src`).toBeUndefined();
          expect(block.fallbackMotionId, `${lesson.id} video fallbackMotionId`).toBeTruthy();
          expect(motions[block.fallbackMotionId!], `${lesson.id} valid video fallbackMotionId`).toBeDefined();
        }
        if (block.type === 'model3d' || block.type === 'figure') {
          expect(motions[block.motionId], `${lesson.id} valid ${block.type} motionId ${block.motionId}`).toBeDefined();
        }
        if (block.type === 'steps') {
          expect(block.steps.length).toBeGreaterThanOrEqual(3);
          for (const st of block.steps) {
            expect(st.count, `${lesson.id} step count`).toBeTruthy();
            if (st.motionId) {
              expect(motions[st.motionId], `${lesson.id} valid step motionId ${st.motionId}`).toBeDefined();
            }
          }
        }
      }

      if (lesson.motionIds) {
        for (const mid of lesson.motionIds) {
          expect(motions[mid], `${lesson.id} motionId ${mid}`).toBeDefined();
        }
      }
      if (lesson.practice) {
        expect(motions[lesson.practice.motionId], `${lesson.id} practice motionId`).toBeDefined();
      }
      if (lesson.prerequisites) {
        for (const pre of lesson.prerequisites) {
          expect(allLessonIds.has(pre), `${lesson.id} prereq ${pre}`).toBe(true);
        }
      }
    }
  });

  it('exports valid, zero-duplicate glossary entries across classical, foundation, and folk', () => {
    expect(glossary.length).toBeGreaterThanOrEqual(50);

    const classicalTerms = new Set<string>();
    const otherTerms = new Set<string>([
      ...foundationGlossary.map((g) => g.term),
      ...folkGlossary.map((g) => g.term),
    ]);

    for (const entry of glossary) {
      expect(entry.term.length).toBeGreaterThan(0);
      expect(entry.pinyin).toBeTruthy();
      expect(entry.definition.length).toBeGreaterThan(15);
      expect(classicalTerms.has(entry.term), `duplicate inside classical: ${entry.term}`).toBe(false);
      expect(otherTerms.has(entry.term), `duplicate against foundation/folk: ${entry.term}`).toBe(false);
      classicalTerms.add(entry.term);

      for (const mid of entry.relatedMotionIds ?? []) {
        expect(motions[mid], `glossary ${entry.term} motionId ${mid}`).toBeDefined();
      }
      for (const lid of entry.relatedLessonIds ?? []) {
        expect(allLessonIds.has(lid), `glossary ${entry.term} lessonId ${lid}`).toBe(true);
      }
    }
  });
});
