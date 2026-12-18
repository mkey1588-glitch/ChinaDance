import { useEffect, useRef, useState, type ReactElement } from 'react';
import { Music2, Square, Volume2 } from 'lucide-react';
import type { Block } from '@/core/types';
import { Badge, Button, Card, cn } from '@/components/ui';
import {
  getBeatsPerBar,
  isCompoundMeter,
  startBeatPreview,
  type BeatPreviewController,
} from '../utils/beatAudio';

type MusicBlockData = Extract<Block, { type: 'music' }>;

export function MusicBlock({ block }: { block: MusicBlockData }): ReactElement {
  const [playing, setPlaying] = useState(false);
  const [activeBeat, setActiveBeat] = useState<number>(0);
  const controllerRef = useRef<BeatPreviewController | null>(null);
  const beatsPerBar = getBeatsPerBar(block.meter);

  useEffect(() => {
    return () => {
      controllerRef.current?.stop();
      controllerRef.current = null;
    };
  }, []);

  const togglePlay = () => {
    if (playing) {
      controllerRef.current?.stop();
      controllerRef.current = null;
      setPlaying(false);
      setActiveBeat(0);
    } else {
      controllerRef.current?.stop();
      setPlaying(true);
      controllerRef.current = startBeatPreview(block.meter, block.bpm, (beat) => {
        setActiveBeat(beat);
      });
    }
  };

  return (
    <Card variant="elevated" padding="md" className="border-indigo/25 bg-gradient-to-br from-indigo-soft/45 via-paper-elevated to-paper-elevated">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-soft text-indigo">
            <Music2 className="h-4.5 w-4.5" />
          </span>
          <div>
            <div className="font-serif text-base font-semibold text-ink">舞乐与节拍提示</div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge variant="indigo" size="md">
                {block.meter} 拍
              </Badge>
              <Badge variant="gold" size="md">
                {block.bpm} BPM{isCompoundMeter(block.meter) ? '（附点四分）' : ''}
              </Badge>
            </div>
          </div>
        </div>

        <Button
          variant={playing ? 'subtle' : 'outline'}
          size="sm"
          leftIcon={playing ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          onClick={togglePlay}
          className="min-h-11 px-3.5"
        >
          {playing ? '停止节拍' : '节拍试听'}
        </Button>
      </div>

      {/* Beat pulse visualizer */}
      <div className="mt-4 flex items-center gap-2.5" aria-label="节拍强弱指示">
        {Array.from({ length: beatsPerBar }, (_, idx) => {
          const beatNum = idx + 1;
          const isStrong = beatNum === 1;
          const isLit = playing && activeBeat === beatNum;
          return (
            <div
              key={beatNum}
              className={cn(
                'flex flex-1 flex-col items-center justify-center rounded-xl border py-2 transition-all duration-100',
                isLit
                  ? isStrong
                    ? 'scale-[1.03] border-vermilion bg-vermilion text-white shadow-sm'
                    : 'scale-[1.02] border-indigo bg-indigo text-white shadow-xs'
                  : 'border-border bg-paper/75 text-ink-muted',
              )}
            >
              <span className="font-serif text-sm font-semibold">{beatNum}</span>
              <span className={cn('text-[10px]', isLit ? 'text-white/90' : 'text-ink-faint')}>
                {isStrong
                  ? '强'
                  : (block.meter === '4/4' || block.meter === '12/8') && beatNum === 3
                    ? '次强'
                    : '弱'}
              </span>
            </div>
          );
        })}
      </div>

      <p className="mt-3.5 text-sm leading-relaxed text-ink-muted">{block.description}</p>
    </Card>
  );
}
