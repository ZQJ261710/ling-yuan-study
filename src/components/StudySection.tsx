import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  DESK_PROP_ACTIONS,
  SITE_META,
  type DadNote,
  type DeskItemKey,
  type StudyDialogue,
} from '../data/lingyuanData';
import EditorialSectionHeader from './EditorialSectionHeader';
import { AhogeMoodMark } from './HairlineDecor';

interface StudySectionProps {
  dialogue: StudyDialogue;
  lastNoteReceipt: DadNote | null;
  onFeedItem: (key: DeskItemKey) => void;
  onSubmitDadNote: (content: string) => void;
  onOpenSecretLetter: () => void;
  onJumpToReference: () => void;
}

const PROFILE_GLANCE = [
  { label: '姓名与小名', value: '零源 · Ling Yuan（源源 / 零零）' },
  { label: '年龄比例', value: SITE_META.ageAndScale },
  { label: '发色与瞳色', value: '顺滑银白长直发（极淡天蓝/薰衣草挑染）· 星云紫罗兰渐变眼' },
  { label: '常穿与伴物', value: '米白蕾丝娃娃领 · 深藏青开衫 · 左耳珍珠蝴蝶结发夹 · 米白垂耳兔' },
];

/**
 * 视图 A「日常陪伴」· 01 STUDY 日常互动与角色概览
 * 纯粹的角色陪伴与档案入口（严禁混入番茄钟、待办或做题模块）
 */
export default function StudySection({
  dialogue,
  lastNoteReceipt,
  onFeedItem,
  onSubmitDadNote,
  onOpenSecretLetter,
  onJumpToReference,
}: StudySectionProps) {
  const [noteInput, setNoteInput] = useState('');

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = noteInput.trim();
    if (!cleaned) return;
    onSubmitDadNote(cleaned);
    setNoteInput('');
  };

  return (
    <section
      id="section-study"
      className="relative mx-auto w-full max-w-[1380px] scroll-mt-20 px-6 py-24 sm:px-10 md:py-32 lg:px-14"
    >
      <EditorialSectionHeader
        index="01"
        spacedEn="STUDY"
        zhTitle="日常互动与档案"
        subtitle="书桌互动、角色基础设定与留存纸条"
      />

      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
        {/* 左栏：零边界日常对话 + 4 项轻松互动触发器 */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col justify-between lg:col-span-6 lg:border-r lg:border-hairline lg:pr-14"
        >
          <div>
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden border border-hairline-strong p-0.5">
                <img
                  src={SITE_META.avatar}
                  alt="零源头像"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-mincho text-lg tracking-[0.26em] text-ink">零源</h3>
                  <AhogeMoodMark mood={dialogue.mood} />
                </div>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.24em] text-ink-faint">
                  LING YUAN · SUNLIT STUDY
                </p>
              </div>
            </div>

            <div className="mt-8 min-h-[120px]">
              <AnimatePresence mode="wait">
                <motion.p
                  key={dialogue.line}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="font-mincho text-base leading-9 tracking-[0.06em] text-ink sm:text-[17px]"
                >
                  “{dialogue.line}”
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-10 border-t border-hairline pt-6">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-ink-faint">
              STUDY TABLE · 日常互动
            </p>

            <div className="grid grid-cols-2 border-y border-hairline sm:grid-cols-4">
              {DESK_PROP_ACTIONS.map((item, idx) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onFeedItem(item.key)}
                  className={`group relative py-3.5 text-center font-mincho text-xs tracking-[0.16em] text-ink-secondary transition-colors hover:bg-surface hover:text-ink ${
                    idx % 2 === 1 ? 'border-l border-hairline' : ''
                  } ${idx >= 2 ? 'border-t border-hairline sm:border-l sm:border-t-0' : ''}`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-4 bottom-0 h-px scale-x-0 bg-cobalt transition-transform duration-300 group-hover:scale-x-100"
                  />
                </button>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between text-[11px] text-ink-muted">
              <span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                DESK COMPANION
              </span>
              <button
                type="button"
                onClick={onOpenSecretLetter}
                className="border-b border-transparent pb-0.5 font-mincho tracking-[0.14em] text-ink-muted transition-colors hover:border-nebula hover:text-nebula"
              >
                翻看珍珠发夹下折起的纸条 →
              </button>
            </div>
          </div>
        </motion.div>

        {/* 右栏：角色基础档案概览 + 给书房留一张纸条 */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col justify-between gap-10 lg:col-span-6"
        >
          {/* 角色基础档案概览 */}
          <div>
            <div className="flex items-baseline justify-between gap-4 border-b border-hairline pb-3">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                角色基础档案
              </h3>
              <button
                type="button"
                onClick={onJumpToReference}
                className="whitespace-nowrap border-b border-transparent pb-0.5 font-mono text-[11px] tracking-[0.14em] text-cobalt transition-colors hover:border-cobalt"
              >
                三视图与色卡 →
              </button>
            </div>

            <dl className="divide-y divide-hairline border-b border-hairline">
              {PROFILE_GLANCE.map((row) => (
                <div key={row.label} className="grid grid-cols-12 gap-3 py-3.5 text-xs">
                  <dt className="col-span-4 font-mincho tracking-[0.12em] text-ink sm:col-span-3">
                    {row.label}
                  </dt>
                  <dd className="col-span-8 leading-6 text-ink-secondary sm:col-span-9">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* 给书房留一张纸条（同步至 04 NOTES） */}
          <div className="border-t border-hairline pt-8">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                给书房留一张纸条
              </h3>
              <span className="font-mono text-[10px] tracking-[0.16em] text-ink-faint">
                盖当日邮戳收入 04 NOTES
              </span>
            </div>

            <form onSubmit={handleNoteSubmit} className="mt-5 flex items-end gap-4">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                maxLength={120}
                placeholder="记一句今天的事，或者留张纸条在桌角……"
                aria-label="给零源留一张纸条"
                className="flex-1 border-b border-hairline-strong bg-transparent pb-2 text-sm text-ink placeholder:text-ink-faint focus:border-cobalt focus:outline-none"
              />
              <button
                type="submit"
                disabled={!noteInput.trim()}
                className="shrink-0 border border-hairline-strong px-5 py-2 font-mincho text-xs tracking-[0.22em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-canvas disabled:opacity-35"
              >
                投递
              </button>
            </form>

            {lastNoteReceipt && (
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-l border-nebula pl-3.5 text-xs text-ink-muted">
                <span>
                  已盖 <span className="font-mono text-ink">{lastNoteReceipt.dateStamp}</span>{' '}
                  邮戳收入 04 NOTES：“{lastNoteReceipt.content}”
                </span>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
