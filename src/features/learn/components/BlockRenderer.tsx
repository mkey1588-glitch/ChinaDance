import type { ReactElement } from 'react';
import type { Block } from '@/core/types';
import { TextBlock } from '../blocks/TextBlock';
import { KeypointsBlock } from '../blocks/KeypointsBlock';
import { CalloutBlock } from '../blocks/CalloutBlock';
import { ImageBlock } from '../blocks/ImageBlock';
import { FigureBlock } from '../blocks/FigureBlock';
import { Model3DBlock } from '../blocks/Model3DBlock';
import { VideoBlock } from '../blocks/VideoBlock';
import { StepsBlock } from '../blocks/StepsBlock';
import { CommonErrorsBlock } from '../blocks/CommonErrorsBlock';
import { MusicBlock } from '../blocks/MusicBlock';
import { QuizBlock } from '../blocks/QuizBlock';
import { InteractiveBlock } from '../blocks/InteractiveBlock';
import { CompareBlock } from '../blocks/CompareBlock';

export interface BlockRendererProps {
  block: Block;
  blockId: string;
  lessonId: string;
  activeMotionId?: string;
  activeMobileInlineBlockId: string | null;
  onActivateMotion: (
    motionId: string,
    view?: 'front' | 'side' | 'back' | 'top',
    t?: number,
  ) => void;
  onToggleMobileInline: (
    blockId: string,
    motionId: string,
    view?: 'front' | 'side' | 'back' | 'top',
  ) => void;
}

export function BlockRenderer({
  block,
  blockId,
  lessonId,
  activeMotionId,
  activeMobileInlineBlockId,
  onActivateMotion,
  onToggleMobileInline,
}: BlockRendererProps): ReactElement {
  switch (block.type) {
    case 'text':
      return <TextBlock block={block} />;
    case 'keypoints':
      return <KeypointsBlock block={block} />;
    case 'tip':
    case 'warning':
      return <CalloutBlock block={block} />;
    case 'image':
      return <ImageBlock block={block} />;
    case 'figure':
      return (
        <FigureBlock
          block={block}
          isActiveMotion={activeMotionId === block.motionId}
          onActivateMotion={(id, t) => onActivateMotion(id, undefined, t)}
        />
      );
    case 'model3d':
      return (
        <Model3DBlock
          block={block}
          blockId={blockId}
          isActiveMotion={activeMotionId === block.motionId}
          isInlineOpenOnMobile={activeMobileInlineBlockId === blockId}
          onSelectDesktopMotion={onActivateMotion}
          onToggleMobileInline={onToggleMobileInline}
        />
      );
    case 'video':
      return (
        <VideoBlock
          block={block}
          blockId={blockId}
          isActiveMotion={Boolean(
            block.fallbackMotionId && activeMotionId === block.fallbackMotionId,
          )}
          isInlineOpenOnMobile={activeMobileInlineBlockId === blockId}
          onSelectDesktopMotion={(id) => onActivateMotion(id)}
          onToggleMobileInline={(bId, mId) => onToggleMobileInline(bId, mId)}
        />
      );
    case 'steps':
      return (
        <StepsBlock
          block={block}
          activeMotionId={activeMotionId}
          onActivateMotion={(id, t) => onActivateMotion(id, undefined, t)}
        />
      );
    case 'common-errors':
      return <CommonErrorsBlock block={block} />;
    case 'music':
      return <MusicBlock block={block} />;
    case 'quiz':
      return <QuizBlock block={block} lessonId={lessonId} />;
    case 'interactive':
      return <InteractiveBlock block={block} />;
    case 'compare':
      return <CompareBlock block={block} />;
    default: {
      const _exhaustive: never = block;
      return <div className="hidden">{String(_exhaustive)}</div>;
    }
  }
}
