import type { TimeOfDay } from '../data/lingyuanData';

interface HeroKomorebiLayerProps {
  timeOfDay: TimeOfDay;
}

interface DustMote {
  id: string;
  left: string;
  top: string;
  size: number;
  duration: number;
  delay: number;
  inLampPool: boolean;
}

/**
 * 9 颗极细微慢速悬浮光尘（严格 8~10 颗、1.5px~2.4px，完全不抢戏，无任何灰色模糊窗影色块）。
 */
const DUST_MOTES: DustMote[] = [
  { id: 'm1', left: '48%', top: '22%', size: 1.8, duration: 17, delay: 0.4, inLampPool: true },
  { id: 'm2', left: '56%', top: '34%', size: 1.6, duration: 19, delay: 2.3, inLampPool: true },
  { id: 'm3', left: '64%', top: '18%', size: 2.2, duration: 16, delay: 4.1, inLampPool: true },
  { id: 'm4', left: '72%', top: '29%', size: 1.7, duration: 20, delay: 1.2, inLampPool: true },
  { id: 'm5', left: '80%', top: '42%', size: 2.0, duration: 18, delay: 3.4, inLampPool: true },
  { id: 'm6', left: '53%', top: '58%', size: 1.6, duration: 21, delay: 5.0, inLampPool: true },
  { id: 'm7', left: '68%', top: '64%', size: 2.1, duration: 16, delay: 1.8, inLampPool: true },
  { id: 'm8', left: '26%', top: '36%', size: 1.5, duration: 22, delay: 2.9, inLampPool: false },
  { id: 'm9', left: '38%', top: '68%', size: 1.6, duration: 19, delay: 4.6, inLampPool: false },
];

/**
 * 首屏纯净空气感微光层：
 * - 白天（午后/余晖）：保持 100% 干净透亮的象牙白美术纸底，仅点缀 9 颗几乎不抢戏的微尘光点
 * - 夜晚（台灯）：在右侧大幅立绘上方投下柔和聚光晕，微尘仅在光晕区内轻柔呼吸
 */
export default function HeroKomorebiLayer({ timeOfDay }: HeroKomorebiLayerProps) {
  const isNight = timeOfDay === 'night';
  const isDusk = timeOfDay === 'dusk';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden"
    >
      {/* 夜晚（台灯）：贴合右侧大幅立绘的柔和上方台灯聚光晕 */}
      <div
        className={`hero-lamp-spotlight absolute inset-0 transition-opacity duration-700 ease-out ${
          isNight ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* 9 颗极微悬浮光尘（纯 GPU transform / opacity） */}
      <div className="absolute inset-0">
        {DUST_MOTES.map((mote) => {
          const hiddenInNight = isNight && !mote.inLampPool;
          const moteColor = isNight
            ? 'rgba(245, 218, 154, 0.58)'
            : isDusk
              ? 'rgba(168, 134, 176, 0.42)'
              : 'rgba(156, 140, 112, 0.38)';

          return (
            <span
              key={mote.id}
              className="komorebi-mote absolute rounded-full transition-opacity duration-700"
              style={{
                left: mote.left,
                top: mote.top,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                backgroundColor: moteColor,
                opacity: hiddenInNight ? 0 : 1,
                animationDuration: `${mote.duration}s`,
                animationDelay: `${mote.delay}s`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
