import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router';
import Fuse from 'fuse.js';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  FileText,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { courses, glossary } from '@/content';
import { Badge, Card, EmptyState, cn } from '@/components/ui';
import { DANCE_SYSTEM_META, LEVEL_META } from '../constants';

type SearchTab = 'all' | 'course' | 'lesson' | 'glossary';

interface CourseSearchItem {
  kind: 'course';
  id: string;
  title: string;
  subtitle: string;
  description: string;
  systemLabel: string;
  ethnicity: string;
  level: 1 | 2 | 3 | 4;
  lessonCount: number;
  to: string;
}

interface LessonSearchItem {
  kind: 'lesson';
  id: string;
  courseId: string;
  title: string;
  courseTitle: string;
  unitTitle: string;
  systemLabel: string;
  tags: string[];
  objectives: string[];
  durationMin: number;
  to: string;
}

interface GlossarySearchItem {
  kind: 'glossary';
  id: string;
  term: string;
  pinyin: string;
  definition: string;
  systemLabel: string;
  to: string;
}

type SearchItem = CourseSearchItem | LessonSearchItem | GlossarySearchItem;

const HOT_QUERIES = [
  '提沉',
  '云手',
  '兰花掌',
  '把杆',
  '东北秧歌',
  '藏族',
  '敦煌',
  '三道弯',
  '柔韧',
  '考级',
];

