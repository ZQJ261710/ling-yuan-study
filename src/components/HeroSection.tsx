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
import { AhogeMoodMark, CloseHairline, DiamondAnchorMark } from './HairlineDecor';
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

/**
 * 视图 A「日常陪伴」· 00 HERO 引导式非对称特展海报
 * - 强制单向 1 → 2 → 3 视觉动线：右大幅立绘（第一眼）→ 左巨型主标与一句话定位（第二眼）→ 左下双路径行动入口（第三眼）
 * - 所有文字块严格位于流式 CSS Grid / Flex 独立轨道内（gap >= 20px），杜绝 position: absolute 叠字
 * - 底部采用安静静态 32px 底栏替代滚动跑马灯，彻底消除视线干扰与底边裁切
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
  const stageRef = useRef<HTMLElement>(null);
  const [plateHovered, setPlateHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 90, damping: 24, mass: 0.8 });
  const smoothY = useSpring(rawY, { stiffness: 90, damping: 24, mass: 0.8 });

  const plateX = useTransform(smoothX, [-1, 1], [-4, 4]);
  const plateY = useTransform(smoothY, [-1, 1], [-3, 3]);
  const frameX = useTransform(smoothX, [-1, 1], [5, -5]);
  const frameY = useTransform(smoothY, [-1, 1], [4, -4]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    rawX.set(((e.clientX - rect.left) / rect.width - 0.5) * 2);
    rawY.set(((e.clientY - rect.top) / rect.height - 0.5) * 2);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const plate = HOME_PLATES[activePlate];
  const isNight = timeOfDay === 'night';
  const plateBlendClass = isNight ? 'plate-blend-night' : 'plate-blend-day-ivory';
  const sceneCopy = getSceneCopy(timeOfDay, 'companion');
  const dateLabel = formatCalendarDate();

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
      className="relative grid min-h-[100dvh] w-full grid-cols-[minmax(0,1fr)] grid-rows-[var(--header-height)_minmax(0,1fr)_36px] overflow-hidden md:h-[100dvh] md:min-h-[700px]"
    >
      {/* 极轻顶栏分隔细线（无四周杂乱飘浮英文） */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-x-0 top-[var(--header-height)] h-px bg-hairline" />
      </div>

      {/* 纯净微尘与夜晚台灯柔光晕 */}
      <HeroKomorebiLayer timeOfDay={timeOfDay} />

      {/* Row 1：悬浮顶栏占位 */}
      <div aria-hidden="true" className="w-full" />

      {/* Row 2：minmax(0, 1fr) 左右非对称海报主体（左 45% 引导展板 / 右 55% 大幅立绘舞台） */}
      <div className="relative z-20 mx-auto flex h-full min-h-0 w-full min-w-0 max-w-[1580px] px-5 py-5 sm:px-8 md:px-10 md:py-5 lg:px-14 lg:py-6 xl:pr-40 2xl:pr-32">
        <div className="grid h-full min-h-0 w-full min-w-0 grid-cols-1 gap-7 md:grid-cols-[minmax(0,45%)_minmax(0,55%)] md:gap-8 lg:gap-12">
          {/* 左 45%：严格流式纵向排列（01 ARCHIVE → 主标 + 一句话定位 + 短句 → 双路径行动入口） */}
          <div
            data-hero-panel="left"
            className={`order-2 flex min-h-0 flex-col justify-between gap-5 transition-opacity duration-500 md:order-1 md:border-r md:border-hairline md:pr-8 lg:pr-11 ${
              pureMode ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            {/* 顶部极简编号 */}
            <motion.div
              data-hero-block="archive-bar"
              animate={{
                opacity: revealed ? 1 : 0,
                filter: revealed ? 'blur(0px)' : 'blur(4px)',
              }}
              transition={{ duration: 0.7, delay: 0.08 }}
              className="flex items-baseline justify-between border-b border-hairline pb-3"
            >
              <span className="font-mono text-[12px] font-medium uppercase tracking-[0.22em] text-ink-secondary">
                01 · ARCHIVE
              </span>
              <span className="font-mono text-[12px] tracking-[0.16em] text-ink-muted">
                {sceneCopy.periodLabel}
              </span>
            </motion.div>

            {/* 第二眼：主标 LING / YUAN + 零源 + 一句话清晰定位 + 独立行光影短句 */}
            <motion.div
              animate={{
                opacity: revealed ? 1 : 0,
                filter: revealed ? 'blur(0px)' : 'blur(4px)',
                y: revealed ? 0 : 10,
              }}
              transition={{ duration: 0.85, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="my-auto flex flex-col gap-5 py-2"
            >
              <div>
                <h1
                  data-hero-block="title"
                  className="select-none font-display font-light uppercase text-ink"
                  style={{
                    fontSize: 'clamp(3.4rem, min(7.2vw, 10.4vh), 7.2rem)',
                    lineHeight: 0.9,
                    letterSpacing: '0.06em',
                  }}
                >
                  <span className="block">LING</span>
                  <span className="block">YUAN</span>
                </h1>

                <div
                  data-hero-block="cn-name"
                  className="mt-4 flex flex-wrap items-baseline gap-3.5"
                >
                  <span className="font-mincho text-xl font-medium tracking-[0.28em] text-ink lg:text-2xl">
                    零源
                  </span>
                  <span aria-hidden="true" className="h-px w-8 bg-hairline-strong" />
                  <span className="font-mincho text-[13.5px] tracking-[0.18em] text-ink-secondary">
                    零源的书房
                  </span>
                </div>
              </div>

              {/* 一句话清晰定位 + 当前光影短句（各自占据独立流式网格行，绝无叠字可能） */}
              <div
                data-hero-block="tagline"
                className="flex flex-col gap-3 border-l-2 pl-4"
                style={{ borderColor: isNight ? '#8CB2F5' : '#1B3578' }}
              >
                <p className="text-pretty font-mincho text-[14px] leading-7 tracking-[0.06em] text-ink sm:text-[14.5px]">
                  七岁，外静内皮。这里是她的午后书房与插画归档。
                </p>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={timeOfDay}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.28 }}
                    className="text-pretty font-mincho text-[13.5px] leading-6 tracking-[0.1em] text-ink-secondary"
                  >
                    {sceneCopy.periodLabel} · “{sceneCopy.verticalPoem}”
                  </motion.p>
                </AnimatePresence>
              </div>
            </motion.div>

            {/* 第三眼：双路径明牌行动入口按钮（48px 高度与优等生主按钮设计语言高度统一） */}
            <motion.div
              data-hero-block="cta-row"
              animate={{ opacity: revealed ? 1 : 0 }}
              transition={{ duration: 0.75, delay: 0.22 }}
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
                className="inline-flex h-[48px] items-center justify-center whitespace-nowrap border border-hairline-strong bg-transparent px-6 font-mincho text-[13.5px] font-medium tracking-[0.14em] text-ink transition-colors hover:border-ink hover:bg-surface"
              >
                进入专注番茄钟 →
              </button>
            </motion.div>
          </div>

          {/* 第一眼（右 55%）：大尺幅视觉舞台 + 深钴蓝实体垂直展签带 */}
          <div className="order-1 flex min-h-0 flex-col items-center justify-center md:order-2 md:items-end">
            <motion.div
              animate={{
                opacity: revealed ? 1 : 0,
                y: revealed ? 0 : 12,
              }}
              transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex max-h-full max-w-full flex-col items-center md:h-[90%] md:items-end"
            >
              <div className="relative flex min-h-0 flex-1 items-stretch justify-center">
                <div
                  data-hero-block="plate"
                  onMouseEnter={() => setPlateHovered(true)}
                  onMouseLeave={() => setPlateHovered(false)}
                  className="relative aspect-[4/5] w-[min(74vw,296px)] sm:w-[min(60vw,390px)] md:h-full md:w-auto md:max-w-[calc(50vw-56px)]"
                >
                  {/* 白天模式保留轻构图细框；夜晚模式取消生硬外框，改用极柔和暖调光晕自然融边 */}
                  {!isNight ? (
                    <motion.div
                      aria-hidden="true"
                      style={{ x: frameX, y: frameY }}
                      className="pointer-events-none absolute -bottom-2.5 -left-2.5 right-2.5 top-2.5 border border-cobalt/35"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="night-plate-halo pointer-events-none absolute -inset-6"
                    />
                  )}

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
                            <span className="pointer-events-none absolute right-full top-1/2 mr-2 -translate-y-1/2 whitespace-nowrap border border-hairline bg-canvas/95 px-2 py-0.5 font-mincho text-[10px] tracking-[0.18em] text-ink opacity-0 transition-opacity duration-200 group-hover/dot:opacity-100 group-focus-visible/dot:opacity-100">
                              {coord.label}
                            </span>
                          </span>
                        </button>
                      ))}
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
                        className="absolute bottom-3 left-3 right-3 z-30 max-w-[320px] border border-hairline-strong bg-canvas/95 px-4 py-3 backdrop-blur-[2px]"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-hairline pb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mincho text-xs tracking-[0.2em] text-ink">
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
                            <CloseHairline className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="mt-2 font-mincho text-xs leading-6 text-ink">
                          “{heroWhisper.line}”
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 深钴蓝实体垂直展签带 */}
                <div
                  data-hero-block="ribbon"
                  role="note"
                  aria-label="展览竖排展签"
                  className="exhibition-ribbon ml-2 flex w-[24px] shrink-0 select-none flex-col items-center justify-between py-3 sm:ml-3 sm:w-[30px] sm:py-4"
                >
                  <span className="h-1.5 w-1.5 bg-current opacity-85" />
                  <span className="exhibition-ribbon-text whitespace-nowrap font-mono text-[8.5px] uppercase sm:text-[9.5px]">
                    EXHIBITION 01 · LING YUAN
                  </span>
                  <span className="font-mono text-[8px] opacity-75">{plate.code}</span>
                </div>
              </div>

              {/* 画片底部极轻细线角标：纯净视图开关（移动端同列附清晰分段视图切换） */}
              <div className="mt-3 flex w-full items-center justify-between gap-4 border-t border-hairline pt-2.5 text-[12px] tracking-[0.14em] md:justify-end">
                {!pureMode && (
                  <div
                    role="group"
                    aria-label="移动端主视图切换"
                    className="inline-flex border border-hairline-strong sm:hidden"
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
                  <span className="hidden font-mono text-[11.5px] tracking-[0.14em] text-ink-muted md:inline">
                    {plate.caption}
                  </span>
                  <button
                    type="button"
                    onClick={onTogglePureMode}
                    aria-pressed={pureMode}
                    className={`border-b pb-0.5 text-[13px] transition-colors ${
                      pureMode
                        ? 'border-nebula text-nebula'
                        : 'border-transparent text-ink-secondary hover:border-ink hover:text-ink'
                    }`}
                  >
                    {pureMode ? '退出纯净' : '纯净'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Row 3：清晰可读的静态 36px 极简底栏 + 轻微呼吸向下引导箭头 */}
      <div
        data-hero-block="bottom-bar"
        className="relative z-20 flex h-[36px] w-full min-w-0 items-center overflow-hidden border-t border-hairline bg-canvas/95 px-4 sm:px-8 md:px-10 lg:px-14"
      >
        <div className="mx-auto flex w-full min-w-0 max-w-[1580px] items-center justify-between gap-3 text-[12px] tracking-[0.08em] text-ink-secondary sm:gap-4 sm:tracking-[0.14em]">
          <span className="min-w-0 flex-1 truncate font-mono">
            {dateLabel} · {sceneCopy.marqueeStatus}
          </span>
          <button
            type="button"
            onClick={onScrollToStudy}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mincho text-[12px] font-medium text-ink transition-colors hover:text-cobalt"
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
