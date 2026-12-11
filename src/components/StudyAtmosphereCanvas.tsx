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
    // Cozy warm walnut-sepia edge dimming (never cold black)
    paintWash(context, 0.56, 0.44, 0.72, 0.78, [
      [0, '#6E4E3000'],
      [0.48, '#6E4E300e'],
      [0.82, '#6E4E3036'],
      [1, '#5D402554'],
    ]);

    // Warm yellow desk lamp pool illuminating center-right reading page and reaching across the spine
    paintWash(context, scholar ? 0.64 : 0.66, 0.36, scholar ? 0.42 : 0.52, scholar ? 0.54 : 0.62, [
      [0, '#FCE39D88'],
      [0.32, '#FAD27E5c'],
      [0.64, '#F5BD6226'],
      [1, '#F5BD6200'],
    ]);

    context.save();
    context.translate(scholar ? 0.7 : 0.74, 0.08);
    context.rotate(0.46);
    context.scale(scholar ? 0.34 : 0.46, scholar ? 0.58 : 0.72);
    const lamp = context.createRadialGradient(0, 0, 0, 0, 0.48, 1);
    lamp.addColorStop(0, '#FFF1C27a');
    lamp.addColorStop(0.38, '#FAD5864c');
    lamp.addColorStop(0.72, '#F4BC641e');
    lamp.addColorStop(1, '#F4BC6400');
    context.fillStyle = lamp;
    context.fillRect(-1, -0.49, 2, 2);
    context.restore();
  } else if (timeOfDay === 'dusk') {
    // Soft twilight lavender wash on right reading page
    paintWash(context, 0.82, 0.28, 0.68, 0.76, [
      [0, '#C4B5FD46'],
      [0.45, '#C4B5FD26'],
      [0.8, '#C4B5FD0d'],
      [1, '#C4B5FD00'],
    ]);
    // Warm apricot-orange oblique sunset wash sweeping from upper-left
    paintWash(context, scholar ? 0.36 : 0.24, 0.26, scholar ? 0.6 : 0.74, 0.78, [
      [0, '#F9A96E54'],
      [0.42, '#FBBF8F30'],
      [0.76, '#FBC89F12'],
      [1, '#FBC89F00'],
    ]);
    // Soft warm lower corner balance
    paintWash(context, 0.55, 0.92, 0.75, 0.48, [
      [0, '#FDA4AF24'],
      [0.6, '#FDA4AF0c'],
      [1, '#FDA4AF00'],
    ]);
  } else {
    // Crisp afternoon sunlit glow from upper-left window
    paintWash(context, scholar ? 0.38 : 0.22, 0.22, scholar ? 0.58 : 0.76, 0.82, [
      [0, '#FFF4C462'],
      [0.42, '#FDE59B38'],
      [0.75, '#FDE59B14'],
      [1, '#FDE59B00'],
    ]);
    // Subtle sky-cream airiness on upper right
    paintWash(context, 0.86, 0.18, 0.55, 0.55, [
      [0, '#93C5FD1e'],
      [0.55, '#93C5FD0b'],
      [1, '#93C5FD00'],
    ]);
    // Gentle warm paper edge grounding
    paintWash(context, 0.5, 0.5, 0.78, 0.82, [
      [0, '#9B7B5400'],
      [0.7, '#9B7B5400'],
      [1, '#9B7B5418'],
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
  const tint = dusk ? '#FAB37E' : '#FDE59B';
  const paneStops = [
    [-0.24, '00'], [-0.16, '3c'], [-0.055, '4c'], [-0.024, '24'],
    [-0.008, '04'], [0.012, '04'], [0.036, '40'], [0.094, '5a'],
    [0.205, '54'], [0.23, '24'], [0.248, '05'], [0.268, '05'],
    [0.294, '3c'], [0.36, '4a'], [0.43, '3a'], [0.53, '00'],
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
    const motes = Array.from({ length: 26 }, (_, index) => {
      const progress = random();
      const pane = PANE_CENTERS[index % PANE_CENTERS.length] + (random() - 0.5) * 0.11;
      const inLight = index < 21;
      const y = inLight ? 0.06 + progress * 0.76 : 0.1 + progress * 0.8;
      const x = timeOfDay === 'night'
        ? 0.68 - (y - 0.25) * 0.22 + (scholar ? 0.7 : 1) * (pane - 0.12)
        : BEAM_SLOPE * y + (scholar ? 0.12 + (pane - 0.12) * 0.73 : pane);
      return {
        x: inLight ? Math.max(0.035, Math.min(0.95, x)) : 0.08 + random() * 0.84,
        y,
        radius: 1.0 + random() ** 1.6 * 1.9,
        phase: random() * Math.PI * 2,
        speed: 0.17 + random() * 0.19,
        opacity: (inLight ? 0.28 : 0.13) + random() * 0.18,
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
