import { useEffect, useRef } from 'react';

interface StudyAtmosphereCanvasProps {
  timeOfDay: 'day' | 'dusk' | 'night';
  mode: 'companion' | 'scholar';
}

type ColorStops = ReadonlyArray<readonly [number, string]>;

const WINDOW_SLOPE = 0.79;
const TAU = Math.PI * 2;

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function addStops(gradient: CanvasGradient, stops: ColorStops) {
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
}

// The projection is specified in viewport fractions so it crosses the spread at any aspect ratio.
function softLight(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  angle: number,
  stops: ColorStops,
  falloffShift = 0,
) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(radiusX, radiusY);
  const gradient = context.createRadialGradient(0, 0, 0, 0, falloffShift, 1);
  addStops(gradient, stops);
  context.fillStyle = gradient;
  context.fillRect(-1, falloffShift - 1, 2, 2);
  context.restore();
}

function paintAfternoonPanes(context: CanvasRenderingContext2D, focus: number) {
  const axisLength = 1 + WINDOW_SLOPE ** 2;
  const left = -0.8;
  const right = 0.9;
  const panes = context.createLinearGradient(
    left / axisLength, -WINDOW_SLOPE * left / axisLength,
    right / axisLength, -WINDOW_SLOPE * right / axisLength,
  );
  const edges = [
    [-0.39, '#FFF8DC00'], [-0.30, '#FFF8DC27'], [-0.17, '#FFF8DC2d'],
    [-0.10, '#FFF8DC24'], [-0.072, '#FFF8DC03'], [-0.054, '#FFF8DC04'],
    [-0.025, '#FFF8DC2c'], [0.09, '#FFF8DC35'], [0.17, '#FDE8A82c'],
    [0.195, '#FDE8A805'], [0.213, '#FDE8A803'], [0.245, '#FFF8DC29'],
    [0.33, '#FDE8A82d'], [0.43, '#FDE8A824'], [0.53, '#FDE8A800'],
  ] as const;
  for (const [position, color] of edges) {
    const projected = 0.08 + (position - 0.08) * focus;
    panes.addColorStop((projected - left) / (right - left), color);
  }
  context.fillStyle = panes;
  context.fillRect(0, 0, 1, 1);

  const reach = 1.24 / axisLength;
  const crossbar = context.createLinearGradient(0, 0, WINDOW_SLOPE * reach, reach);
  addStops(crossbar, [
    [0, '#fff'], [0.36, '#fff'], [0.401, '#ffffff70'], [0.426, '#ffffff68'],
    [0.47, '#fff'], [0.65, '#ffffffd6'], [1, '#ffffff00'],
  ]);
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = crossbar;
  context.fillRect(0, 0, 1, 1);
  context.globalCompositeOperation = 'source-over';
}

function paintLighting(
  context: CanvasRenderingContext2D,
  timeOfDay: StudyAtmosphereCanvasProps['timeOfDay'],
  focus: number,
) {
  context.setTransform(context.canvas.width, 0, 0, context.canvas.height, 0, 0);
  if (timeOfDay === 'day') {
    paintAfternoonPanes(context, focus);
  } else if (timeOfDay === 'dusk') {
    softLight(context, 0.82, 0.47, 0.38, 0.72, -0.38, [
      [0, '#C4B5FD31'], [0.42, '#C4B5FD22'], [0.75, '#C4B5FD0c'], [1, '#C4B5FD00'],
    ]);
    softLight(context, 0.20, 0.15, 0.46 * focus, 0.87, -0.68, [
      [0, '#F7AD6E43'], [0.34, '#F7AD6E32'], [0.64, '#F7AD6E16'], [1, '#F7AD6E00'],
    ], 0.36);
  } else {
    // On desktop widescreen, shade the outer walnut desk margins deeply; on narrow mobile, keep the vertical page softly lit and readable.
    const compact = context.canvas.width / Math.min(window.devicePixelRatio || 1, 2) < 768;
    context.save();
    context.translate(0.5, 0.51);
    context.scale(compact ? 0.82 : 0.59, compact ? 0.85 : 0.63);
    const shadow = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    addStops(shadow, compact
      ? [
          [0, 'rgba(10, 14, 24, 0)'], [0.76, 'rgba(10, 14, 24, 0)'],
          [0.92, 'rgba(10, 14, 24, 0.14)'], [1, 'rgba(10, 14, 24, 0.26)'],
        ]
      : [
          [0, 'rgba(10, 14, 24, 0)'], [0.64, 'rgba(10, 14, 24, 0)'],
          [0.75, 'rgba(10, 14, 24, 0.07)'], [0.87, 'rgba(10, 14, 24, 0.35)'],
          [1, 'rgba(10, 14, 24, 0.56)'],
        ]);
    context.fillStyle = shadow;
    context.fillRect(-1, -1, 2, 2);
    context.restore();

    softLight(context, 0.72, 0.18, 0.35 * focus, 0.61, 0.58, [
      [0, '#FFE8B34a'], [0.29, '#FFE8B33a'], [0.56, '#FAD38621'],
      [0.81, '#FAD3860b'], [1, '#FAD38600'],
    ], 0.43);
  }
}

function makeGlow(stops: ColorStops) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const context = sprite.getContext('2d');
  if (!context) return sprite;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  addStops(gradient, stops);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return sprite;
}

