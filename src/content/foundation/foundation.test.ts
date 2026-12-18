import { describe, expect, it } from 'vitest';
import type { DanceSystem, WidgetId } from '@/core/types';
import { getMotion } from '@/content/motions';
import { courses, glossary, learningPaths } from './index';

const SPEC_MOTION_IDS = new Set([
  'pos-zhengbu', 'pos-xiaobazi', 'pos-dabazi', 'pos-dingzi', 'pos-tabu', 'pos-gongjian', 'pos-xubu', 'pos-dayebu',
  'arm-shanbang', 'arm-anzhang', 'arm-tijin', 'arm-tuozhang', 'arm-shunfengqi', 'arm-tuoanzhang',
  'sy-tichen', 'sy-chongkao', 'sy-hantian', 'sy-yi', 'sy-yunshou', 'sy-huangshou', 'sy-panwan', 'sy-xiaowuhua', 'sy-fenghuolun', 'sy-yaobi',
  'jx-goubeng', 'jx-yatui', 'jx-dun', 'jx-cadi', 'jx-xiaotitui', 'jx-datitui', 'jx-kongzhi', 'jx-pingzhuan', 'jx-tanhai', 'jx-dianbu-fanshen',
  'fk-db-qiantibu', 'fk-db-raohua', 'fk-jz-niu', 'fk-hd-wai', 'fk-zang-xianzi', 'fk-zang-guozhuang', 'fk-meng-yingjian', 'fk-meng-roubi', 'fk-wei-yijing', 'fk-wei-dianbu', 'fk-chx-huxi', 'fk-chx-gugeli', 'fk-dai-sandaowan', 'fk-dai-kongque',
  'wu-neck', 'wu-shoulder', 'wu-hip', 'wu-ankle',
]);

const WIDGET_IDS = new Set<WidgetId>([
  'rhythm-tap', 'hand-shape', 'direction-points', 'circle-trace',
  'breath-tichen', 'pose-puzzle', 'style-quiz', 'balance-lab',
]);

const ALL_SYSTEMS: DanceSystem[] = [
  'foundation',
  'grading',
  'classical-jixun',
  'classical-shenyun',
  'hantang',
  'dunhuang',
  'folk',
];

