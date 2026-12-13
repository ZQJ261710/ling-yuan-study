import { useEffect, useRef, useState } from 'react';
import type { TimeOfDay } from '../data/lingyuanData';

interface CustomInkCursorProps {
  timeOfDay: TimeOfDay;
  menuOpen: boolean;
  forceLight?: boolean;
}

/**
 * 桌面精细指针专属极简墨点光标：
 * - 深藏青/银白极小实心墨点 + 弹簧阻尼跟随 1px 细环
 * - 悬停可交互元素时，细环平滑旋转化作星云紫小菱形星芒
 */
export default function CustomInkCursor({
  timeOfDay,
  menuOpen,
  forceLight = false,
}: CustomInkCursorProps) {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const [hoverDarkroom, setHoverDarkroom] = useState(false);
  const [pressed, setPressed] = useState(false);

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const targetPos = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const visibleRef = useRef(false);
  const hoverInteractiveRef = useRef(false);
  const hoverDarkroomRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(pointer: fine) and (hover: hover)');
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!enabled) {
      document.body.classList.remove('has-custom-cursor');
      return;
    }

    document.body.classList.add('has-custom-cursor');
    let rafId: number | null = null;

    const isInteractiveTarget = (node: EventTarget | null) => {
      if (!(node instanceof Element)) return false;
      return Boolean(
        node.closest(
          'a, button, [role="button"], [data-cursor="interactive"], label, summary, select'
        )
      );
    };

    const tick = () => {
      const { x, y } = targetPos.current;
      ringPos.current.x += (x - ringPos.current.x) * 0.16;
      ringPos.current.y += (y - ringPos.current.y) * 0.16;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPos.current.x.toFixed(1)}px, ${ringPos.current.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

      if (
        Math.abs(x - ringPos.current.x) > 0.25 ||
        Math.abs(y - ringPos.current.y) > 0.25
      ) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ringPos.current.x = x;
        ringPos.current.y = y;
        if (ringRef.current) {
          ringRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
        }
        rafId = null;
      }
    };

    const wake = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onMove = (e: MouseEvent) => {
      targetPos.current.x = e.clientX;
      targetPos.current.y = e.clientY;
      if (!visibleRef.current) {
        visibleRef.current = true;
        ringPos.current.x = e.clientX;
        ringPos.current.y = e.clientY;
        setVisible(true);
      }
      const nextInteractive = isInteractiveTarget(e.target);
      if (nextInteractive !== hoverInteractiveRef.current) {
        hoverInteractiveRef.current = nextInteractive;
        setHoverInteractive(nextInteractive);
      }
      const nextDarkroom =
        e.target instanceof Element ? Boolean(e.target.closest('.gallery-darkroom')) : false;
      if (nextDarkroom !== hoverDarkroomRef.current) {
        hoverDarkroomRef.current = nextDarkroom;
        setHoverDarkroom(nextDarkroom);
      }
      wake();
    };

    const onLeave = () => {
      if (visibleRef.current) {
        visibleRef.current = false;
        setVisible(false);
      }
    };
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);

    return () => {
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  // MENU 遮罩反色、全屏选择序幕深幕、或白天指针进入深蓝美术馆暗房时，光标同步自动反色
  const baseDarkSurface = timeOfDay === 'night' || hoverDarkroom;
  const invertedLightInk = forceLight || (menuOpen ? timeOfDay !== 'night' : baseDarkSurface);
  const dotColor = hoverInteractive
    ? invertedLightInk
      ? '#b69cf5'
      : '#7c5cbf'
    : invertedLightInk
      ? '#faf8f0'
      : '#101828';
  const ringBorder = hoverInteractive
    ? invertedLightInk
      ? '#b69cf5'
      : '#7c5cbf'
    : invertedLightInk
      ? 'rgba(250, 248, 240, 0.48)'
      : 'rgba(16, 24, 40, 0.42)';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[95] transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* 弹簧阻尼跟随 1px 细环 → 悬停旋转为星云紫菱形星芒 */}
      <div
        ref={ringRef}
        className="fixed left-0 top-0 will-change-transform"
        style={{ transform: 'translate3d(-100px, -100px, 0)' }}
      >
        <div
          className="relative flex items-center justify-center transition-all duration-300 ease-out"
          style={{
            width: hoverInteractive ? (pressed ? 16 : 20) : pressed ? 20 : 28,
            height: hoverInteractive ? (pressed ? 16 : 20) : pressed ? 20 : 28,
            borderRadius: hoverInteractive ? '1px' : '9999px',
            border: `1px solid ${ringBorder}`,
            transform: hoverInteractive ? 'rotate(45deg)' : 'rotate(0deg)',
          }}
        >
          {/* 菱形星芒极细十字微光 */}
          <span
            className="block h-[7px] w-[1px] transition-opacity duration-200"
            style={{
              backgroundColor: dotColor,
              opacity: hoverInteractive ? 0.65 : 0,
              transform: 'rotate(-45deg)',
            }}
          />
        </div>
      </div>

      {/* 极小实心墨点 */}
      <div
        ref={dotRef}
        className="fixed left-0 top-0 will-change-transform"
        style={{ transform: 'translate3d(-100px, -100px, 0)' }}
      >
        <div
          className="transition-transform duration-150"
          style={{
            width: hoverInteractive ? 4.5 : 4,
            height: hoverInteractive ? 4.5 : 4,
            borderRadius: hoverInteractive ? '1px' : '9999px',
            backgroundColor: dotColor,
            transform: hoverInteractive
              ? `rotate(45deg) scale(${pressed ? 0.8 : 1})`
              : `scale(${pressed ? 1.35 : 1})`,
          }}
        />
      </div>
    </div>
  );
}
