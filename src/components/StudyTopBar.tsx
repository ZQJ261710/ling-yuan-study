import { motion } from 'framer-motion';
import { SITE_META, TIME_LABELS, type StudyMode, type TimeOfDay } from '../data/lingyuanData';

interface StudyTopBarProps {
  mode: StudyMode;
  timeOfDay: TimeOfDay;
  isManualTime: boolean;
  onChangeMode: (next: StudyMode) => void;
  onSelectTime: (next: TimeOfDay) => void;
  onResetAutoTime: () => void;
}

const TIME_ORDER: TimeOfDay[] = ['day', 'dusk', 'night'];

export default function StudyTopBar({
  mode,
  timeOfDay,
  isManualTime,
  onChangeMode,
  onSelectTime,
  onResetAutoTime,
}: StudyTopBarProps) {
  return (
    <header className="relative z-20 flex h-10 shrink-0 items-center justify-between gap-3 border-b border-ink/20 px-4 sm:h-11 sm:px-7">
      {/* Left: Understated Folio Colophon (shows name on narrow screens where spread stacks) */}
      <div className="flex min-w-0 items-baseline gap-2">
        <span className="font-serif text-sm font-semibold tracking-[0.26em] text-ink md:hidden">
          {SITE_META.name}
        </span>
        <span className="hidden font-serif text-[11px] tracking-[0.24em] text-ink-muted md:inline">
          SUNLIT STUDY · 暖阳书房
        </span>
      </div>

      {/* Center: Flat Minimalist Mode Tabs */}
      <div
        role="tablist"
        aria-label="书房模式切换"
        className="flex items-center gap-3 text-xs sm:gap-5 sm:text-[13px]"
      >
        {(
          [
            { id: 'companion', label: '日常陪伴' },
            { id: 'scholar', label: '小小优等生' },
          ] as const
        ).map((item, idx) => {
          const active = mode === item.id;
          return (
            <div key={item.id} className="flex items-center gap-3 sm:gap-5">
              {idx > 0 && <span className="h-3 w-px bg-ink/20" aria-hidden="true" />}
              <button
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeMode(item.id)}
                className={`relative py-1 font-serif tracking-[0.12em] transition-colors focus:outline-none ${
                  active ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="topbar-mode-underline"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-x-0 -bottom-[2px] h-[1.5px] bg-nebula-deep"
                  />
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Right: Inline Time-of-Day Typography Controls */}
      <div className="flex items-center gap-1.5 text-[11px] sm:gap-2 sm:text-xs">
        <div role="group" aria-label="光影氛围" className="flex items-center gap-1.5 sm:gap-2">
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
                  className={`relative py-0.5 tracking-[0.08em] transition-colors focus:outline-none ${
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
            className="ml-1 hidden border-l border-ink/20 pl-2 text-[11px] text-ink-muted transition-colors hover:text-nebula-deep sm:inline"
          >
            自动
          </button>
        )}
      </div>
    </header>
  );
}
