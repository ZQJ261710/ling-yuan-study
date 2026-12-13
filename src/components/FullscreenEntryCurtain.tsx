import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { SUMMER_HERO_ASSETS } from '../data/lingyuanData';
import { FullscreenHairline } from './HairlineDecor';

export type OpeningEntryMode = 'full-choice' | 'mobile-auto' | 'quick-return';

interface FullscreenEntryCurtainProps {
  entryMode: OpeningEntryMode;
  onEnterFullscreen: () => void;
  onRevealStart: () => void;
  onComplete: () => void;
}

type Stage = 'loading' | 'choice' | 'revealing';

const HERO_LAYERS = [
  { key: 'bg', code: '01 BG', src: SUMMER_HERO_ASSETS.bg },
  { key: 'char', code: '02 CHAR', src: SUMMER_HERO_ASSETS.character },
  { key: 'logo', code: '03 LOGO', src: SUMMER_HERO_ASSETS.logo },
] as const;

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPLIT_EASE_CSS = 'cubic-bezier(0.76, 0, 0.24, 1)';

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

function CornerBracket({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  const pathByPos: Record<typeof pos, string> = {
    tl: 'M0.5 14V0.5H14',
    tr: 'M0 0.5H13.5V14',
    bl: 'M0.5 0V13.5H14',
    br: 'M13.5 0V13.5H0',
  };
  return (
    <svg
      viewBox="0 0 14 14"
      className="h-3.5 w-3.5 shrink-0 text-[#8CD4FF]/70"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
    >
      <path d={pathByPos[pos]} />
    </svg>
  );
}

/**
 * 顶级日系 MV 特设站全视口三段式开场演出（彻底无弹窗盒）：
 * - 第一阶段（loading）：全视口取景器 + 保底 1.2s easeOutExpo 物理计数 00→100 + 真实首屏 3 层 img.decode() 双条件就绪 + 全宽青色光轨
 * - 第二阶段（choice · 仅桌面端首次会话）：100 上滑收起，同轴无缝展开无框建筑感全屏入场触发条（01 ENTER FULLSCREEN）与无框底线（02 直接窗口浏览），支持 Enter/Esc
 * - 第三阶段（revealing）：沿青色光轨上下剧场幕布对开撤离（750ms），同步触发首屏 4 层铁道景深镜头落位，结束后彻底卸载整个 DOM 树
 */
export default function FullscreenEntryCurtain({
  entryMode,
  onEnterFullscreen,
  onRevealStart,
  onComplete,
}: FullscreenEntryCurtainProps) {
  const reducedMotion = useReducedMotion();
  const isQuickReturn = entryMode === 'quick-return';
  const splitDurationMs = reducedMotion ? 160 : isQuickReturn ? 550 : 750;

  const [stage, setStage] = useState<Stage>(() => (isQuickReturn ? 'loading' : 'loading'));
  const [progress, setProgress] = useState<number>(() => (isQuickReturn ? 82 : 0));
  const [decodedFlags, setDecodedFlags] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);

  const revealTriggeredRef = useRef(false);
  const cleanupTimerRef = useRef<number | null>(null);

  const triggerSplitReveal = useCallback(
    (withFullscreen: boolean) => {
      if (revealTriggeredRef.current) return;
      revealTriggeredRef.current = true;
      if (withFullscreen) {
        onEnterFullscreen();
      }
      setStage('revealing');
      onRevealStart();
      cleanupTimerRef.current = window.setTimeout(() => {
        onComplete();
      }, splitDurationMs + 50);
    },
    [onEnterFullscreen, onRevealStart, onComplete, splitDurationMs]
  );

  // 锁定底层滚动直至剧场拉幕结束卸载
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      if (cleanupTimerRef.current !== null) {
        window.clearTimeout(cleanupTimerRef.current);
      }
    };
  }, []);

  // 第一阶段：双条件真实解码 + 保底 1.2s easeOutExpo rAF 计数（或同会话快速 0.55s 拉幕）
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let settledTimer: number | null = null;

    if (isQuickReturn) {
      // 同会话刷新：利落微停一帧后直接执行 0.55s 上下对开拉幕，不反复打扰
      setProgress(100);
      settledTimer = window.setTimeout(() => {
        if (!cancelled) triggerSplitReveal(false);
      }, reducedMotion ? 20 : 90);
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

    HERO_LAYERS.forEach((layer, index) => {
      decodeImageAsset(layer.src).then(() => {
        if (cancelled) return;
        decodedCount += 1;
        setDecodedFlags((prev) => {
          const next: [boolean, boolean, boolean] = [...prev];
          next[index] = true;
          return next;
        });
        if (decodedCount >= HERO_LAYERS.length) {
          allDecoded = true;
          window.clearTimeout(failsafeTimer);
        }
      });
    });

    const minDurationMs = reducedMotion ? 160 : 1220;
    const startTs = performance.now();
    let currentVal = 0;

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTs;
      const t = Math.min(1, elapsed / minDurationMs);
      // easeOutExpo 物理缓动：起势利落、尾段沉稳阻尼
      const eased = t >= 1 ? 1 : 1 - Math.pow(2, -8.5 * t);

      let target = eased * 100;
      if (!allDecoded) {
        // 慢网下优雅停驻在 96%~99%，等待真实 img.decode() 完成后再瞬间走完最后 1%
        const cap = 96 + (decodedCount / HERO_LAYERS.length) * 3;
        target = Math.min(target, cap);
      }

      // 保持单调递增且顺滑追赶目标
      if (allDecoded && t >= 1) {
        currentVal += (100 - currentVal) * 0.38;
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
            triggerSplitReveal(false);
          }
        }, reducedMotion ? 40 : 140);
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
  }, [entryMode, isQuickReturn, reducedMotion, triggerSplitReveal]);

  // 第二阶段键盘快捷键：Enter 全屏入场 / Esc 窗口浏览
  useEffect(() => {
    if (stage !== 'choice') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerSplitReveal(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        triggerSplitReveal(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, triggerSplitReveal]);

  const roundedPct = Math.min(100, Math.round(progress));
  const statusText =
    roundedPct >= 100
      ? 'READY'
      : roundedPct >= 42
        ? 'DECODING SCENE...'
        : 'INITIALIZING LAYERS...';
  const isRevealing = stage === 'revealing';

  const panelTransition = `transform ${splitDurationMs}ms ${SPLIT_EASE_CSS}`;

  return (
    <div
      data-opening-prologue="true"
      data-opening-stage={stage}
      data-opening-mode={entryMode}
      role={stage === 'choice' ? 'dialog' : 'status'}
      aria-modal={stage === 'choice' ? 'true' : undefined}
      aria-label="LING YUAN 盛夏铁道开场序幕"
      className="fixed inset-0 z-[85] select-none overflow-hidden text-[#FAF8F0]"
    >
      {/* ===================== 上半幕布（0% → 56%，拉幕时向上平滑撤离） ===================== */}
      <div
        data-curtain-half="upper"
        className="absolute inset-x-0 top-0 flex h-[56%] flex-col justify-between will-change-transform"
        style={{
          background:
            'radial-gradient(110% 130% at 50% 100%, rgba(10, 20, 44, 0.78) 0%, rgba(5, 10, 22, 0.9) 72%, rgba(3, 7, 16, 0.95) 100%)',
          transform: isRevealing ? 'translate3d(0, -102%, 0)' : 'translate3d(0, 0, 0)',
          transition: panelTransition,
        }}
      >
        {/* 顶部左右取景器直角标尺与等宽编目微标 */}
        <div className="flex items-start justify-between px-6 pt-6 sm:px-9 sm:pt-8">
          <div className="flex items-start gap-2.5">
            <CornerBracket pos="tl" />
            <div className="pt-0.5 font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#FAF8F0]/75 sm:text-[11px]">
              TRK 00 <span className="text-[#38E8FF]">//</span> SUMMER RAILWAY
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-right">
            <div className="hidden pt-0.5 font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#FAF8F0]/65 sm:block sm:text-[11px]">
              ARCHIVAL EXHIBITION · 2026
            </div>
            <CornerBracket pos="tr" />
          </div>
        </div>

        {/* 上半主内容区：紧贴青色光轨上方的非对称平面排印（左主标 + 右巨型进度数字） */}
        <div
          className="mx-auto flex w-full max-w-[1380px] flex-col items-start justify-end gap-4 px-7 pb-5 transition-opacity duration-300 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:px-12 sm:pb-8 lg:px-16"
          style={{ opacity: isRevealing ? 0 : 1 }}
        >
          {/* 左：clip-path 向上擦出主标题与特设展副标 */}
          <div className="min-w-0">
            <motion.p
              initial={reducedMotion || isQuickReturn ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 0.85, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: EASE_OUT_EXPO }}
              className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#8CD4FF]"
            >
              00 · LING YUAN EXHIBITION
            </motion.p>

            <motion.h1
              initial={
                reducedMotion || isQuickReturn
                  ? false
                  : { clipPath: 'inset(100% 0% 0% 0%)', y: 12, opacity: 0.4 }
              }
              animate={{ clipPath: 'inset(0% 0% 0% 0%)', y: 0, opacity: 1 }}
              transition={{ duration: 0.68, delay: 0.08, ease: EASE_OUT_EXPO }}
              className="mt-2.5 whitespace-nowrap font-display font-light uppercase leading-[0.94] tracking-[0.14em] text-[#FAF8F0] sm:tracking-[0.22em]"
              style={{ fontSize: 'clamp(1.7rem, 6.2vw, 5.2rem)' }}
            >
              LING YUAN
            </motion.h1>

            <motion.p
              initial={
                reducedMotion || isQuickReturn
                  ? false
                  : { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0 }
              }
              animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 0.82 }}
              transition={{ duration: 0.65, delay: 0.28, ease: EASE_OUT_EXPO }}
              className="mt-3 font-mincho text-[13px] tracking-[0.28em] text-[#FAF8F0]/80 sm:text-[14.5px]"
            >
              盛夏铁道 · 零源特设展
            </motion.p>
          </div>

          {/* 右：第一阶段超巨型 Cormorant Garamond 00→100 计数；第二阶段丝滑上滑淡出 */}
          <div className="shrink-0 self-end text-right">
            <AnimatePresence mode="wait">
              {stage === 'loading' ? (
                <motion.div
                  key="stage-counter"
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -22 }}
                  transition={{ duration: 0.38, ease: EASE_OUT_EXPO }}
                  className="flex flex-col items-end"
                >
                  <span
                    data-opening-status="true"
                    className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-[#8CD4FF]/90 sm:text-[11px]"
                  >
                    {statusText}
                  </span>
                  <div
                    data-opening-counter="true"
                    className="mt-1 font-display font-light leading-[0.84] tracking-[-0.03em] text-[#FAF8F0]/90"
                    style={{
                      fontSize: 'clamp(3.1rem, 8.8vw, 8.4rem)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {String(roundedPct).padStart(2, '0')}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="stage-ready-tag"
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 0.72, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
                  className="hidden flex-col items-end pb-1 sm:flex"
                >
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-[#38E8FF]">
                    STAGE READY // 100
                  </span>
                  <span className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FAF8F0]/60">
                    SELECT VIEWPORT MODE
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ===================== 贯通全屏 100vw 青色铁道光轨中缝（top: 56%） ===================== */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-[56%] z-[88] h-[3px] -translate-y-1/2 transition-opacity duration-300"
        style={{ opacity: isRevealing ? 0 : 1 }}
      >
        {/* 1px 全宽暗轨底线 */}
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#FAF8F0]/15" />

        {/* 青色流光进度轨（GPU scaleX） */}
        <div
          data-opening-rail="true"
          className="absolute inset-x-0 top-1/2 h-px origin-left -translate-y-1/2"
          style={{
            transform: `translateY(-50%) scaleX(${Math.max(0.005, progress / 100).toFixed(4)})`,
            background:
              'linear-gradient(90deg, rgba(27, 53, 120, 0.45) 0%, rgba(56, 232, 255, 0.85) 75%, #E6FDFF 100%)',
            boxShadow:
              '0 0 10px rgba(56, 232, 255, 0.78), 0 0 24px rgba(56, 232, 255, 0.35)',
          }}
        />

        {/* 端点星点高光 */}
        {progress > 1 && progress < 100 && (
          <span
            className="absolute top-1/2 h-[5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[#F2FFFF]"
            style={{
              left: `${Math.min(100, progress).toFixed(2)}%`,
              boxShadow: '0 0 12px 2px rgba(56, 232, 255, 0.95)',
            }}
          />
        )}
      </div>

      {/* ===================== 下半幕布（56% → 100%，拉幕时向下平滑撤离） ===================== */}
      <div
        data-curtain-half="lower"
        className="absolute inset-x-0 bottom-0 flex h-[44%] flex-col justify-between will-change-transform"
        style={{
          background:
            'radial-gradient(110% 130% at 50% 0%, rgba(10, 20, 44, 0.78) 0%, rgba(5, 10, 22, 0.9) 72%, rgba(3, 7, 16, 0.95) 100%)',
          transform: isRevealing ? 'translate3d(0, 102%, 0)' : 'translate3d(0, 0, 0)',
          transition: panelTransition,
        }}
      >
        {/* 光轨下方主内容区：第一阶段实时图层解码状态 → 第二阶段无框全幅入场选择 */}
        <div
          className="mx-auto w-full max-w-[1380px] px-7 pt-6 transition-opacity duration-300 sm:px-12 sm:pt-8 lg:px-16"
          style={{ opacity: isRevealing ? 0 : 1 }}
        >
          <AnimatePresence mode="wait">
            {stage === 'loading' ? (
              <motion.div
                key="lower-loading"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                className="flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex flex-wrap items-center gap-5 font-mono text-[11px] uppercase tracking-[0.2em]">
                  {HERO_LAYERS.map((layer, idx) => (
                    <span
                      key={layer.key}
                      className={`inline-flex items-center gap-2 transition-colors duration-300 ${
                        decodedFlags[idx] ? 'text-[#8CD4FF]' : 'text-[#FAF8F0]/40'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rotate-45 transition-colors duration-300 ${
                          decodedFlags[idx] ? 'bg-[#38E8FF]' : 'bg-[#FAF8F0]/30'
                        }`}
                      />
                      <span>{layer.code}</span>
                    </span>
                  ))}
                </div>

                <span className="hidden font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#FAF8F0]/45 sm:inline">
                  4-LAYER PARALLAX STAGE
                </span>
              </motion.div>
            ) : (
              <motion.div
                key="lower-choice"
                initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
              >
                <p className="font-mincho text-[13.5px] tracking-[0.14em] text-[#FAF8F0]/80 sm:text-[14.5px]">
                  全屏画幅可呈现完整的盛夏铁道视差与光影层次
                </p>

                {/* 无框全幅主次入场触发区（与上方标题和青色光轨共轴） */}
                <div className="mt-6 flex flex-col gap-5 sm:mt-7 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-9">
                    {/* 主入口：宽比例零圆角建筑感流光触发条 */}
                    <button
                      type="button"
                      onClick={() => triggerSplitReveal(true)}
                      className="mv-trigger-bar group relative inline-flex h-[56px] w-full items-center justify-between gap-6 px-6 text-left sm:w-auto sm:min-w-[400px] sm:px-7"
                    >
                      {/* 四角极细建筑微标 */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1.5 top-1.5 h-1.5 w-1.5 border-l border-t border-[#8CD4FF]/70"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-1.5 top-1.5 h-1.5 w-1.5 border-r border-t border-[#8CD4FF]/70"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1.5 left-1.5 h-1.5 w-1.5 border-b border-l border-[#8CD4FF]/70"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1.5 right-1.5 h-1.5 w-1.5 border-b border-r border-[#8CD4FF]/70"
                      />

                      <span className="flex items-center gap-3.5">
                        <span className="font-mono text-[11.5px] tracking-[0.2em] text-[#38E8FF]">
                          01
                        </span>
                        <FullscreenHairline
                          isFullscreen={false}
                          className="h-3.5 w-3.5 text-[#8CD4FF] transition-transform duration-300 group-hover:scale-110"
                        />
                        <span className="font-mono text-[11.5px] uppercase tracking-[0.2em] text-[#FAF8F0]/85 transition-transform duration-300 group-hover:translate-x-0.5">
                          ENTER FULLSCREEN
                        </span>
                        <span aria-hidden="true" className="text-[#FAF8F0]/40">
                          ·
                        </span>
                        <span className="font-mincho text-[14px] font-medium tracking-[0.16em] text-[#FAF8F0] transition-transform duration-300 group-hover:translate-x-0.5">
                          全屏沉浸入场
                        </span>
                      </span>

                      <span
                        aria-hidden="true"
                        className="font-mono text-[15px] text-[#38E8FF] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-1"
                      >
                        ↗
                      </span>
                    </button>

                    {/* 次入口：克制无框青白细底线交互链 */}
                    <button
                      type="button"
                      onClick={() => triggerSplitReveal(false)}
                      className="mv-link-cyan group inline-flex items-center gap-2.5 whitespace-nowrap py-1 text-left transition-colors"
                    >
                      <span className="font-mono text-[11.5px] tracking-[0.18em] text-[#8CD4FF]/80">
                        02 /
                      </span>
                      <span className="font-mincho text-[14px] tracking-[0.16em] text-[#FAF8F0]/85 transition-colors group-hover:text-[#FAF8F0]">
                        直接窗口浏览
                      </span>
                      <span
                        aria-hidden="true"
                        className="font-mono text-[13px] text-[#8CD4FF] transition-transform duration-300 group-hover:translate-x-1"
                      >
                        →
                      </span>
                    </button>
                  </div>

                  {/* 右侧极简键盘快捷键注释 */}
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#FAF8F0]/50">
                    [ENTER] 全屏 <span className="mx-1.5 opacity-50">·</span> [ESC] 窗口
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 底部左右取景器直角标尺与引导微标 */}
        <div className="flex items-end justify-between px-6 pb-6 sm:px-9 sm:pb-8">
          <div className="flex items-end gap-2.5">
            <CornerBracket pos="bl" />
            <div className="pb-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#FAF8F0]/60 sm:text-[11px]">
              {entryMode === 'mobile-auto'
                ? 'SUMMER RAILWAY // MOBILE VIEW'
                : 'SOUND & FULLSCREEN RECOMMENDED'}
            </div>
          </div>

          <div className="flex items-end gap-2.5 text-right">
            <div className="hidden pb-0.5 font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#FAF8F0]/55 sm:block sm:text-[11px]">
              FRAME 60FPS <span className="text-[#38E8FF]">//</span> 16:9
            </div>
            <CornerBracket pos="br" />
          </div>
        </div>
      </div>
    </div>
  );
}
