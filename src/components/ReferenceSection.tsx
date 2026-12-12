import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  APPEARANCE_CHECKLIST,
  ARTIST_AVOID_NOTES,
  COLOR_PALETTE_GROUPS,
  FULL_SYSTEM_PROMPT,
  SITE_META,
} from '../data/lingyuanData';
import EditorialSectionHeader from './EditorialSectionHeader';
import { CheckHairline, CloseHairline, CopyHairline } from './HairlineDecor';

/**
 * 04 REFERENCE · 画师约稿设定卡
 * 左栏：高清三视图（点击全屏放大）+ 外观细节要点
 * 右栏：5 组一键复制 Hex 色卡 + 画师避雷便签 + 一键复制完整 System Prompt
 */
export default function ReferenceSection() {
  const [zoomOpen, setZoomOpen] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showPromptText, setShowPromptText] = useState(false);

  useEffect(() => {
    if (!zoomOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [zoomOpen]);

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
      id="section-reference"
      className="relative mx-auto w-full max-w-[1380px] scroll-mt-20 px-6 py-24 sm:px-10 md:py-32 lg:px-14"
    >
      <EditorialSectionHeader
        index="04"
        spacedEn="R E F E R E N C E"
        zhTitle="画师约稿卡"
        metaTag="TURNAROUND SHEET · SWATCHES · SYSTEM PROMPT"
      />

      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
        {/* 左栏：高清三视图 + 外观细节清单 */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-6"
        >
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
            className="group relative block w-full overflow-hidden border border-hairline bg-[#FAF8F0] p-3 transition-colors hover:border-hairline-strong"
          >
            <img
              src={SITE_META.turnaroundSheet}
              alt="零源高清角色设定三视图（正面、侧面、背面）"
              className="w-full object-contain"
            />
            <span className="pointer-events-none absolute bottom-3 right-3 border border-[#101828]/25 bg-[#FAF8F0]/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#101828]">
              zoom →
            </span>
          </button>

          <p className="mt-3 font-mono text-[10px] tracking-[0.16em] text-ink-muted">
            {SITE_META.ageAndScale}
          </p>

          {/* 外观细节清单 */}
          <div className="mt-10 space-y-8">
            {APPEARANCE_CHECKLIST.map((group) => (
              <div key={group.id}>
                <h3 className="border-b border-hairline pb-2 font-mincho text-xs font-medium tracking-[0.22em] text-ink">
                  {group.title}
                </h3>
                <dl className="divide-y divide-hairline">
                  {group.items.map((item) => (
                    <div key={item.label} className="grid grid-cols-12 gap-3 py-3 text-xs">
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
        </motion.div>

        {/* 右栏：5 组一键复制 Hex 色卡 + 画师避雷便签 + System Prompt */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.08 }}
          className="flex flex-col gap-12 lg:col-span-6"
        >
          {/* 5 组色卡 */}
          <div>
            <div className="flex items-baseline justify-between border-b border-hairline pb-3">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                核心色卡 · 点击复制 HEX
              </h3>
              <span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                05 PALETTE GROUPS
              </span>
            </div>

            <div className="divide-y divide-hairline border-b border-hairline">
              {COLOR_PALETTE_GROUPS.map((group, idx) => (
                <div
                  key={group.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-[10px] text-cobalt">
                        0{idx + 1}
                      </span>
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

          {/* 画师避雷便签 */}
          <div>
            <div className="flex items-baseline justify-between border-b border-hairline pb-3">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                画师避雷便签
              </h3>
              <span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                DO NOT INCLUDE
              </span>
            </div>

            <ol className="divide-y divide-hairline border-b border-hairline">
              {ARTIST_AVOID_NOTES.map((note, idx) => (
                <li key={note} className="flex items-baseline gap-3.5 py-3 text-xs leading-6">
                  <span className="font-mono text-[10px] text-blush">
                    !0{idx + 1}
                  </span>
                  <span className="text-ink-secondary">{note}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* 完整 System Prompt 一键复制 */}
          <div className="border-t border-hairline pt-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                  完整角色设定 Prompt
                </h3>
                <p className="mt-1 font-mono text-[10px] tracking-[0.14em] text-ink-muted">
                  节选完整版 `零源完整角色档案.md`（含双模式交互与防幻觉铁律）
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
                      <span>已复制完整 Prompt</span>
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
              <pre className="mt-5 max-h-[340px] overflow-auto border border-hairline bg-surface/60 p-4 font-mono text-[11px] leading-6 text-ink-secondary whitespace-pre-wrap">
                {FULL_SYSTEM_PROMPT}
              </pre>
            )}
          </div>
        </motion.div>
      </div>

      {/* 高清三视图全屏放大 Lightbox（Portal 独立挂载至 body 顶层） */}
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
