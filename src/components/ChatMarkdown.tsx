import { Fragment, type ReactNode } from 'react';

interface ChatMarkdownProps {
  content: string;
  className?: string;
}

type MarkdownBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] };

const INLINE_TOKEN_RE = /(`[^`\n]+`|\*\*[^*\n]+(?:\*(?!\*)[^*\n]+)*\*\*)/g;

/**
 * 纯 React 安全行内 Markdown 渲染（仅解析行内代码与加粗，零 dangerouslySetInnerHTML）。
 */
export function renderInlineMarkdown(text: string): ReactNode {
  if (!text) return null;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let keyIdx = 0;

  INLINE_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = INLINE_TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      nodes.push(
        <code
          key={`c-${keyIdx++}`}
          className="mx-0.5 border border-hairline bg-paper-inset px-1 py-0.5 font-mono text-[11.5px] text-ink"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      nodes.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-ink">
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      nodes.push(token);
    }
    lastIndex = INLINE_TOKEN_RE.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes.length === 1 ? nodes[0] : nodes;
}

function parseMarkdownBlocks(raw: string): MarkdownBlock[] {
  const normalized = raw
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];
  let paraBuffer: string[] = [];
  let ulBuffer: string[] = [];
  let olBuffer: string[] = [];

  const flushPara = () => {
    if (paraBuffer.length > 0) {
      blocks.push({ kind: 'paragraph', lines: paraBuffer });
      paraBuffer = [];
    }
  };
  const flushUl = () => {
    if (ulBuffer.length > 0) {
      blocks.push({ kind: 'ul', items: ulBuffer });
      ulBuffer = [];
    }
  };
  const flushOl = () => {
    if (olBuffer.length > 0) {
      blocks.push({ kind: 'ol', items: olBuffer });
      olBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushPara();
      flushUl();
      flushOl();
      continue;
    }

    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      flushPara();
      flushUl();
      flushOl();
      blocks.push({ kind: 'heading', text: headingMatch[1].trim() });
      continue;
    }

    const ulMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
    if (ulMatch) {
      flushPara();
      flushOl();
      ulBuffer.push(ulMatch[1].trim());
      continue;
    }

    const olMatch = trimmed.match(/^\d+[.、)]\s+(.+)$/);
    if (olMatch) {
      flushPara();
      flushUl();
      olBuffer.push(olMatch[1].trim());
      continue;
    }

    flushUl();
    flushOl();
    paraBuffer.push(trimmed);
  }

  flushPara();
  flushUl();
  flushOl();
  return blocks;
}

/**
 * 书房对谈手记风安全轻量 Markdown 块渲染组件。
 */
export default function ChatMarkdown({ content, className = '' }: ChatMarkdownProps) {
  const blocks = parseMarkdownBlocks(content);
  if (blocks.length === 0) return null;

  return (
    <div className={`space-y-2 text-[13px] leading-[1.65] text-ink-secondary ${className}`}>
      {blocks.map((block, idx) => {
        if (block.kind === 'heading') {
          return (
            <p key={idx} className="font-mincho text-xs font-semibold tracking-[0.06em] text-ink">
              {renderInlineMarkdown(block.text)}
            </p>
          );
        }
        if (block.kind === 'ul') {
          return (
            <ul key={idx} className="space-y-1 pl-0.5">
              {block.items.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-[0.62em] h-1 w-1 shrink-0 bg-cobalt"
                  />
                  <span className="min-w-0 flex-1 break-words">
                    {renderInlineMarkdown(item)}
                  </span>
                </li>
              ))}
            </ul>
          );
        }
        if (block.kind === 'ol') {
          return (
            <ol key={idx} className="list-inside list-decimal space-y-1">
              {block.items.map((item, i) => (
                <li key={i} className="break-words">
                  {renderInlineMarkdown(item)}
                </li>
              ))}
            </ol>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-line break-words">
            {block.lines.map((line, i) => (
              <Fragment key={i}>
                {i > 0 && '\n'}
                {renderInlineMarkdown(line)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
