import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  DIARY_ENTRIES,
  type DadNote,
  type DiaryFilterTag,
} from '../data/lingyuanData';
import EditorialSectionHeader from './EditorialSectionHeader';
import { CrosshairMark } from './HairlineDecor';

interface NotesSectionProps {
  dadNotes: DadNote[];
  onScrollTop: () => void;
}

const FILTER_TAGS: DiaryFilterTag[] = ['全部', '书房日常', '歪理集锦', '优等生笔记', '爸爸的纸条'];

interface UnifiedChronicleItem {
  id: string;
  date: string;
  meta: string;
  tag: Exclude<DiaryFilterTag, '全部'>;
  title: string;
  content: string;
  footNote: string;
  isDadNote?: boolean;
}

/**
 * 05 NOTES · 书房碎碎念
 * 杂志编年体极细横线列表，支持 5 类筛选，自动合并 01 STUDY 投递的带邮戳爸爸纸条
 */
export default function NotesSection({ dadNotes, onScrollTop }: NotesSectionProps) {
  const [filter, setFilter] = useState<DiaryFilterTag>('全部');

  const allEntries = useMemo<UnifiedChronicleItem[]>(() => {
    const stampedNotes: UnifiedChronicleItem[] = dadNotes.map((note) => ({
      id: note.id,
      date: note.dateStamp,
      meta: '书房邮戳归档',
      tag: '爸爸的纸条',
      title: '爸爸留在书桌上的纸条',
      content: note.content,
      footNote: `源源回信：${note.lingyuanReply}`,
      isDadNote: true,
    }));

    const studyDiaries: UnifiedChronicleItem[] = DIARY_ENTRIES.map((entry) => ({
      id: entry.id,
      date: entry.date,
      meta: entry.weather,
      tag: entry.tag,
      title: entry.title,
      content: entry.content,
      footNote: entry.footNote,
    }));

    return [...stampedNotes, ...studyDiaries];
  }, [dadNotes]);

  const filtered = useMemo(
    () => (filter === '全部' ? allEntries : allEntries.filter((e) => e.tag === filter)),
    [allEntries, filter]
  );

  const countFor = (tag: DiaryFilterTag) =>
    tag === '全部' ? allEntries.length : allEntries.filter((e) => e.tag === tag).length;

  return (
    <section
      id="section-notes"
      className="relative mx-auto w-full max-w-[1380px] scroll-mt-20 px-6 pb-20 pt-24 sm:px-10 md:pt-32 lg:px-14"
    >
      <EditorialSectionHeader
        index="05"
        spacedEn="N O T E S"
        zhTitle="书房碎碎念"
        metaTag="MAGAZINE CHRONICLE · ARCHIVED LETTERS"
      />

      {/* 极细横线筛选条 */}
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-hairline pb-3.5 text-xs tracking-[0.16em]">
        {FILTER_TAGS.map((tag) => {
          const active = filter === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => setFilter(tag)}
              className={`border-b pb-0.5 transition-colors ${
                active
                  ? 'border-ink text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              <span className="font-mincho">{tag}</span>
              <span className="ml-1.5 font-mono text-[10px] text-ink-faint">
                {String(countFor(tag)).padStart(2, '0')}
              </span>
            </button>
          );
        })}
      </div>

      {/* 杂志编年体极细横线列表 */}
      {filtered.length === 0 ? (
        <div className="border-b border-hairline py-14 text-center font-mincho text-xs tracking-[0.18em] text-ink-muted">
          书房里还没有「爸爸的纸条」，可以回到 01 STUDY 给源源写一句今天的心情。
        </div>
      ) : (
        <div className="divide-y divide-hairline border-b border-hairline">
          {filtered.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.48, delay: Math.min(idx * 0.04, 0.2) }}
              className="grid grid-cols-1 gap-4 py-8 md:grid-cols-12 md:gap-8"
            >
              {/* 左栏：日期、天气/邮戳与分类标签 */}
              <div className="flex flex-wrap items-baseline justify-between gap-2 md:col-span-4 md:flex-col md:justify-start md:gap-1.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[11px] tracking-[0.18em] text-ink">
                    {item.date}
                  </span>
                  <span
                    className={`font-mono text-[10px] tracking-[0.16em] ${
                      item.isDadNote ? 'text-nebula' : 'text-cobalt'
                    }`}
                  >
                    / {item.tag}
                  </span>
                </div>
                <span className="font-mono text-[10px] tracking-[0.16em] text-ink-faint">
                  {item.meta}
                </span>
              </div>

              {/* 右栏：标题、正文与尾注 */}
              <div className="md:col-span-8">
                <h3 className="font-mincho text-base font-medium tracking-[0.14em] text-ink">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-8 text-ink-secondary">{item.content}</p>
                <p className="mt-3.5 border-l border-hairline-strong pl-3 font-mincho text-xs leading-6 text-ink-muted">
                  {item.footNote}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      {/* 极简策展版尾 Colophon */}
      <footer className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6 font-mono text-[10px] uppercase tracking-[0.26em] text-ink-faint">
        <div className="flex items-center gap-2.5">
          <CrosshairMark className="h-2.5 w-2.5" />
          <span>LING YUAN · SUNLIT STUDY CURATORIAL ARCHIVE · 2026</span>
        </div>

        <button
          type="button"
          onClick={onScrollTop}
          className="border-b border-transparent pb-0.5 text-ink-muted transition-colors hover:border-ink hover:text-ink"
        >
          Back to Top ↑
        </button>
      </footer>
    </section>
  );
}
