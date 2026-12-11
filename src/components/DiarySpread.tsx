import { useState } from 'react';
import {
  DIARY_ENTRIES,
  type DadNote,
  type DiaryEntry,
  type DiaryFilterTag,
} from '../data/lingyuanData';

interface DiarySpreadProps {
  dadNotes: DadNote[];
  onDeleteDadNote: (id: string) => void;
}

const FILTER_TAGS: DiaryFilterTag[] = ['全部', '书房日常', '歪理集锦', '优等生笔记', '爸爸的纸条'];

type CombinedItem =
  | { kind: 'diary'; data: DiaryEntry }
  | { kind: 'dad'; data: DadNote };

export default function DiarySpread({ dadNotes, onDeleteDadNote }: DiarySpreadProps) {
  const [filter, setFilter] = useState<DiaryFilterTag>('全部');

  const combined: CombinedItem[] = [];
  if (filter === '全部' || filter === '爸爸的纸条') {
    for (const note of dadNotes) combined.push({ kind: 'dad', data: note });
  }
  if (filter !== '爸爸的纸条') {
    for (const entry of DIARY_ENTRIES) {
      if (filter === '全部' || entry.tag === filter) {
        combined.push({ kind: 'diary', data: entry });
      }
    }
  }

  const splitIndex = Math.ceil(combined.length / 2);
  const leftItems = combined.slice(0, splitIndex);
  const rightItems = combined.slice(splitIndex);

  const renderItem = (item: CombinedItem) => {
    if (item.kind === 'dad') {
      const note = item.data;
      return (
        <article
          key={note.id}
          className="border-b border-dashed border-ink/20 py-4 last:border-b-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="border border-ink/35 px-1.5 py-0.5 font-serif text-[10px] tracking-[0.12em] text-ink">
              邮戳 · {note.dateStamp}
            </span>
            <div className="flex items-center gap-2.5 text-[11px]">
              <span className="font-serif text-nebula-deep">爸爸的纸条</span>
              <button
                type="button"
                onClick={() => onDeleteDadNote(note.id)}
                className="text-ink-faint transition-colors hover:text-rose-700"
              >
                移出
              </button>
            </div>
          </div>

          <p className="mt-2 font-hand text-lg leading-relaxed text-ink">“{note.content}”</p>
          <p className="mt-1.5 border-l border-nebula-deep/50 pl-2.5 text-xs leading-6 text-ink-soft">
            <span className="font-serif text-nebula-deep">源源回信：</span>
            {note.lingyuanReply}
          </p>
        </article>
      );
    }

    const entry = item.data;
    return (
      <article
        key={entry.id}
        className="border-b border-dashed border-ink/20 py-4 last:border-b-0"
      >
        <div className="flex items-baseline justify-between gap-2 text-[11px] text-ink-muted">
          <span>
            {entry.date} · {entry.weather}
          </span>
          <span className="font-serif text-nebula-deep">{entry.tag}</span>
        </div>
        <h3 className="mt-1 font-serif text-[15px] font-semibold leading-snug text-ink">
          {entry.title}
        </h3>
        <p className="mt-2 text-xs leading-6 text-ink-soft lg:text-[13px] lg:leading-7">
          {entry.content}
        </p>
        <p className="mt-2 text-right font-hand text-base text-ink-muted">{entry.footNote}</p>
      </article>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Shared Top Minimal Filter Bar across the open diary spread */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-ink/20 bg-paper-sheet/50 px-5 py-2.5 md:px-8">
        <div role="tablist" aria-label="碎碎念筛选" className="flex flex-wrap items-center gap-3 text-xs">
          {FILTER_TAGS.map((tag, idx) => {
            const active = filter === tag;
            const countSuffix = tag === '爸爸的纸条' && dadNotes.length > 0 ? ` (${dadNotes.length})` : '';
            return (
              <div key={tag} className="flex items-center gap-3">
                {idx > 0 && (
                  <span className="select-none text-ink/20" aria-hidden="true">
                    /
                  </span>
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tag)}
                  className={`relative pb-0.5 font-serif tracking-[0.08em] transition-colors focus:outline-none ${
                    active ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {tag}
                  {countSuffix}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-nebula-deep" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <span className="text-[11px] text-ink-faint">共收录 {combined.length} 篇手账摘录</span>
      </div>

      {/* Left & Right Open Diary Pages */}
      {combined.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-8 text-center">
          <div className="space-y-1.5">
            <p className="font-serif text-sm text-ink">还没有投递过「爸爸的纸条」呢。</p>
            <p className="text-xs text-ink-muted">
              回到「暖阳书房」右下角写一句今天的心情投递，就会盖上日期邮戳出现在这里。
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col md:min-h-0 md:flex-row">
          <section
            aria-label="碎碎念左页"
            className="paper-scroll ruled-sheet px-5 py-2 md:h-full md:min-h-0 md:w-1/2 md:flex-none md:overflow-y-auto md:px-7 md:pb-8 md:pr-9 lg:px-9 lg:pr-11"
          >
            {leftItems.map(renderItem)}
          </section>

          <section
            aria-label="碎碎念右页"
            className="paper-scroll ruled-sheet border-t border-ink/15 px-5 pb-8 pt-2 md:h-full md:min-h-0 md:w-1/2 md:flex-none md:overflow-y-auto md:border-t-0 md:px-7 md:pl-9 lg:px-9 lg:pl-11"
          >
            {rightItems.length > 0 ? (
              rightItems.map(renderItem)
            ) : (
              <div className="flex h-full items-center justify-center py-8 text-center">
                <p className="font-hand text-lg text-ink-faint">
                  “这一页先空着，留给下次和爸爸一起写下的新日常。”
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
