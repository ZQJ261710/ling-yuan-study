import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight, Images, Palette, X } from 'lucide-react';
import { GALLERY_ITEMS, type GalleryCategory, type GalleryItem } from '../data/lingyuanData';

const CATEGORY_TABS: { key: GalleryCategory; label: string }[] = [
  { key: 'all', label: '全部收藏' },
  { key: 'illustrations', label: '书房与晴空立绘' },
  { key: 'reference', label: '设定参考' },
  { key: 'stickers', label: 'Q版表情包' },
];

export default function PolaroidGallery() {
  const [category, setCategory] = useState<GalleryCategory>('all');
  const [lightboxId, setLightboxId] = useState<string | null>(null);

  const filteredItems =
    category === 'all'
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === category);

  const activeIndex = lightboxId ? filteredItems.findIndex((i) => i.id === lightboxId) : -1;
  const activeItem: GalleryItem | null = activeIndex >= 0 ? filteredItems[activeIndex] : null;

  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxId(null);
      } else if (e.key === 'ArrowRight') {
        const next = filteredItems[(activeIndex + 1) % filteredItems.length];
        if (next) setLightboxId(next.id);
      } else if (e.key === 'ArrowLeft') {
        const prev = filteredItems[(activeIndex - 1 + filteredItems.length) % filteredItems.length];
        if (prev) setLightboxId(prev.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeItem, activeIndex, filteredItems]);

  const countFor = (key: GalleryCategory) =>
    key === 'all'
      ? GALLERY_ITEMS.length
      : GALLERY_ITEMS.filter((item) => item.category === key).length;

  return (
    <section id="polaroid-gallery" className="relative py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header & Category Filters */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-paper-edge bg-paper-light px-3 py-1 text-xs font-medium text-nebula-deep shadow-sm">
              <Images className="h-3.5 w-3.5" />
              拍立得画廊 · Polaroid Wall
            </div>
            <h2 className="font-serif text-2xl font-bold text-cardigan sm:text-3xl">
              贴满和纸胶带的约稿相册墙
            </h2>
            <p className="text-sm text-cardigan-soft">
              每一张立绘与表情包都完整保留构图、绝不裁切呆毛；点击任意拍立得即可打开高清 Lightbox 查看背后的小故事。
            </p>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="画廊分类筛选">
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? 'bg-cardigan text-paper-base shadow-sm'
                      : 'border border-paper-edge bg-paper-light text-cardigan-soft hover:border-nebula-bright/60 hover:text-nebula-deep'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                      active ? 'bg-white/15 text-paper-base' : 'bg-paper-warm text-cardigan-muted'
                    }`}
                  >
                    {countFor(tab.key)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Polaroid Masonry-style Responsive Grid */}
        <motion.div
          layout
          className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item) => (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.25 }}
                className="group relative pt-2"
              >
                <button
                  type="button"
                  onClick={() => setLightboxId(item.id)}
                  className={`relative block w-full rounded-xl border border-paper-edge bg-paper-light p-3 pb-5 text-left shadow-polaroid transition-all duration-300 hover:z-10 hover:-translate-y-1.5 hover:rotate-0 hover:shadow-book focus:outline-none ${item.tiltClass}`}
                >
                  {/* Top Decorative Washi Tape */}
                  <span
                    aria-hidden="true"
                    className={`washi-tape ${item.tapeClass} pointer-events-none absolute -top-2.5 left-1/2 z-10 h-5 w-20 -translate-x-1/2 rounded-sm`}
                  />

                  {/* Photo Mat (preserve exact orientation so head/ahoge never get cut) */}
                  <div className="overflow-hidden rounded-lg border border-paper-edge/80 bg-paper-warm">
                    <img
                      src={item.src}
                      alt={item.title}
                      loading="lazy"
                      className={`w-full transition-transform duration-500 group-hover:scale-[1.03] ${
                        item.aspect === 'landscape'
                          ? 'aspect-[16/10] object-contain bg-paper-warm'
                          : item.aspect === 'portrait'
                            ? 'aspect-[4/5] object-contain bg-paper-warm'
                            : 'aspect-square object-contain bg-white'
                      }`}
                    />
                  </div>

                  {/* Polaroid Bottom Handwritten Margin */}
                  <div className="mt-3.5 space-y-1 px-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-hand text-xl text-cardigan group-hover:text-nebula-deep transition-colors">
                        {item.title}
                      </h3>
                      <span className="shrink-0 text-[11px] text-cardigan-muted">{item.date}</span>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-cardigan-soft">
                      {item.story}
                    </p>
                    <p className="pt-1 text-[11px] text-cardigan-muted">
                      画师 / 来源：{item.artist}
                    </p>
                  </div>
                </button>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Full-Resolution Lightbox Modal */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-cardigan/70 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={`查看大图：${activeItem.title}`}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl border-2 border-paper-edge bg-paper-light shadow-book"
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setLightboxId(null)}
                aria-label="关闭相册大图"
                className="absolute right-4 top-4 z-20 rounded-full border border-paper-edge bg-paper-light/95 p-2 text-cardigan-soft shadow-sm transition-colors hover:text-cardigan"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Image Stage */}
              <div className="relative flex items-center justify-center bg-paper-warm/90 p-4 sm:p-6">
                {filteredItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const prev =
                          filteredItems[(activeIndex - 1 + filteredItems.length) % filteredItems.length];
                        if (prev) setLightboxId(prev.id);
                      }}
                      aria-label="上一张"
                      className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-paper-edge bg-paper-light/90 p-2 text-cardigan shadow-sm transition-colors hover:bg-paper-light hover:text-nebula-deep"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = filteredItems[(activeIndex + 1) % filteredItems.length];
                        if (next) setLightboxId(next.id);
                      }}
                      aria-label="下一张"
                      className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-paper-edge bg-paper-light/90 p-2 text-cardigan shadow-sm transition-colors hover:bg-paper-light hover:text-nebula-deep"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}

                <img
                  src={activeItem.src}
                  alt={activeItem.title}
                  className="max-h-[65vh] w-auto rounded-xl border border-paper-edge bg-white object-contain shadow-sm"
                />
              </div>

              {/* Lightbox Metadata Plate */}
              <div className="space-y-2 border-t border-paper-edge bg-paper-light px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif text-xl font-bold text-cardigan">
                    {activeItem.title}
                  </h3>
                  <span className="rounded-full bg-paper-warm px-2.5 py-0.5 text-xs text-cardigan-muted border border-paper-edge">
                    {activeIndex + 1} / {filteredItems.length}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-cardigan-soft">{activeItem.story}</p>
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-cardigan-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5 text-nebula-deep" />
                    画师署名 / 来源：{activeItem.artist}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-nebula-deep" />
                    收录日期：{activeItem.date}
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
