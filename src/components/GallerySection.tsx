import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { GALLERY_WORKS, type GalleryTab } from '../data/lingyuanData';
import EditorialSectionHeader from './EditorialSectionHeader';
import { CloseHairline } from './HairlineDecor';

const ARCHIVAL_MAT_IDS = new Set(['ill-03', 'ill-04']);

/**
 * 02 GALLERY · 深蓝美术馆暗房
 * - 白天整章反色为深邃午夜蓝（#0B1120），夜晚再深沉一阶（#070C17），构成「明—暗—明」策展节奏
 * - 严禁对图集使用 mix-blend-mode: multiply；主展台配微弱美术馆射灯与 1px 画框，贴纸本与浅底设定稿均配象牙白美术纸衬底卡纸防发黑
 * - 深色全屏 Portal Lightbox（键盘 ← / → / Esc 切图与原图下载）
 */
export default function GallerySection() {
  const [tab, setTab] = useState<GalleryTab>('illustrations');
  const [activeId, setActiveId] = useState<string>('ill-01');
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const items = useMemo(() => GALLERY_WORKS.filter((w) => w.tab === tab), [tab]);
  const illustrationCount = useMemo(
    () => GALLERY_WORKS.filter((w) => w.tab === 'illustrations').length,
    []
  );
  const stickerCount = useMemo(
    () => GALLERY_WORKS.filter((w) => w.tab === 'stickers').length,
    []
  );

  const activeIdx = Math.max(
    0,
    items.findIndex((item) => item.id === activeId)
  );
  const current = items[activeIdx] ?? items[0];
  const needsIvoryMat = current.tab === 'stickers' || ARCHIVAL_MAT_IDS.has(current.id);

  const handleSwitchTab = (nextTab: GalleryTab) => {
    setTab(nextTab);
    const first = GALLERY_WORKS.find((w) => w.tab === nextTab);
    if (first) setActiveId(first.id);
  };

  const stepWork = (delta: number) => {
    if (!items.length) return;
    const next = items[(activeIdx + delta + items.length) % items.length];
    if (next) setActiveId(next.id);
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') stepWork(1);
      if (e.key === 'ArrowLeft') stepWork(-1);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxOpen, activeIdx, items]);

  return (
    <section
      id="section-gallery"
      className="gallery-darkroom relative w-full scroll-mt-0 border-y border-hairline transition-colors duration-700"
    >
      <div className="mx-auto w-full max-w-[1380px] px-6 py-24 sm:px-10 md:py-32 lg:px-14">
        <EditorialSectionHeader
          index="02"
          spacedEn="GALLERY"
          zhTitle="画册与贴纸本"
          subtitle="设定稿、旧立绘与日常贴纸归档"
        />

        {/* 顶部 1px 细线分栏切换 */}
        <div className="mb-10 flex items-center justify-between gap-4 border-b border-hairline pb-3">
          <div role="tablist" aria-label="画册分类" className="flex items-center gap-7">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'illustrations'}
              onClick={() => handleSwitchTab('illustrations')}
              className={`relative -mb-[13px] pb-3 font-mincho text-sm tracking-[0.22em] transition-colors ${
                tab === 'illustrations'
                  ? 'border-b border-ink text-ink'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              插画集
              <span className="ml-2 font-mono text-[10px] text-ink-faint">
                {String(illustrationCount).padStart(2, '0')}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'stickers'}
              onClick={() => handleSwitchTab('stickers')}
              className={`relative -mb-[13px] pb-3 font-mincho text-sm tracking-[0.22em] transition-colors ${
                tab === 'stickers'
                  ? 'border-b border-ink text-ink'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              贴纸本
              <span className="ml-2 font-mono text-[10px] text-ink-faint">
                {String(stickerCount).padStart(2, '0')}
              </span>
            </button>
          </div>

          <span className="hidden font-mono text-[10px] uppercase tracking-[0.22em] text-ink-faint sm:inline">
            DARKROOM ARCHIVE · ORIGINAL RATIO
          </span>
        </div>

        {/* 左侧美术馆展台 + 右侧 1px 编号索引 / 装裱卡纸贴纸网格 */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* 左侧大展台（微弱射灯光晕 + 1px 细线画框 + 贴纸/浅稿象牙白衬底卡纸） */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7"
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => setLightboxOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setLightboxOpen(true);
                }
              }}
              aria-label={`放大查看 ${current.title}`}
              className="gallery-spotlight group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden border border-hairline-strong p-5 transition-colors hover:border-ink sm:p-7"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="flex h-full w-full items-center justify-center"
                >
                  <div
                    className={`flex h-full max-w-full items-center justify-center ${
                      needsIvoryMat
                        ? 'aspect-square max-h-full border border-white/25 bg-[#FAF8F0] p-3 sm:p-5'
                        : 'w-full border border-white/15 bg-[#080D19]/75 p-1.5'
                    }`}
                  >
                    <img
                      src={current.src}
                      alt={current.title}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                </motion.div>
              </AnimatePresence>

              <span className="pointer-events-none absolute bottom-3 right-3 border border-hairline-strong bg-canvas/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-ink opacity-85 transition-opacity group-hover:opacity-100">
                view →
              </span>
            </div>

            {/* 展台下方元数据与原图下载 */}
            <div className="mt-5 flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-5">
              <div className="max-w-xl">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-cobalt">
                    {String(activeIdx + 1).padStart(2, '0')} /{' '}
                    {String(items.length).padStart(2, '0')}
                  </span>
                  <h3 className="font-mincho text-base font-medium tracking-[0.16em] text-ink">
                    {current.title}
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-6 text-ink-muted">{current.caption}</p>
              </div>

              <div className="flex items-center gap-5 font-mono text-[11px] tracking-[0.14em]">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="whitespace-nowrap border-b border-ink pb-0.5 text-ink transition-colors hover:border-cobalt hover:text-cobalt"
                >
                  全屏阅览 →
                </button>
                <a
                  href={current.src}
                  download={current.downloadName}
                  className="whitespace-nowrap border-b border-transparent pb-0.5 text-ink-muted transition-colors hover:border-ink hover:text-ink"
                >
                  下载原图
                </a>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] tracking-[0.18em] text-ink-faint">
              <span>{current.credit}</span>
              <span>{current.date}</span>
            </div>
          </motion.div>

          {/* 右侧：插画集 1px 横线编号索引表 / 贴纸本象牙白装裱卡纸网格 */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="lg:col-span-5"
          >
            {tab === 'illustrations' ? (
              <div className="divide-y divide-hairline border-y border-hairline">
                {items.map((item, idx) => {
                  const active = item.id === current.id;
                  const thumbNeedsMat = ARCHIVAL_MAT_IDS.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveId(item.id)}
                      onDoubleClick={() => {
                        setActiveId(item.id);
                        setLightboxOpen(true);
                      }}
                      className={`group flex w-full items-center justify-between gap-4 px-2 py-3.5 text-left transition-colors ${
                        active ? 'bg-surface/90 text-ink' : 'text-ink-secondary hover:bg-surface/45'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span
                          className={`font-mono text-[11px] tracking-[0.18em] ${
                            active ? 'text-cobalt' : 'text-ink-faint'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div
                          className={`h-9 w-12 shrink-0 overflow-hidden border border-hairline p-0.5 ${
                            thumbNeedsMat ? 'bg-[#FAF8F0]' : 'bg-[#080D19]'
                          }`}
                        >
                          <img
                            src={item.src}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-mincho text-xs tracking-[0.14em] text-ink">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[10px] text-ink-faint">
                            {item.date} · {item.credit}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 font-mono text-[10px] tracking-[0.18em] transition-transform duration-200 group-hover:translate-x-1 ${
                          active ? 'text-cobalt' : 'text-ink-faint group-hover:text-ink'
                        }`}
                      >
                        view →
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-3 border-l border-t border-hairline sm:grid-cols-4 lg:grid-cols-3">
                {items.map((item, idx) => {
                  const active = item.id === current.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveId(item.id)}
                      onDoubleClick={() => {
                        setActiveId(item.id);
                        setLightboxOpen(true);
                      }}
                      className={`group flex flex-col items-center justify-between border-b border-r border-hairline p-2.5 text-center transition-colors ${
                        active ? 'bg-surface' : 'hover:bg-surface/55'
                      }`}
                    >
                      {/* 克制浅象牙白美术纸衬底卡纸（无圆角），确保每张贴纸在深蓝暗房中清晰跳出 */}
                      <div className="flex aspect-square w-full items-center justify-center border border-white/15 bg-[#FAF8F0] p-1.5">
                        <img
                          src={item.src}
                          alt={item.title}
                          loading="lazy"
                          className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <span
                        className={`mt-2 w-full truncate font-mincho text-[10px] tracking-[0.08em] ${
                          active ? 'text-cobalt' : 'text-ink-muted'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')} · {item.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* 深色极简全屏 Lightbox（经 Portal 挂载到 body，完全脱离 main 层级） */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {lightboxOpen && (
              <motion.div
                key="gallery-lightbox"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                onClick={() => setLightboxOpen(false)}
                style={{ backgroundColor: 'rgba(7, 11, 20, 0.94)' }}
                className="fixed inset-0 z-[90] flex flex-col justify-between p-5 text-[#F2F4FA] backdrop-blur-[3px] sm:p-8"
                role="dialog"
                aria-modal="true"
                aria-label={`全屏查看 ${current.title}`}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mx-auto flex w-full max-w-[1440px] items-center justify-between border-b border-white/15 pb-3"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-xs tracking-[0.22em] text-[#8CB2F5]">
                      {String(activeIdx + 1).padStart(2, '0')} /{' '}
                      {String(items.length).padStart(2, '0')}
                    </span>
                    <span className="font-mincho text-sm tracking-[0.16em]">{current.title}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setLightboxOpen(false)}
                    className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-xs uppercase tracking-[0.32em] text-white/85 transition-colors hover:text-white"
                  >
                    CLOSE
                    <CloseHairline className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="relative mx-auto flex min-h-0 w-full max-w-[1360px] flex-1 items-center justify-center py-6"
                >
                  <button
                    type="button"
                    onClick={() => stepWork(-1)}
                    aria-label="上一张"
                    className="absolute left-0 z-10 border border-white/25 bg-[#070B14]/80 px-3 py-2 font-mono text-xs tracking-[0.18em] text-white/85 transition-colors hover:border-white hover:text-white"
                  >
                    ← PREV
                  </button>

                  <div
                    className={
                      needsIvoryMat ? 'border border-white/20 bg-[#FAF8F0] p-4 sm:p-6' : ''
                    }
                  >
                    <img
                      src={current.src}
                      alt={current.title}
                      className="max-h-[74dvh] max-w-[80vw] object-contain"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => stepWork(1)}
                    aria-label="下一张"
                    className="absolute right-0 z-10 border border-white/25 bg-[#070B14]/80 px-3 py-2 font-mono text-xs tracking-[0.18em] text-white/85 transition-colors hover:border-white hover:text-white"
                  >
                    NEXT →
                  </button>
                </div>

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-3 text-xs text-white/75"
                >
                  <p className="max-w-2xl leading-6">{current.caption}</p>
                  <div className="flex items-center gap-6 font-mono text-[11px]">
                    <span className="hidden text-white/45 sm:inline">← / → 切换 · ESC 关闭</span>
                    <a
                      href={current.src}
                      download={current.downloadName}
                      className="whitespace-nowrap border-b border-white/60 pb-0.5 text-white transition-colors hover:border-[#8CB2F5] hover:text-[#8CB2F5]"
                    >
                      下载原图 →
                    </a>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
