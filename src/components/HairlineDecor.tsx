import { motion } from 'framer-motion';
import type { AhogeMood } from '../data/lingyuanData';

/**
 * 极简 1px 单色呆毛情绪折线（随互动自然翘起 / 绷直 / 耷拉）
 */
export function AhogeMoodMark({ mood }: { mood: AhogeMood }) {
  const pathByMood: Record<AhogeMood, string> = {
    happy: 'M10 18 C8 11, 6.5 4, 13.2 2.4 C17 1.5, 19 6, 15.6 8.4',
    focused: 'M10 18 C10 12, 10 6.5, 10.4 2',
    shy: 'M10 18 C9.2 12.5, 13.5 10.2, 17.8 12.6 C19.8 13.6, 19.2 16, 16.8 16.4',
  };

  return (
    <svg viewBox="0 0 22 20" className="h-4 w-4 shrink-0 overflow-visible" aria-hidden="true">
      <motion.path
        d={pathByMood[mood]}
        fill="none"
        stroke={mood === 'shy' ? '#FDA4AF' : '#6D28D9'}
        strokeWidth="1.35"
        strokeLinecap="round"
        initial={false}
        animate={{ d: pathByMood[mood] }}
        transition={{ type: 'spring', stiffness: 230, damping: 18 }}
      />
    </svg>
  );
}

/**
 * 画片内极简 1px 细线菱形互动锚点（克制无发光）
 */
export function DiamondAnchorMark({ active }: { active?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
      <rect
        x="10"
        y="3"
        width="9.9"
        height="9.9"
        transform="rotate(45 10 3)"
        fill={active ? 'rgba(109, 40, 217, 0.24)' : 'rgba(255, 253, 245, 0.8)'}
        stroke={active ? '#6D28D9' : '#1E293B'}
        strokeWidth="1"
      />
      <circle cx="10" cy="10" r="1.5" fill={active ? '#6D28D9' : '#1E293B'} />
    </svg>
  );
}

/**
 * 3 根极简 1px 跳动环境音声纹细线
 */
export function AudioWaveBars({ active }: { active: boolean }) {
  return (
    <span className="inline-flex h-3 items-end gap-[2px]" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className={`block w-[1.25px] ${active ? 'bg-nebula-deep' : 'bg-ink/30'}`}
          animate={
            active
              ? {
                  height:
                    i === 0
                      ? ['4px', '10px', '5px']
                      : i === 1
                        ? ['9px', '4px', '12px']
                        : ['5px', '11px', '4px'],
                }
              : { height: i === 1 ? '6px' : '4px' }
          }
          transition={
            active
              ? { duration: 1.05 + i * 0.22, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.2 }
          }
        />
      ))}
    </span>
  );
}

/**
 * 复古相角（1px 单色细线折角，用于画册左页装裱）
 */
export function VintagePhotoCorners() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-1 -top-1 h-3.5 w-3.5 border-l-[1.5px] border-t-[1.5px] border-ink/50"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-1 -top-1 h-3.5 w-3.5 border-r-[1.5px] border-t-[1.5px] border-ink/50"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 -left-1 h-3.5 w-3.5 border-b-[1.5px] border-l-[1.5px] border-ink/50"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 -right-1 h-3.5 w-3.5 border-b-[1.5px] border-r-[1.5px] border-ink/50"
      />
    </>
  );
}

export function CloseHairline({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
    >
      <path d="M3 3L13 13M13 3L3 13" strokeLinecap="square" />
    </svg>
  );
}

export function CheckHairline({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden="true"
    >
      <path d="M3 8.5L6.5 12L13.5 4.5" strokeLinecap="square" />
    </svg>
  );
}

export function CopyHairline({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      aria-hidden="true"
    >
      <rect x="5.5" y="5.5" width="7.5" height="7.5" />
      <path d="M3 10.5V3H10.5" />
    </svg>
  );
}
