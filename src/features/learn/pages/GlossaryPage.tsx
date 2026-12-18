import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  ArrowLeft,
  BookOpen,
  Box,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { DanceSystem, GlossaryEntry } from '@/core/types';
import { getLesson, glossary } from '@/content';
import { getMotion } from '@/content/motions';
import { Badge, Button, Card, EmptyState, cn } from '@/components/ui';
import { DANCE_SYSTEM_META, DANCE_SYSTEM_ORDER } from '../constants';
import { ALPHABET, getPinyinInitial, normalizePinyin } from '../utils/pinyinIndex';

type SystemFilter = 'all' | DanceSystem;

interface IndexedGlossaryEntry {
  entry: GlossaryEntry;
  initial: string;
  normalizedPinyin: string;
}

export function GlossaryPage(): ReactElement {
  const [searchParams, setSearchParams] = useSearchParams();
  const highlightedTerm = searchParams.get('term') ?? '';

  const [query, setQuery] = useState('');
  const [selectedSystem, setSelectedSystem] = useState<SystemFilter>('all');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');

  // Index all glossary entries with normalized pinyin initial
  const indexedEntries = useMemo<IndexedGlossaryEntry[]>(() => {
    return glossary
      .map((entry) => ({
        entry,
        initial: getPinyinInitial(entry.term, entry.pinyin),
        normalizedPinyin: normalizePinyin(entry.pinyin),
      }))
      .sort((a, b) => {
        if (a.initial !== b.initial) {
          if (a.initial === '#') return 1;
          if (b.initial === '#') return -1;
          return a.initial.localeCompare(b.initial);
        }
        const pa = a.normalizedPinyin || a.entry.term;
        const pb = b.normalizedPinyin || b.entry.term;
        return pa.localeCompare(pb, 'zh-CN');
      });
  }, []);

  // Scroll to highlighted term when navigated from /library/search?term=...
  useEffect(() => {
    if (!highlightedTerm) return;
    const id = `glossary-term-${encodeURIComponent(highlightedTerm)}`;
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [highlightedTerm]);

  // Filter by system & search query first (to compute available A-Z letters)
  const systemAndQueryFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qNorm = normalizePinyin(q);

    return indexedEntries.filter(({ entry, normalizedPinyin }) => {
      if (selectedSystem !== 'all' && entry.system !== selectedSystem) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        (entry.pinyin?.toLowerCase().includes(q) ?? false) ||
        (qNorm.length > 0 && normalizedPinyin.includes(qNorm))
      );
    });
  }, [indexedEntries, query, selectedSystem]);

  const letterCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of systemAndQueryFiltered) {
      counts[item.initial] = (counts[item.initial] ?? 0) + 1;
    }
    return counts;
  }, [systemAndQueryFiltered]);

  const visibleEntries = useMemo(() => {
    if (selectedLetter === 'ALL') return systemAndQueryFiltered;
    return systemAndQueryFiltered.filter((item) => item.initial === selectedLetter);
  }, [systemAndQueryFiltered, selectedLetter]);

  const groupedByLetter = useMemo(() => {
    const map = new Map<string, IndexedGlossaryEntry[]>();
    for (const item of visibleEntries) {
      const bucket = map.get(item.initial);
      if (bucket) {
        bucket.push(item);
      } else {
        map.set(item.initial, [item]);
      }
    }
    return Array.from(map.entries());
  }, [visibleEntries]);

  const hasFilters =
    query.trim().length > 0 || selectedSystem !== 'all' || selectedLetter !== 'ALL';

  const resetFilters = () => {
    setQuery('');
    setSelectedSystem('all');
    setSelectedLetter('ALL');
    if (highlightedTerm) {
      const next = new URLSearchParams(searchParams);
      next.delete('term');
      setSearchParams(next, { replace: true });
    }
  };

  const handleLetterClick = (letter: string) => {
    if (letter === 'ALL') {
      setSelectedLetter('ALL');
      return;
    }
    if (selectedLetter === letter) {
      setSelectedLetter('ALL');
      return;
    }
    setSelectedLetter(letter);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8 space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/learn"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-paper-subtle hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回课程学堂</span>
        </Link>

        <Link
          to="/library/search"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-paper-elevated px-3.5 text-xs font-medium text-ink transition-colors hover:border-indigo/40 hover:text-indigo"
        >
          <Search className="h-3.5 w-3.5 text-indigo" />
          <span>全站搜索</span>
        </Link>
      </div>

      {/* Hero Header & Search */}
      <section className="rounded-3xl border border-border bg-gradient-to-br from-paper-elevated via-paper-elevated to-gold-soft/35 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="seal" size="md">
                辞典
              </Badge>
              <span className="text-xs text-ink-faint">共收录 {glossary.length} 条中国舞术语</span>
            </div>
            <h1 className="mt-2 font-serif text-2xl font-semibold tracking-wide text-ink sm:text-3xl">
              专业术语辞典
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              按拼音首字母与舞种体系速查古典舞、民间舞及基本功核心术语，直达对应 3D 示范与课时。
            </p>
          </div>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={resetFilters}
              className="min-h-11"
            >
              重置筛选
            </Button>
          )}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-ink-faint"
          />
          <input
            type="text"
            inputMode="search"
            role="searchbox"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedLetter('ALL');
            }}
            placeholder="输入术语、拼音或释义关键词（如：提沉、tichen、三道弯、古格里）…"
            aria-label="搜索专业术语"
            className="min-h-12 w-full rounded-xl border border-border bg-paper pr-12 pl-10 text-sm text-ink placeholder:text-ink-faint transition-colors focus:border-vermilion/60 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="清空术语搜索"
              className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:bg-paper-subtle hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* DanceSystem Filter Pills */}
        <div
          role="tablist"
          aria-label="按舞种体系筛选术语"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedSystem === 'all'}
            onClick={() => {
              setSelectedSystem('all');
              setSelectedLetter('ALL');
            }}
            className={cn(
              'min-h-11 shrink-0 rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer',
              selectedSystem === 'all'
                ? 'border-vermilion bg-vermilion text-white'
                : 'border-border bg-paper text-ink-muted hover:text-ink',
            )}
          >
            全部体系
          </button>
          {DANCE_SYSTEM_ORDER.map((sys) => {
            const meta = DANCE_SYSTEM_META[sys];
            const active = selectedSystem === sys;
            return (
              <button
                key={sys}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedSystem(sys);
                  setSelectedLetter('ALL');
                }}
                className={cn(
                  'min-h-11 shrink-0 rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer',
                  active
                    ? 'border-vermilion bg-vermilion text-white'
                    : 'border-border bg-paper text-ink-muted hover:text-ink',
                )}
              >
                {meta.shortLabel}
              </button>
            );
          })}
        </div>
      </section>

      {/* Sticky A–Z Pinyin Index Bar */}
      <nav
        aria-label="拼音首字母索引"
        className="sticky top-[57px] z-20 rounded-2xl border border-border bg-paper-elevated/95 p-2.5 shadow-xs backdrop-blur-md lg:top-4"
      >
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar sm:flex-wrap">
          <button
            type="button"
            onClick={() => handleLetterClick('ALL')}
            className={cn(
              'min-h-11 shrink-0 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer',
              selectedLetter === 'ALL'
                ? 'bg-vermilion text-white'
                : 'bg-paper-subtle text-ink-muted hover:text-ink',
            )}
          >
            全部 ({systemAndQueryFiltered.length})
          </button>

          {ALPHABET.map((letter) => {
            const count = letterCounts[letter] ?? 0;
            const active = selectedLetter === letter;
            return (
              <button
                key={letter}
                type="button"
                disabled={count === 0}
                onClick={() => handleLetterClick(letter)}
                aria-label={`拼音首字母 ${letter}（${count} 条）`}
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-serif text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-30',
                  active
                    ? 'bg-vermilion text-white shadow-xs'
                    : count > 0
                      ? 'text-ink hover:bg-vermilion-soft hover:text-vermilion'
                      : 'text-ink-faint',
                )}
              >
                {letter}
              </button>
            );
          })}

          {(letterCounts['#'] ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => handleLetterClick('#')}
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-serif text-xs font-semibold transition-colors cursor-pointer',
                selectedLetter === '#'
                  ? 'bg-vermilion text-white'
                  : 'text-ink hover:bg-vermilion-soft hover:text-vermilion',
              )}
            >
              #
            </button>
          )}
        </div>
      </nav>

      {/* Glossary Entries Grouped by Pinyin Letter */}
      {groupedByLetter.length === 0 ? (
        <EmptyState
          seal="辞"
          title={glossary.length === 0 ? '术语辞典正在整理载入' : '未找到匹配的术语'}
          description={
            glossary.length === 0
              ? '中国舞古典、民间与基训专业词条将很快呈现。'
              : '请尝试更换关键词、取消字母筛选或切换舞种体系。'
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={resetFilters} leftIcon={<RotateCcw className="h-4 w-4" />}>
                显示全部术语
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-7">
          {groupedByLetter.map(([letter, items]) => (
            <section
              key={letter}
              id={`glossary-letter-${letter}`}
              aria-label={`字母 ${letter} 术语`}
              className="space-y-3"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-vermilion-soft font-serif text-lg font-bold text-vermilion">
                  {letter}
                </span>
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-ink-faint">{items.length} 条</span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {items.map(({ entry }) => {
                  const sysMeta = DANCE_SYSTEM_META[entry.system];
                  const isHighlighted = highlightedTerm === entry.term;
                  const motionLinks = entry.relatedMotionIds ?? [];
                  const resolvedLessonLinks = (entry.relatedLessonIds ?? [])
                    .map((lId) => ({ id: lId, resolved: getLesson(lId) }))
                    .filter((item): item is { id: string; resolved: NonNullable<ReturnType<typeof getLesson>> } =>
                      Boolean(item.resolved),
                    );

                  return (
                    <Card
                      key={`${entry.system}:${entry.term}`}
                      id={`glossary-term-${encodeURIComponent(entry.term)}`}
                      variant="elevated"
                      padding="md"
                      className={cn(
                        'flex flex-col justify-between transition-all',
                        isHighlighted &&
                          'border-vermilion ring-2 ring-vermilion/25 bg-vermilion-soft/15',
                      )}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="font-serif text-lg font-semibold text-ink">
                              {entry.term}
                            </h2>
                            {entry.pinyin && (
                              <p className="mt-0.5 text-xs tracking-wide text-ink-faint">
                                {entry.pinyin}
                              </p>
                            )}
                          </div>
                          {sysMeta && (
                            <Badge variant={sysMeta.badgeVariant} className="shrink-0">
                              {sysMeta.shortLabel}
                            </Badge>
                          )}
                        </div>

                        <p className="mt-2.5 text-sm leading-relaxed text-ink/90">
                          {entry.definition}
                        </p>
                      </div>

                      {(motionLinks.length > 0 || resolvedLessonLinks.length > 0) && (
                        <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-3">
                          {motionLinks.map((mId) => {
                            const motion = getMotion(mId);
                            return (
                              <Link
                                key={mId}
                                to={`/motion/${encodeURIComponent(mId)}`}
                                className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-vermilion/25 bg-vermilion-soft/45 px-3 text-xs font-medium text-vermilion transition-colors hover:bg-vermilion hover:text-white"
                              >
                                <Box className="h-3.5 w-3.5" />
                                <span>3D：{motion?.name ?? mId}</span>
                              </Link>
                            );
                          })}

                          {resolvedLessonLinks.map(({ id: lId, resolved }) => (
                            <Link
                              key={lId}
                              to={`/learn/${encodeURIComponent(resolved.course.id)}/${encodeURIComponent(resolved.lesson.id)}`}
                              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-indigo/25 bg-indigo-soft/45 px-3 text-xs font-medium text-indigo transition-colors hover:bg-indigo hover:text-white"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              <span className="max-w-[180px] truncate">
                                课时：{resolved.lesson.title}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
