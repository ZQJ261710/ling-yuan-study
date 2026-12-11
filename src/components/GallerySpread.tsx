import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GALLERY_WORKS, type GalleryTab } from '../data/lingyuanData';
import { CloseHairline, VintagePhotoCorners } from './HairlineDecor';

export default function GallerySpread() {
  const [activeTab, setActiveTab] = useState<GalleryTab>('illustrations');
  const [selectedId, setSelectedId] = useState<string>(GALLERY_WORKS[0].id);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const tabItems = GALLERY_WORKS.filter((w) => w.tab === activeTab);
  const selectedWork =
    GALLERY_WORKS.find((w) => w.id === selectedId) ?? tabItems[0] ?? GALLERY_WORKS[0];

  const currentTabIndex = tabItems.findIndex((w) => w.id === selectedWork.id);

  // Switch active artwork cleanly when switching tabs
  const handleTabChange = (nextTab: GalleryTab) => {
    setActiveTab(nextTab);
    const first = GALLERY_WORKS.find((w) => w.tab === nextTab);
    if (first) setSelectedId(first.id);
  };

  // Keyboard navigation in fullscreen Lightbox (Left / Right / Esc)
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLightboxOpen(false);
      } else if (e.key === 'ArrowRight' && tabItems.length > 0) {
        const nextIdx = ((currentTabIndex >= 0 ? currentTabIndex : 0) + 1) % tabItems.length;
        setSelectedId(tabItems[nextIdx].id);
      } else if (e.key === 'ArrowLeft' && tabItems.length > 0) {
        const prevIdx =
          ((currentTabIndex >= 0 ? currentTabIndex : 0) - 1 + tabItems.length) % tabItems.length;
        setSelectedId(tabItems[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, tabItems, currentTabIndex]);

  const illustCount = GALLERY_WORKS.filter((w) => w.tab === 'illustrations').length;
  const stickerCount = GALLERY_WORKS.filter((w) => w.tab === 'stickers').length;

  return (
    <div className="flex flex-1 flex-col md:min-h-0 md:flex-row">
      {/* LEFT PAGE: Exhibition Easel with Warm Mat & Vintage Photo Corners (object-contain, ZERO cropping) */}
      <section
        aria-label="画册主展台"
        className="flex flex-col justify-between p-4 md:h-full md:min-h-0 md:w-1/2 md:flex-none md:p-6 md:pr-8 lg:p-7 lg:pr-10"
      >
        <div className="flex min-h-0 flex-1 items-center justify-center p-1 sm:p-2">
          <div className="plate-mat relative flex max-h-full max-w-full items-center justify-center p-3 sm:p-4">
            <VintagePhotoCorners />
            <AnimatePresence mode="wait">
              <motion.img
                key={selectedWork.id}
                src={selectedWork.src}
                alt={selectedWork.title}
                initial={{ opacity: 0.25 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0.25 }}
                transition={{ duration: 0.25 }}
                onClick={() => setLightboxOpen(true)}
                className="max-h-[42dvh] w-auto max-w-full cursor-zoom-in border border-ink/10 bg-paper-warm object-contain md:max-h-[56dvh]"
              />
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom Caption Plate + Fullscreen / Save Original */}
        <div className="mt-3 shrink-0 space-y-2 border-t border-ink/20 pt-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-base font-semibold tracking-[0.14em] text-ink">
              {selectedWork.title}
            </h2>
            <span className="text-[11px] text-ink-muted">
              {selectedWork.credit} · {selectedWork.date}
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <p className="max-w-md text-xs leading-relaxed text-ink-soft">{selectedWork.caption}</p>
            <div className="flex shrink-0 items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="border-b border-ink/30 pb-0.5 font-serif tracking-[0.1em] text-ink transition-colors hover:border-nebula-deep hover:text-nebula-deep"
              >
                全屏赏图
              </button>
              <a
                href={selectedWork.src}
                download={selectedWork.downloadName}
                className="border-b border-ink/25 pb-0.5 font-serif tracking-[0.1em] text-ink-soft transition-colors hover:border-nebula-deep hover:text-nebula-deep"
              >
                保存原图
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* RIGHT PAGE: Gallery Index Matrix (internal smooth scroll on desktop, natural flow on mobile) */}
      <section
        aria-label="画册目录索引"
        className="flex flex-col border-t border-ink/15 p-4 pb-6 md:h-full md:min-h-0 md:w-1/2 md:flex-none md:border-t-0 md:p-6 md:pl-8 lg:p-7 lg:pl-10"
      >
        {/* Top Tab Switcher: 插画集 / 贴纸本 */}
        <div className="flex shrink-0 items-baseline justify-between border-b border-ink/20 pb-3">
          <div role="tablist" aria-label="画册分类" className="flex items-center gap-5 text-sm">
            {(
              [
                { key: 'illustrations', label: `插画集 (${illustCount})` },
                { key: 'stickers', label: `贴纸本 (${stickerCount})` },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(tab.key)}
                  className={`relative pb-1 font-serif tracking-[0.14em] transition-colors focus:outline-none ${
                    active ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[13px] h-[1.5px] bg-nebula-deep" />
                  )}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] tracking-[0.08em] text-ink-faint">全量原图收藏</span>
        </div>

        {/* Scrollable Thumbnail Grid */}
        <div className="paper-scroll mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
          {activeTab === 'illustrations' ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {tabItems.map((work, idx) => {
                const active = work.id === selectedWork.id;
                return (
                  <button
                    key={work.id}
                    type="button"
                    onClick={() => setSelectedId(work.id)}
                    className={`group flex flex-col border p-1.5 text-left transition-colors focus:outline-none ${
                      active
                        ? 'border-nebula-deep bg-nebula-wash/60'
                        : 'border-ink/20 bg-paper-sheet/80 hover:border-ink/45'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden border border-ink/10 bg-paper-warm">
                      <img
                        src={work.src}
                        alt={work.title}
                        loading="lazy"
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-1 px-0.5">
                      <span className="truncate font-serif text-[11px] text-ink">{work.title}</span>
                      <span className="shrink-0 font-mono text-[10px] text-ink-faint">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {tabItems.map((work) => {
                const active = work.id === selectedWork.id;
                return (
                  <button
                    key={work.id}
                    type="button"
                    onClick={() => setSelectedId(work.id)}
                    className={`group flex flex-col border p-1.5 text-center transition-colors focus:outline-none ${
                      active
                        ? 'border-nebula-deep bg-nebula-wash/60'
                        : 'border-ink/15 bg-paper-sheet/90 hover:border-ink/45'
                    }`}
                  >
                    <div className="aspect-square w-full overflow-hidden bg-white">
                      <img
                        src={work.src}
                        alt={work.title}
                        loading="lazy"
                        className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.04]"
                      />
                    </div>
                    <span className="mt-1 truncate text-[10px] text-ink-soft">{work.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Pure Dark Fullscreen Lightbox (Keyboard Left / Right / Esc) */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#121318]/92 p-4 sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label={`全屏赏图：${selectedWork.title}`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[92dvh] w-full max-w-5xl flex-col items-center"
            >
              <div className="mb-3 flex w-full items-center justify-between text-xs text-paper-warm/85">
                <span className="font-serif tracking-[0.14em]">
                  {selectedWork.title} · {currentTabIndex + 1} / {tabItems.length}
                </span>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      const prev =
                        tabItems[(currentTabIndex - 1 + tabItems.length) % tabItems.length];
                      if (prev) setSelectedId(prev.id);
                    }}
                    className="hover:text-white"
                  >
                    ← 上一张
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = tabItems[(currentTabIndex + 1) % tabItems.length];
                      if (next) setSelectedId(next.id);
                    }}
                    className="hover:text-white"
                  >
                    下一张 →
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(false)}
                    className="inline-flex items-center gap-1 border border-paper-warm/30 px-2.5 py-1 hover:border-white hover:text-white"
                  >
                    退出
                    <CloseHairline className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <img
                src={selectedWork.src}
                alt={selectedWork.title}
                className="max-h-[78dvh] w-auto max-w-full border border-paper-warm/20 bg-paper-warm object-contain"
              />

              <p className="mt-3 text-center text-xs text-paper-warm/80">{selectedWork.caption}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
