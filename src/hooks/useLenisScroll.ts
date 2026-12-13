import { useEffect, useRef } from 'react';
import Lenis from 'lenis';

declare global {
  interface Window {
    __lingyuanLenis?: Lenis | null;
  }
}

/**
 * Apple 级重量感惯性阻尼平滑滚动（仅桌面精细指针 & 非减弱动画模式启用）
 * - lerp: 0.085 细腻阻尼，自动挂载到 window.__lingyuanLenis 供全站导航平滑跳转复用
 * - 弹窗/菜单/沉浸视图打开时自动 pause()，移动端与 prefers-reduced-motion 自动回退原生滚动
 */
export function useLenisScroll(paused: boolean) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia?.('(pointer: fine) and (hover: hover)').matches ?? false;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (!finePointer || reducedMotion) return;

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.96,
      touchMultiplier: 1,
    });

    lenisRef.current = lenis;
    window.__lingyuanLenis = lenis;
    document.documentElement.classList.add('lenis-active');

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('lenis-active');
      window.__lingyuanLenis = null;
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (paused) lenis.stop();
    else lenis.start();
  }, [paused]);
}

/**
 * 统一平滑滚动工具：桌面端优先经 Lenis 阻尼滑行，移动端或减弱动画回退原生 scrollTo
 */
export function smoothScrollToElement(target: HTMLElement | number, offset = 0) {
  const reducedMotion =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

  const lenis = typeof window !== 'undefined' ? window.__lingyuanLenis : null;
  if (lenis && !reducedMotion) {
    lenis.scrollTo(target, { offset, duration: 1.05 });
    return;
  }

  if (typeof target === 'number') {
    window.scrollTo({ top: target + offset, behavior: reducedMotion ? 'auto' : 'smooth' });
  } else {
    const top = target.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
  }
}