export default function StudyAtmosphereCanvas({ timeOfDay, mode }: StudyAtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    const lighting = document.createElement('canvas');
    const lightingContext = lighting.getContext('2d');
    if (!canvas || !context || !lightingContext) return;

    const focus = mode === 'scholar' ? 0.84 : 1;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const random = seededRandom(4817);
    const night = timeOfDay === 'night';
    const moteGlow = makeGlow([
      [0, '#FFF8DC'], [0.4, '#FDE8A8ac'], [1, '#FDE8A800'],
    ]);
    const dappleGlow = timeOfDay === 'day' ? makeGlow([
      [0, '#FFF8DC'], [0.28, '#FFF8DCcf'], [0.64, '#FDE8A853'], [1, '#FDE8A800'],
    ]) : undefined;

    const motes = Array.from({ length: night ? 12 : timeOfDay === 'day' ? 18 : 15 }, () => {
      const y = 0.13 + random() * 0.63;
      const center = night ? 0.72 - (y - 0.18) * 0.44 : WINDOW_SLOPE * y + 0.06;
      return {
        x: center + (random() - 0.5) * (night ? 0.29 : 0.49) * focus,
        y,
        radius: 0.9 + random() ** 1.65 * 1.3,
        phase: random() * TAU,
        speed: 0.09 + random() * 0.16,
        opacity: 0.22 + random() * 0.28,
      };
    });

    const dapples = dappleGlow ? Array.from({ length: 32 }, (_, index) => {
      const cluster = Math.floor(index / 4);
      const y = 0.20 + cluster * 0.076 + (random() - 0.5) * 0.11;
      const pane = [-0.19, 0.065, 0.32][cluster % 3];
      return {
        x: WINDOW_SLOPE * y + 0.08 + (pane - 0.08 + (random() - 0.5) * 0.12) * focus,
        y,
        radius: 0.011 + random() * 0.023,
        angle: -0.95 + random() * 1.3,
        phase: cluster * 0.72 + random() * 0.55,
        opacity: 0.035 + random() * 0.047,
      };
    }) : [];

    let width = 0;
    let height = 0;
    let dpr = 0;
    let frame: number | undefined;
    let elapsed = 0;
    let lastTimestamp: number | undefined;

    const resize = () => {
      const nextWidth = canvas.clientWidth;
      const nextHeight = canvas.clientHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (nextWidth === width && nextHeight === height && nextDpr === dpr) return false;
      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;
      if (!width || !height) return false;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      lighting.width = Math.ceil(width / 2);
      lighting.height = Math.ceil(height / 2);
      paintLighting(lightingContext, timeOfDay, focus);
      return true;
    };

    const paint = (seconds: number) => {
      if (!width || !height) return;
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      context.clearRect(0, 0, width, height);
      context.drawImage(lighting, 0, 0, width, height);

      if (dappleGlow) {
        const scale = Math.min(width, height);
        for (const patch of dapples) {
          const phase = seconds * 0.17 + patch.phase;
          const radius = patch.radius * scale;
          context.save();
          context.translate(
            patch.x * width + Math.sin(phase) * scale * 0.016,
            patch.y * height + Math.cos(phase * 0.81) * scale * 0.011,
          );
          context.rotate(patch.angle + Math.sin(phase) * 0.24);
          context.globalAlpha = patch.opacity * (0.82 + Math.sin(phase * 1.27) * 0.18);
          context.drawImage(dappleGlow, -radius, -radius * 0.56, radius * 2, radius * 1.12);
          context.restore();
        }
      }

      for (const mote of motes) {
        const phase = seconds * mote.speed + mote.phase;
        const x = mote.x * width + Math.sin(phase) * 8;
        const y = mote.y * height + Math.cos(phase * 0.78) * 10;
        const radius = mote.radius;
        context.globalAlpha = mote.opacity * (0.75 + Math.sin(phase * 1.12) * 0.25);
        context.drawImage(moteGlow, x - radius, y - radius, radius * 2, radius * 2);
      }
      context.globalAlpha = 1;
    };

    function tick(timestamp: number) {
      frame = undefined;
      if (document.hidden || motion.matches || !width || !height) return;
      if (lastTimestamp !== undefined) elapsed += Math.min(timestamp - lastTimestamp, 50) / 1000;
      lastTimestamp = timestamp;
      paint(elapsed);
      frame = window.requestAnimationFrame(tick);
    }

    function pause() {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      frame = undefined;
      lastTimestamp = undefined;
    }

    function sync() {
      if (document.hidden) {
        pause();
        return;
      }

      const resized = resize();
      if (motion.matches || !width || !height) {
        pause();
        paint(0);
      } else {
        if (resized || frame === undefined) paint(elapsed);
        if (frame === undefined) frame = window.requestAnimationFrame(tick);
      }
    }

    // Re-arm the query when a monitor or browser-zoom change alters the pixel ratio.
    let resolution = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    function syncResolution() {
      resolution.removeEventListener('change', syncResolution);
      resolution = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      resolution.addEventListener('change', syncResolution);
      sync();
    }

    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(sync);
    observer?.observe(canvas);
    window.addEventListener('resize', sync);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    resolution.addEventListener('change', syncResolution);
    sync();

    return () => {
      pause();
      observer?.disconnect();
      window.removeEventListener('resize', sync);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      resolution.removeEventListener('change', syncResolution);
    };
  }, [timeOfDay, mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-30 block h-full w-full"
    />
  );
}
