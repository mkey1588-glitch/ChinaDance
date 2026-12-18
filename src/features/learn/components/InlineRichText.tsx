import { Fragment, type ReactElement, type ReactNode } from 'react';

const INLINE_TOKEN_RE = /(\*\*(?:(?!\*\*).)+?\*\*|`[^`\n]+`)/g;

/**
 * Lightweight inline rich-text renderer for short block copy (`common-errors`,
 * `steps.detail`) that may contain `**bold**` or `` `code` `` spans.
 */
export function InlineRichText({ text }: { text: string }): ReactElement {
  if (!text.includes('**') && !text.includes('`')) {
    return <>{text}</>;
  }

  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  INLINE_TOKEN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = INLINE_TOKEN_RE.exec(text)) !== null) {
    if (m.index > lastIndex) {
      parts.push(<Fragment key={key++}>{text.slice(lastIndex, m.index)}</Fragment>);
    }
    const token = m[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key++} className="font-semibold text-ink">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key++}
          className="rounded bg-paper-subtle px-1 py-0.5 font-mono text-[0.88em] text-vermilion"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = m.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(<Fragment key={key++}>{text.slice(lastIndex)}</Fragment>);
  }

  return <>{parts}</>;
}
