import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import {
  HOME_PLATES,
  PLATE_ORDER,
  getRealTimeRoutine,
  type EasterEggKey,
  type PlateKey,
  type StudyDialogue,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';
import { AhogeMoodMark, CloseHairline, CrosshairMark, DiamondAnchorMark } from './HairlineDecor';

interface HeroSectionProps {
  revealed: boolean;
  activePlate: PlateKey;
  timeOfDay: TimeOfDay;
  mode: StudyMode;
  pureMode: boolean;
  heroWhisper: StudyDialogue | null;
  onSelectPlate: (plate: PlateKey) => void;
  onTogglePureMode: () => void;
  onTriggerHotspot: (key: EasterEggKey) => void;
  onDismissWhisper: () => void;
  onScrollToStudy: () => void;
}

/**
 * 00 HERO · 全视口海报级首屏（100dvh）
 * 融合 Makery 打散巨型英文骨架 × 花谱纵排明朝诗句 × 米山舞/星街彗星无界破框画片构图
 */
export default function HeroSection({
  revealed,
  activePlate,
  timeOfDay,
  mode,
  pureMode,
  heroWhisper,
  onSelectPlate,
  onTogglePureMode,
  onTriggerHotspot,
  onDismissWhisper,
  onScrollToStudy,
}: HeroSectionProps) {
  const stageRef = useRef<HTMLElement>(null);
  const [plateHovered, setPlateHovered] = useState(false);
  const [routine, setRoutine] = useState(() => getRealTimeRoutine());

  // 实时时钟每 30 秒同步一次
  useEffect(() => {
    const timer = window.setInterval(() => {
      setRoutine(getRealTimeRoutine());
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // 克制鼠标 3D 轻视差（2px~6px 阻尼错位）
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 90, damping: 24, mass: 0.8 });
  const smoothY = useSpring(rawY, { stiffness: 90, damping: 24, mass: 0.8 });

  const plateX = useTransform(smoothX, [-1, 1], [-4, 4]);
  const plateY = useTransform(smoothY, [-1, 1], [-3.5, 3.5]);
  const frameX = useTransform(smoothX, [-1, 1], [6, -6]);
  const frameY = useTransform(smoothY, [-1, 1], [5, -5]);
  const bgTypeX = useTransform(smoothX, [-1, 1], [2.5, -2.5]);
  const bgTypeY = useTransform(smoothY, [-1, 1], [2, -2]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rawX.set(nx);
    rawY.set(ny);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const plate = HOME_PLATES[activePlate];
  const isNight = timeOfDay === 'night';
  const plateBlendClass = isNight
    ? 'plate-blend-night'
    : activePlate === 'lamp'
      ? 'plate-blend-day-cool'
      : 'plate-blend-day-ivory';

  const marqueeItems = [
    `ARCHIVE NO. 01 — LING YUAN SUNLIT STUDY`,
    `${routine.dateLabel}  ${routine.timeText}`,
    `${routine.period} · ${routine.detail}`,
    `PLATE ${plate.code} / 03 · ${plate.shortLabel}`,
    mode === 'scholar' ? 'MODE · 小小优等生专注态' : 'MODE · 暖阳书房日常陪伴',
  ];

  const hotspotEntries = Object.entries(plate.hotspots) as [
    EasterEggKey,
    { x: number; y: number; label: string },
  ][];

  return (
    <section
      id="section-top"
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden pt-16 md:h-[100dvh]"
    >
      {/* 1. 建筑感 1px 细参考线与四角极细十字准星（+） */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-y-0 left-[6%] hidden w-px bg-hairline md:block" />
        <div className="absolute inset-y-0 left-[56%] hidden w-px bg-hairline lg:block" />
        <div className="absolute inset-y-0 right-[6%] hidden w-px bg-hairline md:block" />
        <div className="absolute inset-x-0 top-[15%] h-px bg-hairline" />
        <div className="absolute inset-x-0 bottom-[28px] h-px bg-hairline" />

        <CrosshairMark className="absolute left-5 top-[62px] h-3 w-3 text-ink-faint sm:left-8" />
        <CrosshairMark className="absolute right-5 top-[62px] h-3 w-3 text-ink-faint sm:right-8" />
        <CrosshairMark className="absolute bottom-[40px] left-5 h-3 w-3 text-ink-faint sm:left-8" />
        <CrosshairMark className="absolute bottom-[40px] right-5 h-3 w-3 text-ink-faint sm:right-8" />
      </div>

      {/* 2. Makery 式打散巨型英文排版骨架（底层错落压场） */}
      <motion.div
        aria-hidden="true"
        style={{ x: bgTypeX, y: bgTypeY }}
        animate={{
          opacity: revealed ? 1 : 0,
          filter: revealed ? 'blur(0px)' : 'blur(4px)',
        }}
        transition={{ duration: 0.9, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-0 z-10 select-none overflow-hidden"
      >
        {/* 左上 S U N L I T */}
        <span className="absolute left-[4%] top-[10%] font-display text-[clamp(2.2rem,6.4vw,6.4rem)] font-light uppercase tracking-[0.28em] text-ink/[0.10] sm:left-[7%] md:top-[11%]">
          SUNLIT
        </span>
        {/* 右中 S T U D Y（避开 1920 纵排诗句与移动端画片右缘） */}
        <span className="absolute right-[15%] top-[17%] hidden font-display text-[clamp(2.1rem,5.4vw,5.4rem)] font-light uppercase tracking-[0.28em] text-ink/[0.11] md:block xl:right-[21%]">
          STUDY
        </span>
        {/* 左中下斜体 O F */}
        <span className="absolute left-[8%] top-[56%] hidden font-display text-[clamp(1.6rem,3.1vw,3rem)] font-light italic tracking-[0.34em] text-cobalt/45 md:block">
          OF
        </span>
      </motion.div>

      {/* 3. 海报主内容区（中左克制破框主画片 + 右侧花谱纵排诗句 + 右下主字标） */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1540px] flex-1 flex-col justify-center px-6 pb-10 pt-4 sm:px-10 md:pb-12 md:pt-0 lg:px-14">
        {/* 左上极小号排版索引 */}
        <motion.div
          animate={{
            opacity: revealed ? 1 : 0,
            filter: revealed ? 'blur(0px)' : 'blur(4px)',
          }}
          transition={{ duration: 0.75, delay: 0.14 }}
          className="mb-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.26em] text-ink-muted md:absolute md:left-[7.5%] md:top-[17.5%] md:mb-0 md:flex-col md:items-start md:gap-1.5"
        >
          <span>ARCHIVE NO. 01</span>
          <span className="text-ink-faint">PLATE I–III · 07 Y.O.</span>
        </motion.div>

        <div className="relative grid w-full grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-8">
          {/* 居中偏左：破框主立绘舞台 */}
          <div className="relative flex flex-col items-center md:col-span-7 md:col-start-2 lg:col-span-6 lg:col-start-3">
            <motion.div
              animate={{
                opacity: revealed ? 1 : 0,
                y: revealed ? 0 : 12,
              }}
              transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={() => setPlateHovered(true)}
              onMouseLeave={() => setPlateHovered(false)}
              className="relative aspect-[4/5] w-[min(78vw,320px)] sm:w-[min(56vw,370px)] md:h-[min(63dvh,540px)] md:w-auto lg:h-[min(67dvh,600px)]"
            >
              {/* 背后错层 1px 深蓝/暖金几何细框（反向轻视差） */}
              <motion.div
                aria-hidden="true"
                style={{ x: frameX, y: frameY }}
                className={`pointer-events-none absolute -bottom-3 -right-3 left-3 top-3 border transition-colors duration-700 ${
                  isNight ? 'border-lampgold/25' : 'border-cobalt/45'
                }`}
              >
                <span
                  className={`absolute -right-[1px] -top-[1px] block h-2.5 w-2.5 border-r border-t ${
                    isNight ? 'border-lampgold/70' : 'border-nebula'
                  }`}
                />
                <span
                  className={`absolute -bottom-[1px] -left-[1px] block h-2.5 w-2.5 border-b border-l ${
                    isNight ? 'border-lampgold/70' : 'border-nebula'
                  }`}
                />
              </motion.div>

              {/* 左上极小画片编号刻度 */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-5 left-0 font-mono text-[10px] uppercase tracking-[0.26em] text-ink-faint"
              >
                PLATE {plate.code} — {plate.id.toUpperCase()}
              </span>

              {/* 破框无白边主画片 + 轻视差 */}
              <motion.div
                style={{ x: plateX, y: plateY }}
                className="relative h-full w-full overflow-visible"
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={`${plate.id}-${isNight ? 'night' : 'day'}`}
                    src={plate.src}
                    alt={plate.alt}
                    initial={{ opacity: 0, scale: 1.015 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className={`h-full w-full select-none object-contain ${plateBlendClass}`}
                    draggable={false}
                  />
                </AnimatePresence>

                {/* 鼠标移入画片才轻柔浮现的 3 个微光菱形交互锚点 */}
                {!pureMode &&
                  hotspotEntries.map(([key, coord]) => (
                    <button
                      key={`${plate.id}-${key}`}
                      type="button"
                      onClick={() => onTriggerHotspot(key)}
                      aria-label={`轻触${coord.label}`}
                      style={{ left: `${coord.x}%`, top: `${coord.y}%` }}
                      className={`group/dot absolute z-20 -translate-x-1/2 -translate-y-1/2 p-1.5 transition-opacity duration-300 focus:opacity-100 ${
                        plateHovered ? 'opacity-100' : 'opacity-30 md:opacity-0'
                      }`}
                    >
                      <span className="relative flex items-center justify-center">
                        <DiamondAnchorMark night={isNight} />
                        <span className="pointer-events-none absolute left-full top-1/2 ml-2 -translate-y-1/2 whitespace-nowrap border border-hairline bg-canvas/95 px-2 py-0.5 font-mincho text-[10px] tracking-[0.18em] text-ink opacity-0 transition-opacity duration-200 group-hover/dot:opacity-100 group-focus-visible/dot:opacity-100">
                          {coord.label}
                        </span>
                      </span>
                    </button>
                  ))}
              </motion.div>

              {/* 轻触呆毛 / 垂耳兔时浮现的克制细线轻语浮笺 */}
              <AnimatePresence>
                {!pureMode && heroWhisper && (
                  <motion.div
                    key={heroWhisper.line}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.28 }}
                    className="absolute -bottom-2 left-0 right-0 z-30 border border-hairline-strong bg-canvas/95 px-4 py-3 backdrop-blur-[2px] md:left-auto md:right-[-160px] md:w-[300px]"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-hairline pb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mincho text-xs tracking-[0.2em] text-ink">零源</span>
                        <AhogeMoodMark mood={heroWhisper.mood} />
                      </div>
                      <button
                        type="button"
                        onClick={onDismissWhisper}
                        aria-label="收起轻语"
                        className="text-ink-muted transition-colors hover:text-ink"
                      >
                        <CloseHairline className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="mt-1.5 text-[11px] italic text-ink-muted">
                      {heroWhisper.action}
                    </p>
                    <p className="mt-1 font-mincho text-xs leading-6 text-ink">
                      “{heroWhisper.line}”
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* 画片左下：极简 01 暖阳 / 02 专注 / 03 台灯 + 纯净开关 */}
            <motion.div
              animate={{
                opacity: revealed ? 1 : 0,
                filter: revealed ? 'blur(0px)' : 'blur(4px)',
              }}
              transition={{ duration: 0.75, delay: 0.25 }}
              className="mt-6 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2 text-[11px] tracking-[0.16em] md:mt-5 md:self-start"
            >
              {PLATE_ORDER.map((key, idx) => {
                const item = HOME_PLATES[key];
                const active = activePlate === key;
                return (
                  <span key={key} className="inline-flex items-center gap-3.5">
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-ink-faint">
                        /
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectPlate(key)}
                      aria-pressed={active}
                      className={`border-b pb-0.5 font-mono transition-colors ${
                        active
                          ? 'border-ink text-ink'
                          : 'border-transparent text-ink-muted hover:text-ink'
                      }`}
                    >
                      {item.shortLabel}
                    </button>
                  </span>
                );
              })}

              <span aria-hidden="true" className="mx-0.5 h-3 w-px bg-hairline-strong" />

              <button
                type="button"
                onClick={onTogglePureMode}
                aria-pressed={pureMode}
                className={`border-b pb-0.5 transition-colors ${
                  pureMode
                    ? 'border-nebula text-nebula'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {pureMode ? '退出纯净' : '纯净'}
              </button>
            </motion.div>
          </div>

          {/* 右侧：花谱风纵排明朝时令短句 + 右下主字标 */}
          <div className="flex flex-col items-center justify-between gap-6 md:col-span-4 md:h-[min(63dvh,540px)] md:items-end lg:col-span-4 lg:h-[min(67dvh,600px)]">
            {/* 纵排明朝体时令短句（桌面垂落右侧，移动端横排呈现） */}
            <motion.div
              animate={{
                opacity: revealed ? 1 : 0,
                filter: revealed ? 'blur(0px)' : 'blur(4px)',
              }}
              transition={{ duration: 0.9, delay: 0.2 }}
              className="flex items-start gap-4"
            >
              <div className="hidden items-start gap-3 md:flex">
                <div className="flex flex-col items-center gap-2 pt-1">
                  <span className="h-10 w-px bg-hairline-strong" />
                  <span className="vertical-poem font-mono text-[10px] tracking-[0.26em] text-ink-faint">
                    {routine.period}
                  </span>
                </div>
                <p className="vertical-poem font-mincho text-sm text-ink-secondary lg:text-[15px]">
                  {routine.verticalPoem}
                </p>
              </div>

              <p className="text-center font-mincho text-xs tracking-[0.22em] text-ink-muted md:hidden">
                {routine.period} · {routine.verticalPoem}
              </p>
            </motion.div>

            {/* 主字标 L I N G  Y U A N（blur 4px -> 0 浮现） */}
            <motion.div
              animate={{
                opacity: revealed ? 1 : 0,
                filter: revealed ? 'blur(0px)' : 'blur(4px)',
                y: revealed ? 0 : 10,
              }}
              transition={{ duration: 0.95, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="text-center md:text-right"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-cobalt">
                ORIGINAL CHARACTER · SUNLIT STUDY
              </p>
              <h1 className="mt-2 font-display text-3xl font-light uppercase tracking-[0.3em] text-ink sm:text-4xl lg:text-[2.95rem] xl:text-[3.35rem]">
                LING YUAN
              </h1>
              <div className="mt-3 flex items-center justify-center gap-3 md:justify-end">
                <span className="h-px w-8 bg-hairline-strong" />
                <span className="font-mincho text-xs tracking-[0.28em] text-ink-muted">
                  零源的暖阳书房
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* 右下角垂直细线 Scroll ↓ 引导 */}
      <motion.button
        type="button"
        onClick={onScrollToStudy}
        animate={{ opacity: revealed ? 1 : 0 }}
        transition={{ duration: 0.7, delay: 0.35 }}
        className="group absolute bottom-[40px] right-6 z-30 hidden items-center gap-2.5 sm:right-9 md:flex"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-ink-muted transition-colors group-hover:text-ink">
          Scroll ↓
        </span>
        <span className="relative block h-9 w-px overflow-hidden bg-hairline">
          <span className="scroll-hairline-anim absolute inset-0 block bg-ink" />
        </span>
      </motion.button>

      {/* 4. 首屏最底边 28px 高无间断缓慢横向状态跑马灯（悬停暂停） */}
      <div className="marquee-shell relative z-20 flex h-[28px] w-full shrink-0 items-center overflow-hidden border-t border-hairline bg-canvas/85">
        <div className="marquee-track items-center font-mono text-[10px] uppercase tracking-[0.24em] text-ink-muted">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center">
              {marqueeItems.map((entry, idx) => (
                <span key={`${dup}-${idx}`} className="inline-flex items-center">
                  <span className="px-6">{entry}</span>
                  <span aria-hidden="true" className="text-cobalt/60">
                    ✦
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
