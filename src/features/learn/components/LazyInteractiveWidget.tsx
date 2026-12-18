import { Component, Suspense, lazy, type ErrorInfo, type ReactElement, type ReactNode } from 'react';
import type { InteractiveWidgetProps } from '@/features/lab';
import { cn } from '@/components/ui';

const LazyInteractiveWidgetInner = lazy(() =>
  import('@/features/lab').then((mod) => ({ default: mod.InteractiveWidget })),
);

class WidgetBoundary extends Component<
  { children: ReactNode; widgetId: string; className?: string },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[LazyInteractiveWidget]', error, info);
  }

  componentDidUpdate(prevProps: { widgetId: string }) {
    if (prevProps.widgetId !== this.props.widgetId && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className={cn(
            'flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-paper-subtle/70 p-6 text-center text-sm text-ink-muted',
            this.props.className,
          )}
        >
          <span className="font-serif text-base font-medium text-ink">互动实验组件加载异常</span>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="min-h-11 rounded-xl border border-border bg-paper-elevated px-4 text-xs font-medium text-ink hover:border-vermilion/40 cursor-pointer"
          >
            重试加载
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function LazyInteractiveWidget(props: InteractiveWidgetProps): ReactElement {
  return (
    <WidgetBoundary widgetId={props.id} className={props.className}>
      <Suspense
        fallback={
          <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-paper-subtle/50 p-6 text-sm text-ink-muted">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-indigo/25 border-t-indigo" />
            <span className="font-serif text-xs">正在加载互动微实验…</span>
          </div>
        }
      >
        <LazyInteractiveWidgetInner {...props} />
      </Suspense>
    </WidgetBoundary>
  );
}
