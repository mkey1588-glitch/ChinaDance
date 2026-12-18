import type { Meter } from './motion';
import type { WidgetId } from './widgets';

export type DanceSystem =
  | 'foundation'
  | 'grading'
  | 'classical-jixun'
  | 'classical-shenyun'
  | 'hantang'
  | 'dunhuang'
  | 'folk';

export interface Course {
  id: string;
  title: string;
  subtitle?: string;
  system: DanceSystem;
  ethnicity?: string;
  level: 1 | 2 | 3 | 4; // 入门 / 初级 / 中级 / 高级
  description: string;
  coverStyle?: string;
  units: Unit[];
}

export interface Unit {
  id: string;
  title: string;
  summary?: string;
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  title: string;
  durationMin: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  objectives: string[];
  prerequisites?: string[];
  tags: string[];
  motionIds?: string[];
  blocks: Block[];
  practice?: PracticeSpec;
}

export type Block =
  | { type: 'text'; md: string }
  | { type: 'keypoints'; title?: string; items: string[] }
  | { type: 'tip' | 'warning'; md: string }
  | { type: 'image'; src: string; alt: string; caption?: string }
  | { type: 'figure'; motionId: string; t?: number; caption?: string }
  | { type: 'model3d'; motionId: string; caption?: string; view?: 'front' | 'side' | 'back' | 'top' }
  | { type: 'video'; src?: string; poster?: string; caption: string; fallbackMotionId?: string }
  | {
      type: 'steps';
      title?: string;
      steps: { title: string; detail: string; count?: string; motionId?: string; t?: number }[];
    }
  | { type: 'common-errors'; items: { error: string; fix: string }[] }
  | { type: 'music'; meter: Meter; bpm: number; description: string }
  | { type: 'quiz'; questions: { q: string; options: string[]; answer: number; explain: string }[] }
  | { type: 'interactive'; widgetId: WidgetId; props?: Record<string, unknown> }
  | { type: 'compare'; left: { title: string; md: string }; right: { title: string; md: string } };

export interface PracticeSpec {
  motionId: string;
  mode: 'follow' | 'hold' | 'rhythm';
  targetScore: number; // 0-100
  bpm?: number;
}

export interface GlossaryEntry {
  term: string;
  pinyin?: string;
  system: DanceSystem;
  definition: string;
  relatedMotionIds?: string[];
  relatedLessonIds?: string[];
}

export interface LearningPath {
  id: string;
  title: string;
  description: string;
  weeks: number;
  steps: { lessonId: string; note?: string }[];
}
