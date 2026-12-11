import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  APPEARANCE_CHECKLIST,
  ARTIST_AVOID_NOTES,
  COLOR_PALETTE_GROUPS,
  FULL_SYSTEM_PROMPT,
  SITE_META,
} from '../data/lingyuanData';
import { CheckHairline, CloseHairline, CopyHairline } from './HairlineDecor';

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

export default function CommissionSpread() {
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  const notify = (msg: string, key: string) => {
    setToast(msg);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1600);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2200);
  };

  const handleCopyHex = async (hex: string, name: string) => {
    await copyText(hex);
    notify(`已复制 ${hex}（${name}）`, hex);
  };

  const handleCopyAllColors = async () => {
    const summary = COLOR_PALETTE_GROUPS.map(
      (g) => `${g.part}（${g.description}）：${g.swatches.map((s) => s.hex).join(' / ')}`,
    ).join('\n');
    await copyText(summary);
    notify('已复制全部 5 组色卡 Hex', 'all-colors');
  };

  const handleCopySystemPrompt = async () => {
    await copyText(FULL_SYSTEM_PROMPT);
    notify('已复制完整 System Prompt（含防幻觉机制）', 'system-prompt');
  };

  return (
    <div className="relative flex flex-1 flex-col md:min-h-0 md:flex-row">
      {/* LEFT PAGE: High-Res Turnaround Sheet (Zoomable) + Proportions & Appearance Details */}
      <section
        aria-label="角色三视图与外观设定"
        className="paper-scroll flex flex-col justify-between p-4 md:h-full md:min-h-0 md:w-1/2 md:flex-none md:overflow-y-auto md:p-6 md:pr-8 lg:p-7 lg:pr-10"
      >
        <div>
          <div className="flex items-baseline justify-between border-b border-ink/20 pb-2">
            <h2 className="font-serif text-base font-semibold tracking-[0.18em] text-ink">
              画师约稿参考 · 三视图
            </h2>
            <span className="text-[11px] text-ink-muted">点击三视图可全屏放大</span>
          </div>

          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="group mt-3 block w-full border border-ink/20 bg-white p-2 text-left transition-colors hover:border-nebula-deep/65"
          >
            <img
              src={SITE_META.turnaroundSheet}
              alt="零源官方设定三视图"
              className="aspect-[3/2] w-full object-contain"
            />
            <div className="mt-1.5 flex items-center justify-between border-t border-ink/10 pt-1 text-[11px] text-ink-muted">
              <span>正面 / 左侧 / 背面 + 米白垂耳兔标准档</span>
              <span className="group-hover:text-nebula-deep">放大细节 →</span>
            </div>
          </button>

          {/* Compact Basic Proportions Table */}
          <dl className="mt-3 divide-y divide-ink/15 border-y border-ink/20 text-xs">
            <div className="grid grid-cols-4 gap-2 py-1.5">
              <dt className="font-serif text-ink-muted">基础档案</dt>
              <dd className="col-span-3 text-ink">
                {SITE_META.name}（{SITE_META.nicknames}）
              </dd>
            </div>
            <div className="grid grid-cols-4 gap-2 py-1.5">
              <dt className="font-serif text-ink-muted">外貌比例</dt>
              <dd className="col-span-3 text-ink-soft">{SITE_META.ageAndScale}</dd>
            </div>
          </dl>

          {/* Appearance Details Checklist */}
          <div className="mt-3 space-y-2.5">
            {APPEARANCE_CHECKLIST.map((group) => (
              <div key={group.id}>
                <h3 className="font-serif text-xs font-semibold tracking-[0.12em] text-ink">
                  {group.title}
                </h3>
                <ul className="mt-1 space-y-1 text-[11px] leading-[1.6] text-ink-soft">
                  {group.items.map((item) => (
                    <li key={item.label}>
                      <span className="font-medium text-ink">{item.label}：</span>
                      {item.detail}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RIGHT PAGE: 5 Watercolor Color Swatches + Avoid Sticky Note + Copy Full System Prompt */}
      <section
        aria-label="一键吸色卡与避雷便签"
        className="paper-scroll flex flex-col justify-between border-t border-ink/15 p-4 pb-6 md:h-full md:min-h-0 md:w-1/2 md:flex-none md:overflow-y-auto md:border-t-0 md:p-6 md:pl-8 lg:p-7 lg:pl-10"
      >
        <div className="space-y-3">
          <div className="flex items-baseline justify-between border-b border-ink/20 pb-2">
            <h2 className="font-serif text-base font-semibold tracking-[0.18em] text-ink">
              一键吸色卡
            </h2>
            <button
              type="button"
              onClick={() => void handleCopyAllColors()}
              className="border-b border-ink/25 pb-0.5 text-[11px] text-ink-soft transition-colors hover:border-nebula-deep hover:text-nebula-deep"
            >
              复制全部色卡 Hex
            </button>
          </div>

          {/* 5 Swatch Groups */}
          <div className="space-y-2">
            {COLOR_PALETTE_GROUPS.map((group) => (
              <div key={group.id} className="border-b border-dashed border-ink/15 pb-2">
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <span className="font-serif text-xs font-semibold text-ink">
                    {group.part}
                    <span className="ml-1.5 font-sans text-[11px] font-normal text-ink-muted">
                      {group.description}
                    </span>
                  </span>
                  <span className="hidden text-[10px] text-ink-faint lg:inline">
                    {group.visualRole}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {group.swatches.map((sw) => {
                    const light = isLightHex(sw.hex);
                    const copied = copiedKey === sw.hex;
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => void handleCopyHex(sw.hex, sw.name)}
                        style={{ backgroundColor: sw.hex }}
                        className={`flex items-center justify-between border px-2.5 py-1.5 text-left transition-transform hover:-translate-y-px focus:outline-none ${
                          light ? 'border-ink/25 text-ink' : 'border-ink/15 text-paper-light'
                        }`}
                      >
                        <span className="text-[11px] font-medium">
                          {sw.name}
                          <span
                            className={`ml-1.5 font-mono text-[10px] ${
                              light ? 'text-ink-muted' : 'text-paper-base/80'
                            }`}
                          >
                            {sw.hex}
                          </span>
                        </span>
                        {copied ? (
                          <CheckHairline className="h-3 w-3 shrink-0" />
                        ) : (
                          <CopyHairline className="h-3 w-3 shrink-0 opacity-75" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Handwritten Tilted Avoid-Mistakes Note */}
          <div className="-rotate-[0.5deg] border border-blush/90 bg-blush-wash p-3.5 transition-transform duration-300 hover:rotate-0">
            <div className="mb-1.5 flex items-baseline justify-between border-b border-dashed border-blush/70 pb-1">
              <h3 className="font-hand text-lg leading-none text-ink">画师避雷便签</h3>
              <span className="text-[10px] text-rose-800/80">约稿必读</span>
            </div>
            <ul className="space-y-0.5 text-[11px] leading-5 text-ink">
              {ARTIST_AVOID_NOTES.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-rose-700">×</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Low-Key One-Click Full System Prompt Copy Bar */}
        <div className="mt-3 flex shrink-0 items-center justify-between border-t border-ink/20 pt-2.5">
          <span className="text-[11px] text-ink-muted">
            角色档案第三部分 · 含防幻觉与双模式规则
          </span>
          <button
            type="button"
            onClick={() => void handleCopySystemPrompt()}
            className="inline-flex items-center gap-1.5 border border-ink/30 bg-paper-sheet px-3 py-1 font-serif text-xs tracking-[0.08em] text-ink transition-colors hover:border-nebula-deep hover:text-nebula-deep"
          >
            {copiedKey === 'system-prompt' ? (
              <>
                <CheckHairline className="h-3.5 w-3.5 text-nebula-deep" />
                已复制 Prompt
              </>
            ) : (
              <>
                <CopyHairline className="h-3.5 w-3.5" />
                复制完整 System Prompt
              </>
            )}
          </button>
        </div>
      </section>

      {/* Lightweight Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="pointer-events-none absolute bottom-3 left-1/2 z-30 -translate-x-1/2"
            role="status"
            aria-live="polite"
          >
            <div className="border border-ink/40 bg-ink px-4 py-1.5 font-serif text-xs tracking-[0.1em] text-paper-base">
              {toast}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* High-Res Turnaround Zoom Lightbox */}
      <AnimatePresence>
        {zoomOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#121318]/90 p-4 sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label="放大查看零源官方三视图"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[92dvh] max-w-5xl border border-paper-edge bg-paper-sheet p-3 sm:p-5"
            >
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="absolute right-4 top-4 inline-flex items-center gap-1 border border-ink/25 bg-paper-sheet px-2.5 py-1 font-serif text-xs text-ink hover:border-ink"
              >
                关闭
                <CloseHairline className="h-3 w-3" />
              </button>
              <img
                src={SITE_META.turnaroundSheet}
                alt="零源官方设定三视图高清放大"
                className="mx-auto max-h-[78dvh] w-auto bg-white object-contain"
              />
              <p className="mt-2.5 text-center font-serif text-xs text-ink-muted">
                零源官方设定三视图（正面 / 左侧 / 背面 + 米白色垂耳兔布偶）
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
