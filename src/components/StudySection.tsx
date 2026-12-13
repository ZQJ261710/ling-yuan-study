import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  APPEARANCE_CHECKLIST,
  ARTIST_AVOID_NOTES,
  COLOR_PALETTE_GROUPS,
  DESK_PROP_ACTIONS,
  FULL_SYSTEM_PROMPT,
  SITE_META,
  type DadNote,
  type DeskItemKey,
  type StudyDialogue,
} from '../data/lingyuanData';
import EditorialSectionHeader from './EditorialSectionHeader';
import { AhogeMoodMark, CheckHairline, CloseHairline, CopyHairline } from './HairlineDecor';
import ScrollReveal from './ScrollReveal';

interface StudySectionProps {
  dialogue: StudyDialogue;
  lastNoteReceipt: DadNote | null;
  onFeedItem: (key: DeskItemKey) => void;
  onSubmitDadNote: (content: string) => void;
  onOpenSecretLetter: () => void;
}

/**
 * 视图 A「日常陪伴」· 01 STUDY 角色档案与轻松日常互动
 * 上段：书桌日常互动（热可可 · 草莓蛋糕 · 轻拍垂耳兔 · 摸摸呆毛）与留纸条
 * 下段：高清三视图全屏放大、外观细节清单、5 组一键复制色卡、画师避雷与完整 System Prompt
 */
