import { describe, expect, it } from 'vitest';
import { courses, glossary } from './index';
import { motions } from '@/content/motions';
import { glossary as foundationGlossary } from '@/content/foundation';

describe('folk content integrity', () => {
  const allLessons = courses.flatMap((c) => c.units.flatMap((u) => u.lessons));
  const lessonIds = new Set(allLessons.map((l) => l.id));

  it('delivers all 9 folk courses (Han + 5 ethnic minorities) with >=5 lessons each', () => {
    expect(courses.length).toBe(9);
    const ids = courses.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of courses) {
      expect(c.id.startsWith('fk-')).toBe(true);
      expect(c.system).toBe('folk');
      expect(c.ethnicity).toBeTruthy();
      const lessons = c.units.flatMap((u) => u.lessons);
      expect(lessons.length).toBeGreaterThanOrEqual(5);
    }
  });

  it('ensures globally unique fk-* IDs across courses, units, and lessons', () => {
    const seen = new Set<string>();
    for (const c of courses) {
      expect(seen.has(c.id)).toBe(false);
      seen.add(c.id);
      for (const u of c.units) {
        expect(u.id.startsWith('fk-')).toBe(true);
        expect(seen.has(u.id)).toBe(false);
        seen.add(u.id);
        for (const l of u.lessons) {
          expect(l.id.startsWith('fk-')).toBe(true);
          expect(seen.has(l.id)).toBe(false);
          seen.add(l.id);
        }
      }
    }
  });

  it('satisfies lesson schema, >=5 block types, 口令 steps, common-errors, music, >=3 quiz Qs, and zero fake video URLs', () => {
    for (const lesson of allLessons) {
      expect(lesson.objectives.length).toBeGreaterThanOrEqual(3);
      expect(lesson.tags.length).toBeGreaterThanOrEqual(2);

      const distinctTypes = new Set(lesson.blocks.map((b) => b.type));
      expect(distinctTypes.size).toBeGreaterThanOrEqual(5);

      expect(distinctTypes.has('steps')).toBe(true);
      expect(distinctTypes.has('common-errors')).toBe(true);
      expect(distinctTypes.has('music')).toBe(true);
      expect(distinctTypes.has('quiz')).toBe(true);

      for (const block of lesson.blocks) {
        if (block.type === 'steps') {
          expect(block.steps.length).toBeGreaterThanOrEqual(3);
          for (const s of block.steps) {
            expect(s.count && s.count.trim().length > 0).toBe(true);
            if (s.motionId) {
              expect(motions[s.motionId], `Missing motion ${s.motionId} in ${lesson.id}`).toBeDefined();
            }
          }
        }
        if (block.type === 'common-errors') {
          expect(block.items.length).toBeGreaterThanOrEqual(2);
        }
        if (block.type === 'quiz') {
          expect(block.questions.length).toBeGreaterThanOrEqual(3);
          for (const q of block.questions) {
            expect(q.options.length).toBeGreaterThanOrEqual(3);
            expect(q.answer).toBeGreaterThanOrEqual(0);
            expect(q.answer).toBeLessThan(q.options.length);
            expect(q.explain.trim().length).toBeGreaterThan(5);
          }
        }
        if (block.type === 'video') {
          expect(block.src).toBeUndefined();
          expect(block.fallbackMotionId).toBeTruthy();
          if (block.fallbackMotionId) {
            expect(
              motions[block.fallbackMotionId],
              `Missing fallbackMotionId ${block.fallbackMotionId} in ${lesson.id}`,
            ).toBeDefined();
          }
        }
        if (block.type === 'figure' || block.type === 'model3d') {
          expect(motions[block.motionId], `Missing motion ${block.motionId} in ${lesson.id}`).toBeDefined();
        }
      }

      if (lesson.motionIds) {
        for (const mid of lesson.motionIds) {
          expect(motions[mid], `Missing motionId ${mid} in ${lesson.id}`).toBeDefined();
        }
      }
      if (lesson.practice) {
        expect(
          motions[lesson.practice.motionId],
          `Missing practice.motionId ${lesson.practice.motionId} in ${lesson.id}`,
        ).toBeDefined();
      }
      if (lesson.prerequisites) {
        for (const pre of lesson.prerequisites) {
          expect(lessonIds.has(pre), `Missing prerequisite ${pre} in ${lesson.id}`).toBe(true);
        }
      }
    }
  });

  it('uses authentic 12/8 meter for Korean Gugeli lessons', () => {
    const cx = courses.find((c) => c.id === 'fk-chaoxian');
    expect(cx).toBeDefined();
    const cx03 = cx!.units.flatMap((u) => u.lessons).find((l) => l.id === 'fk-cx-03');
    const music = cx03?.blocks.find((b) => b.type === 'music');
    expect(music && music.type === 'music' && music.meter).toBe('12/8');
  });

  it('ensures glossary terms are unique, valid, and zero-overlap with foundation', () => {
    expect(glossary.length).toBeGreaterThanOrEqual(60);
    const localTerms = new Set<string>();
    const foundationTerms = new Set(foundationGlossary.map((g) => g.term));

    for (const entry of glossary) {
      expect(entry.system).toBe('folk');
      expect(entry.pinyin).toBeTruthy();
      expect(entry.definition.trim().length).toBeGreaterThan(10);
      expect(localTerms.has(entry.term), `Duplicate folk term: ${entry.term}`).toBe(false);
      expect(foundationTerms.has(entry.term), `Overlap with foundation glossary: ${entry.term}`).toBe(false);
      localTerms.add(entry.term);

      if (entry.relatedMotionIds) {
        for (const mid of entry.relatedMotionIds) {
          expect(motions[mid], `Missing glossary motion ${mid}`).toBeDefined();
        }
      }
      if (entry.relatedLessonIds) {
        for (const lid of entry.relatedLessonIds) {
          expect(lessonIds.has(lid), `Missing glossary lesson ${lid}`).toBe(true);
        }
      }
    }
  });
});