describe('foundation content integrity', () => {
  it('contains 4 courses with globally unique kebab-case fd-* IDs', () => {
    expect(courses.length).toBe(4);
    const ids = new Set<string>();
    const kebabRe = /^fd-[a-z0-9-]+$/;

    for (const course of courses) {
      expect(course.id).toMatch(kebabRe);
      expect(ids.has(course.id)).toBe(false);
      ids.add(course.id);

      for (const unit of course.units) {
        expect(unit.id).toMatch(kebabRe);
        expect(ids.has(unit.id)).toBe(false);
        ids.add(unit.id);

        for (const lesson of unit.lessons) {
          expect(lesson.id).toMatch(kebabRe);
          expect(ids.has(lesson.id)).toBe(false);
          ids.add(lesson.id);
        }
      }
    }
  });

  it('satisfies per-lesson quality, block diversity, quiz, safety, and motionId rules', () => {
    const fdLessonIds = new Set(
      courses.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => l.id))),
    );
    expect(fdLessonIds.size).toBe(25);

    for (const course of courses) {
      for (const unit of course.units) {
        for (const lesson of unit.lessons) {
          expect(lesson.objectives.length, `${lesson.id} objectives`).toBeGreaterThanOrEqual(3);
          expect(lesson.tags.length, `${lesson.id} tags`).toBeGreaterThanOrEqual(3);

          for (const prereq of lesson.prerequisites ?? []) {
            expect(fdLessonIds.has(prereq), `${lesson.id} prereq ${prereq}`).toBe(true);
          }

          const blockTypes = new Set(lesson.blocks.map((b) => b.type));
          expect(blockTypes.size, `${lesson.id} distinct block types`).toBeGreaterThanOrEqual(5);
          expect(blockTypes.has('text'), `${lesson.id} text`).toBe(true);
          expect(blockTypes.has('steps'), `${lesson.id} steps`).toBe(true);
          expect(blockTypes.has('common-errors'), `${lesson.id} common-errors`).toBe(true);
          expect(blockTypes.has('quiz'), `${lesson.id} quiz`).toBe(true);

          for (const mId of lesson.motionIds ?? []) {
            expect(SPEC_MOTION_IDS.has(mId), `${lesson.id} motionId ${mId}`).toBe(true);
            expect(getMotion(mId), `${lesson.id} live motion ${mId}`).toBeDefined();
          }

          if (lesson.practice) {
            expect(SPEC_MOTION_IDS.has(lesson.practice.motionId), `${lesson.id} practice motionId`).toBe(true);
            expect(getMotion(lesson.practice.motionId), `${lesson.id} live practice motion`).toBeDefined();
          }

          for (const block of lesson.blocks) {
            if (block.type === 'video') {
              expect(block.src, `${lesson.id} must not use fake video src`).toBeUndefined();
              if (block.fallbackMotionId) {
                expect(SPEC_MOTION_IDS.has(block.fallbackMotionId), `${lesson.id} fallbackMotionId`).toBe(true);
              }
            }
            if (block.type === 'figure' || block.type === 'model3d') {
              expect(SPEC_MOTION_IDS.has(block.motionId), `${lesson.id} ${block.type} motionId`).toBe(true);
            }
            if (block.type === 'steps') {
              expect(block.steps.length).toBeGreaterThanOrEqual(2);
              for (const step of block.steps) {
                expect(Boolean(step.count), `${lesson.id} step count`).toBe(true);
                if (step.motionId) {
                  expect(SPEC_MOTION_IDS.has(step.motionId), `${lesson.id} step motionId`).toBe(true);
                }
              }
            }
            if (block.type === 'quiz') {
              expect(block.questions.length, `${lesson.id} quiz count`).toBeGreaterThanOrEqual(3);
              for (const q of block.questions) {
                expect(q.options.length).toBeGreaterThanOrEqual(3);
                expect(q.answer).toBeGreaterThanOrEqual(0);
                expect(q.answer).toBeLessThan(q.options.length);
                expect(q.explain.length).toBeGreaterThanOrEqual(10);
              }
            }
            if (block.type === 'interactive') {
              expect(WIDGET_IDS.has(block.widgetId), `${lesson.id} widgetId`).toBe(true);
            }
          }
        }
      }
    }
  });

  it('provides >= 150 unique curated glossary terms across all 7 dance systems', () => {
    expect(glossary.length).toBeGreaterThanOrEqual(150);
    const seen = new Set<string>();
    const coveredSystems = new Set<DanceSystem>();

    for (const entry of glossary) {
      expect(seen.has(entry.term), `duplicate term: ${entry.term}`).toBe(false);
      seen.add(entry.term);
      coveredSystems.add(entry.system);
      expect(Boolean(entry.pinyin), `pinyin for ${entry.term}`).toBe(true);
      expect(entry.definition.length, `definition for ${entry.term}`).toBeGreaterThanOrEqual(12);

      for (const mId of entry.relatedMotionIds ?? []) {
        expect(SPEC_MOTION_IDS.has(mId), `glossary ${entry.term} motionId ${mId}`).toBe(true);
        expect(getMotion(mId), `glossary ${entry.term} live motion ${mId}`).toBeDefined();
      }
    }

    for (const sys of ALL_SYSTEMS) {
      expect(coveredSystems.has(sys), `glossary covers system ${sys}`).toBe(true);
    }
  });

  it('provides >= 5 structured learning paths with valid fd-* IDs', () => {
    expect(learningPaths.length).toBeGreaterThanOrEqual(5);
    const fdLessonIds = new Set(
      courses.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => l.id))),
    );
    const pathIds = new Set<string>();

    for (const lp of learningPaths) {
      expect(lp.id).toMatch(/^fd-/);
      expect(pathIds.has(lp.id)).toBe(false);
      pathIds.add(lp.id);
      expect(lp.steps.length).toBeGreaterThanOrEqual(8);

      for (const step of lp.steps) {
        if (step.lessonId.startsWith('fd-')) {
          expect(fdLessonIds.has(step.lessonId), `${lp.id} step ${step.lessonId}`).toBe(true);
        }
      }
    }
  });
});
