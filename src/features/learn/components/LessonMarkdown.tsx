import { useMemo, type ReactElement } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/components/ui';
import { preprocessCjkBold, remarkStripCjkBoldSentinel } from '../utils/remarkCjkStrong';

export interface LessonMarkdownProps {
  content: string;
  className?: string;
  compact?: boolean;
}

export function LessonMarkdown({
  content,
  className,
  compact = false,
}: LessonMarkdownProps): ReactElement {
  const prepared = useMemo(() => preprocessCjkBold(content), [content]);

  return (
    <div
      className={cn(
        'wy-markdown text-ink leading-relaxed break-words',
        compact ? 'text-sm space-y-2' : 'text-[15px] sm:text-base space-y-3.5',
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkStripCjkBoldSentinel]}
        components={{
          h1: ({ children }) => (
            <h2 className="mt-5 mb-2.5 font-serif text-xl font-semibold tracking-wide text-ink first:mt-0">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h3 className="mt-5 mb-2 flex items-center gap-2 font-serif text-lg font-semibold text-ink first:mt-0">
              <span aria-hidden="true" className="h-4 w-1 rounded-full bg-vermilion/80" />
              <span>{children}</span>
            </h3>
          ),
          h3: ({ children }) => (
            <h4 className="mt-4 mb-1.5 font-serif text-base font-semibold text-ink first:mt-0">
              {children}
            </h4>
          ),
          p: ({ children }) => <p className="text-ink/90 leading-[1.8]">{children}</p>,
          strong: ({ children }) => (
            <strong className="font-semibold text-ink">{children}</strong>
          ),
          em: ({ children }) => <em className="italic text-indigo">{children}</em>,
          ul: ({ children }) => (
            <ul className="my-2.5 space-y-1.5 pl-5 list-disc marker:text-vermilion/70">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2.5 space-y-1.5 pl-5 list-decimal marker:font-medium marker:text-vermilion/80">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="text-ink/90 leading-[1.75]">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-3 rounded-r-xl border-l-3 border-vermilion/70 bg-paper-subtle/70 px-4 py-2.5 text-sm text-ink-muted">
              {children}
            </blockquote>
          ),
          code: ({ children, className: codeClassName }) => {
            const isBlock = Boolean(codeClassName);
            if (isBlock) {
              return (
                <code className="block overflow-x-auto rounded-xl border border-border bg-paper-subtle p-3.5 font-mono text-xs text-ink">
                  {children}
                </code>
              );
            }
            return (
              <code className="rounded-md bg-paper-subtle px-1.5 py-0.5 font-mono text-[0.88em] text-vermilion">
                {children}
              </code>
            );
          },
          pre: ({ children }) => <pre className="my-3 overflow-x-auto">{children}</pre>,
          hr: () => <hr className="my-5 border-border" />,
          a: ({ href, children }) => (
            <a
              href={href}
              target={href?.startsWith('http') ? '_blank' : undefined}
              rel={href?.startsWith('http') ? 'noreferrer noopener' : undefined}
              className="font-medium text-vermilion underline decoration-vermilion/35 underline-offset-4 transition-colors hover:decoration-vermilion"
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="my-3.5 w-full overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[360px] border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-paper-subtle/90 font-medium text-ink">{children}</thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-border bg-paper-elevated">{children}</tbody>
          ),
          tr: ({ children }) => <tr className="transition-colors hover:bg-paper-subtle/40">{children}</tr>,
          th: ({ children }) => (
            <th className="px-3.5 py-2.5 font-serif text-xs font-semibold tracking-wider text-ink">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3.5 py-2.5 text-ink/90 align-top">{children}</td>
          ),
        }}
      >
        {prepared}
      </ReactMarkdown>
    </div>
  );
}
