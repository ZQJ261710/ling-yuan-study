import { flushSync } from 'react-dom';

export interface InkTransitionOrigin {
  x: number;
  y: number;
}

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
};

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
};

/**
 * 从点击按钮事件中提取精确扩散起点：
 * - 鼠标/触控点击：取精确 (clientX, clientY)
 * - 键盘 Enter/Space 触发（坐标为 0,0）：自动取按钮中心点
 */
export function getClickOriginFromEvent(
  event: React.MouseEvent<HTMLElement>
): InkTransitionOrigin {
  if (event.clientX > 0 || event.clientY > 0) {
    return { x: event.clientX, y: event.clientY };
  }
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

/**
 * 光影切换「墨水扩散」圆形遮罩转场：
 * - 优先调用原生 View Transitions API，以点击点到视口最远角为半径做 clip-path 圆形扩散（700ms）
 * - 捕获新快照前临时关闭 CSS color/bg transition，保证新视图 100% 呈现目标色盘而非中间灰帧
 * - 不支持 View Transitions API 或开启 prefers-reduced-motion 时优雅降级为平滑 CSS 过渡
 */
export function runInkSpreadTransition(
  applyStateUpdate: () => void,
  origin?: InkTransitionOrigin
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    applyStateUpdate();
    return;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as DocumentWithViewTransition;

  if (prefersReduced || typeof doc.startViewTransition !== 'function') {
    applyStateUpdate();
    return;
  }

  const x = origin?.x ?? window.innerWidth * 0.82;
  const y = origin?.y ?? 28;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const root = document.documentElement;
  root.classList.add('is-ink-transitioning');

  let transition: ViewTransitionLike;
  try {
    transition = doc.startViewTransition(() => {
      flushSync(() => {
        applyStateUpdate();
      });
    });
  } catch {
    root.classList.remove('is-ink-transitioning');
    applyStateUpdate();
    return;
  }

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 700,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => undefined);

  transition.finished
    .finally(() => {
      root.classList.remove('is-ink-transitioning');
    })
    .catch(() => undefined);
}