export function SearchPage(): ReactElement {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const initialTab = (searchParams.get('tab') as SearchTab | null) ?? 'all';

  const [query, setQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<SearchTab>(
    ['all', 'course', 'lesson', 'glossary'].includes(initialTab) ? initialTab : 'all',
  );

  // Sync external URL query changes
  useEffect(() => {
    const paramQ = searchParams.get('q') ?? '';
    if (paramQ !== query) setQuery(paramQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleQueryChange = (nextQ: string) => {
    setQuery(nextQ);
    const next = new URLSearchParams(searchParams);
    if (nextQ.trim()) {
      next.set('q', nextQ);
    } else {
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
  };

  const handleTabChange = (tab: SearchTab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === 'all') {
      next.delete('tab');
    } else {
      next.set('tab', tab);
    }
    setSearchParams(next, { replace: true });
  };

  const allItems = useMemo<SearchItem[]>(() => {
    const list: SearchItem[] = [];

    for (const course of courses) {
      const systemLabel = DANCE_SYSTEM_META[course.system]?.label ?? course.system;
      const lessonCount = course.units.reduce((acc, u) => acc + u.lessons.length, 0);

      list.push({
        kind: 'course',
        id: `course:${course.id}`,
        title: course.title,
        subtitle: course.subtitle ?? '',
        description: course.description,
        systemLabel,
        ethnicity: course.ethnicity ?? '',
        level: course.level,
        lessonCount,
        to: `/learn/${encodeURIComponent(course.id)}`,
      });

      for (const unit of course.units) {
        for (const lesson of unit.lessons) {
          list.push({
            kind: 'lesson',
            id: `lesson:${lesson.id}`,
            courseId: course.id,
            title: lesson.title,
            courseTitle: course.title,
            unitTitle: unit.title,
            systemLabel,
            tags: lesson.tags,
            objectives: lesson.objectives,
            durationMin: lesson.durationMin,
            to: `/learn/${encodeURIComponent(course.id)}/${encodeURIComponent(lesson.id)}`,
          });
        }
      }
    }

    for (const entry of glossary) {
      const systemLabel = DANCE_SYSTEM_META[entry.system]?.label ?? entry.system;
      list.push({
        kind: 'glossary',
        id: `glossary:${entry.term}`,
        term: entry.term,
        pinyin: entry.pinyin ?? '',
        definition: entry.definition,
        systemLabel,
        to: `/library/glossary?term=${encodeURIComponent(entry.term)}`,
      });
    }

    return list;
  }, []);

  const fuse = useMemo(() => {
    return new Fuse<SearchItem>(allItems, {
      includeScore: true,
      ignoreLocation: true,
      threshold: 0.36,
      minMatchCharLength: 1,
      keys: [
        { name: 'title', weight: 2.2 },
        { name: 'term', weight: 2.4 },
        { name: 'pinyin', weight: 1.4 },
        { name: 'tags', weight: 1.7 },
        { name: 'ethnicity', weight: 1.6 },
        { name: 'subtitle', weight: 1.3 },
        { name: 'objectives', weight: 1.2 },
        { name: 'courseTitle', weight: 1.1 },
        { name: 'unitTitle', weight: 0.9 },
        { name: 'systemLabel', weight: 1.0 },
        { name: 'description', weight: 0.8 },
        { name: 'definition', weight: 0.9 },
      ],
    });
  }, [allItems]);

  const trimmedQuery = query.trim();

  const matches = useMemo<SearchItem[]>(() => {
    if (!trimmedQuery) return [];
    return fuse.search(trimmedQuery, { limit: 80 }).map((res) => res.item);
  }, [fuse, trimmedQuery]);

  const counts = useMemo(() => {
    let course = 0;
    let lesson = 0;
    let gloss = 0;
    for (const item of matches) {
      if (item.kind === 'course') course += 1;
      else if (item.kind === 'lesson') lesson += 1;
      else gloss += 1;
    }
    return {
      all: matches.length,
      course,
      lesson,
      glossary: gloss,
    };
  }, [matches]);

  const visibleMatches = useMemo(() => {
    if (activeTab === 'all') return matches;
    return matches.filter((m) => m.kind === activeTab);
  }, [matches, activeTab]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-8 space-y-6">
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
          to="/library/glossary"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-paper-elevated px-3.5 text-xs font-medium text-ink transition-colors hover:border-vermilion/35 hover:text-vermilion"
        >
          <BookMarked className="h-3.5 w-3.5 text-vermilion" />
          <span>专业术语辞典</span>
        </Link>
      </div>

      {/* Header & Search Input */}
      <section className="space-y-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-wide text-ink sm:text-3xl">
            全站知识检索
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            支持课程标题、课时标签、学习目标与术语拼音的模糊搜索
          </p>
        </div>

        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-ink-faint"
          />
          <input
            type="text"
            inputMode="search"
            role="searchbox"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="输入关键词，如：提沉、兰花掌、东北秧歌、热身、三道弯…"
            aria-label="全站搜索"
            autoFocus
            className="min-h-13 w-full rounded-2xl border border-border bg-paper-elevated pr-12 pl-12 text-base text-ink shadow-xs placeholder:text-ink-faint transition-colors focus:border-vermilion/60 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              aria-label="清空搜索词"
              className="absolute top-1/2 right-1.5 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-ink-muted hover:bg-paper-subtle hover:text-ink cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        {trimmedQuery && (
          <div
            role="tablist"
            aria-label="搜索结果分类"
            className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          >
            {(
              [
                { id: 'all', label: '全部结果', count: counts.all },
                { id: 'course', label: '课程', count: counts.course },
                { id: 'lesson', label: '课时', count: counts.lesson },
                { id: 'glossary', label: '专业术语', count: counts.glossary },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(tab.id)}
                  className={cn(
                    'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium transition-colors cursor-pointer',
                    active
                      ? 'border-vermilion bg-vermilion text-white'
                      : 'border-border bg-paper-elevated text-ink-muted hover:text-ink',
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[11px]',
                      active ? 'bg-white/20 text-white' : 'bg-paper-subtle text-ink-faint',
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Initial Empty Query -> Hot Topics */}
      {!trimmedQuery ? (
        <Card variant="elevated" padding="md" className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-ink">
            <Sparkles className="h-4 w-4 text-vermilion" />
            <span>热门检索词</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {HOT_QUERIES.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => handleQueryChange(kw)}
                className="min-h-11 rounded-xl border border-border bg-paper px-3.5 text-sm text-ink transition-colors hover:border-vermilion/40 hover:bg-vermilion-soft/40 hover:text-vermilion cursor-pointer"
              >
                {kw}
              </button>
            ))}
          </div>
          <p className="text-xs text-ink-faint">
            当前词库已收录 {courses.length} 门课程、
            {allItems.filter((i) => i.kind === 'lesson').length} 节课时与 {glossary.length} 条专业术语。
          </p>
        </Card>
      ) : visibleMatches.length === 0 ? (
        <EmptyState
          seal="寻"
          title={`未找到与“${trimmedQuery}”相关的内容`}
          description="请尝试更简短的关键词、拼音首字母，或前往术语辞典按拼音字母浏览。"
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {activeTab !== 'all' && counts.all > 0 && (
                <button
                  type="button"
                  onClick={() => handleTabChange('all')}
                  className="inline-flex min-h-11 items-center rounded-xl bg-vermilion px-4 text-sm font-medium text-white cursor-pointer"
                >
                  查看全部分类 ({counts.all})
                </button>
              )}
              <Link
                to="/library/glossary"
                className="inline-flex min-h-11 items-center rounded-xl border border-border bg-paper-elevated px-4 text-sm font-medium text-ink"
              >
                浏览术语辞典
              </Link>
            </div>
          }
        />
      ) : (
        <section aria-label="搜索结果列表" className="space-y-3">
          {visibleMatches.map((item) => {
            if (item.kind === 'course') {
              return (
                <Link key={item.id} to={item.to} className="group block">
                  <Card variant="interactive" padding="md" className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="vermilion">
                          <BookOpen className="h-3 w-3" />
                          <span>课程</span>
                        </Badge>
                        <Badge variant="outline">{item.systemLabel}</Badge>
                        {item.ethnicity && <Badge variant="seal">{item.ethnicity}</Badge>}
                        <Badge variant={LEVEL_META[item.level].badgeVariant}>
                          {LEVEL_META[item.level].label}
                        </Badge>
                      </div>
                      <h2 className="font-serif text-base font-semibold text-ink group-hover:text-vermilion">
                        {item.title}
                        {item.subtitle ? ` · ${item.subtitle}` : ''}
                      </h2>
                      <p className="text-xs leading-relaxed text-ink-muted line-clamp-2 sm:text-sm">
                        {item.description}
                      </p>
                      <div className="text-xs text-ink-faint">共 {item.lessonCount} 课时</div>
                    </div>
                    <ArrowRight className="mt-1 h-4.5 w-4.5 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-vermilion" />
                  </Card>
                </Link>
              );
            }

            if (item.kind === 'lesson') {
              return (
                <Link key={item.id} to={item.to} className="group block">
                  <Card variant="interactive" padding="md" className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="indigo">
                          <FileText className="h-3 w-3" />
                          <span>课时</span>
                        </Badge>
                        <span className="text-xs text-ink-faint truncate max-w-[240px]">
                          {item.courseTitle} / {item.unitTitle}
                        </span>
                        <Badge variant="outline">{item.durationMin} 分钟</Badge>
                      </div>
                      <h2 className="font-serif text-base font-semibold text-ink group-hover:text-vermilion">
                        {item.title}
                      </h2>
                      {item.objectives[0] && (
                        <p className="text-xs leading-relaxed text-ink-muted line-clamp-2 sm:text-sm">
                          目标：{item.objectives[0]}
                        </p>
                      )}
                      {item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {item.tags.slice(0, 4).map((t) => (
                            <span
                              key={t}
                              className="rounded-md bg-paper-subtle px-1.5 py-0.5 text-[11px] text-ink-muted"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <ArrowRight className="mt-1 h-4.5 w-4.5 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-vermilion" />
                  </Card>
                </Link>
              );
            }

            return (
              <Link key={item.id} to={item.to} className="group block">
                <Card variant="interactive" padding="md" className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="gold">
                        <BookMarked className="h-3 w-3" />
                        <span>术语</span>
                      </Badge>
                      <Badge variant="outline">{item.systemLabel}</Badge>
                      {item.pinyin && (
                        <span className="text-xs text-ink-faint">{item.pinyin}</span>
                      )}
                    </div>
                    <h2 className="font-serif text-base font-semibold text-ink group-hover:text-vermilion">
                      {item.term}
                    </h2>
                    <p className="text-xs leading-relaxed text-ink-muted line-clamp-2 sm:text-sm">
                      {item.definition}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 h-4.5 w-4.5 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-vermilion" />
                </Card>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
}
