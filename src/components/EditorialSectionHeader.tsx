import { CrosshairMark } from './HairlineDecor';
import { useRevealOnce } from './ScrollReveal';

interface EditorialSectionHeaderProps {
  index: string;
  spacedEn: string;
  zhTitle: string;
  subtitle?: string;
}

/**
 * 统一超大双语策展章节头（克制 1 句编目副标 + 滚动触发 1px 细线伸展）
 */
export default function EditorialSectionHeader({
  index,
  spacedEn,
  zhTitle,
  subtitle,
}: EditorialSectionHeaderProps) {
  const { ref, visible } = useRevealOnce<HTMLElement>();

  return (
    <header
      ref={ref}
      className="mb-10 md:mb-14"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 14px, 0)',
        transitionProperty: 'opacity, transform',
        transitionDuration: '620ms',
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 sm:gap-x-5">
          <span className="shrink-0 font-display text-3xl font-light tracking-[0.1em] text-cobalt sm:text-5xl md:text-6xl">
            {index}
          </span>
          <h2 className="whitespace-nowrap font-display text-2xl font-light uppercase tracking-[0.18em] text-ink sm:text-4xl sm:tracking-[0.28em] md:text-[2.8rem] md:tracking-[0.34em]">
            {spacedEn.replace(/\s+/g, '')}
          </h2>
          <span className="whitespace-nowrap font-mincho text-sm tracking-[0.24em] text-ink-muted sm:text-base sm:tracking-[0.28em]">
            / {zhTitle}
          </span>
        </div>

        {subtitle && (
          <div className="flex items-center gap-2 text-xs tracking-[0.14em] text-ink-muted">
            <CrosshairMark className="h-2.5 w-2.5 shrink-0 text-ink-faint" />
            <span className="font-mincho">{subtitle}</span>
          </div>
        )}
      </div>

      {/* 滚动触发 1px 细线从左向右伸展 */}
      <div
        className="mt-5 h-px w-full bg-hairline"
        style={{
          transformOrigin: 'left',
          transform: visible ? 'scaleX(1)' : 'scaleX(0)',
          transitionProperty: 'transform',
          transitionDuration: '820ms',
          transitionDelay: '80ms',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </header>
  );
}
