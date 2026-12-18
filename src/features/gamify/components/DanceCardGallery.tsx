import { useMemo, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { Eye, Lock, Play, Sparkles } from 'lucide-react';
import {
  CARD_RARITY_META,
  DANCE_CARDS,
  formatShortDate,
  useProgress,
  type DanceCard,
} from '@/core/progress';
import { PoseFigure } from '@/features/motion3d';
import { Badge, Button, Card, Sheet, cn } from '@/components/ui';
import { SYSTEM_LABELS } from '../plan';

type FilterMode = 'all' | 'unlocked' | 'locked';

export function DanceCardGallery(): ReactElement {
  const unlockedCards = useProgress((s) => s.unlockedCards);
  const cardUnlockedAt = useProgress((s) => s.cardUnlockedAt);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [selectedCard, setSelectedCard] = useState<DanceCard | null>(null);

  const unlockedSet = useMemo(() => new Set(unlockedCards), [unlockedCards]);

  const filteredCards = useMemo(() => {
    if (filter === 'unlocked') return DANCE_CARDS.filter((c) => unlockedSet.has(c.id));
    if (filter === 'locked') return DANCE_CARDS.filter((c) => !unlockedSet.has(c.id));
    return DANCE_CARDS;
  }, [filter, unlockedSet]);

  const selectedUnlocked = selectedCard ? unlockedSet.has(selectedCard.id) : false;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(
            [
              { id: 'all', label: `全部 (${DANCE_CARDS.length})` },
              { id: 'unlocked', label: `已收藏 (${unlockedCards.length})` },
              { id: 'locked', label: `待解锁 (${DANCE_CARDS.length - unlockedCards.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                'min-h-11 rounded-full px-4 text-xs font-medium transition-colors cursor-pointer',
                filter === tab.id
                  ? 'bg-ink text-paper'
                  : 'bg-paper-subtle text-ink-muted hover:text-ink',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-ink-muted">
          完成对应课程或 AI 陪练达标即可点亮典藏舞谱
        </p>
      </div>

      {filteredCards.length === 0 ? (
        <Card variant="subtle" padding="lg" className="mt-4 text-center">
          <p className="font-serif text-base text-ink">
            {filter === 'unlocked' ? '尚未收录舞谱卡' : '所有舞谱卡均已收入囊中！'}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {filter === 'unlocked'
              ? '完成任意含示范动作的课时，或在 AI 陪练中取得 70 分以上即可解锁对应舞谱卡。'
              : '恭喜你集齐全部 24 张中国舞核心舞谱典藏。'}
          </p>
        </Card>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredCards.map((card) => {
            const isUnlocked = unlockedSet.has(card.id);
            const rarityMeta = CARD_RARITY_META[card.rarity];
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedCard(card)}
                className={cn(
                  'group relative flex flex-col items-center rounded-2xl border p-3.5 text-left transition-all duration-200 cursor-pointer',
                  isUnlocked
                    ? 'border-border bg-paper-elevated shadow-xs hover:-translate-y-0.5 hover:border-vermilion/40 hover:shadow-md'
                    : 'border-dashed border-border/90 bg-paper-subtle/45 opacity-80 hover:opacity-100',
                )}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <Badge variant={isUnlocked ? rarityMeta.badgeVariant : 'outline'} size="sm">
                    {rarityMeta.label}
                  </Badge>
                  {!isUnlocked && <Lock className="h-3.5 w-3.5 text-ink-faint" />}
                </div>

                <div
                  className={cn(
                    'my-2.5 flex items-center justify-center rounded-xl p-1.5 transition-transform group-hover:scale-[1.03]',
                    isUnlocked ? 'bg-paper-subtle/70' : 'bg-paper/60 opacity-45 grayscale',
                  )}
                >
                  <PoseFigure motionId={card.motionId} size={82} />
                </div>

                <div className="w-full">
                  <p className="truncate font-serif text-sm font-semibold text-ink">
                    {card.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-ink-muted">{card.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Card Detail Sheet */}
      <Sheet
        open={Boolean(selectedCard)}
        onClose={() => setSelectedCard(null)}
        title={selectedCard?.title}
        description={selectedCard?.subtitle}
        side="bottom"
      >
        {selectedCard && (
          <div className="space-y-4">
            <div className="flex flex-col items-center rounded-2xl border border-border bg-gradient-to-b from-paper-subtle/70 to-paper-elevated p-5 text-center">
              <div className="flex w-full items-center justify-between">
                <Badge variant="outline" size="sm">
                  {SYSTEM_LABELS[selectedCard.system]}
                </Badge>
                <Badge
                  variant={
                    selectedUnlocked ? CARD_RARITY_META[selectedCard.rarity].badgeVariant : 'outline'
                  }
                  size="sm"
                >
                  {selectedUnlocked
                    ? `${CARD_RARITY_META[selectedCard.rarity].label} · 已收录`
                    : '尚未解锁'}
                </Badge>
              </div>

              <div
                className={cn(
                  'my-4 rounded-2xl bg-paper-elevated p-3 shadow-xs',
                  !selectedUnlocked && 'opacity-55 grayscale',
                )}
              >
                <PoseFigure motionId={selectedCard.motionId} size={148} />
              </div>

              <p className="font-serif text-base leading-relaxed text-ink">
                「{selectedCard.poem}」
              </p>

              {selectedUnlocked && cardUnlockedAt[selectedCard.id] ? (
                <p className="mt-2 inline-flex items-center gap-1 text-xs text-jade">
                  <Sparkles className="h-3.5 w-3.5" />
                  收录于 {formatShortDate(cardUnlockedAt[selectedCard.id])}
                </p>
              ) : (
                <p className="mt-2 text-xs text-ink-muted">
                  解锁条件：{selectedCard.unlockHint}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Link
                to={`/motion/${selectedCard.motionId}`}
                onClick={() => setSelectedCard(null)}
                className="w-full"
              >
                <Button variant="outline" fullWidth leftIcon={<Eye className="h-4 w-4" />}>
                  3D 动作拆解
                </Button>
              </Link>
              <Link
                to={`/coach/session/${selectedCard.motionId}?mode=follow`}
                onClick={() => setSelectedCard(null)}
                className="w-full"
              >
                <Button variant="primary" fullWidth leftIcon={<Play className="h-4 w-4" />}>
                  去 AI 陪练
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
