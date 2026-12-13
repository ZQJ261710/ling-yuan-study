import { useCallback, useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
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

export default function FullscreenEntryCurtain({
  entryMode,
  stage,
  timeOfDay,
  onFrameOpen,
  onStartExpand,
}: FullscreenEntryCurtainProps) {
  const reducedMotion = useReducedMotion();
  const isNight = timeOfDay === 'night';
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
      } else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        handleChoose(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entryMode, stage, handleChoose]);

  const showChoice = entryMode === 'full-choice';
  const interactive = showChoice && stage === 'frame';

  return (
    <div
      data-cinema-gate="true"
      data-cinema-stage={stage}
      data-cinema-mode={entryMode}
      data-cinema-theme={isNight ? 'night' : 'day'}
      role={interactive ? 'dialog' : undefined}
      aria-modal={interactive || undefined}
      aria-label="零源的书房 · 盛夏铁道"
      className="cinema-gate fixed inset-0 z-[85] select-none overflow-hidden font-mincho"
    >
      <div className="gate-masthead font-mono">
        <span>LING YUAN</span>
        <span>00 / SUMMER RAILWAY</span>
      </div>

      <div className="gate-caption">
        <div className="gate-signature">
          <h1 className="font-display">LING YUAN</h1>
          <div className="gate-credit">
            <span>零源</span>
            <span className="font-mono">2026</span>
          </div>
        </div>
        {showChoice && (
          <div className="gate-choices">
            <button type="button" disabled={!interactive} onClick={() => handleChoose(true)}
              className="cinema-gate-btn">
              全屏进入 <span aria-hidden="true">↗</span>
            </button>
            <button type="button" disabled={!interactive} onClick={() => handleChoose(false)}
              className="gate-window">
              窗口浏览
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
