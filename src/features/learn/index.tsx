import type { ReactElement } from 'react';

export function LearnCatalogPage(): ReactElement {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">系统课程</h1>
      <p className="mt-2 text-sm text-ink-muted">参照北京舞蹈学院教学体系的成人中国舞课程目录正在搭建中…</p>
    </div>
  );
}

export function CourseDetailPage(): ReactElement {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">课程详情</h1>
      <p className="mt-2 text-sm text-ink-muted">正在加载课程单元与课时列表…</p>
    </div>
  );
}

export function LessonPage(): ReactElement {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">课时学习</h1>
      <p className="mt-2 text-sm text-ink-muted">正在加载课时内容…</p>
    </div>
  );
}

export function SearchPage(): ReactElement {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">全站搜索</h1>
      <p className="mt-2 text-sm text-ink-muted">正在加载课程、课时与术语检索…</p>
    </div>
  );
}

export function GlossaryPage(): ReactElement {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">中国舞术语辞典</h1>
      <p className="mt-2 text-sm text-ink-muted">正在加载专业术语辞典…</p>
    </div>
  );
}
