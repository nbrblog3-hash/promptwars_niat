import type { KeyboardEvent, ReactNode } from 'react';

export interface TextMark {
  id: string;
  start: number;
  end: number;
  className: string;
  title: string;
  ariaLabel: string;
  onClick?: () => void;
}

interface AnnotatedTextProps {
  text: string;
  marks: TextMark[];
  className?: string;
  empty?: ReactNode;
}

export function AnnotatedText({ text, marks, className, empty }: AnnotatedTextProps) {
  if (!text) return <span className={className}>{empty ?? ''}</span>;

  const sorted = [...marks]
    .filter((mark) => mark.start >= 0 && mark.end <= text.length && mark.end > mark.start)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const nodes: ReactNode[] = [];
  let cursor = 0;

  for (const mark of sorted) {
    if (mark.start < cursor) continue;
    if (mark.start > cursor) {
      nodes.push(<span key={`plain-${cursor}`}>{text.slice(cursor, mark.start)}</span>);
    }
    const interactive = Boolean(mark.onClick);
    nodes.push(
      <span
        key={`mark-${mark.id}-${mark.start}`}
        className={mark.className}
        title={mark.title}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? mark.ariaLabel : undefined}
        onClick={mark.onClick}
        onKeyDown={
          interactive
            ? (event: KeyboardEvent<HTMLSpanElement>) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  mark.onClick?.();
                }
              }
            : undefined
        }
      >
        {text.slice(mark.start, mark.end)}
      </span>,
    );
    cursor = mark.end;
  }

  if (cursor < text.length) {
    nodes.push(<span key={`plain-${cursor}`}>{text.slice(cursor)}</span>);
  }

  return <span className={className}>{nodes}</span>;
}
