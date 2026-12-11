import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  SITE_META,
  SPREAD_BOOKMARKS,
  TIME_LABELS,
  type SpreadKey,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';

interface HardcoverBookShellProps {
  activeSpread: SpreadKey;
  mode: StudyMode;
  timeOfDay: TimeOfDay;
  isManualTime: boolean;
  onChangeSpread: (spread: SpreadKey) => void;
  onChangeMode: (mode: StudyMode) => void;
  onSelectTime: (time: TimeOfDay) => void;
  onResetAutoTime: () => void;
  children: ReactNode;
}

interface PageTurnEvent {
  id: number;
  direction: 1 | -1; // 1 = forward (right page turns left), -1 = backward (left page turns right)
}

const TIME_ORDER: TimeOfDay[] = ['day', 'dusk', 'night'];

function spreadIndex(key: SpreadKey): number {
  const idx = SPREAD_BOOKMARKS.findIndex((item) => item.key === key);
  return idx >= 0 ? idx : 0;
}

export default function HardcoverBookShell({
  activeSpread,
  mode,
  timeOfDay,
  isManualTime,
  onChangeSpread,
  onChangeMode,
  onSelectTime,
  onResetAutoTime,
  children,
}: HardcoverBookShellProps) {
  const prefersReducedMotion = useReducedMotion();
  const prevSpreadRef = useRef<SpreadKey>(activeSpread);
  const turnSeqRef = useRef(0);
  const [pageTurn, setPageTurn] = useState<PageTurnEvent | null>(null);

  useEffect(() => {
    if (prevSpreadRef.current === activeSpread) return;
    const prevIdx = spreadIndex(prevSpreadRef.current);
    const nextIdx = spreadIndex(activeSpread);
    prevSpreadRef.current = activeSpread;

    if (prefersReducedMotion) return;

    const direction: 1 | -1 = nextIdx >= prevIdx ? 1 : -1;
    turnSeqRef.current += 1;
    const id = turnSeqRef.current;
    setPageTurn({ id, direction });

    const timer = window.setTimeout(() => {
      setPageTurn((curr) => (curr && curr.id === id ? null : curr));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [activeSpread, prefersReducedMotion]);

  return (
    <div className="walnut-desk relative flex min-h-dvh w-full overflow-x-hidden items-start justify-center p-2 sm:p-4 md:h-dvh md:items-center md:overflow-hidden md:p-6 lg:p-8">
      {/* Centered Physical Hardcover Book (~90% width, ~88% height on desktop, showing dark walnut desk edges) */}
      <div className="relative flex w-full max-w-[1380px] md:h-[88dvh] md:w-[90vw] md:max-h-[880px]">
        {/* Hardcover Navy Cloth Board Frame */}
        <div className="hardcover-board relative flex flex-1 flex-col p-[5px] pb-[9px] sm:p-[7px] sm:pb-[11px] md:min-h-0 md:px-[10px] md:pb-[13px] md:pt-[7px]">
          {/* Multi-layered Stacked Paper Block */}
          <div className="paper-block relative flex flex-1 flex-col border border-ink/25 md:min-h-0 md:overflow-hidden">
            {/* Fine Cotton-Paper Fiber Grain inside the open pages */}
            <div
              aria-hidden="true"
              className="paper-grain-layer pointer-events-none absolute inset-0 z-10"
            />

            {/* Single-Row Minimalist Top Hairline Header */}
            <header className="relative z-20 flex h-10 shrink-0 items-center justify-between gap-2 border-b border-ink/20 bg-paper-sheet/70 px-3.5 sm:h-11 sm:px-6">
              {/* Left: Title */}
              <button
                type="button"
                onClick={() => onChangeSpread('home')}
                className="flex min-w-0 items-baseline gap-2 text-left focus:outline-none"
              >
                <span className="font-serif text-sm font-semibold tracking-[0.22em] text-ink sm:text-[15px]">
                  {SITE_META.name}
                </span>
                <span className="hidden font-serif text-[11px] tracking-[0.14em] text-ink-muted sm:inline">
                  · {SITE_META.englishName}
                </span>
              </button>

              {/* Center: Mode Switch (keeps homepage quiet on scholar switch, cues 书桌工作台 bookmark) */}
              <div
                role="tablist"
                aria-label="书房模式切换"
                className="flex items-center gap-2.5 text-xs sm:gap-4 sm:text-[13px]"
              >
                {(
                  [
                    { id: 'companion', label: '日常陪伴' },
                    { id: 'scholar', label: '小小优等生' },
                  ] as const
                ).map((item, idx) => {
                  const active = mode === item.id;
                  return (
                    <div key={item.id} className="flex items-center gap-2.5 sm:gap-4">
                      {idx > 0 && <span className="h-3 w-px bg-ink/20" aria-hidden="true" />}
                      <button
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChangeMode(item.id)}
                        className={`relative py-0.5 font-serif tracking-[0.1em] transition-colors focus:outline-none ${
                          active ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        {item.label}
                        {active && (
                          <motion.span
                            layoutId="book-header-mode-underline"
                            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                            className="absolute inset-x-0 -bottom-[2px] h-[1.5px] bg-nebula-deep"
                          />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Right: Time-of-Day Ambient Lighting Switch */}
              <div className="flex items-center gap-1.5 text-[11px] sm:gap-2 sm:text-xs">
                <div role="group" aria-label="环境光影" className="flex items-center gap-1.5 sm:gap-2">
                  {TIME_ORDER.map((t, idx) => {
                    const active = timeOfDay === t;
                    return (
                      <div key={t} className="flex items-center gap-1.5 sm:gap-2">
                        {idx > 0 && (
                          <span className="select-none text-ink/25" aria-hidden="true">
                            /
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectTime(t)}
                          className={`relative py-0.5 tracking-[0.06em] transition-colors focus:outline-none ${
                            active ? 'font-medium text-ink' : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {TIME_LABELS[t]}
                          {active && (
                            <span className="absolute inset-x-0 -bottom-[1px] h-px bg-nebula-deep" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
                {isManualTime && (
                  <button
                    type="button"
                    onClick={onResetAutoTime}
                    title="恢复按本地时间自动感应"
                    className="ml-0.5 hidden border-l border-ink/20 pl-1.5 text-[11px] text-ink-muted transition-colors hover:text-nebula-deep lg:inline"
                  >
                    自动
                  </button>
                )}
              </div>
            </header>

            {/* Mobile Horizontal Pure-Text Bookmark Strip (< md) */}
            <nav
              aria-label="书页书签导航"
              className="relative z-20 flex shrink-0 overflow-x-auto border-b border-ink/15 bg-paper-warm/70 md:hidden"
            >
              {SPREAD_BOOKMARKS.map(({ key, label }, idx) => {
                const active = activeSpread === key;
                const isScholarCue = key === 'desk' && mode === 'scholar' && !active;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChangeSpread(key)}
                    className={`relative shrink-0 flex-1 px-3 py-2 font-serif text-xs tracking-[0.1em] transition-colors ${
                      idx > 0 ? 'border-l border-ink/15' : ''
                    } ${
                      active
                        ? 'bg-paper-sheet font-semibold text-ink'
                        : isScholarCue
                          ? 'bg-nebula-wash text-nebula-deep'
                          : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {label}
                    {active && (
                      <span className="absolute inset-x-2 bottom-0 h-[1.5px] bg-nebula-deep" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Open Book Spread Body with Center 3D Spine & Directional Physical Paper Page-Turn */}
            <div className="relative flex flex-1 flex-col md:min-h-0 md:flex-row md:overflow-hidden">
              {/* Realistic Center Spine Shadow (Desktop) */}
              <div
                aria-hidden="true"
                className="book-spine-3d pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-12 -translate-x-1/2 md:block"
              />

              {/* Underlying Active Spread (zero blank flash, zero residual 3D transform so Lightboxes stay viewport-fixed) */}
              <motion.div
                key={activeSpread}
                initial={prefersReducedMotion ? false : { opacity: 0.72 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className="relative z-10 flex flex-1 flex-col md:min-h-0 md:flex-row"
              >
                {children}
              </motion.div>

              {/* Directional Spine-Hinged Turning Paper Leaf Overlay (Desktop only, non-blocking) */}
              <AnimatePresence>
                {pageTurn && (
                  <div
                    key={pageTurn.id}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-30 hidden overflow-hidden md:block"
                    style={{ perspective: '2200px' }}
                  >
                    {/* Soft sweeping shadow cast onto the underlying spread as the page lifts */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: [0, 0.22, 0.16, 0] }}
                      transition={{ duration: 0.46, times: [0, 0.35, 0.7, 1], ease: 'easeInOut' }}
                      className="absolute inset-0"
                      style={{
                        background:
                          pageTurn.direction === 1
                            ? 'linear-gradient(90deg, rgba(46,32,20,0.08) 0%, rgba(46,32,20,0.34) 48%, rgba(46,32,20,0.22) 56%, rgba(46,32,20,0) 85%)'
                            : 'linear-gradient(270deg, rgba(46,32,20,0.08) 0%, rgba(46,32,20,0.34) 48%, rgba(46,32,20,0.22) 56%, rgba(46,32,20,0) 85%)',
                      }}
                    />

                    {/* Physical Cotton-Paper Leaf Turning 180deg Around the Center Spine */}
                    <motion.div
                      initial={{ rotateY: 0, opacity: 0.98 }}
                      animate={{
                        rotateY: pageTurn.direction === 1 ? -180 : 180,
                        opacity: [0.98, 1, 1, 0],
                      }}
                      transition={{
                        rotateY: { duration: 0.46, ease: [0.32, 0.72, 0, 1] },
                        opacity: { duration: 0.48, times: [0, 0.12, 0.84, 1], ease: 'easeOut' },
                      }}
                      style={{
                        transformStyle: 'preserve-3d',
                        transformOrigin: pageTurn.direction === 1 ? 'left center' : 'right center',
                      }}
                      className={`absolute inset-y-0 w-1/2 ${
                        pageTurn.direction === 1 ? 'left-1/2' : 'left-0'
                      }`}
                    >
                      {/* Front face of the turning leaf */}
                      <div
                        className={`page-leaf-face paper-grain-layer absolute inset-0 border border-ink/15 shadow-[0_10px_28px_-8px_rgba(32,22,12,0.35)] ${
                          pageTurn.direction === 1 ? 'page-leaf-front-fwd' : 'page-leaf-front-bwd'
                        }`}
                      />
                      {/* Back face of the turning leaf (revealed past 90deg) */}
                      <div
                        className={`page-leaf-face paper-grain-layer absolute inset-0 border border-ink/15 shadow-[0_10px_28px_-8px_rgba(32,22,12,0.32)] ${
                          pageTurn.direction === 1 ? 'page-leaf-back-fwd' : 'page-leaf-back-bwd'
                        }`}
                      />
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Dangling Dark Navy Velvet Ribbon Bookmark beneath the center spine */}
          <motion.div
            aria-hidden="true"
            animate={{ rotate: [-1.1, 1.2, -1.1] }}
            transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: 'top center' }}
            className="velvet-ribbon pointer-events-none absolute -bottom-7 left-1/2 z-0 hidden h-10 w-5 -translate-x-1/2 md:block"
          >
            <span className="mx-auto mt-3 block h-1.5 w-1.5 rounded-full bg-hair-pearl/85" />
          </motion.div>
        </div>

        {/* 5 Pure Vertical Serif Chinese Paper Bookmarks on the Right Outer Edge (Desktop, ZERO icons) */}
        <aside
          aria-label="精装书竖排书签"
          className="relative z-20 -ml-[1px] hidden flex-col justify-center gap-2 py-8 md:flex"
        >
          {SPREAD_BOOKMARKS.map(({ key, label }) => {
            const active = activeSpread === key;
            const isScholarCue = key === 'desk' && mode === 'scholar' && !active;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeSpread(key)}
                aria-current={active ? 'page' : undefined}
                className={`bookmark-vertical relative border py-3.5 font-serif text-[12px] transition-all duration-250 focus:outline-none ${
                  active
                    ? '-ml-[6px] border-ink/35 border-l-0 bg-paper-ground pl-3.5 pr-2.5 font-semibold text-ink shadow-[4px_4px_12px_-4px_rgba(0,0,0,0.45)]'
                    : isScholarCue
                      ? 'border-nebula-deep/75 border-l-0 bg-nebula-wash pl-3 pr-2.5 font-medium text-nebula-deep shadow-[4px_4px_12px_-4px_rgba(0,0,0,0.45)] translate-x-0.5'
                      : 'border-ink/30 border-l-0 bg-paper-warm/95 pl-2.5 pr-2 text-ink-soft hover:translate-x-0.5 hover:bg-paper-sheet hover:text-ink shadow-[3px_3px_10px_-4px_rgba(0,0,0,0.4)]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 right-0 w-[2px] bg-nebula-deep"
                  />
                )}
                {isScholarCue && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 right-0 w-[2px] bg-nebula-bright"
                  />
                )}
                <span>{label}</span>
              </button>
            );
          })}
        </aside>
      </div>
    </div>
  );
}
