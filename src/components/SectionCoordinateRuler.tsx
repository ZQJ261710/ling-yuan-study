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
  hidden: boolean;
  onNavigate: (id: SectionId, view: StudyMode) => void;
}

/**
 * 桌面端右侧极轻「空间坐标标尺」：
 * - 实时高亮当前所处章节编号与名称（如 01 / 03 · 角色档案与日常互动）
 * - 默认低透明度，悬停清晰；支持点击直达各章节；滚入深蓝美术馆暗房或台灯夜晚模式自动反色
 */
export default function SectionCoordinateRuler({
  mode,
  timeOfDay,
  activeSectionId,
  overDarkSection,
  hidden,
  onNavigate,
}: SectionCoordinateRulerProps) {
  if (hidden) return null;

  const sections = mode === 'companion' ? COMPANION_SECTIONS : SCHOLAR_SECTIONS;
  const maxIndex = String(sections.length - 1).padStart(2, '0');
  const current = sections.find((s) => s.id === activeSectionId) ?? sections[0];
  const invertDark = timeOfDay !== 'night' && overDarkSection;

  return (
    <aside
      data-hero-block="ruler"
      aria-label="章节空间坐标标尺"
      className={`fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 opacity-50 transition-all duration-300 hover:opacity-100 xl:flex 2xl:right-5 ${
        invertDark ? 'header-darkroom-invert' : ''
      }`}
    >
      {/* 当前章节坐标读数 */}
      <div className="mb-0.5 flex flex-col items-end text-right">
        <span className="font-mono text-[10px] tracking-[0.2em] text-cobalt">
          {current.index} / {maxIndex}
        </span>
        <span className="mt-0.5 max-w-[92px] truncate font-mincho text-[10px] tracking-[0.1em] text-ink-muted">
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
              <span className="pointer-events-none absolute right-full top-1/2 mr-2.5 -translate-y-1/2 whitespace-nowrap border border-hairline bg-canvas/95 px-2 py-0.5 font-mono text-[9px] tracking-[0.14em] text-ink opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                {sec.index} · {sec.zhTitle}
              </span>
              <span
                className={`font-mono text-[9px] tracking-[0.14em] transition-colors ${
                  active ? 'text-ink' : 'text-ink-faint group-hover:text-ink'
                }`}
              >
                {sec.index}
              </span>
              <span
                className={`block h-px transition-all duration-300 ${
                  active
                    ? 'w-5 bg-cobalt'
                    : 'w-2.5 bg-hairline-strong group-hover:w-4 group-hover:bg-ink'
                }`}
              />
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
