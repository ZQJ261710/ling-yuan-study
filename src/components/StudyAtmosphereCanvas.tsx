import { useEffect, useRef } from 'react';

interface StudyAtmosphereCanvasProps {
  timeOfDay: 'day' | 'dusk' | 'night';
  mode: 'companion' | 'scholar';
}

const BEAM_SLOPE = 0.78;
const LIGHT_PADDING = 0.04;
const PANE_CENTERS = [-0.08, 0.153, 0.338];
let paperTile: HTMLCanvasElement | undefined;

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function getPaperTile() {
  if (paperTile) return paperTile;

  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const context = tile.getContext('2d');
  if (!context) return tile;

  const random = seededRandom(6721);
  const grain = context.createImageData(tile.width, tile.height);
  for (let index = 0; index < grain.data.length; index += 4) {
    const pale = random() < 0.54;
    grain.data[index] = pale ? 255 : 128;
    grain.data[index + 1] = pale ? 248 : 93;
    grain.data[index + 2] = pale ? 224 : 61;
    grain.data[index + 3] = random() * (pale ? 20 : 10);
  }
  context.putImageData(grain, 0, 0);

  for (let index = 0; index < 560; index += 1) {
    const x = 4 + random() * 248;
    const y = 4 + random() * 248;
    context.strokeStyle = random() < 0.6 ? '#fff7de26' : '#80604116';
    context.lineWidth = 0.35 + random() * 0.45;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + 0.9, y - 0.6, x + 1.1 + random() * 2.4, y - random());
    context.stroke();
  }

  paperTile = tile;
  return tile;
}

function paintWash(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  stops: ReadonlyArray<readonly [number, string]>,
) {
  context.save();
  context.translate(x, y);
  context.scale(radiusX, radiusY);
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  context.fillStyle = gradient;
  context.fillRect(-x / radiusX, -y / radiusY, 1 / radiusX, 1 / radiusY);
  context.restore();
}

function paintBackdrop(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeOfDay: StudyAtmosphereCanvasProps['timeOfDay'],
  scholar: boolean,
) {
  const pixelWidth = context.canvas.width;
  const pixelHeight = context.canvas.height;
  context.setTransform(pixelWidth, 0, 0, pixelHeight, 0, 0);
  if (timeOfDay === 'night') {
    paintWash(context, 0.54, 0.43, 0.74, 0.79, [
      [0, '#80563700'], [0.55, '#80563700'], [1, '#80563725'],
    ]);

    context.save();
    context.translate(scholar ? 0.73 : 0.79, 0.15);
    context.rotate(0.52);
    context.scale(scholar ? 0.32 : 0.45, scholar ? 0.57 : 0.68);
    const lamp = context.createRadialGradient(0, 0, 0, 0, 0.51, 1);
    lamp.addColorStop(0, '#FAD58659');
    lamp.addColorStop(0.35, '#FAD58643');
    lamp.addColorStop(0.7, '#FAD5861d');
    lamp.addColorStop(1, '#FAD58600');
    context.fillStyle = lamp;
    context.fillRect(-1, -0.49, 2, 2);
    context.restore();
  } else if (timeOfDay === 'dusk') {
    paintWash(context, 0.81, 0.31, 0.82, 0.81, [
      [0, '#C4B5FD18'], [0.48, '#C4B5FD0e'], [1, '#C4B5FD00'],
    ]);
    paintWash(context, scholar ? 0.49 : 0.35, 0.42, scholar ? 0.53 : 0.75, 0.79, [
      [0, '#FBB98C28'], [0.56, '#FBB98C12'], [1, '#FBB98C00'],
    ]);
  } else {
    paintWash(context, scholar ? 0.49 : 0.37, 0.41, scholar ? 0.55 : 0.77, 0.84, [
      [0, '#FDE6A82a'], [0.57, '#FDE6A817'], [1, '#FDE6A800'],
    ]);
  }

  const pattern = context.createPattern(getPaperTile(), 'repeat');
  if (pattern) {
    context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    context.fillStyle = pattern;
    context.globalAlpha = 0.52;
    context.fillRect(0, 0, width, height);
    context.globalAlpha = 1;
  }
}

