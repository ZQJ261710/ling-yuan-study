import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { SUMMER_HERO_ASSETS, type TimeOfDay } from '../data/lingyuanData';

export type CinemaGateStage = 'slit' | 'frame' | 'exiting-text' | 'expanding' | 'done';
export type OpeningEntryMode = 'full-choice' | 'auto-expand';

interface FullscreenEntryCurtainProps {
  entryMode: OpeningEntryMode;
  stage: CinemaGateStage;
  timeOfDay: TimeOfDay;
  onFrameOpen: () => void;
  onStartExpand: (withFullscreen: boolean) => void;
}

const HERO_PRELOAD_SRCS = [
  SUMMER_HERO_ASSETS.bg,
  SUMMER_HERO_ASSETS.character,
  SUMMER_HERO_ASSETS.logo,
] as const;

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
 * 日系电影海报 · 宽银幕扩幕开场文字排印层（Cinema Frame Gate）：
 * - 不叠加遮罩挡住画面；底色纸面与 clip-path 宽银幕开窗直接作用在底层真实盛夏铁道画布上，彻底零重影零重复加载
 * - 顶部 10% 页眉留白（EXHIBITION 00 / 零源 · 盛夏铁道）严格对齐左右 5% 视窗边缘
 * - 底部 29% 非对称海报落款：左下超大号高对比衬线 LING YUAN + 1px 短竖线 + 零源/2026；右下建筑感 1px 细框「全屏进入 ↗」与无框「窗口浏览」
 * - 移动端（<=768px）、不支持全屏或同会话刷新在开窗停顿 0.35s 后自动扩幕，不打扰浏览
 */
