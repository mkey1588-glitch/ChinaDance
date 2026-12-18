import { Component, Suspense, lazy, type ErrorInfo, type ReactElement, type ReactNode } from 'react';
import type { MotionPlayerProps } from '@/features/motion3d';
import { cn } from '@/components/ui';

const LazyMotionPlayerInner = lazy(() =>
  import('@/features/motion3d').then((mod) => ({ default: mod.MotionPlayer })),
);

class MotionBoundary extends Component<
  { children: ReactNode; motionId: string; className?: string },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[LazyMotionPlayer]', error, info);
  }

  componentDidUpdate(prevProps: { motionId: string }) {
    if (prevProps.motionId !== this.props.motionId && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className={cn(
            'flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-paper-subtle/70 p-6 text-center text-sm text-ink-muted',
            this.props.className,
          )}
        >
          <span className="font-serif text-base font-medium text-ink">3D 视图暂时不可用</span>
          <span className="text-xs text-ink-faint">当前设备环境可能不支持 WebGL，请尝试刷新或点击下方重试。</span>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="mt-1 min-h-11 rounded-xl border border-border bg-paper-elevated px-4 text-xs font-medium text-ink hover:border-vermilion/40 cursor-pointer"
          >
            重新加载 3D 示范
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function MotionPlayerSkeleton({ compact, className }: { compact?: boolean; className?: string }): ReactElement {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-border bg-paper-subtle/60 p-6 text-center text-ink-muted',
        compact ? 'min-h-[220px]' : 'min-h-[300px]',
        className,
      )}
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-vermilion/25 border-t-vermilion" />
      <p className="font-serif text-sm text-ink-muted">正在铺展 3D 舞姿示范…</p>
    </div>
  );
}

export function LazyMotionPlayer(props: MotionPlayerProps): ReactElement {
  return (
    <MotionBoundary motionId={props.motionId} className={props.className}>
      <Suspense fallback={<MotionPlayerSkeleton compact={props.compact} className={props.className} />}>
        <LazyMotionPlayerInner {...props} />
      </Suspense>
    </MotionBoundary>
  );
}
