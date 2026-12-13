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
        stroke={mood === 'shy' ? 'var(--accent-blush)' : 'var(--accent-violet)'}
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
 * 画片内极简 1px 细线菱形互动锚点（昼夜极性自适应）
 */
export function DiamondAnchorMark({ active, night }: { active?: boolean; night?: boolean }) {
  const strokeColor = active
    ? 'var(--accent-violet)'
    : night
      ? 'rgba(242, 244, 250, 0.88)'
      : '#101828';
  const fillColor = active
    ? night
      ? 'rgba(182, 156, 245, 0.28)'
      : 'rgba(124, 92, 191, 0.22)'
    : night
      ? 'rgba(11, 17, 32, 0.62)'
      : 'rgba(250, 248, 240, 0.82)';

  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
      <rect
        x="10"
        y="3"
        width="9.9"
        height="9.9"
        transform="rotate(45 10 3)"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="1"
      />
      <circle cx="10" cy="10" r="1.45" fill={strokeColor} />
    </svg>
  );
}

/**
 * 3 根极简跳动环境音声纹细线（支持 header 高辨识居中态与面板紧凑态）
 */
export function AudioWaveBars({
  active,
  size = 'md',
}: {
  active: boolean;
  size?: 'sm' | 'md';
}) {
  const isMd = size === 'md';
  return (
    <span
      className={`inline-flex items-center justify-center ${
        isMd ? 'h-4 gap-[3px]' : 'h-3.5 gap-[2.5px]'
      }`}
      aria-hidden="true"
    >
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className={`block transition-colors duration-300 ${
            isMd ? 'w-[2px]' : 'w-[1.5px]'
          }`}
          style={{
            backgroundColor: active ? 'var(--accent-blue)' : 'var(--ink-primary)',
            opacity: active ? 1 : 0.9,
          }}
          animate={
            active
              ? {
                  height: isMd
                    ? i === 0
                      ? ['6px', '14px', '7px']
                      : i === 1
                        ? ['13px', '6px', '15px']
                        : ['7px', '13px', '6px']
                    : i === 0
                      ? ['4px', '11px', '5px']
                      : i === 1
                        ? ['10px', '4px', '12px']
                        : ['5px', '11px', '4px'],
                }
              : {
                  height: isMd
                    ? i === 1
                      ? '13px'
                      : i === 0
                        ? '7px'
                        : '10px'
                    : i === 1
                      ? '9px'
                      : '5px',
                }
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
 * 极简 1px 观画取景框线稿（用于首屏「纯净」视图按钮）
 */
export function PureViewHairline({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      aria-hidden="true"
    >
      <path d="M2 5.5V2H5.5M10.5 2H14V5.5M14 10.5V14H10.5M5.5 14H2V10.5" strokeLinecap="square" />
      <circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * 极简 1px 全屏 / 退出全屏取景角标线稿
 */
export function FullscreenHairline({
  isFullscreen,
  className = 'h-3.5 w-3.5',
}: {
  isFullscreen: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
    >
      {isFullscreen ? (
        <path
          d="M5.5 2V5.5H2M10.5 2V5.5H14M14 10.5H10.5V14M2 10.5H5.5V14"
          strokeLinecap="square"
        />
      ) : (
        <path
          d="M2 5.5V2H5.5M10.5 2H14V5.5M14 10.5V14H10.5M5.5 14H2V10.5"
          strokeLinecap="square"
        />
      )}
    </svg>
  );
}

/**
 * 建筑排版极细十字准星（+）
 */
export function CrosshairMark({ className = 'h-3 w-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="0.9"
      aria-hidden="true"
    >
      <path d="M6 0.5V11.5M0.5 6H11.5" />
    </svg>
  );
}

export function CloseHairline({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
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
      strokeWidth="1.25"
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
      strokeWidth="1.1"
      aria-hidden="true"
    >
      <rect x="5.5" y="5.5" width="7.5" height="7.5" />
      <path d="M3 10.5V3H10.5" />
    </svg>
  );
}

/**
 * 博朗风格极简 1px 机械齿轮线稿（用于渐进式披露「设置」触发器，替代 Lucide/Emoji）
 */
export function GearHairline({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="2.6" />
      <circle cx="8" cy="8" r="5.3" strokeDasharray="1.8 1.5" />
      <path d="M8 1.1V2.6M8 13.4V14.9M1.1 8H2.6M13.4 8H14.9M3.1 3.1L4.2 4.2M11.8 11.8L12.9 12.9M12.9 3.1L11.8 4.2M4.2 11.8L3.1 12.9" />
    </svg>
  );
}

/**
 * 印刷样张四角裁切十字微标（Crop Marks），营造日系精装画集装裱精密度
 */
export function CropCornerMarks() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute -inset-2.5 z-10 text-ink opacity-35">
      {/* 左上 */}
      <svg viewBox="0 0 12 12" className="absolute left-0 top-0 h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="0.9">
        <path d="M0 4.5H4.5V0" />
      </svg>
      {/* 右上 */}
      <svg viewBox="0 0 12 12" className="absolute right-0 top-0 h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="0.9">
        <path d="M12 4.5H7.5V0" />
      </svg>
      {/* 左下 */}
      <svg viewBox="0 0 12 12" className="absolute bottom-0 left-0 h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="0.9">
        <path d="M0 7.5H4.5V12" />
      </svg>
      {/* 右下 */}
      <svg viewBox="0 0 12 12" className="absolute bottom-0 right-0 h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="0.9">
        <path d="M12 7.5H7.5V12" />
      </svg>
    </div>
  );
}
