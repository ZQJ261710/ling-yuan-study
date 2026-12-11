import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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

const TIME_ORDER: TimeOfDay[] = ['day', 'dusk', 'night'];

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
  return (
    <div className="walnut-desk relative flex min-h-dvh w-full overflow-x-hidden items-center justify-center p-2 sm:p-4 md:h-dvh md:overflow-hidden md:p-6 lg:p-8">
      {/* Centered Physical Hardcover Book (~90% width, ~88% height on desktop, showing dark walnut desk edges) */}
      <div className="relative flex w-full max-w-[1380px] md:h-[88dvh] md:w-[90vw] md:max-h-[880px]">
        {/* Hardcover Navy Cloth Board Frame */}
        <div className="hardcover-board relative flex min-h-0 flex-1 flex-col p-[5px] pb-[9px] sm:p-[7px] sm:pb-[11px] md:px-[10px] md:pb-[13px] md:pt-[7px]">
          {/* Multi-layered Stacked Paper Block */}
          <div className="paper-block relative flex min-h-0 flex-1 flex-col overflow-hidden border border-ink/25">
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

            {/* Open Book Spread Body with Center 3D Spine Crease & Silky Page-Turn Transition */}
            <div className="relative flex min-h-0 flex-1 overflow-hidden [perspective:1600px]">
              {/* Realistic Center Spine Shadow (Desktop) */}
              <div
                aria-hidden="true"
                className="book-spine-3d pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-12 -translate-x-1/2 md:block"
              />

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeSpread}
                  initial={{ opacity: 0, rotateY: -3.5, x: 10 }}
                  animate={{ opacity: 1, rotateY: 0, x: 0 }}
                  exit={{ opacity: 0, rotateY: 3.5, x: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 flex min-h-0 flex-1 flex-col md:flex-row"
                >
                  {children}
                </motion.div>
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
