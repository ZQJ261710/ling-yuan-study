import { Sun, Sunset, LampDesk, Sparkles, BookOpen, Images, PenLine, NotebookPen } from 'lucide-react';
import { SITE_META, TIME_THEMES, type StudyMode, type TimeOfDay } from '../data/lingyuanData';

interface StudyHeaderProps {
  mode: StudyMode;
  timeOfDay: TimeOfDay;
  isManualTime: boolean;
  onSelectTime: (t: TimeOfDay) => void;
  onResetAutoTime: () => void;
}

const NAV_ITEMS = [
  { href: '#study-home', label: '暖阳书房', icon: Sparkles },
  { href: '#study-desk', label: '书房工作台', icon: NotebookPen },
  { href: '#commission-journal', label: '约稿手账', icon: BookOpen },
  { href: '#polaroid-gallery', label: '拍立得画廊', icon: Images },
  { href: '#study-diary', label: '碎碎念日记', icon: PenLine },
];

const TIME_OPTIONS: { key: TimeOfDay; icon: typeof Sun }[] = [
  { key: 'day', icon: Sun },
  { key: 'dusk', icon: Sunset },
  { key: 'night', icon: LampDesk },
];

export default function StudyHeader({
  mode,
  timeOfDay,
  isManualTime,
  onSelectTime,
  onResetAutoTime,
}: StudyHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-paper-edge/90 bg-paper-light/90 backdrop-blur-md transition-colors duration-500">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand Identity */}
        <a
          href="#study-home"
          className="group flex items-center gap-3 focus:outline-none"
          aria-label="回到零源的暖阳书房顶部"
        >
          <div className="relative">
            <img
              src={SITE_META.avatarMain}
              alt={SITE_META.name}
              className="h-11 w-11 rounded-full border-2 border-paper-wood/80 object-cover shadow-sm transition-transform duration-300 group-hover:scale-105"
            />
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-paper-light ${
                mode === 'scholar' ? 'bg-nebula-deep' : 'bg-blush'
              }`}
              title={mode === 'scholar' ? '小小优等生模式' : '日常陪伴模式'}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif text-lg font-bold tracking-wide text-cardigan">
                零源的暖阳书房
              </span>
              <span className="hidden rounded-full bg-paper-warm px-2 py-0.5 text-[11px] font-medium text-cardigan-soft border border-paper-edge sm:inline-block">
                Ling Yuan
              </span>
            </div>
            <p className="text-xs text-cardigan-muted">
              {TIME_THEMES[timeOfDay].label} · {mode === 'scholar' ? '专注书桌时光' : '治愈陪伴小屋'}
            </p>
          </div>
        </a>

        {/* Navigation Links */}
        <nav
          aria-label="主导航"
          className="order-3 flex w-full items-center gap-1 overflow-x-auto pb-0.5 pt-1 md:order-2 md:w-auto md:pb-0 md:pt-0"
        >
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <a
              key={href}
              href={href}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-cardigan-soft transition-colors hover:bg-paper-warm hover:text-nebula-deep sm:text-sm"
            >
              <Icon className="h-3.5 w-3.5 text-nebula-deep/80" />
              {label}
            </a>
          ))}
        </nav>

        {/* Day / Dusk / Night Lighting Preview Switcher */}
        <div className="order-2 flex items-center gap-1.5 md:order-3">
          <div
            className="flex items-center rounded-full border border-paper-edge bg-paper-warm/90 p-1 shadow-inner"
            role="group"
            aria-label="昼夜光影预览切换"
          >
            {TIME_OPTIONS.map(({ key, icon: Icon }) => {
              const active = timeOfDay === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectTime(key)}
                  title={`${TIME_THEMES[key].label}（${TIME_THEMES[key].periodHint}）`}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
                    active
                      ? 'bg-cardigan text-paper-base shadow-sm'
                      : 'text-cardigan-soft hover:bg-paper-light/80 hover:text-cardigan'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{TIME_THEMES[key].shortLabel}</span>
                </button>
              );
            })}
          </div>
          {isManualTime && (
            <button
              type="button"
              onClick={onResetAutoTime}
              title="恢复按当前本地时间自动感应光影"
              className="rounded-full border border-paper-edge bg-paper-light px-2 py-1 text-[11px] text-cardigan-muted transition-colors hover:border-nebula-bright/50 hover:text-nebula-deep"
            >
              自动
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
