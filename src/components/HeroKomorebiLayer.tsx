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
 * 12 颗克制的微尘光点（严格控制在 10~14 颗、1.5px~3px，无下雪感）：
 * 白天沿左上→中右斜向采光带极缓慢呼吸；夜晚仅台灯微光区内的 7 颗若隐若现。
 */
const DUST_MOTES: DustMote[] = [
  { id: 'm1', left: '16%', top: '24%', size: 2.0, duration: 15, delay: 0.4, inLampPool: false },
  { id: 'm2', left: '25%', top: '38%', size: 1.6, duration: 18, delay: 2.2, inLampPool: false },
  { id: 'm3', left: '33%', top: '21%', size: 2.4, duration: 16, delay: 4.1, inLampPool: true },
  { id: 'm4', left: '42%', top: '32%', size: 1.8, duration: 19, delay: 1.3, inLampPool: true },
  { id: 'm5', left: '51%', top: '19%', size: 2.6, duration: 14, delay: 3.5, inLampPool: true },
  { id: 'm6', left: '58%', top: '44%', size: 1.7, duration: 20, delay: 5.2, inLampPool: true },
  { id: 'm7', left: '66%', top: '28%', size: 2.2, duration: 17, delay: 0.9, inLampPool: true },
  { id: 'm8', left: '74%', top: '39%', size: 1.9, duration: 21, delay: 6.0, inLampPool: true },
  { id: 'm9', left: '29%', top: '61%', size: 2.1, duration: 16, delay: 2.8, inLampPool: false },
  { id: 'm10', left: '47%', top: '67%', size: 1.6, duration: 18, delay: 4.7, inLampPool: false },
  { id: 'm11', left: '63%', top: '59%', size: 2.5, duration: 15, delay: 1.7, inLampPool: true },
  { id: 'm12', left: '79%', top: '52%', size: 1.7, duration: 19, delay: 3.9, inLampPool: false },
];

/**
 * 首屏「木漏れ日」晃动窗影与极微光尘层：
 * - 白天（午后/余晖）：极淡斜向窗格与树叶柔影（opacity 0.055~0.064 + SVG 柔焦模糊 + 15~19s 慢速微风轻晃）
 * - 夜晚（台灯）：窗影平滑淡出，转为首屏上方/右侧克制的暖色台灯柔光晕，仅微光范围内几颗微尘呼吸
 * - 严格仅使用 GPU 合成属性（transform / opacity），prefers-reduced-motion 自动静态保持
 */
export default function HeroKomorebiLayer({ timeOfDay }: HeroKomorebiLayerProps) {
  const isNight = timeOfDay === 'night';
  const isDusk = timeOfDay === 'dusk';

  const shadowStroke = isDusk ? '#463850' : '#243652';
  const shadowOpacity = isNight ? 0 : isDusk ? 0.062 : 0.055;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden"
    >
      {/* 1. 白天：斜向窗格与枝叶「木漏れ日」柔影（SVG Gaussian Blur + GPU transform 慢晃） */}
      <div
        className="absolute inset-0 transition-opacity duration-700 ease-out"
        style={{ opacity: shadowOpacity }}
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
          fill="none"
        >
          <defs>
            <filter id="komorebi-window-blur" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="11" />
            </filter>
            <filter id="komorebi-leaf-blur" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
          </defs>

          {/* 斜向窗格投影骨架（18s 极缓慢呼吸位移） */}
          <g className="komorebi-window-sway" filter="url(#komorebi-window-blur)">
            <g transform="translate(80 -60) rotate(-13) skewX(-12)">
              {/* 外窗框与竖横棂条 */}
              <rect x="40" y="20" width="960" height="760" stroke={shadowStroke} strokeWidth="34" />
              <line x1="360" y1="20" x2="360" y2="780" stroke={shadowStroke} strokeWidth="22" />
              <line x1="680" y1="20" x2="680" y2="780" stroke={shadowStroke} strokeWidth="22" />
              <line x1="40" y1="275" x2="1000" y2="275" stroke={shadowStroke} strokeWidth="20" />
              <line x1="40" y1="530" x2="1000" y2="530" stroke={shadowStroke} strokeWidth="20" />
            </g>
          </g>

          {/* 窗外斜枝与叶片斑驳投影（15s 错频轻晃） */}
          <g className="komorebi-leaf-sway-a" filter="url(#komorebi-leaf-blur)" fill={shadowStroke}>
            <path
              d="M-40 160 Q 170 215 360 325"
              stroke={shadowStroke}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            <ellipse cx="145" cy="182" rx="46" ry="15" transform="rotate(-24 145 182)" />
            <ellipse cx="220" cy="242" rx="52" ry="16" transform="rotate(28 220 242)" />
            <ellipse cx="295" cy="252" rx="42" ry="13" transform="rotate(-18 295 252)" />
            <ellipse cx="352" cy="322" rx="48" ry="14" transform="rotate(20 352 322)" />
            <ellipse cx="110" cy="260" rx="38" ry="13" transform="rotate(38 110 260)" />
            <ellipse cx="268" cy="340" rx="40" ry="12" transform="rotate(-12 268 340)" />
          </g>

          {/* 右上垂枝细叶影（19s 反向微晃） */}
          <g className="komorebi-leaf-sway-b" filter="url(#komorebi-leaf-blur)" fill={shadowStroke}>
            <path
              d="M1180 -20 Q 1080 120 960 220"
              stroke={shadowStroke}
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
            />
            <ellipse cx="1110" cy="68" rx="44" ry="13" transform="rotate(34 1110 68)" />
            <ellipse cx="1045" cy="128" rx="38" ry="12" transform="rotate(-22 1045 128)" />
            <ellipse cx="988" cy="196" rx="42" ry="13" transform="rotate(18 988 196)" />
            <ellipse cx="1165" cy="150" rx="36" ry="11" transform="rotate(-16 1165 150)" />
          </g>
        </svg>
      </div>

      {/* 2. 夜晚（台灯）：首屏上方/一侧极克制柔光晕 */}
      <div
        className={`hero-lamp-spotlight absolute inset-0 transition-opacity duration-700 ease-out ${
          isNight ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* 3. 12 颗极微小慢速悬浮光尘（夜晚仅微光区内可见） */}
      <div className="absolute inset-0">
        {DUST_MOTES.map((mote) => {
          const hiddenInNight = isNight && !mote.inLampPool;
          const moteColor = isNight
            ? 'rgba(245, 218, 154, 0.72)'
            : isDusk
              ? 'rgba(182, 146, 178, 0.56)'
              : 'rgba(176, 152, 114, 0.55)';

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
