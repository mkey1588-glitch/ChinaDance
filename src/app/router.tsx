import { Component, Suspense, lazy, type ComponentType, type ErrorInfo, type ReactElement, type ReactNode } from 'react';
import { createBrowserRouter, Link } from 'react-router';
import { Layout } from './Layout';

function lazyNamed<T extends Record<string, unknown>, K extends keyof T>(
  loader: () => Promise<T>,
  exportName: K,
) {
  return lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] as ComponentType };
  });
}

// Gamify routes
const HomePage = lazyNamed(() => import('@/features/gamify'), 'HomePage');
const MePage = lazyNamed(() => import('@/features/gamify'), 'MePage');
const AchievementsPage = lazyNamed(() => import('@/features/gamify'), 'AchievementsPage');
const SettingsPage = lazyNamed(() => import('@/features/gamify'), 'SettingsPage');

// Learn routes
const LearnCatalogPage = lazyNamed(() => import('@/features/learn'), 'LearnCatalogPage');
const CourseDetailPage = lazyNamed(() => import('@/features/learn'), 'CourseDetailPage');
const LessonPage = lazyNamed(() => import('@/features/learn'), 'LessonPage');
const SearchPage = lazyNamed(() => import('@/features/learn'), 'SearchPage');
const GlossaryPage = lazyNamed(() => import('@/features/learn'), 'GlossaryPage');

// Motion 3D routes (lazy chunk isolated from main bundle)
const MotionViewerPage = lazyNamed(() => import('@/features/motion3d'), 'MotionViewerPage');
const MotionStudioPage = lazyNamed(() => import('@/features/motion3d'), 'MotionStudioPage');

// Interactive Lab routes
const LabHubPage = lazyNamed(() => import('@/features/lab'), 'LabHubPage');
const LabWidgetPage = lazyNamed(() => import('@/features/lab'), 'LabWidgetPage');

// AI Coach routes (lazy chunk isolated from main bundle)
const CoachHubPage = lazyNamed(() => import('@/features/coach'), 'CoachHubPage');
const CoachSessionPage = lazyNamed(() => import('@/features/coach'), 'CoachSessionPage');
const CoachReportPage = lazyNamed(() => import('@/features/coach'), 'CoachReportPage');

function RouteLoading(): ReactElement {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 py-16 text-ink-muted">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-vermilion/25 border-t-vermilion" />
      <p className="font-serif text-sm tracking-wider">墨韵铺展中…</p>
    </div>
  );
}

class RouteErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || '页面渲染出现异常' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[RouteErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <div className="wy-seal mx-auto mb-4 h-12 w-12 rounded-xl text-base font-bold">
            误
          </div>
          <h2 className="font-serif text-xl font-semibold text-ink">页面加载遇到意外</h2>
          <p className="mt-2 text-sm text-ink-muted">{this.state.message}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="min-h-11 rounded-xl bg-vermilion px-5 text-sm font-medium text-white cursor-pointer"
            >
              重试
            </button>
            <Link
              to="/"
              className="flex min-h-11 items-center rounded-xl border border-border bg-paper-elevated px-5 text-sm text-ink"
            >
              返回今日
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function NotFoundPage(): ReactElement {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div className="wy-seal mx-auto mb-4 h-12 w-12 rounded-xl text-base font-bold">
        空
      </div>
      <h1 className="font-serif text-2xl font-semibold text-ink">未找到该页面</h1>
      <p className="mt-2 text-sm text-ink-muted">您访问的舞谱或课时地址不存在，请回到主页继续习舞。</p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-vermilion px-6 text-sm font-medium text-white"
      >
        返回今日习舞
      </Link>
    </div>
  );
}

function withBoundary(Page: ComponentType): ReactElement {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<RouteLoading />}>
        <Page />
      </Suspense>
    </RouteErrorBoundary>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: withBoundary(HomePage) },
      { path: 'learn', element: withBoundary(LearnCatalogPage) },
      { path: 'learn/:courseId', element: withBoundary(CourseDetailPage) },
      { path: 'learn/:courseId/:lessonId', element: withBoundary(LessonPage) },
      { path: 'library/search', element: withBoundary(SearchPage) },
      { path: 'library/glossary', element: withBoundary(GlossaryPage) },
      { path: 'motion/:motionId', element: withBoundary(MotionViewerPage) },
      { path: 'dev/motion-studio', element: withBoundary(MotionStudioPage) },
      { path: 'lab', element: withBoundary(LabHubPage) },
      { path: 'lab/:widgetId', element: withBoundary(LabWidgetPage) },
      { path: 'coach', element: withBoundary(CoachHubPage) },
      { path: 'coach/session/:motionId', element: withBoundary(CoachSessionPage) },
      { path: 'coach/report/:sessionId', element: withBoundary(CoachReportPage) },
      { path: 'me', element: withBoundary(MePage) },
      { path: 'me/achievements', element: withBoundary(AchievementsPage) },
      { path: 'me/settings', element: withBoundary(SettingsPage) },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
