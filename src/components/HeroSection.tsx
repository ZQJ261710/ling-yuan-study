import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import {
  HOME_PLATES,
  formatCalendarDate,
  getSceneCopy,
  type EasterEggKey,
  type PlateKey,
  type StudyDialogue,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';
import FocusTimerPanel, { formatClock, type FocusTimerPanelProps } from './FocusTimerPanel';
import { AhogeMoodMark, CloseHairline, CrosshairMark, DiamondAnchorMark } from './HairlineDecor';
import HeroKomorebiLayer from './HeroKomorebiLayer';

interface HeroSectionProps {
  revealed: boolean;
  activePlate: PlateKey;
  timeOfDay: TimeOfDay;
  mode: StudyMode;
  pureMode: boolean;
  heroWhisper: StudyDialogue | null;
  focusTimer: FocusTimerPanelProps;
  onChangeMode: (mode: StudyMode) => void;
  onTogglePureMode: () => void;
  onTriggerHotspot: (key: EasterEggKey) => void;
  onDismissWhisper: () => void;
  onScrollToStudy: () => void;
}

/**
 * 00 HERO · 全视口海报级首屏（100dvh）
 * 三栏建筑构成（左：编目与专注计时留白区 / 中：破框主画片 / 右：光影同步纵排短句与字标）
 */
export default function HeroSection({
  revealed,
  activePlate,
  timeOfDay,
  mode,
  pureMode,
  heroWhisper,
  focusTimer,
  onChangeMode,
  onTogglePureMode,
  onTriggerHotspot,
  onDismissWhisper,
  onScrollToStudy,
}: HeroSectionProps) {
  const stageRef = useRef<HTMLElement>(null);
  const [plateHovered, setPlateHovered] = useState(false);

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
  const plateBlendClass = isNight ? 'plate-blend-night' : 'plate-blend-day-ivory';
  const sceneCopy = getSceneCopy(timeOfDay, mode);
  const dateLabel = formatCalendarDate();

  const liveStatus = focusTimer.running
    ? focusTimer.preset === '5'
      ? `休息倒计时 · ${formatClock(focusTimer.secondsLeft)}`
      : `专注计时中 · ${formatClock(focusTimer.secondsLeft)}`
    : sceneCopy.marqueeStatus;

  const marqueeItems = [dateLabel, liveStatus, 'LING YUAN · SUNLIT STUDY'];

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
        <div className="absolute inset-y-0 left-[68%] hidden w-px bg-hairline lg:block" />
        <div className="absolute inset-y-0 right-[6%] hidden w-px bg-hairline md:block" />
        <div className="absolute inset-x-0 top-[14.5%] h-px bg-hairline" />
        <div className="absolute inset-x-0 bottom-[28px] h-px bg-hairline" />

        <CrosshairMark className="absolute left-5 top-[62px] h-3 w-3 text-ink-faint sm:left-8" />
        <CrosshairMark className="absolute right-5 top-[62px] h-3 w-3 text-ink-faint sm:right-8" />
        <CrosshairMark className="absolute bottom-[40px] left-5 h-3 w-3 text-ink-faint sm:left-8" />
        <CrosshairMark className="absolute bottom-[40px] right-5 h-3 w-3 text-ink-faint sm:right-8" />
      </div>

      {/* 1.5 首屏「木漏れ日」晃动窗影与极微悬浮光尘（位于纸面与主视觉/文字之间） */}
      <HeroKomorebiLayer timeOfDay={timeOfDay} />

      {/* 2. Makery 式打散巨型英文骨架 + 独立顶栏带 ARCHIVE NO. 01（严格分区绝不压字） */}
      {!pureMode && (
        <>
          <motion.span
            animate={{
              opacity: revealed ? 1 : 0,
              filter: revealed ? 'blur(0px)' : 'blur(4px)',
            }}
            transition={{ duration: 0.75, delay: 0.14 }}
            className="pointer-events-none absolute left-[6.8%] top-[10.5%] z-20 hidden font-mono text-[10px] uppercase tracking-[0.28em] text-ink-muted md:block"
          >
            ARCHIVE NO. 01
          </motion.span>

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
            {/* 左上 S U N L I T：严格位于 14.5% 水平参考线之下，与 ARCHIVE NO. 01 和主画片零碰撞 */}
            <span className="absolute left-[6.8%] top-[17.5%] hidden font-display text-[clamp(1.65rem,3.1vw,3.15rem)] font-light uppercase tracking-[0.24em] text-ink/[0.11] md:block">
              SUNLIT
            </span>
            {/* 右上 S T U D Y：位于画片右缘与纵排诗句之间 */}
            <span className="absolute right-[13%] top-[17.5%] hidden font-display text-[clamp(1.65rem,3.1vw,3.15rem)] font-light uppercase tracking-[0.24em] text-ink/[0.11] md:block xl:right-[15%]">
              STUDY
            </span>
            {/* 仅在日常陪伴模式下于左栏中段轻置斜体 OF，为优等生计时器腾出整片左侧留白 */}
            {mode === 'companion' && (
              <span className="absolute left-[7.4%] top-[48%] hidden font-display text-[clamp(1.4rem,2.4vw,2.35rem)] font-light italic tracking-[0.34em] text-cobalt/40 md:block">
                OF
              </span>
            )}
          </motion.div>
        </>
      )}

      {/* 3. 三栏主体海报区（4 / 4 / 4 均衡建筑分栏，确保左计时器、中画片/浮笺、右字标各自独立零碰撞） */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1520px] flex-1 flex-col justify-center px-6 pb-8 pt-4 sm:px-10 md:pb-10 md:pt-0 lg:px-[6%]">
        <div className="grid w-full grid-cols-1 items-center gap-7 md:grid-cols-12 md:gap-6">
          {/* 左栏（4 列）：优等生专注计时器（留白清晰不重叠） */}
          <div className="order-2 flex flex-col items-center md:order-1 md:col-span-4 md:h-[min(62dvh,505px)] md:items-start md:justify-between xl:h-[min(66dvh,580px)]">
            {!pureMode ? (
              <>
                <div className="hidden md:block" />

                {/* 小小优等生模式：极简印刷专注计时器淡入左侧留白 */}
                <div className="flex w-full justify-center md:my-auto md:justify-start md:pt-14">
                  <AnimatePresence mode="wait">
                    {mode === 'scholar' && (
                      <FocusTimerPanel key="hero-focus-timer" {...focusTimer} />
                    )}
                  </AnimatePresence>
                </div>

                {/* 底部平衡占位 */}
                <div className="hidden md:block">
                  <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-ink-faint">
                    {sceneCopy.periodLabel}
                  </span>
                </div>
              </>
            ) : (
              <div className="hidden md:block" />
            )}
          </div>

          {/* 中栏（4 列）：破框主立绘舞台 */}
          <div className="order-1 flex flex-col items-center md:order-2 md:col-span-4">
            <motion.div
              animate={{
                opacity: revealed ? 1 : 0,
                y: revealed ? 0 : 12,
              }}
              transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={() => setPlateHovered(true)}
              onMouseLeave={() => setPlateHovered(false)}
              className="relative aspect-[4/5] w-[min(76vw,310px)] sm:w-[min(54vw,360px)] md:h-[min(62dvh,505px)] md:w-auto xl:h-[min(66dvh,580px)]"
            >
              {/* 背后错层 1px 几何细框（反向轻视差） */}
              <motion.div
                aria-hidden="true"
                style={{ x: frameX, y: frameY }}
                className={`pointer-events-none absolute -bottom-3 -right-3 left-3 top-3 border transition-colors duration-700 ${
                  isNight ? 'border-lampgold/25' : 'border-cobalt/40'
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

              {/* 破框主画片（白天纯 multiply 利落融纸，夜晚四边羽化融暗） */}
              <motion.div
                style={{ x: plateX, y: plateY }}
                className="relative h-full w-full overflow-visible"
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={`${plate.id}-${isNight ? 'night' : 'day'}`}
                    src={plate.src}
                    alt={plate.alt}
                    initial={{ opacity: 0, scale: 1.01 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className={`h-full w-full select-none object-contain ${plateBlendClass}`}
                    draggable={false}
                  />
                </AnimatePresence>

                {/* 3 个微光菱形交互锚点：默认隐藏，仅鼠标移入画片区域轻柔浮现，严格避开五官与兔脸 */}
                {!pureMode &&
                  hotspotEntries.map(([key, coord]) => (
                    <button
                      key={`${plate.id}-${key}`}
                      type="button"
                      onClick={() => onTriggerHotspot(key)}
                      aria-label={`轻触${coord.label}`}
                      style={{ left: `${coord.x}%`, top: `${coord.y}%` }}
                      className={`group/dot absolute z-20 -translate-x-1/2 -translate-y-1/2 p-1.5 transition-opacity duration-300 focus:opacity-100 ${
                        plateHovered
                          ? 'pointer-events-auto opacity-100'
                          : 'pointer-events-none opacity-0'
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

              {/* 轻触呆毛 / 垂耳兔或计时提示时浮现的克制细线浮笺（收敛在画幅下沿内侧，绝不侵占右侧 LING YUAN 字标） */}
              <AnimatePresence>
                {!pureMode && heroWhisper && (
                  <motion.div
                    key={heroWhisper.line}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.25 }}
                    className="absolute inset-x-2.5 bottom-2.5 z-30 border border-hairline-strong bg-canvas/95 px-4 py-3 backdrop-blur-[2px]"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-hairline pb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mincho text-xs tracking-[0.2em] text-ink">零源</span>
                        <AhogeMoodMark mood={heroWhisper.mood} />
                      </div>
                      <button
                        type="button"
                        onClick={onDismissWhisper}
                        aria-label="收起提示"
                        className="text-ink-muted transition-colors hover:text-ink"
                      >
                        <CloseHairline className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="mt-2 font-mincho text-xs leading-6 text-ink">
                      “{heroWhisper.line}”
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* 画片下方：删除重复画片切换条，仅留极轻「纯净」开关（移动端同步提供双模式切换） */}
            <motion.div
              animate={{ opacity: revealed ? 1 : 0 }}
              transition={{ duration: 0.65, delay: 0.24 }}
              className="mt-5 flex items-center justify-center gap-4 text-[11px] tracking-[0.16em]"
            >
              {!pureMode && (
                <div
                  role="group"
                  aria-label="移动端模式切换"
                  className="flex items-center gap-2.5 md:hidden"
                >
                  <button
                    type="button"
                    onClick={() => onChangeMode('companion')}
                    aria-pressed={mode === 'companion'}
                    className={`border-b pb-0.5 transition-colors ${
                      mode === 'companion'
                        ? 'border-ink text-ink'
                        : 'border-transparent text-ink-muted'
                    }`}
                  >
                    日常陪伴
                  </button>
                  <span aria-hidden="true" className="text-ink-faint">
                    |
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeMode('scholar')}
                    aria-pressed={mode === 'scholar'}
                    className={`border-b pb-0.5 transition-colors ${
                      mode === 'scholar'
                        ? 'border-nebula text-nebula'
                        : 'border-transparent text-ink-muted'
                    }`}
                  >
                    小小优等生
                  </button>
                  <span aria-hidden="true" className="mx-0.5 h-3 w-px bg-hairline-strong" />
                </div>
              )}

              <button
                type="button"
                onClick={onTogglePureMode}
                aria-pressed={pureMode}
                className={`border-b pb-0.5 transition-colors ${
                  pureMode
                    ? 'border-nebula text-nebula'
                    : 'border-transparent text-ink-muted hover:border-ink hover:text-ink'
                }`}
              >
                {pureMode ? '退出纯净' : '纯净'}
              </button>
            </motion.div>
          </div>

          {/* 右栏（4 列）：严格跟随光影与模式联动的纵排明朝短句 + 主字标 */}
          <div className="order-3 flex flex-col items-center justify-between gap-5 md:col-span-4 md:h-[min(62dvh,505px)] md:items-end xl:h-[min(66dvh,580px)]">
            {!pureMode && (
              <>
                <motion.div
                  animate={{
                    opacity: revealed ? 1 : 0,
                    filter: revealed ? 'blur(0px)' : 'blur(4px)',
                  }}
                  transition={{ duration: 0.9, delay: 0.2 }}
                  className="flex items-start"
                >
                  <div className="hidden items-start gap-3 md:flex">
                    <div className="flex flex-col items-center gap-2 pt-1">
                      <span className="h-9 w-px bg-hairline-strong" />
                      <span className="vertical-poem font-mono text-[10px] tracking-[0.26em] text-ink-faint">
                        {sceneCopy.periodLabel}
                      </span>
                    </div>
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={`${timeOfDay}-${mode}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.35 }}
                        className="vertical-poem font-mincho text-sm text-ink-secondary lg:text-[15px]"
                      >
                        {sceneCopy.verticalPoem}
                      </motion.p>
                    </AnimatePresence>
                  </div>

                  <p className="text-center font-mincho text-xs tracking-[0.2em] text-ink-muted md:hidden">
                    {sceneCopy.periodLabel} · {sceneCopy.verticalPoem}
                  </p>
                </motion.div>

                <motion.div
                  animate={{
                    opacity: revealed ? 1 : 0,
                    filter: revealed ? 'blur(0px)' : 'blur(4px)',
                    y: revealed ? 0 : 10,
                  }}
                  transition={{ duration: 0.95, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="text-center md:text-right"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-cobalt">
                    ORIGINAL CHARACTER
                  </p>
                  <h1 className="mt-1.5 whitespace-nowrap font-display text-3xl font-light uppercase tracking-[0.22em] text-ink sm:text-4xl md:text-[2.05rem] lg:text-[2.25rem] xl:text-[2.7rem] xl:tracking-[0.25em]">
                    LING YUAN
                  </h1>
                  <div className="mt-2.5 flex items-center justify-center gap-3 md:justify-end">
                    <span className="h-px w-8 bg-hairline-strong" />
                    <span className="font-mincho text-xs tracking-[0.26em] text-ink-muted">
                      零源的书房
                    </span>
                  </div>
                </motion.div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 右下角垂直细线 Scroll ↓ 引导 */}
      {!pureMode && (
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
      )}

      {/* 4. 精简底部 28px 状态跑马灯（仅保留日期、当前光影/模式书房状态与字标） */}
      <div className="marquee-shell relative z-20 flex h-[28px] w-full shrink-0 items-center overflow-hidden border-t border-hairline bg-canvas/85">
        <div className="marquee-track items-center font-mono text-[10px] uppercase tracking-[0.24em] text-ink-muted">
          {[0, 1, 2].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center">
              {marqueeItems.map((entry, idx) => (
                <span key={`${dup}-${idx}`} className="inline-flex items-center">
                  <span className="px-7">{entry}</span>
                  <span aria-hidden="true" className="text-cobalt/55">
                    ·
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
