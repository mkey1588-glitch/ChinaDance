import type { ReactElement } from 'react';
import { Award, BookOpenCheck, Sparkles, Trophy, X } from 'lucide-react';
import { useProgress } from '@/core/progress';
import { Badge } from '@/components/ui';

export function NotificationBanner(): ReactElement | null {
  const notifications = useProgress((s) => s.notifications);
  const dismissNotification = useProgress((s) => s.dismissNotification);
  const clearNotifications = useProgress((s) => s.clearNotifications);

  if (notifications.length === 0) return null;

  const latest = notifications[0];

  const icon =
    latest.kind === 'rank' ? (
      <Sparkles className="h-5 w-5 text-gold" />
    ) : latest.kind === 'card' ? (
      <BookOpenCheck className="h-5 w-5 text-indigo" />
    ) : latest.kind === 'challenge' ? (
      <Award className="h-5 w-5 text-jade" />
    ) : (
      <Trophy className="h-5 w-5 text-vermilion" />
    );

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-between gap-3 rounded-2xl border border-vermilion/25 bg-gradient-to-r from-vermilion-soft via-paper-elevated to-gold-soft px-4 py-3 shadow-xs"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-paper-elevated shadow-xs">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-serif text-sm font-semibold text-ink">{latest.title}</p>
            {latest.xp && latest.xp > 0 && (
              <Badge variant="gold" size="sm">
                +{latest.xp} XP
              </Badge>
            )}
            {notifications.length > 1 && (
              <span className="text-[11px] text-ink-faint">+{notifications.length - 1} 条喜报</span>
            )}
          </div>
          {latest.subtitle && (
            <p className="mt-0.5 truncate text-xs text-ink-muted">{latest.subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {notifications.length > 1 && (
          <button
            type="button"
            onClick={clearNotifications}
            className="min-h-11 rounded-lg px-2.5 text-xs text-ink-muted hover:bg-paper-subtle hover:text-ink cursor-pointer"
          >
            全部已读
          </button>
        )}
        <button
          type="button"
          onClick={() => dismissNotification(latest.id)}
          aria-label="关闭通知"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted hover:bg-paper-subtle hover:text-ink cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