export default function StudySection({
  dialogue,
  lastNoteReceipt,
  onFeedItem,
  onSubmitDadNote,
  onOpenSecretLetter,
}: StudySectionProps) {
  const [noteInput, setNoteInput] = useState('');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showPromptText, setShowPromptText] = useState(false);

  useEffect(() => {
    if (!zoomOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.__lingyuanLenis?.stop();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.__lingyuanLenis?.start();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [zoomOpen]);

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = noteInput.trim();
    if (!cleaned) return;
    onSubmitDadNote(cleaned);
    setNoteInput('');
  };

  const copyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(FULL_SYSTEM_PROMPT);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      id="section-study"
      className="relative mx-auto w-full max-w-[1380px] px-6 py-24 sm:px-10 md:py-28 lg:px-14"
    >
      <EditorialSectionHeader
        index="01"
        spacedEn="STUDY"
        zhTitle="角色档案与日常互动"
        subtitle="书桌互动、三视图设定与色卡原稿"
      />

      {/* 上段：轻松日常互动 + 给书房留一张纸条 */}
      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
        <ScrollReveal className="flex flex-col justify-between lg:col-span-6 lg:border-r lg:border-hairline lg:pr-14">
          <div>
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden border border-hairline-strong p-0.5">
                <img
                  src={SITE_META.avatar}
                  alt="零源头像"
                  loading="lazy"
                  decoding="async"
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

            <div className="mt-7 min-h-[100px]">
              <AnimatePresence mode="wait">
                <motion.p
                  key={dialogue.line}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.28 }}
                  className="text-pretty font-mincho text-base leading-9 tracking-[0.06em] text-ink sm:text-[17px]"
                >
                  “{dialogue.line}”
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-8 border-t border-hairline pt-5">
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

            <div className="mt-4 flex items-center justify-between text-[11px] text-ink-muted">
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
        </ScrollReveal>

        {/* 右上：给书房留一张纸条 + 角色外观要点 */}
        <ScrollReveal delayMs={80} className="flex flex-col justify-between gap-10 lg:col-span-6">
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                给书房留一张纸条
              </h3>
              <span className="font-mono text-[10px] tracking-[0.16em] text-ink-faint">
                盖当日邮戳收入 03 NOTES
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
              <div className="mt-4 border-l border-nebula pl-3.5 text-xs text-ink-muted">
                已盖 <span className="font-mono text-ink">{lastNoteReceipt.dateStamp}</span>{' '}
                邮戳收入 03 NOTES：“{lastNoteReceipt.content}”
              </div>
            )}
          </div>

          <div className="space-y-6 border-t border-hairline pt-7">
            {APPEARANCE_CHECKLIST.map((group) => (
              <div key={group.id}>
                <h4 className="border-b border-hairline pb-2 font-mincho text-xs font-medium tracking-[0.22em] text-ink">
                  {group.title}
                </h4>
                <dl className="divide-y divide-hairline">
                  {group.items.map((item) => (
                    <div key={item.label} className="grid grid-cols-12 gap-3 py-2.5 text-xs">
                      <dt className="col-span-4 font-mincho tracking-[0.12em] text-ink sm:col-span-3">
                        {item.label}
                      </dt>
                      <dd className="col-span-8 leading-6 text-ink-secondary sm:col-span-9">
                        {item.detail}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </div>

      {/* 下段：高清三视图 + 5 组色卡 + 画师避雷 + 完整 System Prompt */}
      <div className="mt-16 grid grid-cols-1 gap-14 border-t border-hairline pt-14 lg:grid-cols-12 lg:gap-16">
        {/* 左：高清三视图（遮罩掀开 + 博物馆纸卡质感） */}
        <ScrollReveal variant="curtain" className="lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <span className="whitespace-nowrap font-mincho text-xs tracking-[0.18em] text-ink">
              零源高清三视图 · TURNAROUND
            </span>
            <div className="flex shrink-0 items-center gap-4 whitespace-nowrap font-mono text-[10px] tracking-[0.14em]">
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="whitespace-nowrap border-b border-ink pb-0.5 text-ink transition-colors hover:border-cobalt hover:text-cobalt"
              >
                全屏放大 →
              </button>
              <a
                href={SITE_META.turnaroundSheet}
                download="lingyuan-turnaround-sheet.webp"
                className="whitespace-nowrap text-ink-muted transition-colors hover:text-ink"
              >
                保存参考图
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label="点击全屏放大零源三视图"
            className="museum-mat-card group relative block w-full overflow-hidden p-3.5 transition-all hover:border-hairline-strong"
          >
            <div className="bg-[#FFFDF8] p-1.5">
              <img
                src={SITE_META.turnaroundSheet}
                alt="零源高清角色设定三视图（正面、侧面、背面）"
                loading="lazy"
                decoding="async"
                className="w-full object-contain"
              />
            </div>
            <span className="pointer-events-none absolute bottom-5 right-5 border border-[#121826]/25 bg-[#FFFDF8]/95 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[#121826]">
              zoom →
            </span>
          </button>

          <p className="mt-3 font-mono text-[10px] tracking-[0.16em] text-ink-muted">
            {SITE_META.ageAndScale}
          </p>

          {/* 画师避雷便签 */}
          <div className="mt-8">
            <div className="flex items-baseline justify-between border-b border-hairline pb-2.5">
              <h4 className="font-mincho text-xs font-medium tracking-[0.22em] text-ink">
                画师约稿注意事项
              </h4>
              <span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                DO NOT INCLUDE
              </span>
            </div>

            <ol className="divide-y divide-hairline border-b border-hairline">
              {ARTIST_AVOID_NOTES.map((note, idx) => (
                <li key={note} className="flex items-baseline gap-3.5 py-2.5 text-xs leading-6">
                  <span className="font-mono text-[10px] text-blush">!0{idx + 1}</span>
                  <span className="text-ink-secondary">{note}</span>
                </li>
              ))}
            </ol>
          </div>
        </ScrollReveal>

        {/* 右：5 组色卡 + System Prompt */}
        <ScrollReveal delayMs={80} className="flex flex-col justify-between gap-10 lg:col-span-6">
          <div>
            <div className="flex items-baseline justify-between border-b border-hairline pb-3">
              <h4 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                核心色卡 · 点击复制 HEX
              </h4>
              <span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                05 PALETTE GROUPS
              </span>
            </div>

            <div className="divide-y divide-hairline border-b border-hairline">
              {COLOR_PALETTE_GROUPS.map((group, idx) => (
                <div
                  key={group.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-[10px] text-cobalt">0{idx + 1}</span>
                      <span className="font-mincho text-xs font-medium tracking-[0.16em] text-ink">
                        {group.part}
                      </span>
                      <span className="text-[11px] text-ink-muted">· {group.description}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-ink-muted">{group.visualRole}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    {group.swatches.map((swatch) => {
                      const isCopied = copiedHex === swatch.hex;
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => void copyHex(swatch.hex)}
                          className="group flex items-center gap-2 border border-hairline px-2 py-1.5 transition-colors hover:border-ink"
                          title={`复制 ${swatch.name} ${swatch.hex}`}
                        >
                          <span
                            className="block h-4 w-4 border border-hairline-strong"
                            style={{ backgroundColor: swatch.hex }}
                          />
                          <span className="font-mono text-[10px] tracking-[0.08em] text-ink-secondary group-hover:text-ink">
                            {isCopied ? '已复制' : swatch.hex}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-hairline pt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h4 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                  完整角色设定原稿
                </h4>
                <p className="mt-1 font-mono text-[10px] tracking-[0.14em] text-ink-muted">
                  `零源完整角色档案.md` System Prompt
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowPromptText((v) => !v)}
                  className="border-b border-hairline-strong pb-0.5 text-xs tracking-[0.14em] text-ink-muted transition-colors hover:border-ink hover:text-ink"
                >
                  {showPromptText ? '收起正文' : '展开阅览'}
                </button>
                <button
                  type="button"
                  onClick={() => void copyPrompt()}
                  className="inline-flex items-center gap-2 border border-hairline-strong px-4 py-2 font-mincho text-xs tracking-[0.18em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-canvas"
                >
                  {copiedPrompt ? (
                    <>
                      <CheckHairline className="h-3.5 w-3.5" />
                      <span>已复制原稿</span>
                    </>
                  ) : (
                    <>
                      <CopyHairline className="h-3.5 w-3.5" />
                      <span>一键复制 System Prompt</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {showPromptText && (
              <pre className="mt-5 max-h-[300px] overflow-auto border border-hairline bg-paper-inset p-4 font-mono text-[11px] leading-6 text-ink-secondary whitespace-pre-wrap">
                {FULL_SYSTEM_PROMPT}
              </pre>
            )}
          </div>
        </ScrollReveal>
      </div>

      {/* 高清三视图全屏放大 Portal Lightbox */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {zoomOpen && (
              <motion.div
                key="turnaround-zoom"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setZoomOpen(false)}
                style={{ backgroundColor: 'rgba(7, 11, 20, 0.94)' }}
                className="fixed inset-0 z-[90] flex flex-col justify-between p-5 text-[#F2F4FA] backdrop-blur-[3px] sm:p-8"
                role="dialog"
                aria-modal="true"
                aria-label="零源三视图全屏参考"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mx-auto flex w-full max-w-[1440px] items-center justify-between border-b border-white/15 pb-3"
                >
                  <span className="font-mincho text-sm tracking-[0.18em]">
                    零源高清三视图 · TURNAROUND SHEET
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomOpen(false)}
                    className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-xs uppercase tracking-[0.32em] text-white/85 hover:text-white"
                  >
                    CLOSE
                    <CloseHairline className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex min-h-0 flex-1 items-center justify-center py-6"
                >
                  <img
                    src={SITE_META.turnaroundSheet}
                    alt="零源高清三视图"
                    loading="lazy"
                    decoding="async"
                    className="max-h-[82dvh] max-w-[92vw] bg-[#FAF8F0] object-contain p-2"
                  />
                </div>

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mx-auto flex w-full max-w-[1440px] items-center justify-between border-t border-white/15 pt-3 font-mono text-[11px] text-white/70"
                >
                  <span>ESC 关闭</span>
                  <a
                    href={SITE_META.turnaroundSheet}
                    download="lingyuan-turnaround-sheet.webp"
                    className="whitespace-nowrap border-b border-white/60 pb-0.5 text-white hover:border-[#8CB2F5] hover:text-[#8CB2F5]"
                  >
                    下载高清参考图 →
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
