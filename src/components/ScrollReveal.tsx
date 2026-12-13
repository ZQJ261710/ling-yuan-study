import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * 轻量可靠的滚动显现 Hook（原生 IntersectionObserver + 滚动兜底检测）
 * 彻底避免 Framer Motion whileInView 在 AnimatePresence 视图切换或长栏目下的偶发失灵卡死在 opacity: 0
 */
export function useRevealOnce<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    const checkRect = () => {
      const rect = node.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) return false;
      if (rect.top <= window.innerHeight + 100 && rect.bottom >= -80) {
        setVisible(true);
        return true;
      }
      return false;
    };

    if (checkRect()) return;

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setVisible(true);
            observer?.disconnect();
          }
        },
        { rootMargin: '100px 0px 100px 0px', threshold: 0.01 }
      );
      observer.observe(node);
    }

    const onScrollOrResize = () => {
      if (checkRect()) {
        observer?.disconnect();
        window.removeEventListener('scroll', onScrollOrResize);
        window.removeEventListener('resize', onScrollOrResize);
      }
    };

    // 现代浏览器优先由零主线程开销的 IntersectionObserver 触发，仅在不支持时退回 scroll 监听
    if (!observer) {
      window.addEventListener('scroll', onScrollOrResize, { passive: true });
      window.addEventListener('resize', onScrollOrResize, { passive: true });
    }

    const settleTimer = window.setTimeout(checkRect, 360);

    return () => {
      window.clearTimeout(settleTimer);
      observer?.disconnect();
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [visible]);

  return { ref, visible };
}

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  offsetY?: number;
  /** curtain：展卡与画幅专属遮罩掀开（clip-path + 16px 上浮） */
  variant?: 'fade' | 'curtain';
}

export default function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
  offsetY = 16,
  variant = 'fade',
}: ScrollRevealProps) {
  const { ref, visible } = useRevealOnce<HTMLDivElement>();

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0)' : `translate3d(0, ${offsetY}px, 0)`,
        clipPath:
          variant === 'curtain'
            ? visible
              ? 'inset(0% 0% 0% 0%)'
              : 'inset(0% 0% 14% 0%)'
            : undefined,
        transitionProperty: variant === 'curtain' ? 'opacity, transform, clip-path' : 'opacity, transform',
        transitionDuration: variant === 'curtain' ? '740ms' : '600ms',
        transitionDelay: `${delayMs}ms`,
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {children}
    </div>
  );
}
