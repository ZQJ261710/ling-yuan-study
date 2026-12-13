import { useRevealOnce } from './ScrollReveal';

interface EditorialSectionHeaderProps {
  index: string;
  spacedEn: string;
  zhTitle: string;
  subtitle?: string;
}

export function SectionTitle({
  index,
  spacedEn,
  zhTitle,
}: Omit<EditorialSectionHeaderProps, 'subtitle'>) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <h2 className="flex items-center gap-3 whitespace-nowrap font-display text-[clamp(1.8rem,4vw,3.4rem)] uppercase leading-none tracking-[-0.025em] text-ink sm:gap-5">
        <span className="font-mono text-[13px] tracking-[0.12em] text-cobalt">{index}</span>
        {spacedEn.replace(/\s+/g, '')}
      </h2>
      <span className="flex items-center gap-4 whitespace-nowrap font-mincho text-sm tracking-[0.16em] text-ink-secondary before:h-px before:w-7 before:bg-hairline-strong sm:text-base">
        {zhTitle}
      </span>
    </div>
  );
}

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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SectionTitle index={index} spacedEn={spacedEn} zhTitle={zhTitle} />
        {subtitle && (
          <p className="font-mincho text-[13px] tracking-[0.08em] text-ink-muted">{subtitle}</p>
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
