import type { DrawerKey, StudyMode } from '../data/lingyuanData';

interface VerticalBookmarksProps {
  mode: StudyMode;
  activeDrawer: DrawerKey;
  onToggleDrawer: (key: Exclude<DrawerKey, null>) => void;
}

const BOOKMARKS: { key: Exclude<DrawerKey, null>; label: string }[] = [
  { key: 'desk', label: '书桌工作台' },
  { key: 'journal', label: '画师约稿卡' },
  { key: 'diary', label: '碎碎念' },
];

export default function VerticalBookmarks({
  mode,
  activeDrawer,
  onToggleDrawer,
}: VerticalBookmarksProps) {
  return (
    <>
      {/* Desktop: Pure vertical serif paper index tabs tucked on right edge (zero icons) */}
      <aside
        aria-label="书房纸质书签"
        className="pointer-events-auto absolute right-0 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2.5 md:flex"
      >
        {BOOKMARKS.map(({ key, label }) => {
          const isOpen = activeDrawer === key;
          const isScholarCue = key === 'desk' && mode === 'scholar' && !isOpen;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggleDrawer(key)}
              aria-expanded={isOpen}
              className={`bookmark-vertical group relative border border-r-0 px-2.5 py-4 font-serif text-[13px] transition-all duration-300 focus:outline-none ${
                isOpen
                  ? 'border-ink/45 bg-ink text-paper-base -translate-x-0.5'
                  : isScholarCue
                    ? 'border-nebula-deep/65 bg-nebula-wash text-nebula-deep -translate-x-1'
                    : 'border-ink/25 bg-paper-warm/90 text-ink-soft hover:-translate-x-0.5 hover:border-ink/45 hover:bg-paper-light hover:text-ink'
              }`}
            >
              {/* Quiet 1px left ink rule when scholar mode cues the desk bookmark */}
              {isScholarCue && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-[2px] bg-nebula-deep"
                />
              )}
              <span>{label}</span>
            </button>
          );
        })}
      </aside>

      {/* Mobile: Quiet single-line pure text paper tabs along bottom edge */}
      <nav
        aria-label="书房纸质书签"
        className="flex shrink-0 items-center justify-around border-t border-ink/20 bg-paper-warm/75 md:hidden"
      >
        {BOOKMARKS.map(({ key, label }, idx) => {
          const isOpen = activeDrawer === key;
          const isScholarCue = key === 'desk' && mode === 'scholar' && !isOpen;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggleDrawer(key)}
              aria-expanded={isOpen}
              className={`relative flex-1 py-2.5 font-serif text-xs tracking-[0.16em] transition-colors focus:outline-none ${
                idx > 0 ? 'border-l border-ink/15' : ''
              } ${
                isOpen
                  ? 'bg-ink text-paper-base'
                  : isScholarCue
                    ? 'bg-nebula-wash/90 font-semibold text-nebula-deep'
                    : 'text-ink-soft hover:bg-paper-light hover:text-ink'
              }`}
            >
              {label}
              {isScholarCue && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-6 top-0 h-[1.5px] bg-nebula-deep"
                />
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
