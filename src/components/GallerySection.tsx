import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { GALLERY_WORKS, type GalleryTab } from '../data/lingyuanData';
import { smoothScrollToElement } from '../hooks/useLenisScroll';
import { CloseHairline, CrosshairMark } from './HairlineDecor';

const ARCHIVAL_MAT_IDS = new Set(['ill-03', 'ill-04']);

/**
 * 02 GALLERY · Apple 级连续暗房 + Sticky 横向推轨画廊
 * - 桌面端（lg+）：外层 310dvh 纵向轨道 + 内层 100dvh Sticky 钉屏，纵向滚轮丝滑转为横向推轨
 * - 中央焦点作品动态微放大（scale 1 → 1.06）并保持 100% 锐利，两侧作品柔和退后（scale 0.92 / opacity 0.48）
 * - 底部极细横向进度标尺 + 上/下一张步进控制；贴纸本与浅色设定稿统一配象牙白无酸衬底卡纸防发黑
 * - 移动端（< lg）：优雅降级为原生 scroll-snap 横向滑动卡片轨道
 */
export default function GallerySection() {
  const [tab, setTab] = useState<GalleryTab>('illustrations');
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const runwayRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeIdxRef = useRef(0);

  const items = useMemo(() => GALLERY_WORKS.filter((w) => w.tab === tab), [tab]);
  const illustrationCount = useMemo(
    () => GALLERY_WORKS.filter((w) => w.tab === 'illustrations').length,
    []
  );
  const stickerCount = useMemo(
    () => GALLERY_WORKS.filter((w) => w.tab === 'stickers').length,
    []
  );

  const safeIdx = Math.min(activeIdx, Math.max(0, items.length - 1));
  const current = items[safeIdx] ?? items[0];
  const needsIvoryMat = (item: (typeof GALLERY_WORKS)[number]) =>
    item.tab === 'stickers' || ARCHIVAL_MAT_IDS.has(item.id);

  const stepWork = useCallback(
    (delta: number) => {
      if (!items.length) return;
      setActiveIdx((prev) => (prev + delta + items.length) % items.length);
    },
    [items.length]
  );

  // 点击步进按钮：桌面端平滑滚动纵向轨道让目标画幅落入正中央
  const scrollToCardIndex = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(items.length - 1, targetIdx));
      setActiveIdx(clamped);
      const runway = runwayRef.current;
      if (!runway || window.innerWidth < 1024) return;
      const maxScroll = runway.offsetHeight - window.innerHeight;
      if (maxScroll <= 0 || items.length <= 1) return;
      const ratio = clamped / (items.length - 1);
      const runwayDocTop = runway.getBoundingClientRect().top + window.scrollY;
      smoothScrollToElement(runwayDocTop + ratio * maxScroll);
    },
    [items.length]
  );

  const handleSwitchTab = (nextTab: GalleryTab) => {
    if (nextTab === tab) return;
    setTab(nextTab);
    setActiveIdx(0);
    activeIdxRef.current = 0;
    const runway = runwayRef.current;
    if (runway && window.innerWidth >= 1024) {
      const top = runway.getBoundingClientRect().top + window.scrollY;
      smoothScrollToElement(top + 2);
    }
  };

  // 桌面端 Sticky 横向推轨 + 中央焦点动态放大（缓存几何尺寸，滚动帧零 layout 抖动、全 GPU transform/opacity）
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;

    const metrics = {
      isDesktop: false,
      vw: 0,
      vh: 0,
      maxScroll: 0,
      startOffset: 0,
      maxTranslate: 0,
      cardCenters: [] as number[],
    };

    const measureLayout = () => {
      const runway = runwayRef.current;
      const rail = railRef.current;
      if (!runway || !rail) return;

      metrics.vw = window.innerWidth;
      metrics.vh = window.innerHeight;
      metrics.isDesktop = metrics.vw >= 1024;

      if (!metrics.isDesktop) {
        rail.style.transform = '';
        cardRefs.current.forEach((card) => {
          if (!card) return;
          card.style.transform = '';
          card.style.opacity = '';
        });
        metrics.cardCenters = [];
        return;
      }

      metrics.maxScroll = Math.max(0, runway.offsetHeight - metrics.vh);
      const centers: number[] = [];
      for (let i = 0; i < items.length; i++) {
        const card = cardRefs.current[i];
        centers.push(card ? card.offsetLeft + card.offsetWidth / 2 : 0);
      }
      metrics.cardCenters = centers;

      if (centers.length > 0) {
        const firstCenter = centers[0];
        const lastCenter = centers[centers.length - 1];
        metrics.startOffset = metrics.vw / 2 - firstCenter;
        metrics.maxTranslate = Math.max(0, lastCenter - firstCenter);
      } else {
        metrics.startOffset = 0;
        metrics.maxTranslate = Math.max(0, rail.scrollWidth - metrics.vw);
      }
    };

    const updateHorizontalTrack = () => {
      rafId = 0;
      const runway = runwayRef.current;
      const rail = railRef.current;
      if (!runway || !rail || !metrics.isDesktop || metrics.maxScroll <= 10) return;

      const rect = runway.getBoundingClientRect();
      // 离屏跳过计算，降低非画廊区域滚动负载
      if (rect.bottom < -180 || rect.top > metrics.vh + 180) return;

      const progress = Math.max(0, Math.min(1, -rect.top / metrics.maxScroll));
      const tx = metrics.startOffset - progress * metrics.maxTranslate;
      rail.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.04, progress).toFixed(4)})`;
      }

      // 逐张计算距视口水平中轴的距离 -> 中央放大至 1.06，两侧柔和退后至 0.91 / opacity 0.45
      const vpCenter = metrics.vw / 2;
      const falloff = Math.max(360, metrics.vw * 0.46);
      let nearestIdx = 0;
      let nearestDist = Infinity;

      for (let i = 0; i < items.length; i++) {
        const card = cardRefs.current[i];
        if (!card) continue;
        const cardCenter = (metrics.cardCenters[i] ?? 0) + tx;
        const dist = Math.abs(cardCenter - vpCenter);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIdx = i;
        }
        const focus = Math.max(0, 1 - dist / falloff);
        const eased = focus * focus * (3 - 2 * focus);
        const scale = 0.91 + eased * 0.15;
        const opacity = 0.45 + eased * 0.55;
        card.style.transform = `scale(${scale.toFixed(4)})`;
        card.style.opacity = opacity.toFixed(3);
      }

      if (nearestIdx !== activeIdxRef.current) {
        activeIdxRef.current = nearestIdx;
        setActiveIdx(nearestIdx);
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateHorizontalTrack);
    };

    const onResize = () => {
      measureLayout();
      schedule();
    };

    measureLayout();
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
    };
  }, [items]);

  // Lightbox 键盘导航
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
  }, [lightboxOpen, stepWork]);

  return (
    <section
      id="section-gallery"
      ref={runwayRef}
      className="gallery-darkroom relative w-full scroll-mt-0 border-y border-white/10 transition-colors duration-500 lg:h-[310dvh]"
      style={{ backgroundColor: 'transparent' }}
    >
      {/* 桌面端 100dvh Sticky 钉屏推轨画廊；移动端自然高度 + 原生 scroll-snap 横滑 */}
      <div className="flex w-full flex-col justify-between py-20 lg:sticky lg:top-0 lg:h-[100dvh] lg:overflow-hidden lg:pb-7 lg:pt-[calc(var(--header-height)+18px)]">
        {/* 顶栏：紧凑双语章节头 + 分类切换 + 当前焦点画幅信息 */}
        <div className="mx-auto w-full max-w-[1520px] px-5 sm:px-10 lg:px-14 xl:pr-32">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
              <span className="font-display text-3xl font-light tracking-[0.06em] text-cobalt sm:text-4xl">
                02
              </span>
              <h2 className="whitespace-nowrap font-display text-2xl font-light uppercase tracking-[0.22em] text-ink sm:text-3xl">
                GALLERY
              </h2>
              <span className="whitespace-nowrap font-mincho text-[13.5px] tracking-[0.2em] text-ink-muted">
                / 画册与贴纸本
              </span>
            </div>

            {/* 分类切换 + 原图下载 */}
            <div className="flex flex-wrap items-center gap-5">
              <div
                role="tablist"
                aria-label="画册分类"
                className="inline-flex border border-hairline-strong bg-white/[0.04]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'illustrations'}
                  onClick={() => handleSwitchTab('illustrations')}
                  className={`whitespace-nowrap px-3.5 py-1.5 font-mincho text-[13px] tracking-[0.14em] transition-colors ${
                    tab === 'illustrations'
                      ? 'bg-[#FAF8F0] font-medium text-[#080D1A]'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  插画集 {String(illustrationCount).padStart(2, '0')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'stickers'}
                  onClick={() => handleSwitchTab('stickers')}
                  className={`whitespace-nowrap border-l border-hairline-strong px-3.5 py-1.5 font-mincho text-[13px] tracking-[0.14em] transition-colors ${
                    tab === 'stickers'
                      ? 'bg-[#FAF8F0] font-medium text-[#080D1A]'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  贴纸本 {String(stickerCount).padStart(2, '0')}
                </button>
              </div>

              <div className="hidden items-center gap-4 text-[12.5px] md:flex">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="ink-link-underline whitespace-nowrap pb-0.5 font-mincho text-ink"
                >
                  放大查看当前画幅 →
                </button>
                <a
                  href={current.src}
                  download={current.downloadName}
                  className="ink-link-underline whitespace-nowrap pb-0.5 font-mono text-[11.5px] text-ink-muted hover:text-ink"
                >
                  下载原图
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* 中央推轨画廊区：桌面端滚轮驱动横向轨道 / 移动端原生 scroll-snap 横滑 */}
        <div className="relative my-8 flex min-h-0 flex-1 items-center lg:my-4 lg:overflow-hidden">
          <div
            ref={railRef}
            data-gallery-rail="true"
            className="no-scrollbar flex w-full snap-x snap-mandatory items-center gap-6 overflow-x-auto px-5 pb-2 lg:w-max lg:snap-none lg:gap-12 lg:overflow-visible lg:px-0 lg:pb-0 lg:will-change-transform"
          >
            {items.map((item, idx) => {
              const isSticker = item.tab === 'stickers';
              const isMat = needsIvoryMat(item);
              const isFocused = idx === safeIdx;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => {
                    setActiveIdx(idx);
                    setLightboxOpen(true);
                  }}
                  aria-label={`查看 ${item.title}`}
                  className={`group relative flex shrink-0 snap-center flex-col text-left transition-colors lg:origin-center lg:will-change-transform ${
                    isSticker
                      ? 'w-[74vw] max-w-[300px] lg:w-[320px] xl:w-[350px]'
                      : 'w-[84vw] max-w-[420px] lg:w-[480px] xl:w-[540px]'
                  }`}
                >
                  {/* 美术馆展框（严禁 multiply；贴纸本与浅色设定稿统一配象牙白无酸衬底卡纸） */}
                  <div
                    className={`gallery-spotlight relative flex w-full items-center justify-center overflow-hidden border p-4 transition-colors sm:p-6 ${
                      isSticker ? 'aspect-square' : 'aspect-[4/3]'
                    } ${
                      isFocused
                        ? 'border-[#FAF8F0]/45'
                        : 'border-white/15 group-hover:border-[#FAF8F0]/40'
                    }`}
                  >
                    <div
                      className={`flex h-full max-h-full max-w-full items-center justify-center ${
                        isMat ? 'bg-[#FAF8F0] p-3 shadow-[0_14px_32px_rgba(0,0,0,0.45)]' : ''
                      }`}
                    >
                      <img
                        src={item.src}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  </div>

                  {/* 画幅底签 */}
                  <div className="mt-3.5 flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-[11.5px] tracking-[0.14em] text-cobalt">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <h3 className="truncate font-mincho text-[14px] font-medium tracking-[0.14em] text-ink">
                          {item.title}
                        </h3>
                      </div>
                      <p className="mt-1 truncate text-[12px] text-ink-muted">{item.caption}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[11.5px] uppercase tracking-[0.12em] text-ink-faint">
                      view →
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 底部横向推轨进度标尺与步进控制 */}
        <div className="mx-auto w-full max-w-[1520px] px-5 sm:px-10 lg:px-14 xl:pr-32">
          <div className="flex items-center justify-between gap-5 border-t border-hairline pt-3.5">
            <div className="flex shrink-0 items-center gap-3 font-mono text-[12px] tracking-[0.14em] text-ink">
              <span className="text-cobalt">{String(safeIdx + 1).padStart(2, '0')}</span>
              <span className="text-ink-faint">/</span>
              <span className="text-ink-muted">{String(items.length).padStart(2, '0')}</span>
              <span className="hidden text-ink-muted sm:inline">· {current.title}</span>
            </div>

            {/* 桌面端 1px 横向推轨进度标尺 */}
            <div className="hidden flex-1 items-center gap-3 lg:flex">
              <div className="relative h-px flex-1 bg-white/18">
                <div
                  ref={progressBarRef}
                  className="h-full origin-left bg-[#8CB2F5] transition-transform duration-150"
                  style={{ transform: 'scaleX(0.08)' }}
                />
              </div>
              <span className="flex items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-[0.14em] text-ink-muted">
                <CrosshairMark className="h-2.5 w-2.5 text-cobalt" />
                SCROLL TRACK
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-3 text-[12.5px]">
              <span className="font-mono text-[11.5px] text-ink-muted lg:hidden">左右滑动浏览</span>
              <button
                type="button"
                onClick={() => scrollToCardIndex(safeIdx - 1)}
                disabled={safeIdx <= 0}
                aria-label="上一张作品"
                className="hidden border border-hairline-strong px-3 py-1 font-mono text-[12px] text-ink transition-colors hover:border-ink hover:bg-white/10 disabled:opacity-30 lg:inline-flex"
              >
                ← PREV
              </button>
              <button
                type="button"
                onClick={() => scrollToCardIndex(safeIdx + 1)}
                disabled={safeIdx >= items.length - 1}
                aria-label="下一张作品"
                className="hidden border border-hairline-strong px-3 py-1 font-mono text-[12px] text-ink transition-colors hover:border-ink hover:bg-white/10 disabled:opacity-30 lg:inline-flex"
              >
                NEXT →
              </button>
            </div>
          </div>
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
                className="fixed inset-0 z-[95] flex flex-col justify-between p-5 text-[#FAF8F0] backdrop-blur-sm sm:p-8"
                style={{ backgroundColor: 'rgba(6, 10, 20, 0.95)' }}
                role="dialog"
                aria-modal="true"
                aria-label={`全屏查看 ${current.title}`}
              >
                <div
                  className="mx-auto flex w-full max-w-[1440px] items-center justify-between border-b border-white/15 pb-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[12px] tracking-[0.18em] text-[#8CB2F5]">
                      {String(safeIdx + 1).padStart(2, '0')} /{' '}
                      {String(items.length).padStart(2, '0')}
                    </span>
                    <span className="font-mincho text-sm tracking-[0.18em]">{current.title}</span>
                  </div>

                  <div className="flex items-center gap-5">
                    <a
                      href={current.src}
                      download={current.downloadName}
                      className="font-mono text-[12px] tracking-[0.14em] text-white/75 transition-colors hover:text-white"
                    >
                      DOWNLOAD
                    </a>
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(false)}
                      className="inline-flex items-center gap-2 font-display text-[12px] uppercase tracking-[0.26em] text-white/85 transition-colors hover:text-white"
                    >
                      <span>CLOSE</span>
                      <CloseHairline className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div
                  className="relative mx-auto flex min-h-0 w-full max-w-[1360px] flex-1 items-center justify-center py-6"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => stepWork(-1)}
                    aria-label="上一张"
                    className="absolute left-0 top-1/2 z-10 -translate-y-1/2 border border-white/25 bg-[#080D1A]/75 px-3 py-2 font-mono text-xs text-white/85 transition-colors hover:border-white hover:text-white"
                  >
                    ←
                  </button>

                  <div
                    className={
                      needsIvoryMat(current) ? 'bg-[#FAF8F0] p-4 sm:p-5' : 'contents'
                    }
                  >
                    <img
                      src={current.src}
                      alt={current.title}
                      decoding="async"
                      className="max-h-[76dvh] max-w-[82vw] object-contain"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => stepWork(1)}
                    aria-label="下一张"
                    className="absolute right-0 top-1/2 z-10 -translate-y-1/2 border border-white/25 bg-[#080D1A]/75 px-3 py-2 font-mono text-xs text-white/85 transition-colors hover:border-white hover:text-white"
                  >
                    →
                  </button>
                </div>

                <div
                  className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3 text-[12px] text-white/70"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="font-mincho">{current.caption}</span>
                  <span className="font-mono text-[11.5px] tracking-[0.14em]">
                    {current.credit} · ← / → 切图 · ESC 关闭
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
