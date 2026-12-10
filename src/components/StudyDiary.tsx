import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CloudSun, PenLine, Tag } from 'lucide-react';
import { DIARY_ENTRIES, type DiaryTag } from '../data/lingyuanData';

const DIARY_TAGS: DiaryTag[] = ['全部', '书房日常', '歪理集锦', '优等生笔记'];

const TAG_BADGE_STYLE: Record<Exclude<DiaryTag, '全部'>, string> = {
  书房日常: 'bg-paper-warm text-cardigan border-paper-wood/60',
  歪理集锦: 'bg-blush-soft text-rose-700 border-blush/80',
  优等生笔记: 'bg-nebula-soft text-nebula-deep border-highlight-lavender',
};

const CARD_TAPES = ['washi-cream', 'washi-blush', 'washi-lavender', 'washi-sky'];

export default function StudyDiary() {
  const [selectedTag, setSelectedTag] = useState<DiaryTag>('全部');

  const entries =
    selectedTag === '全部'
      ? DIARY_ENTRIES
      : DIARY_ENTRIES.filter((entry) => entry.tag === selectedTag);

  return (
    <section id="study-diary" className="relative py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header & Tag Filters */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-paper-edge bg-paper-light px-3 py-1 text-xs font-medium text-nebula-deep shadow-sm">
              <PenLine className="h-3.5 w-3.5" />
              书房碎碎念 · Study Diary
            </div>
            <h2 className="font-serif text-2xl font-bold text-cardigan sm:text-3xl">
              夹在课本里的手账便签
            </h2>
            <p className="text-sm text-cardigan-soft">
              记下午后的阳光、一本正经的“小大人歪理”，以及帮爸爸拆解难题后的小小成就感。
            </p>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="书房日记标签筛选">
            {DIARY_TAGS.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedTag(tag)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? 'bg-cardigan text-paper-base shadow-sm'
                      : 'border border-paper-edge bg-paper-light text-cardigan-soft hover:border-nebula-bright/60 hover:text-nebula-deep'
                  }`}
                >
                  <Tag className="h-3 w-3" />
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Diary Memo Grid */}
        <motion.div layout className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {entries.map((entry, idx) => (
              <motion.article
                key={entry.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25 }}
                className="notebook-lines study-card relative flex flex-col justify-between rounded-2xl p-5 pt-6 transition-transform duration-300 hover:-translate-y-1"
              >
                {/* Decorative Top Tape */}
                <span
                  aria-hidden="true"
                  className={`washi-tape ${CARD_TAPES[idx % CARD_TAPES.length]} pointer-events-none absolute -top-2.5 left-7 h-5 w-20 -rotate-2 rounded-sm`}
                />

                <div>
                  {/* Date & Tag Row */}
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${TAG_BADGE_STYLE[entry.tag]}`}
                    >
                      {entry.tag}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-cardigan-muted">
                      <CloudSun className="h-3.5 w-3.5 text-amber-500/80" />
                      {entry.weather}
                    </span>
                  </div>

                  <p className="text-xs text-cardigan-muted">{entry.date}</p>
                  <h3 className="mt-1 font-serif text-lg font-bold leading-snug text-cardigan">
                    {entry.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-cardigan-soft">{entry.content}</p>
                </div>

                {/* Footnote + Chibi Sticker */}
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-dashed border-paper-edge pt-3.5">
                  <p className="font-hand text-base leading-snug text-nebula-deep">
                    {entry.footNote}
                  </p>
                  {entry.sticker && (
                    <img
                      src={entry.sticker}
                      alt={entry.title}
                      loading="lazy"
                      className="h-12 w-12 shrink-0 rounded-xl border border-paper-edge bg-white object-cover shadow-sm"
                    />
                  )}
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
