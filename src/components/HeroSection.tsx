import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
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
import { useSpatialParallax } from '../hooks/useSpatialParallax';
import {
  AhogeMoodMark,
  CloseHairline,
  CropCornerMarks,
  DiamondAnchorMark,
} from './HairlineDecor';
import HeroKomorebiLayer from './HeroKomorebiLayer';

interface HeroSectionProps {
  revealed: boolean;
  activePlate: PlateKey;
  timeOfDay: TimeOfDay;
  pureMode: boolean;
  heroWhisper: StudyDialogue | null;
  onChangeMode: (mode: StudyMode) => void;
  onTogglePureMode: () => void;
  onTriggerHotspot: (key: EasterEggKey) => void;
  onDismissWhisper: () => void;
  onScrollToStudy: () => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * 视图 A「日常陪伴」· 00 HERO 博物馆特展海报
 * - 实体艺术纸 + 博物馆级无酸卡纸装裱（#FFFDF8 + 多层物理阴影）+ 四角裁切十字微标 + 错位深钴蓝垂直展签带
 * - 桌面端 3 层 rAF 微景深视差（装裱框 / 立绘本体 / 错位展签带）
 * - 0.85s 揭幕开场演出（clip-path inset 掀纸 + scale 1.04→1，左侧与展签带 80ms 错峰浮现）
 */
export default function HeroSection({
  revealed,
  activePlate,
  timeOfDay,
  pureMode,
  heroWhisper,
  onChangeMode,
  onTogglePureMode,
  onTriggerHotspot,
  onDismissWhisper,
  onScrollToStudy,
}: HeroSectionProps) {
  const [plateHovered, setPlateHovered] = useState(false);
  const reducedMotion = useReducedMotion();

  const { stageRef, matRef, artworkRef, ribbonRef, onMouseMove, onMouseLeave } =
    useSpatialParallax<HTMLElement>();

  const plate = HOME_PLATES[activePlate];
  const isNight = timeOfDay === 'night';
  const plateBlendClass = isNight ? 'plate-blend-night' : 'plate-blend-day-ivory';
  const sceneCopy = getSceneCopy(timeOfDay, 'companion');
  const dateLabel = formatCalendarDate();
  const isShown = revealed || Boolean(reducedMotion);

  const hotspotEntries = Object.entries(plate.hotspots) as [
    EasterEggKey,
    { x: number; y: number; label: string },
  ][];

  return (
    <section
      id="section-top"
      ref={stageRef}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className="relative grid min-h-[100dvh] w-full grid-cols-[minmax(0,1fr)] grid-rows-[var(--header-height)_minmax(0,1fr)_36px] overflow-hidden md:h-[100dvh] md:min-h-[700px]"
    >
      {/* 极轻顶栏分隔细线 */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-x-0 top-[var(--header-height)] h-px bg-hairline" />
      </div>

      {/* 纯净微尘与夜晚台灯柔光晕 */}
      <HeroKomorebiLayer timeOfDay={timeOfDay} />

      {/* Row 1：悬浮顶栏占位 */}
      <div aria-hidden="true" className="w-full" />

      {/* Row 2：左右非对称特展海报主体（左 45% 引导展板 / 右 55% 博物馆级装裱画卡舞台） */}
      <div className="relative z-20 mx-auto flex h-full min-h-0 w-full min-w-0 max-w-[1580px] px-5 py-5 sm:px-8 md:px-10 md:py-5 lg:px-14 lg:py-6 xl:pr-40 2xl:pr-32">
        <div className="grid h-full min-h-0 w-full min-w-0 grid-cols-1 gap-7 md:grid-cols-[minmax(0,45%)_minmax(0,55%)] md:gap-8 lg:gap-12">
          {/* 左 45%：按 80ms 节拍错峰浮现的出版级排版展板 */}
          <div
            data-hero-panel="left"
            className={`order-2 flex min-h-0 flex-col justify-between gap-5 transition-opacity duration-500 md:order-1 md:border-r md:border-hairline md:pr-8 lg:pr-11 ${
              pureMode ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            {/* 节拍 0：顶部编目条 */}
            <motion.div
              data-hero-block="archive-bar"
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: isShown ? 1 : 0, y: isShown ? 0 : 8 }}
              transition={{ duration: reducedMotion ? 0 : 0.65, delay: 0.04, ease: EASE_OUT_EXPO }}
              className="flex items-baseline justify-between border-b border-hairline pb-3"
            >
              <span className="font-mono text-[12px] font-medium uppercase tracking-[0.16em] text-ink-secondary">
                01 · ARCHIVE
              </span>
              <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-ink-muted">
                {sceneCopy.periodLabel}
              </span>
            </motion.div>

            {/* 节拍 1 + 2：高对比雕塑感主标 LING / YUAN + 零源 + 一句话定位 */}
            <div className="my-auto flex flex-col gap-5 py-2">
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: isShown ? 1 : 0, y: isShown ? 0 : 14 }}
                transition={{ duration: reducedMotion ? 0 : 0.72, delay: 0.12, ease: EASE_OUT_EXPO }}
              >
                <h1
                  data-hero-block="title"
                  className="select-none font-display font-normal uppercase text-ink"
                  style={{
                    fontSize: 'clamp(3.6rem, min(7.6vw, 10.8vh), 7.5rem)',
                    lineHeight: 0.88,
                    letterSpacing: '-0.03em',
                  }}
                >
                  <span className="block">LING</span>
                  <span className="block">YUAN</span>
                </h1>

                <div
                  data-hero-block="cn-name"
                  className="mt-4 flex flex-wrap items-baseline gap-3.5"
                >
                  <span className="font-mincho text-xl font-semibold tracking-[0.26em] text-ink lg:text-2xl">
                    零源
                  </span>
                  <span aria-hidden="true" className="h-px w-8 bg-hairline-strong" />
                  <span className="font-mincho text-[13.5px] font-medium tracking-[0.18em] text-ink-secondary">
                    零源的书房
                  </span>
                </div>
              </motion.div>

              <motion.div
                data-hero-block="tagline"
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: isShown ? 1 : 0, y: isShown ? 0 : 12 }}
                transition={{ duration: reducedMotion ? 0 : 0.68, delay: 0.2, ease: EASE_OUT_EXPO }}
                className="flex flex-col gap-3 border-l-2 pl-4"
                style={{ borderColor: isNight ? '#8CB2F5' : '#1B3578' }}
              >
                <p className="text-pretty font-mincho text-[14.5px] font-medium leading-7 tracking-[0.06em] text-ink sm:text-[15px]">
                  七岁，外静内皮。这里是她的午后书房与插画归档。
                </p>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={timeOfDay}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.26 }}
                    className="text-pretty font-mincho text-[13.5px] leading-6 tracking-[0.1em] text-ink-secondary"
                  >
                    {sceneCopy.periodLabel} · “{sceneCopy.verticalPoem}”
                  </motion.p>
                </AnimatePresence>
              </motion.div>
            </div>

            {/* 节拍 3：双路径行动入口（实体墨水扫光主按钮 + 按压回弹次按钮） */}
            <motion.div
              data-hero-block="cta-row"
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: isShown ? 1 : 0, y: isShown ? 0 : 10 }}
              transition={{ duration: reducedMotion ? 0 : 0.65, delay: 0.28, ease: EASE_OUT_EXPO }}
              className="flex flex-col gap-3 border-t border-hairline pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5"
            >
              <button
                type="button"
                onClick={onScrollToStudy}
                className="btn-primary-cobalt inline-flex h-[48px] items-center justify-center whitespace-nowrap px-7 font-mincho text-[14px] font-medium tracking-[0.16em]"
              >
                往下逛逛书房 ↓
              </button>

              <button
                type="button"
                onClick={() => onChangeMode('scholar')}
                className="btn-secondary-press inline-flex h-[48px] items-center justify-center whitespace-nowrap border border-hairline-strong bg-paper-card px-6 font-mincho text-[13.5px] font-medium tracking-[0.14em] text-ink hover:border-ink hover:bg-paper-inset"
              >
                进入专注番茄钟 →
              </button>
            </motion.div>
          </div>

          {/* 右 55%：博物馆级无酸卡纸装裱 + 四角裁切十字 + 错位深钴蓝展签 + 3 层 rAF 视差 */}
          <div className="order-1 flex min-h-0 flex-col items-center justify-center md:order-2 md:items-end">
            <div className="relative flex max-h-full max-w-full flex-col items-center md:h-[90%] md:items-end">
              <div className="relative flex min-h-0 flex-1 items-stretch justify-center">
                {/* Layer 1：无酸卡纸装裱盒（含印刷裁切十字微标） */}
                <div
                  ref={matRef}
                  data-hero-block="plate"
                  onMouseEnter={() => setPlateHovered(true)}
                  onMouseLeave={() => setPlateHovered(false)}
                  className="museum-mat-card relative aspect-[4/5] w-[min(74vw,296px)] p-2.5 sm:w-[min(60vw,390px)] sm:p-3.5 md:h-full md:w-auto md:max-w-[calc(50vw-60px)] md:p-4"
                  style={{ willChange: 'transform' }}
                >
                  <CropCornerMarks />

                  {isNight && (
                    <div
                      aria-hidden="true"
                      className="night-plate-halo pointer-events-none absolute inset-1"
                    />
                  )}

                  {/* 0.85s 掀纸揭幕遮罩（clip-path inset + scale 1.04 → 1） */}
                  <motion.div
                    initial={
                      reducedMotion
                        ? false
                        : { clipPath: 'inset(0% 0% 100% 0%)', scale: 1.04 }
                    }
                    animate={{
                      clipPath: isShown ? 'inset(0% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)',
                      scale: isShown ? 1 : 1.04,
                    }}
                    transition={{
                      duration: reducedMotion ? 0 : 0.85,
                      ease: EASE_OUT_EXPO,
                    }}
                    className="relative h-full w-full overflow-hidden"
                  >
                    {/* Layer 2：立绘本体独立视差平面 */}
                    <div
                      ref={artworkRef}
                      className="relative h-full w-full"
                      style={{ willChange: 'transform' }}
                    >
                      <AnimatePresence mode="wait">
                        <motion.img
                          key={`${plate.id}-${isNight ? 'night' : 'day'}`}
                          src={plate.src}
                          alt={plate.alt}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                          className={`h-full w-full select-none object-contain ${plateBlendClass}`}
                          draggable={false}
                        />
                      </AnimatePresence>

                      {/* 日常陪伴专属 3 枚悬停菱形锚点（默认隐藏，严格避开五官与兔脸） */}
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
                              <span className="pointer-events-none absolute right-full top-1/2 mr-2 -translate-y-1/2 whitespace-nowrap border border-hairline-strong bg-paper-card px-2 py-0.5 font-mincho text-[11px] tracking-[0.14em] text-ink opacity-0 transition-opacity duration-200 group-hover/dot:opacity-100 group-focus-visible/dot:opacity-100">
                                {coord.label}
                              </span>
                            </span>
                          </button>
                        ))}
                    </div>
                  </motion.div>

                  {/* 轻触锚点浮笺 */}
                  <AnimatePresence>
                    {!pureMode && heroWhisper && (
                      <motion.div
                        key={heroWhisper.line}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.25 }}
                        className="absolute bottom-4 left-4 right-4 z-30 max-w-[320px] border border-ink/30 bg-paper-card px-4 py-3"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-hairline pb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mincho text-[13px] font-medium tracking-[0.18em] text-ink">
                              零源
                            </span>
                            <AhogeMoodMark mood={heroWhisper.mood} />
                          </div>
                          <button
                            type="button"
                            onClick={onDismissWhisper}
                            aria-label="收起提示"
                            className="text-ink-muted transition-colors hover:text-ink"
                          >
                            <CloseHairline className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-2 font-mincho text-[13px] leading-6 text-ink">
                          “{heroWhisper.line}”
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Layer 3：错位深钴蓝实体垂直展签带（上下微微探出画框 12px，节拍 4 浮现） */}
                <motion.div
                  ref={ribbonRef}
                  data-hero-block="ribbon"
                  role="note"
                  aria-label="展览竖排展签"
                  initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: isShown ? 1 : 0, y: isShown ? 0 : 16 }}
                  transition={{ duration: reducedMotion ? 0 : 0.72, delay: 0.36, ease: EASE_OUT_EXPO }}
                  className="exhibition-ribbon exhibition-ribbon-elevated -my-2.5 ml-3 flex w-[24px] shrink-0 select-none flex-col items-center justify-between py-3.5 sm:-my-3 sm:ml-4 sm:w-[30px] sm:py-4"
                  style={{ willChange: 'transform' }}
                >
                  <span className="h-1.5 w-1.5 bg-current opacity-85" />
                  <span className="exhibition-ribbon-text whitespace-nowrap font-mono text-[9.5px] uppercase sm:text-[10.5px]">
                    EXHIBITION 01 · LING YUAN
                  </span>
                  <span className="font-mono text-[9px] opacity-85">{plate.code}</span>
                </motion.div>
              </div>

              {/* 画片底部极轻细线角标（留足空间容纳探出 12px 的展签下缘） */}
              <div className="mt-5 flex w-full items-center justify-between gap-4 border-t border-hairline pt-2.5 text-[12px] tracking-[0.14em] md:justify-end">
                {!pureMode && (
                  <div
                    role="group"
                    aria-label="移动端主视图切换"
                    className="inline-flex border border-hairline-strong bg-paper-inset sm:hidden"
                  >
                    <button
                      type="button"
                      onClick={() => onChangeMode('companion')}
                      aria-pressed
                      className="bg-ink px-2.5 py-1 font-mincho text-[12.5px] font-medium text-canvas"
                    >
                      日常陪伴
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeMode('scholar')}
                      className="border-l border-hairline-strong px-2.5 py-1 font-mincho text-[12.5px] text-ink-secondary"
                    >
                      小小优等生
                    </button>
                  </div>
                )}

                <div className="ml-auto flex items-center gap-4">
                  <span className="hidden font-mono text-[11.5px] uppercase tracking-[0.14em] text-ink-muted md:inline">
                    {plate.caption}
                  </span>
                  <button
                    type="button"
                    onClick={onTogglePureMode}
                    aria-pressed={pureMode}
                    className={`ink-link-underline pb-0.5 text-[13px] transition-colors ${
                      pureMode ? 'text-nebula' : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {pureMode ? '退出纯净' : '纯净'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3：清晰可读的静态 36px 极简底栏 + 轻微呼吸向下引导箭头 */}
      <div
        data-hero-block="bottom-bar"
        className="relative z-20 flex h-[36px] w-full min-w-0 items-center overflow-hidden border-t border-hairline bg-paper-card/95 px-4 sm:px-8 md:px-10 lg:px-14"
      >
        <div className="mx-auto flex w-full min-w-0 max-w-[1580px] items-center justify-between gap-3 text-[12px] tracking-[0.08em] text-ink-secondary sm:gap-4 sm:tracking-[0.14em]">
          <span className="min-w-0 flex-1 truncate font-mono">
            {dateLabel} · {sceneCopy.marqueeStatus}
          </span>
          <button
            type="button"
            onClick={onScrollToStudy}
            className="ink-link-underline inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mincho text-[12px] font-medium text-ink transition-colors hover:text-cobalt"
          >
            <span className="arrow-breathe-down text-cobalt" aria-hidden="true">
              ↓
            </span>
            <span>向下逛逛角色档案与画册</span>
          </button>
        </div>
      </div>
    </section>
  );
}
