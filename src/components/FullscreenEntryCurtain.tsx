import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { SUMMER_HERO_ASSETS } from '../data/lingyuanData';
import { CrosshairMark, FullscreenHairline } from './HairlineDecor';

interface FullscreenEntryCurtainProps {
  open: boolean;
  onEnterFullscreen: () => void;
  onBrowseWindowed: () => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];
const HERO_PRELOAD_LIST = [
  SUMMER_HERO_ASSETS.bg,
  SUMMER_HERO_ASSETS.character,
  SUMMER_HERO_ASSETS.logo,
];

function decodeHeroImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    const done = () => resolve();
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(done, done);
      } else {
        done();
      }
    };
    img.onerror = done;
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        img.decode().then(done, done);
      } else {
        done();
      }
    }
  });
}

/**
 * 日系特设站仪式感「开屏全屏选择序幕」+ 首屏 3 层核心图静默解码预加载：
 * - 仅桌面端首次会话且支持原生 Fullscreen API 时出现（sessionStorage 记忆不重复打扰）
 * - 后台静默调用 img.decode() 预热 bg / character / logo，底部配 1px 极细加载进度条
 * - 图片就绪前按钮呈轻柔过渡态，点击即刻确保完整无撕裂画幅显现；退场后 DOM 彻底卸载零常驻模糊开销
 */
export default function FullscreenEntryCurtain({
  open,
  onEnterFullscreen,
  onBrowseWindowed,
}: FullscreenEntryCurtainProps) {
  const reducedMotion = useReducedMotion();
  const [loadedCount, setLoadedCount] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);

  // 后台静默预加载并解码首屏 3 张核心分层图（含安全超时兜底，绝不卡死）
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let completed = 0;

    const markReady = () => {
      if (cancelled) return;
      setLoadedCount(HERO_PRELOAD_LIST.length);
      setAssetsReady(true);
    };

    const safetyTimer = window.setTimeout(markReady, 3200);

    HERO_PRELOAD_LIST.forEach((src) => {
      decodeHeroImage(src).then(() => {
        if (cancelled) return;
        completed += 1;
        setLoadedCount(completed);
        if (completed >= HERO_PRELOAD_LIST.length) {
          window.clearTimeout(safetyTimer);
          setAssetsReady(true);
        }
      });
    });

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
    };
  }, [open]);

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

  const progress = assetsReady
    ? 1
    : Math.min(0.92, 0.14 + (loadedCount / HERO_PRELOAD_LIST.length) * 0.78);

  const handleClickEnterFullscreen = () => {
    // 始终在点击事件内同步触发全屏请求与退场（保留浏览器点击手势权限）
    onEnterFullscreen();
  };

  const handleClickWindowed = () => {
    onBrowseWindowed();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="fullscreen-entry-curtain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fs-prologue-title"
          aria-describedby="fs-prologue-desc"
          aria-busy={!assetsReady}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.15 : 0.44, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-[85] flex items-center justify-center px-6"
          style={{
            backgroundColor: 'rgba(8, 13, 26, 0.74)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          {/* 四角极细建筑标尺定位点 */}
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
            transition={{ duration: reducedMotion ? 0.15 : 0.48, ease: EASE_OUT_EXPO }}
            className="relative w-full max-w-[560px] border border-[#FAF8F0]/25 bg-[#080D1A]/50 px-8 pb-9 pt-10 text-center text-[#FAF8F0] sm:px-12 sm:pb-10 sm:pt-12"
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

            {/* 并排零圆角高对比双操作按钮（图片解码就绪前呈现轻柔就绪过渡态） */}
            <div
              className={`mt-9 flex flex-col items-stretch justify-center gap-3.5 transition-opacity duration-300 sm:flex-row sm:items-center ${
                assetsReady ? 'opacity-100' : 'opacity-65'
              }`}
            >
              <button
                type="button"
                onClick={handleClickEnterFullscreen}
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
                onClick={handleClickWindowed}
                className="btn-secondary-press inline-flex h-[48px] items-center justify-center whitespace-nowrap border border-[#FAF8F0]/65 bg-transparent px-7 font-mincho text-[14px] tracking-[0.14em] text-[#FAF8F0] transition-colors hover:border-[#FAF8F0] hover:bg-[#FAF8F0] hover:text-[#080D1A]"
              >
                直接窗口浏览
              </button>
            </div>

            {/* 底部 1px 极细静默加载进度条与就绪提示 */}
            <div className="mt-8">
              <div
                aria-hidden="true"
                className="h-px w-full overflow-hidden bg-[#FAF8F0]/15"
              >
                <div
                  data-prologue-progress="true"
                  className="h-full w-full origin-left bg-[#8CD4FF] transition-transform duration-300 ease-out"
                  style={{ transform: `scaleX(${progress.toFixed(3)})` }}
                />
              </div>
              <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#FAF8F0]/55">
                {assetsReady
                  ? 'READY · PRESS ESC TO CONTINUE WINDOWED'
                  : `PREPARING STAGE · 0${Math.min(HERO_PRELOAD_LIST.length, loadedCount)} / 0${HERO_PRELOAD_LIST.length}`}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
