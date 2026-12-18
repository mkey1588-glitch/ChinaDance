import { describe, expect, it } from 'vitest';
import type { Course, Lesson } from '@/core/types';
import { getPinyinInitial, normalizePinyin } from './pinyinIndex';
import { getBeatsPerBar, isCompoundMeter } from './beatAudio';
import { collectLessonMotionRefs, getCourseLessonsFlat, getCourseStats } from './motionRefs';

describe('pinyinIndex', () => {
  it('extracts uppercase initial from tone-marked pinyin', () => {
    expect(getPinyinInitial('提沉', 'tí chén')).toBe('T');
    expect(getPinyinInitial('按掌', 'àn zhǎng')).toBe('A');
    expect(getPinyinInitial('圆场步', 'yuán chǎng bù')).toBe('Y');
    expect(normalizePinyin('Lán Huā Zhǎng')).toBe('lan hua zhang');
  });

  it('falls back to Chinese collation initial when pinyin is omitted', () => {
    expect(getPinyinInitial('提沉')).toBe('T');
    expect(getPinyinInitial('云手')).toBe('Y');
    expect(getPinyinInitial('把杆')).toBe('B');
    expect(getPinyinInitial('A-B循环')).toBe('A');
    expect(getPinyinInitial('12/8拍')).toBe('#');
  });
});

describe('beatAudio meters', () => {
  it('returns correct beat counts for simple and compound meters', () => {
    expect(getBeatsPerBar('2/4')).toBe(2);
    expect(getBeatsPerBar('3/4')).toBe(3);
    expect(getBeatsPerBar('4/4')).toBe(4);
    expect(getBeatsPerBar('6/8')).toBe(2);
    expect(getBeatsPerBar('12/8')).toBe(4);

    expect(isCompoundMeter('2/4')).toBe(false);
    expect(isCompoundMeter('4/4')).toBe(false);
    expect(isCompoundMeter('6/8')).toBe(true);
    expect(isCompoundMeter('12/8')).toBe(true);
  });
});

describe('motionRefs and course stats', () => {
  const sampleLesson: Lesson = {
    id: 'test-l1',
    title: '提沉入门',
    durationMin: 12,
    difficulty: 2,
    objectives: ['感受呼吸与躯干提沉'],
    tags: ['身韵', '提沉'],
    motionIds: ['sy-tichen'],
    blocks: [
      { type: 'text', md: '正文内容' },
      { type: 'model3d', motionId: 'sy-tichen', view: 'side' },
      { type: 'video', caption: '提沉示范', fallbackMotionId: 'sy-chongkao' },
      { type: 'figure', motionId: 'arm-anzhang', t: 2 },
      {
        type: 'steps',
        steps: [
          { title: '沉气', detail: '呼气下沉', count: '1-4拍', motionId: 'sy-tichen', t: 1 },
          { title: '提气', detail: '吸气上提', count: '5-8拍', motionId: 'sy-hantian', t: 3 },
        ],
      },
    ],
    practice: { motionId: 'sy-tichen', mode: 'follow', targetScore: 80 },
  };

  const sampleCourse: Course = {
    id: 'test-course',
    title: '身韵测试课程',
    system: 'classical-shenyun',
    level: 1,
    description: '测试描述',
    units: [
      {
        id: 'u1',
        title: '第一单元',
        lessons: [sampleLesson],
      },
      {
        id: 'u2',
        title: '第二单元',
        lessons: [
          {
            ...sampleLesson,
            id: 'test-l2',
            title: '冲靠入门',
            durationMin: 15,
            blocks: [],
          },
        ],
      },
    ],
  };

  it('collects unique motion references in order and preserves view metadata', () => {
    const refs = collectLessonMotionRefs(sampleLesson);
    expect(refs.map((r) => r.motionId)).toEqual([
      'sy-tichen',
      'sy-chongkao',
      'arm-anzhang',
      'sy-hantian',
    ]);
    expect(refs[0].view).toBe('side');
  });

  it('flattens course lessons and computes progress stats accurately', () => {
    const flat = getCourseLessonsFlat(sampleCourse);
    expect(flat).toHaveLength(2);
    expect(flat[1].unitIndex).toBe(1);

    const statsNone = getCourseStats(sampleCourse, new Set());
    expect(statsNone.totalLessons).toBe(2);
    expect(statsNone.totalMinutes).toBe(27);
    expect(statsNone.percent).toBe(0);
    expect(statsNone.nextUnfinished?.lesson.id).toBe('test-l1');

    const statsHalf = getCourseStats(sampleCourse, new Set(['test-l1']));
    expect(statsHalf.completedCount).toBe(1);
    expect(statsHalf.percent).toBe(50);
    expect(statsHalf.nextUnfinished?.lesson.id).toBe('test-l2');
  });
});
