import type { TimeOfDay } from '../data/lingyuanData';

interface PaperGrainAndLightProps {
  timeOfDay: TimeOfDay;
  suppressPaperGrain?: boolean;
}

const BAKED_GRAIN_URL = `${import.meta.env.BASE_URL}assets/textures/paper-grain-128.webp`;

/**
 * 全站印刷感后处理与昼夜环境光影层（棉纸纹仅作用于非全图背景章节与「小小优等生」）：
 * 1. 预烘焙 128×128 静态透明噪点平铺图（8KB WebP + repeat），彻底取代高耗能实时 SVG feTurbulence
 * 2. 余晖模式：边角晴空紫与浅橘过渡光感
 * 3. 台灯夜晚模式：从上方/右侧自然衰减的局部台灯聚光晕
 */
export default function PaperGrainAndLight({
  timeOfDay,
  suppressPaperGrain = false,
}: PaperGrainAndLightProps) {
  return (
    <>
      {/* 昼夜环境光感层（首屏满图时自动退隐卸载渲染负载） */}
      {!suppressPaperGrain && timeOfDay === 'dusk' && (
        <div
          aria-hidden="true"
          className="atmosphere-dusk-wash pointer-events-none fixed inset-0 z-10"
        />
      )}
      {!suppressPaperGrain && timeOfDay === 'night' && (
        <div
          aria-hidden="true"
          className="atmosphere-night-lamp pointer-events-none fixed inset-0 z-10"
        />
      )}

      {/* 预烘焙 128×128 静态哑光棉纸噪点平铺层（零实时滤波开销，首屏满图态不挂载） */}
      {!suppressPaperGrain && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[70]"
          style={{
            backgroundImage: `url("${BAKED_GRAIN_URL}")`,
            backgroundRepeat: 'repeat',
            backgroundSize: '128px 128px',
            opacity: timeOfDay === 'night' ? 0.045 : 0.038,
            mixBlendMode: timeOfDay === 'night' ? 'screen' : 'multiply',
          }}
        />
      )}
    </>
  );
}