function paintWindowLight(context: CanvasRenderingContext2D, dusk: boolean, scholar: boolean) {
  const paddedSize = 1 + 2 * LIGHT_PADDING;
  const scaleX = context.canvas.width / paddedSize;
  const scaleY = context.canvas.height / paddedSize;
  context.setTransform(scaleX, 0, 0, scaleY, scaleX * LIGHT_PADDING, scaleY * LIGHT_PADDING);

  const axisLengthSquared = 1 + BEAM_SLOPE ** 2;
  const crossStart = -0.9;
  const crossEnd = 1.1;
  const panes = context.createLinearGradient(
    crossStart / axisLengthSquared, -BEAM_SLOPE * crossStart / axisLengthSquared,
    crossEnd / axisLengthSquared, -BEAM_SLOPE * crossEnd / axisLengthSquared,
  );
  const tint = dusk ? '#FBB98C' : '#FDE6A8';
  const paneStops = [
    [-0.24, '00'], [-0.16, '24'], [-0.055, '2e'], [-0.024, '1b'],
    [-0.008, '03'], [0.012, '03'], [0.036, '28'], [0.094, '38'],
    [0.205, '36'], [0.23, '1c'], [0.248, '04'], [0.268, '04'],
    [0.294, '24'], [0.36, '2d'], [0.43, '24'], [0.53, '00'],
  ] as const;
  panes.addColorStop(0, `${tint}00`);
  for (const [position, alpha] of paneStops) {
    const focusedPosition = scholar ? 0.12 + (position - 0.12) * 0.73 : position;
    panes.addColorStop((focusedPosition - crossStart) / (crossEnd - crossStart), `${tint}${alpha}`);
  }
  panes.addColorStop(1, `${tint}00`);
  context.globalAlpha = dusk ? 0.82 : 1;
  context.fillStyle = panes;
  context.fillRect(-LIGHT_PADDING, -LIGHT_PADDING, paddedSize, paddedSize);
  context.globalAlpha = 1;

  const reach = (scholar ? 1.46 : 1.7) / axisLengthSquared;
  const fade = context.createLinearGradient(0, 0, BEAM_SLOPE * reach, reach);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(0.37, '#fff');
  fade.addColorStop(0.68, '#ffffff94');
  fade.addColorStop(1, '#ffffff00');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = fade;
  context.fillRect(-LIGHT_PADDING, -LIGHT_PADDING, paddedSize, paddedSize);
  context.globalCompositeOperation = 'source-over';
}

function paintMoteSprite(context: CanvasRenderingContext2D) {
  const center = context.canvas.width / 2;
  const glow = context.createRadialGradient(center, center, 0, center, center, center);
  glow.addColorStop(0, '#fffae5');
  glow.addColorStop(0.35, '#f4d294eb');
  glow.addColorStop(0.68, '#d6a86a70');
  glow.addColorStop(1, '#d6a86a00');
  context.fillStyle = glow;
  context.fillRect(0, 0, center * 2, center * 2);
}

export default function StudyAtmosphereCanvas({ timeOfDay, mode }: StudyAtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext('2d');
    const backdrop = document.createElement('canvas');
    const backdropContext = backdrop.getContext('2d');
    const windowLight = document.createElement('canvas');
    const windowContext = windowLight.getContext('2d');
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 24;
    const spriteContext = sprite.getContext('2d');
    if (!context || !backdropContext || !windowContext || !spriteContext) return;

    paintMoteSprite(spriteContext);
    const scholar = mode === 'scholar';
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const random = seededRandom(4817);
    const motes = Array.from({ length: 22 }, (_, index) => {
      const progress = random();
      const pane = PANE_CENTERS[index % PANE_CENTERS.length] + (random() - 0.5) * 0.105;
      const inLight = index < 18;
      const y = inLight ? 0.07 + progress * 0.73 : 0.12 + progress * 0.76;
      const x = timeOfDay === 'night'
        ? 0.78 - y * 0.31 + (scholar ? 0.73 : 1) * (pane - 0.14)
        : BEAM_SLOPE * y + (scholar ? 0.12 + (pane - 0.12) * 0.73 : pane);
      return {
        x: inLight ? Math.max(0.035, x) : 0.09 + random() * 0.82,
        y,
        radius: 0.8 + random() ** 1.7 * 1.6,
        phase: random() * Math.PI * 2,
        speed: 0.19 + random() * 0.21,
        opacity: (inLight ? 0.19 : 0.09) + random() * 0.13,
      };
    });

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

      canvas.width = backdrop.width = Math.max(1, Math.round(width * dpr));
      canvas.height = backdrop.height = Math.max(1, Math.round(height * dpr));
      paintBackdrop(backdropContext, width, height, timeOfDay, scholar);
      if (timeOfDay !== 'night') {
        windowLight.width = Math.ceil(width * (1 + 2 * LIGHT_PADDING) / 2);
        windowLight.height = Math.ceil(height * (1 + 2 * LIGHT_PADDING) / 2);
        paintWindowLight(windowContext, timeOfDay === 'dusk', scholar);
      }
      return true;
    };

    const paint = (seconds: number) => {
      if (!width || !height) return;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalCompositeOperation = 'copy';
      context.drawImage(backdrop, 0, 0);
      context.globalCompositeOperation = 'source-over';
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);

      const sway = timeOfDay === 'night' ? 0 : width * 0.012 * Math.sin(seconds * 0.085);
      if (timeOfDay !== 'night') {
        context.drawImage(windowLight, sway - width * LIGHT_PADDING, -height * LIGHT_PADDING,
          width * (1 + 2 * LIGHT_PADDING), height * (1 + 2 * LIGHT_PADDING));
      }

      for (const mote of motes) {
        const phase = seconds * mote.speed + mote.phase;
        const x = mote.x * width + sway + Math.sin(phase) * 7;
        const y = mote.y * height + Math.cos(phase * 0.77) * 10;
        context.globalAlpha = mote.opacity * (0.73 + Math.sin(phase * 1.19) * 0.25);
        context.drawImage(sprite, x - mote.radius, y - mote.radius, mote.radius * 2, mote.radius * 2);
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

    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(sync);
    observer?.observe(canvas);
    window.addEventListener('resize', sync);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    sync();

    return () => {
      pause();
      observer?.disconnect();
      window.removeEventListener('resize', sync);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
    };
  }, [timeOfDay, mode]);

  return <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 block h-full w-full pointer-events-none z-0" />;
}
