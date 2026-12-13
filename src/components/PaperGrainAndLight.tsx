import type { TimeOfDay } from '../data/lingyuanData';

interface PaperGrainAndLightProps {
  timeOfDay: TimeOfDay;
  suppressPaperGrain?: boolean;
}

/**
 * 全站印刷感后处理与昼夜环境光影层（棉纸纹仅作用于非全图背景章节与「小小优等生」）：
 * 1. SVG feTurbulence 哑光棉纸噪点层（白昼 multiply 0.035 / 夜晚 screen 0.04）
 * 2. 余晖模式：边角晴空紫与浅橘过渡光感
 * 3. 台灯夜晚模式：从上方/右侧自然衰减的局部台灯聚光晕
 */
export default function PaperGrainAndLight({
  timeOfDay,
  suppressPaperGrain = false,
}: PaperGrainAndLightProps) {
  return (
    <>
      {/* 昼夜环境光感层 */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-10 transition-opacity duration-700 ${
          timeOfDay === 'dusk' && !suppressPaperGrain ? 'atmosphere-dusk-wash opacity-100' : 'opacity-0'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-10 transition-opacity duration-700 ${
          timeOfDay === 'night' && !suppressPaperGrain ? 'atmosphere-night-lamp opacity-100' : 'opacity-0'
        }`}
      />

      {/* 哑光棉纸纤维噪点 SVG feTurbulence 覆层（白昼 multiply 0.035 / 夜晚 screen 0.04） */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[70] h-full w-full transition-opacity duration-500"
        style={{
          opacity: suppressPaperGrain ? 0 : timeOfDay === 'night' ? 0.04 : 0.035,
          mixBlendMode: timeOfDay === 'night' ? 'screen' : 'multiply',
        }}
      >
        <filter id="art-paper-fiber-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.86"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#art-paper-fiber-grain)" />
      </svg>
    </>
  );
}
