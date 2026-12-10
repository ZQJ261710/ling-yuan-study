import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  Maximize2,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';
import {
  APPEARANCE_CHECKLIST,
  ARTIST_AVOID_NOTES,
  COLOR_PALETTE_GROUPS,
  SITE_META,
  SYSTEM_PROMPT_PREVIEW,
} from '../data/lingyuanData';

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
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.64;
}

export default function CommissionJournal() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [zoomImage, setZoomImage] = useState<{ src: string; title: string; desc: string } | null>(
    null,
  );

  const showToast = (msg: string, key: string) => {
    setToastMessage(msg);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1600);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2300);
  };

  const handleCopyHex = async (hex: string, name: string) => {
    await copyText(hex);
    showToast(`已吸取色值 ${hex}（${name}）`, hex);
  };

  const handleCopyAllColors = async () => {
    const summary = COLOR_PALETTE_GROUPS.map(
      (g) => `${g.part}（${g.description}）：${g.swatches.map((s) => s.hex).join(' / ')}`,
    ).join('\n');
    await copyText(summary);
    showToast('已复制零源全部 5 组角色色卡 Hex', 'all-colors');
  };

  const handleCopyPrompt = async () => {
    await copyText(SYSTEM_PROMPT_PREVIEW);
    showToast('已复制零源官方设定摘要 / Prompt', 'sys-prompt');
  };

  return (
    <section id="commission-journal" className="relative py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section Title */}
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-paper-edge bg-paper-light px-3 py-1 text-xs font-medium text-nebula-deep shadow-sm">
              <BookOpen className="h-3.5 w-3.5" />
              画师约稿手账 · Commission Reference
            </div>
            <h2 className="font-serif text-2xl font-bold text-cardigan sm:text-3xl">
              摊开的精装设定本
            </h2>
            <p className="text-sm text-cardigan-soft">
              专为画师约稿整理：包含官方三视图放大、5 组水彩一键吸色卡、完整服设清单与避雷便利贴。
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCopyAllColors()}
              className="inline-flex items-center gap-1.5 rounded-full border border-paper-edge bg-paper-light px-3.5 py-2 text-xs font-medium text-cardigan-soft shadow-sm transition-colors hover:border-nebula-bright/60 hover:text-nebula-deep"
            >
              {copiedKey === 'all-colors' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Palette className="h-3.5 w-3.5 text-nebula-deep" />
              )}
              一键复制全部色卡
            </button>
            <button
              type="button"
              onClick={() => void handleCopyPrompt()}
              className="inline-flex items-center gap-1.5 rounded-full border border-paper-edge bg-paper-warm px-3.5 py-2 text-xs font-medium text-cardigan-soft shadow-sm transition-colors hover:border-cardigan hover:text-cardigan"
            >
              {copiedKey === 'sys-prompt' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              复制设定摘要
            </button>
          </div>
        </div>

        {/* Open Hardcover Sketchbook Spread */}
        <div className="journal-spread relative overflow-hidden rounded-[2rem]">
          {/* Decorative Ribbon Bookmark hanging from top center */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 z-20 hidden h-10 w-6 -translate-x-1/2 rounded-b-md bg-cardigan shadow-md lg:block"
          >
            <div className="mx-auto mt-2 h-1.5 w-1.5 rounded-full bg-hair-pearl/90" />
          </div>

          {/* Center Book Spine Crease (Desktop) */}
          <div
            aria-hidden="true"
            className="journal-spine pointer-events-none absolute inset-y-0 left-1/2 z-10 hidden w-12 -translate-x-1/2 lg:block"
          />

          <div className="grid grid-cols-1 lg:grid-cols-2">
            {/* LEFT PAGE: Basic Profile + Reference Sheets + 5 Watercolor Color Swatches */}
            <div className="stationery-grid relative border-b border-paper-edge p-6 sm:p-8 lg:border-b-0 lg:border-r lg:pr-10">
              {/* Page Number & Header */}
              <div className="mb-5 flex items-center justify-between text-xs text-cardigan-muted">
                <span className="font-serif tracking-wider">PAGE 01 · 角色档案与色卡</span>
                <span className="rounded-full bg-paper-light/90 px-2.5 py-0.5 border border-paper-edge">
                  OC · Ling Yuan
                </span>
              </div>

              {/* Basic Profile Card */}
              <div className="mb-6 rounded-2xl border border-paper-edge bg-paper-light/95 p-5 shadow-note">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-paper-edge pb-3">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-cardigan">
                      零源 <span className="text-sm font-normal text-cardigan-muted">Ling Yuan</span>
                    </h3>
                    <p className="mt-0.5 text-xs text-nebula-deep">
                      小名：源源 / 零零 · 暖阳书房里的“小小优等生”女儿
                    </p>
                  </div>
                  <img
                    src={SITE_META.avatarMain}
                    alt="零源标准头像"
                    className="h-12 w-12 rounded-full border-2 border-paper-wood/70 object-cover"
                  />
                </div>
                <dl className="mt-3.5 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <div className="rounded-xl bg-paper-base/80 px-3 py-2 border border-paper-edge/70">
                    <dt className="text-cardigan-muted">外貌年龄与比例</dt>
                    <dd className="mt-0.5 font-medium text-cardigan">
                      7 岁左右 · 5～5.5 头身 · 柔和婴儿肥
                    </dd>
                  </div>
                  <div className="rounded-xl bg-paper-base/80 px-3 py-2 border border-paper-edge/70">
                    <dt className="text-cardigan-muted">画面质感基调</dt>
                    <dd className="mt-0.5 font-medium text-cardigan">
                      午后暖阳 · 手绘水彩 / 厚涂绘本风
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Official Turnaround Sheet + Fullbody Reference Preview */}
              <div className="mb-7 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-base font-bold text-cardigan">
                    设定参考图（点击可放大查看细节）
                  </h3>
                  <span className="text-[11px] text-cardigan-muted">含三视图与全身穿搭</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                  <button
                    type="button"
                    onClick={() =>
                      setZoomImage({
                        src: SITE_META.turnaroundSheet,
                        title: '零源官方设定三视图（正面 / 左侧 / 背面 + 米白色垂耳兔）',
                        desc: '约稿核心结构参考：请注意呆毛弧度、发尾蓝紫细挑染分布、开衫宽大袖长与垂耳兔比例。',
                      })
                    }
                    className="group relative overflow-hidden rounded-xl border-2 border-paper-light bg-white p-1.5 shadow-note transition-transform hover:-translate-y-0.5 sm:col-span-3"
                  >
                    <img
                      src={SITE_META.turnaroundSheet}
                      alt="零源官方设定三视图"
                      className="aspect-[3/2] w-full rounded-lg object-contain bg-white"
                    />
                    <span className="mt-1.5 flex items-center justify-between px-1 text-[11px] font-medium text-cardigan-soft">
                      <span>官方三视图 + 垂耳兔</span>
                      <Maximize2 className="h-3 w-3 text-nebula-deep transition-transform group-hover:scale-110" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setZoomImage({
                        src: SITE_META.fullbodyRef,
                        title: '零源全身穿搭参考立绘',
                        desc: '完整呈现 5～5.5 头身比例、娃娃领深藏青蝴蝶结、宽大针织开衫、深灰百褶短裙、白中筒袜与圆头皮鞋。',
                      })
                    }
                    className="group relative overflow-hidden rounded-xl border-2 border-paper-light bg-paper-warm p-1.5 shadow-note transition-transform hover:-translate-y-0.5 sm:col-span-2"
                  >
                    <img
                      src={SITE_META.fullbodyRef}
                      alt="零源全身穿搭参考立绘"
                      className="aspect-[3/2] sm:aspect-[2/3] sm:h-[138px] w-full rounded-lg object-cover object-top"
                    />
                    <span className="mt-1.5 flex items-center justify-between px-1 text-[11px] font-medium text-cardigan-soft">
                      <span>全身比例参考</span>
                      <Maximize2 className="h-3 w-3 text-nebula-deep transition-transform group-hover:scale-110" />
                    </span>
                  </button>
                </div>
              </div>

              {/* 5-Group One-Click Watercolor Swatch Picker */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Palette className="h-4 w-4 text-nebula-deep" />
                    <h3 className="font-serif text-base font-bold text-cardigan">
                      一键吸色卡（5 组核心色值）
                    </h3>
                  </div>
                  <span className="text-[11px] text-cardigan-muted">点击任意色块直接复制 Hex</span>
                </div>

                <div className="space-y-3">
                  {COLOR_PALETTE_GROUPS.map((group) => (
                    <div
                      key={group.id}
                      className="rounded-2xl border border-paper-edge bg-paper-light/95 p-3.5 shadow-sm"
                    >
                      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-1">
                        <div className="flex items-center gap-2">
                          <span className="font-serif text-sm font-bold text-cardigan">
                            {group.part}
                          </span>
                          <span className="text-xs text-cardigan-muted">{group.description}</span>
                        </div>
                        <span className="text-[11px] text-cardigan-muted">{group.visualRole}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        {group.swatches.map((swatch) => {
                          const light = isLightHex(swatch.hex);
                          const isCopied = copiedKey === swatch.hex;
                          return (
                            <button
                              key={swatch.hex}
                              type="button"
                              onClick={() => void handleCopyHex(swatch.hex, swatch.name)}
                              style={{ backgroundColor: swatch.hex }}
                              className={`watercolor-swatch group relative flex items-center justify-between gap-2 border px-3.5 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md focus:outline-none ${
                                light
                                  ? 'border-paper-wood/60 text-cardigan'
                                  : 'border-transparent text-paper-light'
                              }`}
                            >
                              <div>
                                <span className="block text-xs font-semibold leading-tight">
                                  {swatch.name}
                                </span>
                                <span
                                  className={`mt-0.5 block font-mono text-[11px] ${
                                    light ? 'text-cardigan-soft' : 'text-paper-base/85'
                                  }`}
                                >
                                  {swatch.hex}
                                </span>
                              </div>
                              <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform group-hover:scale-105 ${
                                  light ? 'bg-cardigan/10 text-cardigan' : 'bg-white/15 text-white'
                                }`}
                              >
                                {isCopied ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT PAGE: Full Visual Checklist + Artist Avoid-Mistakes Sticky Note */}
            <div className="relative bg-paper-light/95 p-6 sm:p-8 lg:pl-10">
              <div className="mb-5 flex items-center justify-between text-xs text-cardigan-muted">
                <span className="font-serif tracking-wider">PAGE 02 · 外观细节与避雷手账</span>
                <span className="inline-flex items-center gap-1 text-nebula-deep">
                  <Sparkles className="h-3 w-3" />
                  画师必读
                </span>
              </div>

              {/* Appearance Detail Checklist */}
              <div className="space-y-4">
                {APPEARANCE_CHECKLIST.map((section) => (
                  <div
                    key={section.id}
                    className="rounded-2xl border border-paper-edge bg-paper-base/60 p-4 sm:p-5"
                  >
                    <div className="mb-3 border-b border-dashed border-paper-edge pb-2">
                      <h3 className="font-serif text-base font-bold text-cardigan">
                        {section.title}
                      </h3>
                      <p className="text-xs text-cardigan-muted">{section.subtitle}</p>
                    </div>
                    <ul className="space-y-2.5">
                      {section.items.map((item) => (
                        <li key={item.label} className="flex items-start gap-2.5 text-sm">
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-nebula-bright/80" />
                          <p className="leading-relaxed text-cardigan-soft">
                            <strong className="font-semibold text-cardigan">{item.label}：</strong>
                            {item.detail}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Tilted Handwritten Artist Avoid-Mistakes Sticky Note */}
              <div className="relative mt-7">
                <div
                  aria-hidden="true"
                  className="washi-tape washi-blush pointer-events-none absolute -top-3 left-1/2 z-10 h-6 w-28 -translate-x-1/2 -rotate-2 rounded-sm"
                />
                <div className="relative -rotate-[0.9deg] rounded-2xl border-2 border-blush/80 bg-[#FFF4F2] p-5 shadow-note transition-transform duration-300 hover:rotate-0 sm:p-6">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blush/40 text-rose-700">
                      <AlertTriangle className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="font-hand text-2xl leading-none text-cardigan">
                        画师避雷便利贴
                      </h3>
                      <p className="mt-1 text-[11px] font-medium text-rose-700/85">
                        最高优先级视觉铁律 · 约稿请务必确认
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-2 text-sm leading-relaxed text-cardigan">
                    {ARTIST_AVOID_NOTES.map((rule, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-hand text-base text-rose-600">✕</span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-4 text-right font-hand text-lg text-cardigan-soft">
                    —— 保持暖阳书房的温柔与治愈就好啦！
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lightweight Color-Copied Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2"
            role="status"
            aria-live="polite"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-paper-wood/60 bg-cardigan px-4 py-2 text-xs font-medium text-paper-base shadow-book sm:text-sm">
              <Check className="h-4 w-4 text-blush" />
              {toastMessage}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reference Sheet Full-Resolution Zoom Modal */}
      <AnimatePresence>
        {zoomImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-cardigan/65 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={zoomImage.title}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[92vh] w-full max-w-4xl overflow-auto rounded-2xl border-2 border-paper-edge bg-paper-light p-4 shadow-book sm:p-6"
            >
              <button
                type="button"
                onClick={() => setZoomImage(null)}
                aria-label="关闭参考大图"
                className="absolute right-4 top-4 z-10 rounded-full border border-paper-edge bg-paper-light/95 p-2 text-cardigan-soft shadow-sm hover:text-cardigan"
              >
                <X className="h-4 w-4" />
              </button>

              <img
                src={zoomImage.src}
                alt={zoomImage.title}
                className="mx-auto max-h-[72vh] w-auto rounded-xl border border-paper-edge bg-white object-contain"
              />
              <div className="mt-4 space-y-1 text-center">
                <h3 className="font-serif text-base font-bold text-cardigan sm:text-lg">
                  {zoomImage.title}
                </h3>
                <p className="text-xs text-cardigan-muted sm:text-sm">{zoomImage.desc}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
