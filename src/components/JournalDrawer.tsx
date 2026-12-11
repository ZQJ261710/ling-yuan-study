import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  APPEARANCE_CHECKLIST,
  ARTIST_AVOID_NOTES,
  COLOR_PALETTE_GROUPS,
  SITE_META,
  SYSTEM_PROMPT_PREVIEW,
  WHITELIST_ASSETS,
} from '../data/lingyuanData';
import { CheckHairline, CloseHairline, CopyHairline } from './HairlineDecor';

interface JournalDrawerProps {
  open: boolean;
  onClose: () => void;
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.64;
}

export default function JournalDrawer({ open, onClose }: JournalDrawerProps) {
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [zoomRef, setZoomRef] = useState<{ src: string; title: string; note: string } | null>(null);

  const notifyCopy = (msg: string, key: string) => {
    setToast(msg);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1500);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2100);
  };

  const handleCopyHex = async (hex: string, name: string) => {
    await copyText(hex);
    notifyCopy(`已复制 ${hex} · ${name}`, hex);
  };

  const handleCopyAllColors = async () => {
    const text = COLOR_PALETTE_GROUPS.map(
      (g) => `${g.part}（${g.description}）：${g.swatches.map((s) => s.hex).join(' / ')}`,
    ).join('\n');
    await copyText(text);
    notifyCopy('已复制全部 5 组色卡 Hex', 'all-colors');
  };

  const handleCopyPrompt = async () => {
    await copyText(SYSTEM_PROMPT_PREVIEW);
    notifyCopy('已复制零源设定摘要', 'prompt');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-40 flex items-center justify-center bg-ink/28 p-3 backdrop-blur-[1px] sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="画师约稿卡"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.26, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="paper-surface relative flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden border border-ink/30 bg-paper-light shadow-[0_24px_48px_-20px_rgba(78,56,36,0.28)]"
          >
            {/* Top Folio Bar */}
            <div className="flex shrink-0 items-center justify-between border-b border-ink/20 px-5 py-3.5 sm:px-8">
              <div className="flex items-baseline gap-3">
                <h2 className="font-serif text-base font-semibold tracking-[0.22em] text-ink">
                  画师约稿手账
                </h2>
                <span className="hidden text-[11px] tracking-[0.14em] text-ink-muted sm:inline">
                  COMMISSION REFERENCE · LING YUAN
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleCopyAllColors()}
                  className="hidden border-b border-ink/25 pb-0.5 text-xs text-ink-soft transition-colors hover:border-nebula-deep hover:text-nebula-deep sm:inline"
                >
                  复制全部色卡
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyPrompt()}
                  className="hidden border-b border-ink/25 pb-0.5 text-xs text-ink-soft transition-colors hover:border-nebula-deep hover:text-nebula-deep md:inline"
                >
                  复制设定摘要
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 border border-ink/20 px-2.5 py-1 font-serif text-xs tracking-[0.14em] text-ink-soft transition-colors hover:border-ink/45 hover:text-ink"
                >
                  合上
                  <CloseHairline className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Open Hardcover Spread */}
            <div className="paper-scroll relative flex-1 overflow-y-auto">
              <div
                aria-hidden="true"
                className="book-crease pointer-events-none absolute inset-y-0 left-1/2 z-10 hidden w-12 -translate-x-1/2 lg:block"
              />

              <div className="grid grid-cols-1 lg:grid-cols-2">
                {/* LEFT FOLIO: Basic Profile Table + Turnaround Sheet & Fullbody Ref */}
                <div className="border-b border-ink/15 p-5 sm:p-8 lg:border-b-0 lg:border-r lg:pr-10">
                  <div className="mb-5 flex items-center justify-between text-[11px] tracking-[0.16em] text-ink-muted">
                    <span>PAGE 01 · 档案与设定图</span>
                    <span>7 岁 · 5～5.5 头身</span>
                  </div>

                  {/* Editorial 1px Hairline Profile Table */}
                  <dl className="divide-y divide-ink/15 border-y border-ink/25 text-xs">
                    <div className="grid grid-cols-4 gap-3 py-2.5">
                      <dt className="font-serif text-ink-muted">角色名</dt>
                      <dd className="col-span-3 font-medium text-ink">
                        {SITE_META.name}（小名：{SITE_META.nicknames}）
                      </dd>
                    </div>
                    <div className="grid grid-cols-4 gap-3 py-2.5">
                      <dt className="font-serif text-ink-muted">角色定位</dt>
                      <dd className="col-span-3 text-ink-soft">{SITE_META.role}</dd>
                    </div>
                    <div className="grid grid-cols-4 gap-3 py-2.5">
                      <dt className="font-serif text-ink-muted">体型比例</dt>
                      <dd className="col-span-3 text-ink-soft">{SITE_META.ageAndScale}</dd>
                    </div>
                    <div className="grid grid-cols-4 gap-3 py-2.5">
                      <dt className="font-serif text-ink-muted">画面质感</dt>
                      <dd className="col-span-3 text-ink-soft">{SITE_META.styleNote}</dd>
                    </div>
                  </dl>

                  {/* Official Reference Sheets (strictly inside drawer, zoomable without cropping) */}
                  <div className="mt-6 space-y-4">
                    <div className="flex items-baseline justify-between">
                      <h3 className="font-serif text-sm font-semibold tracking-[0.14em] text-ink">
                        官方设定参考图
                      </h3>
                      <span className="text-[11px] text-ink-muted">点击图片全屏放大细节</span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setZoomRef({
                          src: WHITELIST_ASSETS.turnaroundSheet,
                          title: '零源官方三视图（正面 / 左侧 / 背面 + 米白色垂耳兔）',
                          note: '高清晰度设定原档：可核对弧形呆毛、蓝紫挑染分布、深藏青开衫版型与垂耳兔尺寸。',
                        })
                      }
                      className="group block w-full border border-ink/20 bg-white p-2 text-left transition-colors hover:border-nebula-deep/60"
                    >
                      <img
                        src={WHITELIST_ASSETS.turnaroundSheet}
                        alt="零源官方设定三视图"
                        className="aspect-[3/2] w-full object-contain"
                      />
                      <div className="mt-2 flex items-center justify-between border-t border-ink/10 pt-1.5 text-[11px] text-ink-muted">
                        <span>官方三视图 + 米白垂耳兔</span>
                        <span className="group-hover:text-nebula-deep">放大查看 →</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setZoomRef({
                          src: WHITELIST_ASSETS.fullbodyRef,
                          title: '零源全身立绘参考',
                          note: '用于确认 5～5.5 头身比例、娃娃领蝴蝶结、宽大开衫袖长、深灰百褶短裙与白中筒袜皮鞋。',
                        })
                      }
                      className="group flex w-full items-center gap-4 border border-ink/20 bg-paper-warm/50 p-2.5 text-left transition-colors hover:border-nebula-deep/60"
                    >
                      <img
                        src={WHITELIST_ASSETS.fullbodyRef}
                        alt="零源全身穿搭参考立绘"
                        className="h-28 w-20 shrink-0 border border-ink/15 bg-paper-light object-contain"
                      />
                      <div className="space-y-1">
                        <p className="font-serif text-xs font-semibold tracking-[0.1em] text-ink">
                          全身穿搭与比例参考
                        </p>
                        <p className="text-[11px] leading-5 text-ink-muted">
                          完整呈现全身头身比、百褶短裙长度、白中筒袜与圆头小皮鞋细节。
                        </p>
                        <span className="inline-block text-[11px] text-nebula-deep">
                          点击放大原图 →
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* RIGHT FOLIO: 5 Watercolor Color Swatch Strips + Appearance Checklist + Avoid Sticky Note */}
                <div className="p-5 sm:p-8 lg:pl-10">
                  <div className="mb-5 flex items-center justify-between text-[11px] tracking-[0.16em] text-ink-muted">
                    <span>PAGE 02 · 色卡与避雷清单</span>
                    <span>点击色块直接复制 Hex</span>
                  </div>

                  {/* 5 Flat Matte Paper-Dye Color Swatch Strips */}
                  <div className="space-y-3">
                    {COLOR_PALETTE_GROUPS.map((group) => (
                      <div key={group.id} className="border-b border-dashed border-ink/15 pb-3">
                        <div className="mb-1.5 flex items-baseline justify-between gap-2">
                          <span className="font-serif text-xs font-semibold tracking-[0.1em] text-ink">
                            {group.part}
                            <span className="ml-2 font-sans font-normal text-ink-muted">
                              {group.description}
                            </span>
                          </span>
                          <span className="hidden text-[11px] text-ink-faint sm:inline">
                            {group.visualRole}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {group.swatches.map((swatch) => {
                            const light = isLightHex(swatch.hex);
                            const copied = copiedKey === swatch.hex;
                            return (
                              <button
                                key={swatch.hex}
                                type="button"
                                onClick={() => void handleCopyHex(swatch.hex, swatch.name)}
                                style={{ backgroundColor: swatch.hex }}
                                className={`flex items-center justify-between border px-3 py-2 text-left transition-transform hover:-translate-y-px focus:outline-none ${
                                  light
                                    ? 'border-ink/25 text-ink'
                                    : 'border-ink/15 text-paper-light'
                                }`}
                              >
                                <span className="text-xs font-medium">
                                  {swatch.name}
                                  <span
                                    className={`ml-2 font-mono text-[11px] ${
                                      light ? 'text-ink-muted' : 'text-paper-base/80'
                                    }`}
                                  >
                                    {swatch.hex}
                                  </span>
                                </span>
                                {copied ? (
                                  <CheckHairline className="h-3.5 w-3.5 shrink-0" />
                                ) : (
                                  <CopyHairline className="h-3.5 w-3.5 shrink-0 opacity-75" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Concise Structured Appearance Checklist */}
                  <div className="mt-5 space-y-4">
                    {APPEARANCE_CHECKLIST.map((sec) => (
                      <div key={sec.id}>
                        <h3 className="font-serif text-xs font-semibold tracking-[0.14em] text-ink">
                          {sec.title}
                        </h3>
                        <ul className="mt-1.5 space-y-1.5 text-xs leading-6 text-ink-soft">
                          {sec.items.map((item) => (
                            <li key={item.label}>
                              <span className="font-medium text-ink">{item.label}：</span>
                              {item.detail}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {/* Restrained Slightly Tilted Artist Avoid-Mistakes Sticky Slip */}
                  <div className="mt-6 -rotate-[0.6deg] border border-blush/90 bg-blush-wash p-4 transition-transform duration-300 hover:rotate-0">
                    <div className="mb-2 flex items-baseline justify-between border-b border-dashed border-blush/70 pb-1.5">
                      <h3 className="font-hand text-xl text-ink">画师避雷便利贴</h3>
                      <span className="text-[11px] text-rose-800/80">约稿必读</span>
                    </div>
                    <ul className="space-y-1 text-xs leading-6 text-ink">
                      {ARTIST_AVOID_NOTES.map((note, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-rose-700">×</span>
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Minimal Bottom Hairline Toast */}
            <AnimatePresence>
              {toast && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="pointer-events-none absolute bottom-4 left-1/2 z-30 -translate-x-1/2"
                  role="status"
                  aria-live="polite"
                >
                  <div className="border border-ink/35 bg-ink px-4 py-1.5 font-serif text-xs tracking-[0.12em] text-paper-base">
                    {toast}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Fullscreen Pure Image Lightbox for Reference Sheets */}
          <AnimatePresence>
            {zoomRef && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomRef(null);
                }}
                className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink/80 p-4 backdrop-blur-xs sm:p-8"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="relative max-h-[92dvh] max-w-5xl border border-paper-line bg-paper-light p-3 sm:p-5"
                >
                  <button
                    type="button"
                    onClick={() => setZoomRef(null)}
                    className="absolute right-3 top-3 inline-flex items-center gap-1 border border-ink/25 bg-paper-light px-2.5 py-1 font-serif text-xs text-ink hover:border-ink"
                  >
                    返回
                    <CloseHairline className="h-3 w-3" />
                  </button>
                  <img
                    src={zoomRef.src}
                    alt={zoomRef.title}
                    className="mx-auto max-h-[75dvh] w-auto bg-white object-contain"
                  />
                  <div className="mt-3 border-t border-ink/15 pt-2.5 text-center">
                    <p className="font-serif text-sm font-semibold text-ink">{zoomRef.title}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{zoomRef.note}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
