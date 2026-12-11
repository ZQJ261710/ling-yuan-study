import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DIARY_ENTRIES, type DiaryTag } from '../data/lingyuanData';
import { CloseHairline } from './HairlineDecor';

interface DiaryDrawerProps {
  open: boolean;
  onClose: () => void;
}

const TAGS: DiaryTag[] = ['全部', '书房日常', '歪理集锦', '优等生笔记'];

export default function DiaryDrawer({ open, onClose }: DiaryDrawerProps) {
  const [selectedTag, setSelectedTag] = useState<DiaryTag>('全部');

  const entries =
    selectedTag === '全部'
      ? DIARY_ENTRIES
      : DIARY_ENTRIES.filter((entry) => entry.tag === selectedTag);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-40 flex justify-end bg-ink/20 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="书房碎碎念"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="paper-surface flex h-full w-full max-w-[500px] flex-col border-l border-ink/25 bg-paper-light shadow-[-12px_0_32px_-16px_rgba(78,56,36,0.2)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-ink/20 px-6 py-4">
              <div>
                <h2 className="font-serif text-base font-semibold tracking-[0.22em] text-ink">
                  书房碎碎念
                </h2>
                <p className="mt-0.5 text-[11px] tracking-[0.08em] text-ink-muted">
                  夹在课本与手账里的日常摘录
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 border border-ink/20 px-2.5 py-1 font-serif text-xs tracking-[0.14em] text-ink-soft transition-colors hover:border-ink/45 hover:text-ink"
              >
                合上
                <CloseHairline className="h-3 w-3" />
              </button>
            </div>

            {/* Pure-Text Tag Filter Bar */}
            <div
              role="tablist"
              aria-label="日记分类"
              className="flex items-center gap-3 border-b border-ink/15 bg-paper-warm/45 px-6 py-2.5 text-xs"
            >
              {TAGS.map((tag, idx) => {
                const active = selectedTag === tag;
                return (
                  <div key={tag} className="flex items-center gap-3">
                    {idx > 0 && (
                      <span className="text-ink/20 select-none" aria-hidden="true">
                        /
                      </span>
                    )}
                    <button
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedTag(tag)}
                      className={`relative pb-0.5 font-serif tracking-[0.08em] transition-colors focus:outline-none ${
                        active ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {tag}
                      {active && (
                        <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-nebula-deep" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Essay-Style Ruled Diary Stream (Zero Cards, Zero Meme Stickers) */}
            <div className="paper-scroll ruled-sheet flex-1 overflow-y-auto px-6 py-2">
              <div className="divide-y divide-dashed divide-ink/20">
                {entries.map((entry) => (
                  <article key={entry.id} className="py-6">
                    <div className="flex items-baseline justify-between gap-2 text-[11px] text-ink-muted">
                      <span>
                        {entry.date} · {entry.weather}
                      </span>
                      <span className="font-serif text-nebula-deep">{entry.tag}</span>
                    </div>

                    <h3 className="mt-1.5 font-serif text-base font-semibold leading-snug text-ink">
                      {entry.title}
                    </h3>

                    <p className="mt-2.5 text-[13px] leading-7 text-ink-soft">{entry.content}</p>

                    <p className="mt-3 text-right font-hand text-base text-ink-muted">
                      {entry.footNote}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
