import { useEffect, useRef, useState, type ReactElement } from 'react';
import { Award, CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import type { Block } from '@/core/types';
import { Badge, Button, Card, cn } from '@/components/ui';
import { useLearnProgress } from '../hooks/useLearnProgress';

type QuizBlockData = Extract<Block, { type: 'quiz' }>;

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export interface QuizBlockProps {
  block: QuizBlockData;
  lessonId: string;
}

export function QuizBlock({ block, lessonId }: QuizBlockProps): ReactElement {
  const { recordQuiz, awardXP, getQuizScore } = useLearnProgress();
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [xpAwardedThisAttempt, setXpAwardedThisAttempt] = useState<number | null>(null);
  const recordedAttemptRef = useRef(false);

  const totalQuestions = block.questions.length;
  const answeredCount = Object.keys(selected).length;
  const allAnswered = totalQuestions > 0 && answeredCount === totalQuestions;

  const correctCount = block.questions.reduce((acc, q, idx) => {
    return acc + (selected[idx] === q.answer ? 1 : 0);
  }, 0);
  const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const previousBest = getQuizScore(lessonId);

  // Reset local quiz state when navigating to a different lesson
  useEffect(() => {
    setSelected({});
    setXpAwardedThisAttempt(null);
    recordedAttemptRef.current = false;
  }, [lessonId]);

  const handleSelect = (qIdx: number, optIdx: number) => {
    if (selected[qIdx] !== undefined) return;
    const nextSelected = { ...selected, [qIdx]: optIdx };
    setSelected(nextSelected);

    if (
      totalQuestions > 0 &&
      Object.keys(nextSelected).length === totalQuestions &&
      !recordedAttemptRef.current
    ) {
      recordedAttemptRef.current = true;
      const nextCorrect = block.questions.reduce(
        (acc, q, idx) => acc + (nextSelected[idx] === q.answer ? 1 : 0),
        0,
      );
      const nextScore = Math.round((nextCorrect / totalQuestions) * 100);
      recordQuiz(lessonId, nextScore);
      const bonusXp = nextScore === 100 ? 10 : 5;
      awardXP(bonusXp, '完成课时随堂自测');
      setXpAwardedThisAttempt(bonusXp);
    }
  };

  const handleRetry = () => {
    setSelected({});
    setXpAwardedThisAttempt(null);
    recordedAttemptRef.current = false;
  };

  return (
    <Card variant="elevated" padding="md" className="border-gold/30">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gold-soft text-gold">
            <HelpCircle className="h-4 w-4" />
          </span>
          <h3 className="font-serif text-base font-semibold tracking-wide text-ink">
            课时随堂自测
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            已答 {answeredCount} / {totalQuestions}
          </Badge>
          {previousBest !== undefined && (
            <Badge variant="jade">历史最高 {previousBest} 分</Badge>
          )}
        </div>
      </div>

      <div className="space-y-5">
        {block.questions.map((question, qIdx) => {
          const chosen = selected[qIdx];
          const isAnswered = chosen !== undefined;
          const isCorrect = chosen === question.answer;

          return (
            <div
              key={qIdx}
              className="rounded-xl border border-border bg-paper/65 p-4 space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-paper-subtle font-serif text-xs font-semibold text-ink">
                  {qIdx + 1}
                </span>
                <p className="text-sm font-medium leading-relaxed text-ink sm:text-[15px]">
                  {question.q}
                </p>
              </div>

              <div className="space-y-2 pl-0 sm:pl-8">
                {question.options.map((option, optIdx) => {
                  const isThisChosen = chosen === optIdx;
                  const isThisAnswer = question.answer === optIdx;

                  let stateClasses =
                    'border-border bg-paper-elevated text-ink hover:border-vermilion/35 hover:bg-paper-subtle/50';
                  if (isAnswered) {
                    if (isThisAnswer) {
                      stateClasses = 'border-jade bg-jade-soft/55 text-ink font-medium';
                    } else if (isThisChosen && !isThisAnswer) {
                      stateClasses = 'border-vermilion bg-vermilion-soft/55 text-ink';
                    } else {
                      stateClasses = 'border-border/60 bg-paper-elevated/60 text-ink-faint';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelect(qIdx, optIdx)}
                      className={cn(
                        'flex min-h-11 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all cursor-pointer disabled:cursor-default',
                        stateClasses,
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                          isAnswered && isThisAnswer
                            ? 'bg-jade text-white'
                            : isAnswered && isThisChosen
                              ? 'bg-vermilion text-white'
                              : 'bg-paper-subtle text-ink-muted',
                        )}
                      >
                        {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                      </span>
                      <span className="flex-1 leading-snug">{option}</span>
                      {isAnswered && isThisAnswer && (
                        <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-jade" />
                      )}
                      {isAnswered && isThisChosen && !isThisAnswer && (
                        <XCircle className="h-4.5 w-4.5 shrink-0 text-vermilion" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={cn(
                    'mt-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed sm:ml-8',
                    isCorrect
                      ? 'border-jade/30 bg-jade-soft/35 text-ink'
                      : 'border-vermilion/30 bg-vermilion-soft/35 text-ink',
                  )}
                >
                  <span className={cn('font-semibold mr-1.5', isCorrect ? 'text-jade' : 'text-vermilion')}>
                    {isCorrect ? '回答正确：' : '解析参考：'}
                  </span>
                  <span className="text-ink/90">{question.explain}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Score Summary */}
      {allAnswered && (
        <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-gold/35 bg-gradient-to-r from-gold-soft/50 via-paper-elevated to-jade-soft/35 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold">
              <Award className="h-6 w-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-serif text-lg font-semibold text-ink">
                  本次得分 {score} 分
                </span>
                <Badge variant={score >= 80 ? 'jade' : score >= 60 ? 'gold' : 'vermilion'}>
                  答对 {correctCount} / {totalQuestions} 题
                </Badge>
                {xpAwardedThisAttempt !== null && (
                  <Badge variant="gold">+{xpAwardedThisAttempt} XP</Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                {score === 100
                  ? '满分掌握！理解扎实，可以直接进入动作实操与 AI 陪练。'
                  : score >= 60
                    ? '基础已掌握，建议回顾错题解析后结合身体感受再练一遍。'
                    : '建议重新温习本节核心要点与分步拆解后再试一次。'}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={handleRetry}
            className="min-h-11 shrink-0 px-4"
          >
            重新自测
          </Button>
        </div>
      )}
    </Card>
  );
}
