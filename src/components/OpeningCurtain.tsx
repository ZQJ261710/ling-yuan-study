import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface OpeningCurtainProps {
  onRevealStart: () => void;
}

/**
 * 简洁约 1 秒开屏仪式：
 * 象牙白幕布中央以 SVG stroke-dashoffset 轻快勾勒建筑细线与超宽字距 L I N G  Y U A N，
 * 随后幕布轻盈向上揭开，触发首屏文字从 blur(4px) → 0 清晰浮现。
 */
export default function OpeningCurtain({ onRevealStart }: OpeningCurtainProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const holdMs = prefersReduced ? 60 : 320;
    const revealTimer = window.setTimeout(() => {
      onRevealStart();
    }, prefersReduced ? 0 : 180);
    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, holdMs);

    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(hideTimer);
    };
  }, [onRevealStart]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="opening-curtain"
          initial={{ y: '0%' }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#F5F2E9] text-[#121826]"
          aria-hidden="true"
        >
          <div className="flex flex-col items-center gap-6 px-6">
            {/* SVG stroke-dashoffset 细线菱星与基准线 */}
            <svg viewBox="0 0 260 36" className="h-9 w-64 overflow-visible" fill="none">
              <motion.line
                x1="0"
                y1="18"
                x2="112"
                y2="18"
                stroke="#101828"
                strokeOpacity="0.45"
                strokeWidth="0.9"
                strokeDasharray="112"
                initial={{ strokeDashoffset: 112 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.line
                x1="260"
                y1="18"
                x2="148"
                y2="18"
                stroke="#101828"
                strokeOpacity="0.45"
                strokeWidth="0.9"
                strokeDasharray="112"
                initial={{ strokeDashoffset: 112 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.path
                d="M130 6 L142 18 L130 30 L118 18 Z"
                stroke="#7C5CBF"
                strokeWidth="1"
                strokeDasharray="68"
                initial={{ strokeDashoffset: 68 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.circle
                cx="130"
                cy="18"
                r="1.8"
                fill="#4F75C2"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.35 }}
              />
            </svg>

            <motion.div
              initial={{ opacity: 0, letterSpacing: '0.58em' }}
              animate={{ opacity: 1, letterSpacing: '0.42em' }}
              transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-lg font-light uppercase text-[#101828] sm:text-xl"
            >
              L I N G &nbsp; Y U A N
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.55 }}
              transition={{ duration: 0.45, delay: 0.25 }}
              className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#101828]"
            >
              ARCHIVE NO. 01 · SUNLIT STUDY
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
