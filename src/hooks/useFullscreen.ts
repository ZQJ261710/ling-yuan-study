import { useCallback, useEffect, useState } from 'react';

export const FULLSCREEN_PROLOGUE_SESSION_KEY = 'lingyuan_fs_prologue_seen_v1';

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDoc;
  const el = document.documentElement as FullscreenEl;
  const hasRequest =
    typeof el?.requestFullscreen === 'function' ||
    typeof el?.webkitRequestFullscreen === 'function';
  if (!hasRequest) return false;
  if (doc.fullscreenEnabled === false || doc.webkitFullscreenEnabled === false) {
    return false;
  }
  return true;
}

export function getActiveFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDoc;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

/**
 * 判断首次访问是否应当展示桌面端全屏选择序幕：
 * - 仅桌面端（精细指针 + 宽屏 >= 1024px）
 * - 支持原生 Fullscreen API（iOS Safari 等自动跳过）
 * - 当前尚未处于全屏态
 * - 同一次浏览器会话内尚未关闭过（sessionStorage 记忆）
 */
export function shouldShowFullscreenPrologue(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const isDesktop =
    (window.matchMedia?.('(pointer: fine) and (hover: hover)').matches ?? false) &&
    window.innerWidth >= 1024;
  if (!isDesktop) return false;
  if (!isFullscreenSupported()) return false;
  if (getActiveFullscreenElement()) return false;
  try {
    if (window.sessionStorage.getItem(FULLSCREEN_PROLOGUE_SESSION_KEY) === '1') {
      return false;
    }
  } catch {
    // storage disabled — allow graceful display once
  }
  return true;
}

export function hasSeenFullscreenPrologue(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(FULLSCREEN_PROLOGUE_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * 决定本次开场演出的运行模式：
 * - 'full-choice'：桌面端首次会话 + 支持原生全屏 + 当前未全屏 → 完整三段式（00→100 → 无框全屏选择 → 750ms 上下对开拉幕）
 * - 'quick-return'：同会话内刷新页面 → 跳过全屏选择，直接利落 0.55s 快速拉幕
 * - 'mobile-auto'：移动端或不支持 Fullscreen API（如 iOS Safari）/ 已处全屏 → 00→100 完成后直接自动对开拉幕，绝不展示无效按钮
 */
export function resolveOpeningEntryMode(): 'full-choice' | 'mobile-auto' | 'quick-return' {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 'mobile-auto';
  const seen = hasSeenFullscreenPrologue();
  const isDesktop =
    (window.matchMedia?.('(pointer: fine) and (hover: hover)').matches ?? false) &&
    window.innerWidth >= 1024;

  if (seen) return 'quick-return';
  if (isDesktop && isFullscreenSupported() && !getActiveFullscreenElement()) {
    return 'full-choice';
  }
  return 'mobile-auto';
}

export function markFullscreenPrologueSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(FULLSCREEN_PROLOGUE_SESSION_KEY, '1');
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

export function useFullscreen() {
  const [supported] = useState<boolean>(() => isFullscreenSupported());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    Boolean(getActiveFullscreenElement())
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => {
      setIsFullscreen(Boolean(getActiveFullscreenElement()));
    };
    sync();
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync as EventListener);
    };
  }, []);

  /**
   * 同步触发原生全屏（保留点击手势激活），若浏览器拦截或拒绝则静默降级绝不卡死
   */
  const enterFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    const el = document.documentElement as FullscreenEl;
    try {
      const result =
        typeof el.requestFullscreen === 'function'
          ? el.requestFullscreen()
          : typeof el.webkitRequestFullscreen === 'function'
            ? el.webkitRequestFullscreen()
            : undefined;
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch(() => {
          // 静默降级：浏览器策略拦截或无手势时直接继续窗口浏览
        });
      }
    } catch {
      // 静默降级
    }
  }, []);

  const exitFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (!getActiveFullscreenElement()) return;
    const doc = document as FullscreenDoc;
    try {
      const result =
        typeof doc.exitFullscreen === 'function'
          ? doc.exitFullscreen()
          : typeof doc.webkitExitFullscreen === 'function'
            ? doc.webkitExitFullscreen()
            : undefined;
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch(() => {
          // ignore exit errors
        });
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (getActiveFullscreenElement()) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [enterFullscreen, exitFullscreen]);

  return {
    supported,
    isFullscreen,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  };
}
