/**
 * CJK-safe bold (`**...**`) support for CommonMark / react-markdown.
 *
 * Per CommonMark §6.2, `**` adjacent to a CJK word char on the outside and
 * Unicode punctuation (`“”「」『』（）《》【】！` etc.) on the inside fails
 * left/right-flanking checks — either leaving literal `**` or inverting bold
 * across two quoted phrases on the same line (e.g. `创立了**“A”**并体现**“B”**`).
 *
 * Strategy (zero visual spaces, zero DOM artifacts):
 * 1. `preprocessCjkBold(md)` wraps the inner edges of punctuation-bounded
 *    `**...**` spans (outside fenced/inline code) with Unicode PUA sentinel
 *    `\uE000` (General Category `Co`: neither whitespace nor punctuation), so
 *    CommonMark unambiguously classifies every opening/closing `**`.
 * 2. `remarkStripCjkBoldSentinel` removes `\uE000` from parsed mdast `text`
 *    nodes so the rendered DOM and copied text stay completely clean.
 */

export const CJK_BOLD_SENTINEL = '\uE000';

interface MdastNode {
  type: string;
  value?: string;
  children?: MdastNode[];
}

const FENCED_CODE_RE = /(^[ \t]*(?:```|~~~)[^\n]*\n[\s\S]*?^[ \t]*(?:```|~~~)[ \t]*$)/gm;
const INLINE_CODE_OR_BOLD_RE = /(`+)(?:(?!\1)[\s\S])+?\1|\*\*((?:`[^`\n]+`|(?!\*\*|\n).)+?)\*\*/g;
const EDGE_PUNCT_RE = /^[\p{P}\p{S}]|[\p{P}\p{S}]$/u;

function preprocessNonFencedSegment(segment: string): string {
  if (!segment.includes('**')) return segment;

  return segment.replace(
    INLINE_CODE_OR_BOLD_RE,
    (full, codeTicks: string | undefined, boldInner: string | undefined) => {
      // Preserve inline code spans untouched
      if (codeTicks !== undefined || boldInner === undefined) {
        return full;
      }
      if (boldInner.trim().length === 0) {
        return full;
      }
      // Only wrap when inner edges touch punctuation/symbols where CommonMark flanking can fail
      if (!EDGE_PUNCT_RE.test(boldInner)) {
        return full;
      }
      return `**${CJK_BOLD_SENTINEL}${boldInner}${CJK_BOLD_SENTINEL}**`;
    },
  );
}

export function preprocessCjkBold(md: string): string {
  if (!md.includes('**')) return md;

  const parts = md.split(FENCED_CODE_RE);
  return parts
    .map((part, idx) => (idx % 2 === 1 ? part : preprocessNonFencedSegment(part)))
    .join('');
}

function stripSentinelInNode(node: MdastNode): void {
  if (node.type === 'text' && typeof node.value === 'string' && node.value.includes(CJK_BOLD_SENTINEL)) {
    node.value = node.value.split(CJK_BOLD_SENTINEL).join('');
    return;
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      stripSentinelInNode(child);
    }
  }
}

export function remarkStripCjkBoldSentinel() {
  return (tree: MdastNode) => {
    stripSentinelInNode(tree);
  };
}
