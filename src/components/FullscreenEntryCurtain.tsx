import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { SUMMER_HERO_ASSETS, assetUrl, type TimeOfDay } from '../data/lingyuanData';

export type OpeningEntryMode = 'full-choice' | 'mobile-auto' | 'quick-return';

interface FullscreenEntryCurtainProps {
  entryMode: OpeningEntryMode;
  timeOfDay: TimeOfDay;
  onEnterFullscreen: () => void;
  onRevealStart: () => void;
  onComplete: () => void;
}

type Stage = 'loading' | 'choice' | 'fading' | 'lifting';

const HERO_PRELOAD_SRCS = [
  SUMMER_HERO_ASSETS.bg,
  SUMMER_HERO_ASSETS.character,
  SUMMER_HERO_ASSETS.logo,
] as const;

const BAKED_GRAIN_URL = assetUrl('assets/textures/paper-grain-128.webp');
const EASE_SUBTLE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const FLYLEAF_LIFT_EASE = 'cubic-bezier(0.77, 0, 0.175, 1)';

function decodeImageAsset(src: string): Promise<void> {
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
 * 日系精装画册扉页开场（100% 不透明纯色画纸，85%+ 留白，零 HUD、零霓虹光晕、零底层重影）：
 * - 第一阶段：160px × 1px 实心墨线 + 11px 极简计数 00→100（保底 1.1s 缓动与真实 3 层 img.decode() 双条件就绪）
 * - 第二阶段（桌面首次会话）：同轴原地静谧切换为「进入全屏」与「窗口浏览」四字选项，静默支持 Enter / Esc
 * - 第三阶段：文字 200ms 柔和淡出后，整张 100% 不透明画纸扉页自下而上顺滑翻起（850ms），同步衔接盛夏铁道 4 层落位，结束后彻底卸载 DOM
 */
export default function FullscreenEntryCurtain({
  entryMode,
  timeOfDay,
  onEnterFullscreen,
  onRevealStart,
  onComplete,
}: FullscreenEntryCurtainProps) {
  const reducedMotion = useReducedMotion();
  const isNight = timeOfDay === 'night';
  const isQuickReturn = entryMode === 'quick-return';
  const liftDurationMs = reducedMotion ? 160 : isQuickReturn ? 620 : 850;
  const textFadeMs = reducedMotion ? 40 : isQuickReturn ? 80 : 200;

  const [stage, setStage] = useState<Stage>('loading');
  const [progress, setProgress] = useState<number>(() => (isQuickReturn ? 100 : 0));

  const revealTriggeredRef = useRef(false);
  const fadeTimerRef = useRef<number | null>(null);
  const cleanupTimerRef = useRef<number | null>(null);

  const triggerFlyleafLift = useCallback(
    (withFullscreen: boolean) => {
      if (revealTriggeredRef.current) return;
      revealTriggeredRef.current = true;

      // 在点击事件同步调用 requestFullscreen 保留浏览器手势激活（失败静默降级）
      if (withFullscreen) {
        onEnterFullscreen();
      }

      setStage('fading');
      fadeTimerRef.current = window.setTimeout(() => {
        setStage('lifting');
        onRevealStart();
        cleanupTimerRef.current = window.setTimeout(() => {
          onComplete();
        }, liftDurationMs + 40);
      }, textFadeMs);
    },
    [onEnterFullscreen, onRevealStart, onComplete, liftDurationMs, textFadeMs]
  );

  // 扉页覆盖期间锁定底层滚动，卸载时自动恢复
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
      if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);
    };
  }, []);

  // 第一阶段：保底 1.1s easeOutExpo 物理计数 + 真实 3 层核心图 img.decode() 双条件同步
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let settledTimer: number | null = null;

    if (isQuickReturn) {
      settledTimer = window.setTimeout(() => {
        if (!cancelled) triggerFlyleafLift(false);
      }, reducedMotion ? 20 : 120);
      return () => {
        cancelled = true;
        if (settledTimer !== null) window.clearTimeout(settledTimer);
      };
    }

    let decodedCount = 0;
    let allDecoded = false;

    const failsafeTimer = window.setTimeout(() => {
      allDecoded = true;
    }, 4500);

    HERO_PRELOAD_SRCS.forEach((src) => {
      decodeImageAsset(src).then(() => {
        if (cancelled) return;
        decodedCount += 1;
        if (decodedCount >= HERO_PRELOAD_SRCS.length) {
          allDecoded = true;
          window.clearTimeout(failsafeTimer);
        }
      });
    });

    const minDurationMs = reducedMotion ? 160 : 1120;
    const startTs = performance.now();
    let currentVal = 0;

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTs;
      const t = Math.min(1, elapsed / minDurationMs);
      const eased = t >= 1 ? 1 : 1 - Math.pow(2, -8 * t);

      let target = eased * 100;
      if (!allDecoded) {
        // 网速较慢时优雅停驻在 96% 等待图片真正解码就绪，绝不秒跳或假卡死
        target = Math.min(target, 96);
      }

      if (allDecoded && t >= 1) {
        currentVal += (100 - currentVal) * 0.36;
        if (currentVal >= 99.6) currentVal = 100;
      } else {
        currentVal = Math.max(currentVal, target);
      }

      setProgress(currentVal);

      if (currentVal >= 100 && allDecoded && t >= 1) {
        settledTimer = window.setTimeout(() => {
          if (cancelled) return;
          if (entryMode === 'full-choice') {
            setStage('choice');
          } else {
            triggerFlyleafLift(false);
          }
        }, reducedMotion ? 30 : 140);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(failsafeTimer);
      if (settledTimer !== null) window.clearTimeout(settledTimer);
    };
  }, [entryMode, isQuickReturn, reducedMotion, triggerFlyleafLift]);

  // 第二阶段静默支持 Enter 进入全屏 / Esc 窗口浏览（不在画面印任何快捷键字样）
  useEffect(() => {
    if (stage !== 'choice') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerFlyleafLift(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        triggerFlyleafLift(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, triggerFlyleafLift]);

  const roundedPct = Math.min(100, Math.round(progress));
  const contentHidden = stage === 'fading' || stage === 'lifting';
  const isLifting = stage === 'lifting';

  const bgColor = isNight ? '#090E1A' : '#F6F3EB';
  const inkColor = isNight ? '#F4F1EA' : '#121826';
  const railTrackColor = isNight ? 'rgba(244, 241, 234, 0.16)' : 'rgba(18, 24, 38, 0.14)';
  const railFillColor = isNight ? '#F4F1EA' : '#1B3578';

  return (
    <div
      data-opening-prologue="true"
      data-opening-stage={stage}
      data-opening-mode={entryMode}
      data-opening-theme={isNight ? 'night' : 'day'}
      role={stage === 'choice' ? 'dialog' : 'status'}
      aria-modal={stage === 'choice' ? 'true' : undefined}
      aria-label="LING YUAN 零源画册扉页"
      className="fixed inset-0 z-[85] flex select-none items-center justify-center overflow-hidden will-change-transform"
      style={{
        backgroundColor: bgColor,
        color: inkColor,
        opacity: 1,
        transform: isLifting ? 'translate3d(0, -100%, 0)' : 'translate3d(0, 0, 0)',
        transition: `transform ${liftDurationMs}ms ${FLYLEAF_LIFT_EASE}`,
      }}
    >
      {/* 极微弱静态预烘焙棉纸肌理（零滤镜、零发光） */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `url("${BAKED_GRAIN_URL}")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '128px 128px',
          opacity: isNight ? 0.036 : 0.032,
          mixBlendMode: isNight ? 'screen' : 'multiply',
        }}
      />

      {/* 唯一居中排印重心（约 85%+ 纯净留白） */}
      <div
        className="relative z-10 flex w-full max-w-[440px] flex-col items-center px-6 text-center transition-opacity ease-out"
        style={{
          opacity: contentHidden ? 0 : 1,
          transitionDuration: `${textFadeMs}ms`,
        }}
      >
        <h1
          className="pl-[0.24em] font-display font-light uppercase leading-none tracking-[0.24em]"
          style={{
            fontSize: 'clamp(2rem, 3.6vw, 3.2rem)',
            color: inkColor,
          }}
        >
          LING YUAN
        </h1>

        <p
          className="mt-3 pl-[0.45em] font-mincho text-[13px] tracking-[0.45em]"
          style={{ color: inkColor, opacity: 0.55 }}
        >
          零源
        </p>

        {/* 固定高度同轴切换区：标题纹丝不动，第一阶段精细墨线与第二阶段四字选项在此原地静谧交替 */}
        <div className="mt-9 flex min-h-[88px] w-full flex-col items-center justify-start">
          <AnimatePresence mode="wait">
            {stage === 'loading' ? (
              <motion.div
                key="flyleaf-loading"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.1 : 0.28, ease: EASE_SUBTLE }}
                className="flex flex-col items-center pt-3"
              >
                <div
                  aria-hidden="true"
                  className="h-px w-[160px] overflow-hidden"
                  style={{ backgroundColor: railTrackColor }}
                >
                  <div
                    data-opening-rail="true"
                    className="h-full w-full origin-left will-change-transform"
                    style={{
                      backgroundColor: railFillColor,
                      transform: `scaleX(${Math.max(0.005, progress / 100).toFixed(4)})`,
                    }}
                  />
                </div>
                <span
                  data-opening-counter="true"
                  className="mt-3.5 pl-[0.2em] font-mono text-[11px] tracking-[0.2em]"
                  style={{
                    color: inkColor,
                    opacity: 0.45,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {String(roundedPct).padStart(2, '0')}
                </span>
              </motion.div>
            ) : (
              <motion.div
                key="flyleaf-choice"
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.1 : 0.34, ease: EASE_SUBTLE }}
                className="flex flex-col items-center"
              >
                <p
                  className="font-mincho text-[12.5px] tracking-[0.12em]"
                  style={{ color: inkColor, opacity: 0.55 }}
                >
                  以全屏画幅打开，获得完整视差体验
                </p>

                <div className="mt-5 flex items-center justify-center gap-6">
                  <button
                    type="button"
                    onClick={() => triggerFlyleafLift(true)}
                    className={`inline-flex h-[40px] items-center justify-center whitespace-nowrap px-7 font-mincho text-[13px] tracking-[0.15em] transition-all duration-200 active:scale-[0.985] ${
                      isNight
                        ? 'bg-[#F4F1EA] text-[#090E1A] hover:bg-[#E2DDD2]'
                        : 'bg-[#1B3578] text-[#F6F3EB] hover:bg-[#14285E]'
                    }`}
                  >
                    进入全屏
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerFlyleafLift(false)}
                    className="group inline-flex h-[40px] items-center justify-center whitespace-nowrap font-mincho text-[13px] tracking-[0.15em] opacity-65 transition-opacity duration-200 hover:opacity-100"
                    style={{ color: inkColor }}
                  >
                    <span className="ink-link-underline pb-0.5">窗口浏览</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