export default function FullscreenEntryCurtain({
  entryMode,
  stage,
  timeOfDay,
  onFrameOpen,
  onStartExpand,
}: FullscreenEntryCurtainProps) {
  const reducedMotion = useReducedMotion();
  const isNight = timeOfDay === 'night';
  const [frameReady, setFrameReady] = useState(false);
  const autoExpandedRef = useRef(false);

  // 锁定底层滚动直至扩幕完成彻底卸载
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // 第一段：后台并行解码首屏 3 层核心 WebP，完成后立即由 1px 缝隙顺滑展开为宽银幕画窗（约 0.9s）
  useEffect(() => {
    if (stage !== 'slit') return;
    let cancelled = false;
    let opened = false;

    const triggerOpen = () => {
      if (cancelled || opened) return;
      opened = true;
      window.requestAnimationFrame(() => {
        if (!cancelled) {
          onFrameOpen();
          setFrameReady(true);
        }
      });
    };

    // 兜底超时防慢网阻塞开窗
    const failsafe = window.setTimeout(triggerOpen, 1400);

    Promise.all(HERO_PRELOAD_SRCS.map(decodeImageAsset)).then(() => {
      window.clearTimeout(failsafe);
      // 保留极短暂一帧让初始 slit 形态落位后再顺滑撑开
      window.setTimeout(triggerOpen, reducedMotion ? 16 : 60);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
    };
  }, [stage, onFrameOpen, reducedMotion]);

  // 移动端 / 不支持全屏 / 同会话刷新：开窗到位后停顿 0.35s 自动无缝扩幕至全屏
  useEffect(() => {
    if (entryMode !== 'auto-expand' || stage !== 'frame' || autoExpandedRef.current) return;
    const waitMs = reducedMotion ? 120 : 900 + 350;
    const timer = window.setTimeout(() => {
      autoExpandedRef.current = true;
      onStartExpand(false);
    }, waitMs);
    return () => window.clearTimeout(timer);
  }, [entryMode, stage, onStartExpand, reducedMotion]);

  const handleChoose = useCallback(
    (withFullscreen: boolean) => {
      if (stage !== 'frame') return;
      onStartExpand(withFullscreen);
    },
    [stage, onStartExpand]
  );

  // 静默支持键盘 Enter 全屏 / Esc 窗口（画面不印任何快捷键标注）
  useEffect(() => {
    if (entryMode !== 'full-choice' || stage !== 'frame') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleChoose(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleChoose(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entryMode, stage, handleChoose]);

  const inkColor = isNight ? '#F4F1EA' : '#121826';
  const fillColor = isNight ? '#F4F1EA' : '#1B3578';
  const hoverInkColor = isNight ? '#090E1A' : '#F6F3EB';
  const lineColor = isNight ? 'rgba(244, 241, 234, 0.28)' : 'rgba(18, 24, 38, 0.24)';

  const isVisible = stage === 'frame' || (frameReady && stage === 'slit');
  const isExiting = stage === 'exiting-text' || stage === 'expanding';
  const showInteractiveChoice = entryMode === 'full-choice';

  return (
    <div
      data-cinema-gate="true"
      data-cinema-stage={stage}
      data-cinema-mode={entryMode}
      data-cinema-theme={isNight ? 'night' : 'day'}
      role={showInteractiveChoice && stage === 'frame' ? 'dialog' : undefined}
      aria-modal={showInteractiveChoice && stage === 'frame' ? 'true' : undefined}
      aria-label="LING YUAN 盛夏铁道电影海报开场"
      className="pointer-events-none fixed inset-0 z-[85] select-none overflow-hidden"
      style={
        {
          color: inkColor,
          '--gate-ink': inkColor,
          '--gate-fill': fillColor,
          '--gate-hover-ink': hoverInkColor,
        } as React.CSSProperties
      }
    >
      {/* ===================== 顶部 10% 极细页眉留白区（严格贴齐 5% 视窗左右边缘） ===================== */}
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: -6 }}
        animate={{
          opacity: isExiting ? 0 : isVisible ? 1 : 0,
          y: isExiting ? -14 : isVisible ? 0 : -6,
        }}
        transition={{
          duration: isExiting ? 0.24 : 0.65,
          delay: isExiting ? 0 : 0.16,
          ease: EASE_OUT_EXPO,
        }}
        className="absolute inset-x-0 top-0 flex h-[10%] items-center justify-between px-[5%]"
      >
        <span
          className="font-mono text-[11px] uppercase tracking-[0.18em]"
          style={{ opacity: 0.55 }}
        >
          EXHIBITION 00
        </span>
        <span
          className="font-mincho text-[12px] tracking-[0.22em]"
          style={{ opacity: 0.55 }}
        >
          零源 · 盛夏铁道
        </span>
      </motion.div>

      {/* ===================== 底部 29% 非对称海报落款区（严格贴齐 5% 视窗左右边缘） ===================== */}
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{
          opacity: isExiting ? 0 : isVisible ? 1 : 0,
          y: isExiting ? 18 : isVisible ? 0 : 12,
        }}
        transition={{
          duration: isExiting ? 0.24 : 0.68,
          delay: isExiting ? 0 : 0.2,
          ease: EASE_OUT_EXPO,
        }}
        className="absolute inset-x-0 bottom-0 flex h-[29%] items-center px-[5%]"
      >
        <div className="flex w-full flex-col justify-between gap-5 md:flex-row md:items-end md:gap-8">
          {/* 左下主标题块：超大号高对比衬线 LING YUAN + 1px 短竖线 + 零源/2026 日系画册落款 */}
          <div className="flex items-end gap-5 sm:gap-6">
            <div className="overflow-hidden pb-0.5">
              <motion.h1
                initial={reducedMotion ? false : { y: '105%' }}
                animate={{ y: isExiting ? '40%' : isVisible ? '0%' : '105%' }}
                transition={{
                  duration: isExiting ? 0.24 : 0.82,
                  delay: isExiting ? 0 : 0.18,
                  ease: EASE_OUT_EXPO,
                }}
                className="whitespace-nowrap font-display font-light uppercase leading-[0.88] tracking-[-0.02em]"
                style={{
                  fontSize: 'clamp(2.5rem, 6.2vw, 5.8rem)',
                  color: inkColor,
                }}
              >
                LING YUAN
              </motion.h1>
            </div>

            <div className="mb-1 flex items-center gap-3.5 sm:mb-1.5 sm:gap-4">
              <span
                aria-hidden="true"
                className="block h-9 w-px shrink-0 sm:h-12"
                style={{ backgroundColor: lineColor }}
              />
              <div className="flex flex-col justify-between leading-none">
                <span className="font-mincho text-[13px] tracking-[0.34em] sm:text-[14px]">
                  零源
                </span>
                <span
                  className="mt-2 font-mono text-[10.5px] tracking-[0.2em]"
                  style={{ opacity: 0.5 }}
                >
                  2026
                </span>
              </div>
            </div>
          </div>

          {/* 右下建筑感行动区（仅桌面首次会话显示，彻底告别蓝底小方框按钮） */}
          {showInteractiveChoice && (
            <div
              className={`flex flex-col items-start md:items-end ${
                stage === 'frame' ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <p
                className="font-mincho text-[12px] tracking-[0.12em]"
                style={{ opacity: 0.55 }}
              >
                建议以全屏画幅展开完整视差
              </p>

              <div className="mt-3.5 flex items-center gap-7">
                <button
                  type="button"
                  onClick={() => handleChoose(true)}
                  className="cinema-gate-btn inline-flex h-[44px] w-[156px] items-center justify-center whitespace-nowrap font-mincho text-[13.5px] tracking-[0.16em]"
                >
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>全屏进入</span>
                    <span aria-hidden="true" className="cinema-gate-arrow font-mono text-[13px]">
                      ↗
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleChoose(false)}
                  className="group inline-flex h-[44px] items-center justify-center whitespace-nowrap font-mincho text-[13px] tracking-[0.16em] opacity-60 transition-opacity duration-200 hover:opacity-100"
                  style={{ color: inkColor }}
                >
                  <span className="ink-link-underline pb-0.5">窗口浏览</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
