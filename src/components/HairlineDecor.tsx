import { motion } from 'framer-motion';
import type { AhogeMood } from '../data/lingyuanData';

/**
 * 极简 1px 单色呆毛情绪折线（仅用于对话栏署名旁，随互动轻轻摆动）
 */
export function AhogeMoodMark({ mood }: { mood: AhogeMood }) {
  const pathByMood: Record<AhogeMood, string> = {
    happy: 'M10 18 C8 11, 6 4, 13 2.5 C17 1.5, 19 6, 15.5 8.5',
    focused: 'M10 18 C10 12, 10 6.5, 10.5 2',
    shy: 'M10 18 C9 12.5, 13.5 10, 18 12.5 C20 13.5, 19.5 16, 17 16.5',
  };

  return (
    <svg
      viewBox="0 0 22 20"
      className="h-4 w-4 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <motion.path
        d={pathByMood[mood]}
        fill="none"
        stroke={mood === 'shy' ? '#FDA4AF' : '#6D28D9'}
        strokeWidth="1.35"
        strokeLinecap="round"
        initial={false}
        animate={{ d: pathByMood[mood] }}
        transition={{ type: 'spring', stiffness: 220, damping: 18 }}
      />
    </svg>
  );
}

/**
 * 画框内极简 1px 细线菱形锚点（克制无发光、不遮挡画面）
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
        fill={active ? 'rgba(109, 40, 217, 0.22)' : 'rgba(255, 253, 245, 0.72)'}
        stroke={active ? '#6D28D9' : '#1E293B'}
        strokeWidth="1"
      />
      <circle
        cx="10"
        cy="10"
        r="1.6"
        fill={active ? '#6D28D9' : '#28354B'}
      />
    </svg>
  );
}

/**
 * 画册内框四角的 1px 极简角标细线
 */
export function CornerHairlines() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-2 top-2 h-2.5 w-2.5 border-l border-t border-ink/35"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-2 h-2.5 w-2.5 border-r border-t border-ink/35"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b border-l border-ink/35"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r border-ink/35"
      />
    </>
  );
}

export function CloseHairline({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <path d="M3 3L13 13M13 3L3 13" strokeLinecap="square" />
    </svg>
  );
}

export function CheckHairline({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <path d="M3 8.5L6.5 12L13.5 4.5" strokeLinecap="square" />
    </svg>
  );
}

export function CopyHairline({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.15" aria-hidden="true">
      <rect x="5.5" y="5.5" width="7.5" height="7.5" />
      <path d="M3 10.5V3H10.5" />
    </svg>
  );
}
