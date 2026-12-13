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
  onNavigate: (id: SectionId, view: StudyMode) => void;
}

/**
 * 桌面端右侧清晰「空间坐标标尺」：
 * - 实时高亮当前所处章节编号与名称（>= 11.5px 高可读对比度，彻底解决字迹过淡）
 * - 支持点击直达各章节；盛夏铁道满屏首屏与深蓝美术馆暗房自动反白；StandBy 专注运行态柔和退隐
 */
export default function SectionCoordinateRuler({
  mode,
  timeOfDay,
  activeSectionId,
  overDarkSection,
  overHeroMedia = false,
  hidden,
  focusDimmed = false,
  onNavigate,
}: SectionCoordinateRulerProps) {
  if (hidden) return null;

  const sections = mode === 'companion' ? COMPANION_SECTIONS : SCHOLAR_SECTIONS;
  const maxIndex = String(sections.length - 1).padStart(2, '0');
  const current = sections.find((s) => s.id === activeSectionId) ?? sections[0];
  const invertDark = !overHeroMedia && timeOfDay !== 'night' && overDarkSection;

  return (
    <aside
      data-hero-block="ruler"
      aria-label="章节空间坐标标尺"
      className={`fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3.5 transition-all duration-300 hover:opacity-100 xl:flex 2xl:right-6 ${
        overHeroMedia
          ? 'header-over-summer [text-shadow:0_1px_8px_rgba(4,10,24,0.95),0_0_16px_rgba(4,10,24,0.68)]'
          : invertDark
            ? 'header-darkroom-invert'
            : ''
      } ${focusDimmed ? 'opacity-[0.16]' : overHeroMedia ? 'opacity-85' : 'opacity-90'}`}
    >
      {/* 当前章节坐标读数（>= 11.5px 高对比可读） */}
      <div className="mb-0.5 flex flex-col items-end text-right">
        <span
          className={`font-mono text-[12px] font-medium tracking-[0.16em] ${
            overHeroMedia ? 'text-[#A8E4FF]' : 'text-cobalt'
          }`}
        >
          {current.index} / {maxIndex}
        </span>
        <span
          className={`mt-1 max-w-[104px] truncate font-mincho text-[11.5px] tracking-[0.08em] ${
            overHeroMedia ? 'text-[#FAF8F0]' : 'text-ink-secondary'
          }`}
        >
          {current.zhTitle}
        </span>
      </div>

      {/* 极细水平刻度尺 */}
      <nav aria-label="快捷章节跳转" className="flex flex-col items-end gap-2.5">
        {sections.map((sec) => {
          const active = sec.id === current.id;
          return (
            <button
              key={`${mode}-${sec.id}`}
              type="button"
              onClick={() => onNavigate(sec.id, sec.view)}
              aria-current={active ? 'location' : undefined}
              aria-label={`前往 ${sec.index} ${sec.zhTitle}`}
              className="group relative flex items-center justify-end gap-2 py-0.5 text-right"
            >
              <span className="pointer-events-none absolute right-full top-1/2 mr-2.5 -translate-y-1/2 whitespace-nowrap border border-hairline-strong bg-canvas px-2.5 py-1 font-mincho text-[11.5px] tracking-[0.12em] text-ink opacity-0 shadow-sm transition-opacity duration-200 [text-shadow:none] group-hover:opacity-100 group-focus-visible:opacity-100">
                {sec.index} · {sec.zhTitle}
              </span>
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
                      ? 'h-[1.5px] w-6 bg-[#A8E4FF]'
                      : 'h-[1.5px] w-6 bg-cobalt'
                    : overHeroMedia
                      ? 'h-px w-3 bg-[#FAF8F0]/70 group-hover:w-5 group-hover:bg-[#FAF8F0]'
                      : 'h-px w-3 bg-hairline-strong group-hover:w-5 group-hover:bg-ink'
                }`}
              />
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
