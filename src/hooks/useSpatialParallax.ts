import { useCallback, useEffect, useRef } from 'react';

interface SpatialParallaxOptions {
  /** 外层装裱卡纸最大位移（px） */
  matRange?: { x: number; y: number };
  /** 中层画片本体最大位移（px） */
  artworkRange?: { x: number; y: number };
  /** 前景深钴蓝展签带最大位移（px） */
  ribbonRange?: { x: number; y: number };
}

/**
 * 桌面端 3 层 requestAnimationFrame 平滑阻尼微景深视差：
 * - 装裱画卡（±4.5px）、立绘本体（±7.5px）、深钴蓝错位展签带（±10px）独立分层位移
 * - 直接操作 GPU transform: translate3d()，静止归零后自动停止 rAF，零重渲染开销
 * - 触摸设备与 prefers-reduced-motion: reduce 自动禁用
 */
export function useSpatialParallax<StageEl extends HTMLElement = HTMLElement>(
  options: SpatialParallaxOptions = {}
) {
  const matXMax = options.matRange?.x ?? 4.5;
  const matYMax = options.matRange?.y ?? 3.5;
  const artXMax = options.artworkRange?.x ?? 7.5;
  const artYMax = options.artworkRange?.y ?? 5.5;
  const ribXMax = options.ribbonRange?.x ?? 10;
  const ribYMax = options.ribbonRange?.y ?? 7;

  const stageRef = useRef<StageEl>(null);
  const matRef = useRef<HTMLDivElement>(null);
  const artworkRef = useRef<HTMLDivElement>(null);
  const ribbonRef = useRef<HTMLDivElement>(null);

  const enabledRef = useRef(false);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia?.('(pointer: fine) and (hover: hover)').matches ?? false;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    enabledRef.current = finePointer && !reducedMotion;

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const tick = useCallback(() => {
    const curr = currentRef.current;
    const tgt = targetRef.current;
    curr.x += (tgt.x - curr.x) * 0.085;
    curr.y += (tgt.y - curr.y) * 0.085;

    const settled = Math.abs(tgt.x - curr.x) < 0.002 && Math.abs(tgt.y - curr.y) < 0.002;
    if (settled) {
      curr.x = tgt.x;
      curr.y = tgt.y;
    }

    if (matRef.current) {
      matRef.current.style.transform = `translate3d(${(curr.x * matXMax).toFixed(2)}px, ${(curr.y * matYMax).toFixed(2)}px, 0)`;
    }
    if (artworkRef.current) {
      artworkRef.current.style.transform = `translate3d(${(curr.x * artXMax).toFixed(2)}px, ${(curr.y * artYMax).toFixed(2)}px, 0)`;
    }
    if (ribbonRef.current) {
      ribbonRef.current.style.transform = `translate3d(${(-curr.x * ribXMax).toFixed(2)}px, ${(curr.y * ribYMax).toFixed(2)}px, 0)`;
    }

    if (!settled) {
      rafRef.current = window.requestAnimationFrame(tick);
    } else {
      rafRef.current = null;
    }
  }, [matXMax, matYMax, artXMax, artYMax, ribXMax, ribYMax]);

  const schedule = useCallback(() => {
    if (!enabledRef.current) return;
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(tick);
    }
  }, [tick]);

  const onMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (!enabledRef.current) return;
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
      targetRef.current.x = nx;
      targetRef.current.y = ny;
      schedule();
    },
    [schedule]
  );

  const onMouseLeave = useCallback(() => {
    if (!enabledRef.current) return;
    targetRef.current.x = 0;
    targetRef.current.y = 0;
    schedule();
  }, [schedule]);

  return {
    stageRef,
    matRef,
    artworkRef,
    ribbonRef,
    onMouseMove,
    onMouseLeave,
  };
}
