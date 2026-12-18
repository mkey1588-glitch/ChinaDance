import { useCallback } from 'react';
import { useProgress } from '@/core/progress';

export interface LearnProgressApi {
  completedLessons: string[];
  quizScores: Record<string, number>;
  isLessonCompleted: (lessonId: string) => boolean;
  getQuizScore: (lessonId: string) => number | undefined;
  markLessonComplete: (lessonId: string, durationMin?: number) => void;
  recordQuiz: (lessonId: string, score: number) => void;
  recordLessonVisit: (courseId: string, lessonId: string) => void;
  awardXP: (n: number, reason: string) => void;
}

export function useLearnProgress(): LearnProgressApi {
  const completedLessons = useProgress((s) => s.completedLessons);
  const quizScores = useProgress((s) => s.quizScores);
  const markLessonComplete = useProgress((s) => s.markLessonComplete);
  const recordQuiz = useProgress((s) => s.recordQuiz);
  const recordLessonVisit = useProgress((s) => s.recordLessonVisit);
  const awardXP = useProgress((s) => s.awardXP);

  const isLessonCompleted = useCallback(
    (lessonId: string) => completedLessons.includes(lessonId),
    [completedLessons],
  );

  const getQuizScore = useCallback(
    (lessonId: string) => quizScores[lessonId],
    [quizScores],
  );

  return {
    completedLessons,
    quizScores,
    isLessonCompleted,
    getQuizScore,
    markLessonComplete,
    recordQuiz,
    recordLessonVisit,
    awardXP,
  };
}
