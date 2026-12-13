import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CrosshairMark, FullscreenHairline } from './HairlineDecor';

interface FullscreenEntryCurtainProps {
  open: boolean;
  onEnterFullscreen: () => void;
  onBrowseWindowed: () => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * 日系特设站仪式感「开屏全屏选择序幕」：
 * - 仅桌面端首次会话且支持原生 Fullscreen API 时出现（sessionStorage 记忆不重复打扰）
 * - 深午夜半透磨砂幕布隐约透出背后盛夏铁道主视觉，零圆角 1px 印刷建筑细线排印
 * - 支持「进入全屏体验」（同步调用 requestFullscreen 并静默兜底）、「直接窗口浏览」及 Esc 关闭
 */
export default function FullscreenEntryCurtain({
  open,
  onEnterFullscreen,
  onBrowseWindowed,
}: FullscreenEntryCurtainProps) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBrowseWindowed();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onBrowseWindowed]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="fullscreen-entry-curtain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fs-prologue-title"
          aria-describedby="fs-prologue-desc"
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.15 : 0.48, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-[85] flex items-center justify-center px-6"
          style={{
            backgroundColor: 'rgba(8, 13, 26, 0.72)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
          }}
        >
          {/* 四角极细建筑标尺定位点（贴合日系画册展陈语言） */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-6 text-[#FAF8F0]/35 sm:inset-9"
          >
            <CrosshairMark className="absolute left-0 top-0 h-3 w-3" />
            <CrosshairMark className="absolute right-0 top-0 h-3 w-3" />
            <CrosshairMark className="absolute bottom-0 left-0 h-3 w-3" />
            <CrosshairMark className="absolute bottom-0 right-0 h-3 w-3" />
          </div>

          {/* 居中零圆角极简引导区 */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: reducedMotion ? 0.15 : 0.52, ease: EASE_OUT_EXPO }}
            className="relative w-full max-w-[560px] border border-[#FAF8F0]/25 bg-[#080D1A]/45 px-8 py-10 text-center text-[#FAF8F0] sm:px-12 sm:py-12"
          >
            {/* 上下 1px 细线菱星微饰 */}
            <div className="flex items-center justify-center gap-4">
              <span aria-hidden="true" className="h-px w-10 bg-[#FAF8F0]/30" />
              <p className="font-mono text-[11.5px] uppercase tracking-[0.26em] text-[#8CD4FF]">
                00 · LING YUAN EXHIBITION
              </p>
              <span aria-hidden="true" className="h-px w-10 bg-[#FAF8F0]/30" />
            </div>

            <h1
              id="fs-prologue-title"
              className="mt-6 font-display text-[38px] font-light uppercase leading-none tracking-[0.26em] text-[#FAF8F0] sm:text-[46px]"
            >
              LING YUAN
            </h1>

            <div className="mx-auto mt-6 h-px w-16 bg-[#FAF8F0]/25" aria-hidden="true" />

            <p
              id="fs-prologue-desc"
              className="mx-auto mt-6 max-w-[420px] font-mincho text-[14.5px] leading-7 tracking-[0.08em] text-[#FAF8F0]/90 sm:text-[15.5px]"
            >
              建议使用全屏模式浏览，以获得完整画幅与视差体验
            </p>

            {/* 并排零圆角高对比双操作按钮 */}
            <div className="mt-9 flex flex-col items-stretch justify-center gap-3.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onEnterFullscreen}
                className="btn-primary-cobalt inline-flex h-[48px] items-center justify-center gap-2.5 whitespace-nowrap px-7 font-mincho text-[14px] font-medium tracking-[0.14em]"
                style={{
                  backgroundColor: '#1B3578',
                  borderColor: 'rgba(156, 214, 255, 0.5)',
                  color: '#FAF8F0',
                }}
              >
                <FullscreenHairline isFullscreen={false} className="h-3.5 w-3.5" />
                <span>进入全屏体验</span>
              </button>

              <button
                type="button"
                onClick={onBrowseWindowed}
                className="btn-secondary-press inline-flex h-[48px] items-center justify-center whitespace-nowrap border border-[#FAF8F0]/65 bg-transparent px-7 font-mincho text-[14px] tracking-[0.14em] text-[#FAF8F0] transition-colors hover:border-[#FAF8F0] hover:bg-[#FAF8F0] hover:text-[#080D1A]"
              >
                直接窗口浏览
              </button>
            </div>

            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-[#FAF8F0]/50">
              PRESS ESC TO CONTINUE WINDOWED
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
