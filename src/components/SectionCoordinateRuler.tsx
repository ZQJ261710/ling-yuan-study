import {
  COMPANION_SECTIONS,
  SCHOLAR_SECTIONS,
  type SectionId,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';

interface SectionCoordinateRulerProps {
  mode: StudyMode;
  timeOfDay: TimeOfDay;
  activeSectionId: SectionId;
  overDarkSection: boolean;
  overHeroMedia?: boolean;
  hidden: boolean;
  focusDimmed?: boolean;
  workbenchUnread?: boolean;
  onNavigate: (id: SectionId, view: StudyMode) => void;
}

/** 章节编号与刻度常驻页边，聚焦时向内展开章节名。 */
export default function SectionCoordinateRuler({
  mode,
  timeOfDay,
  activeSectionId,
  overDarkSection,
  overHeroMedia = false,
  hidden,
  focusDimmed = false,
  workbenchUnread = false,
  onNavigate,
}: SectionCoordinateRulerProps) {
  if (hidden) return null;

  const sections = mode === 'companion' ? COMPANION_SECTIONS : SCHOLAR_SECTIONS;
  const current = sections.find((s) => s.id === activeSectionId) ?? sections[0];
  const invertDark = !overHeroMedia && timeOfDay !== 'night' && overDarkSection;

  return (
    <aside
      data-hero-block="ruler"
      aria-label="章节空间坐标标尺"
      className={`fixed right-2 top-1/2 z-40 hidden -translate-y-1/2 transition-opacity duration-300 hover:opacity-100 focus-within:opacity-100 xl:block 2xl:right-4 ${
        overHeroMedia
          ? 'header-over-summer [text-shadow:0_1px_3px_#061024,0_0_6px_#061024]'
          : invertDark ? 'header-darkroom-invert' : ''
      } ${focusDimmed ? 'opacity-[0.16]' : 'opacity-100'}`}
    >
      <nav aria-label="快捷章节跳转" className="flex flex-col items-end">
        {sections.map((sec) => {
          const active = sec.id === current.id;
          const showUnread = mode === 'scholar' && sec.id === 'workbench' && workbenchUnread;
          return (
            <button
              key={`${mode}-${sec.id}`}
              type="button"
              onClick={() => onNavigate(sec.id, sec.view)}
              aria-current={active ? 'location' : undefined}
              aria-label={`前往 ${sec.index} ${sec.zhTitle}${showUnread ? '（有新消息）' : ''}`}
              className="group relative flex h-9 w-11 items-center justify-end gap-1.5 text-right"
            >
              <span className="pointer-events-none absolute right-full top-1/2 mr-2.5 -translate-y-1/2 whitespace-nowrap border border-hairline-strong bg-canvas px-2.5 py-1 font-mincho text-[11.5px] tracking-[0.12em] text-ink opacity-0 shadow-sm transition-opacity duration-200 [text-shadow:none] group-hover:opacity-100 group-focus-visible:opacity-100">
                {sec.index} · {sec.zhTitle}
              </span>
              {showUnread && (
                <span
                  data-unread-dot="ruler"
                  aria-hidden="true"
                  className={
                    overHeroMedia
                      ? 'h-1.5 w-1.5 shrink-0 rotate-45 bg-[#A8E4FF]'
                      : 'h-1.5 w-1.5 shrink-0 rotate-45 bg-cobalt'
                  }
                />
              )}
              <span
                className={`font-mono text-[11.5px] tracking-[0.12em] transition-colors ${
                  active
                    ? overHeroMedia
                      ? 'font-medium text-[#FAF8F0]'
                      : 'font-medium text-ink'
                    : overHeroMedia
                      ? 'text-[#FAF8F0]/80 group-hover:text-[#FAF8F0]'
                      : 'text-ink-muted group-hover:text-ink'
                }`}
              >
                {sec.index}
              </span>
              <span
                className={`block transition-all duration-300 ${
                  overHeroMedia ? 'drop-shadow-[0_1px_5px_rgba(4,10,24,0.92)]' : ''
                } ${
                  active
                    ? overHeroMedia
                      ? 'h-[2px] w-5 bg-[#A8E4FF]'
                      : 'h-[2px] w-5 bg-cobalt'
                    : overHeroMedia
                      ? 'h-px w-2.5 bg-[#FAF8F0]/70 group-hover:w-4 group-hover:bg-[#FAF8F0]'
                      : 'h-px w-2.5 bg-hairline-strong group-hover:w-4 group-hover:bg-ink'
                }`}
              />
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
