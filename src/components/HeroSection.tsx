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
 * 00 HERO · 日系美术馆特展非对称双栏海报（Asymmetric Editorial Poster）
 * - 严格纵向三段式网格：var(--header-height) / minmax(0, 1fr) / 32px，彻底杜绝跑马灯截断
 * - 左 45% 平面排版展板（深钴蓝 01 编号 + 巨型双行 LING / YUAN + 独立留白竖排短句列 + 左下双模式共生区）
 * - 右 55% 大尺幅视觉舞台（占据主体 86%~90% 高度的主立绘 + 高纯度深钴蓝 #1B3578 实体垂直展签带）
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

  // 克制鼠标 3D 轻视差（2px~5px 阻尼错位）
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
      className="relative grid min-h-[100dvh] w-full grid-rows-[var(--header-height)_minmax(0,1fr)_32px] overflow-hidden md:h-[100dvh] md:min-h-[700px]"
    >
      {/* 1. 极克制建筑参考线（仅保留外框微十字准星与中轴分隔参考，无杂乱飘浮英文） */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-x-0 top-[var(--header-height)] h-px bg-hairline" />
        <CrosshairMark className="absolute left-5 top-[calc(var(--header-height)+10px)] h-2.5 w-2.5 text-ink-faint sm:left-8" />
        <CrosshairMark className="absolute right-5 top-[calc(var(--header-height)+10px)] h-2.5 w-2.5 text-ink-faint sm:right-8" />
      </div>

      {/* 1.5 纯净极微光尘层（彻底去除灰色模糊窗影，夜晚提供柔和台灯聚光晕） */}
      <HeroKomorebiLayer timeOfDay={timeOfDay} />

      {/* Row 1：固定悬浮顶栏严格占位行 */}
      <div aria-hidden="true" className="w-full" />

      {/* Row 2：minmax(0, 1fr) 非对称双栏特展海报主体区 */}
      <div className="relative z-20 mx-auto flex h-full min-h-0 w-full max-w-[1600px] px-5 py-5 sm:px-8 md:px-10 md:py-5 lg:px-14 lg:py-6">
        <div className="grid h-full min-h-0 w-full grid-cols-1 gap-7 md:grid-cols-[minmax(0,45%)_minmax(0,55%)] md:gap-8 lg:gap-12">
          {/* ================================================================
           * 左侧（45%）：平面排版展板（极端尺度反差 + 独立轨道防撞车）
           * ================================================================ */}
          <div
            className={`order-2 flex min-h-0 flex-col justify-between transition-opacity duration-500 md:order-1 md:border-r md:border-hairline md:pr-8 lg:pr-11 ${
              pureMode ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            {/* 顶部编目条：ARCHIVE NO. 01 + 深钴蓝细体衬线大编号 01 */}
            <motion.div
              animate={{
                opacity: revealed ? 1 : 0,
                filter: revealed ? 'blur(0px)' : 'blur(4px)',
              }}
              transition={{ duration: 0.75, delay: 0.1 }}
              className="flex items-baseline justify-between border-b border-hairline pb-3"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-ink-muted">
                  ARCHIVE NO. 01
                </span>
                <span aria-hidden="true" className="hidden h-px w-8 bg-hairline-strong sm:inline-block" />
                <span className="hidden font-mono text-[10px] tracking-[0.18em] text-ink-faint sm:inline">
                  {sceneCopy.periodLabel}
                </span>
              </div>
              <span
                className="font-display text-3xl font-light leading-none tracking-[0.06em] md:text-4xl"
                style={{ color: isNight ? '#8CB2F5' : '#1B3578' }}
              >
                01
              </span>
            </motion.div>

            {/* 中部核心区：左列巨型双行 LING / YUAN + 右列独立竖排短句（硬间距 >= 24px） */}
            <motion.div
              animate={{
                opacity: revealed ? 1 : 0,
                filter: revealed ? 'blur(0px)' : 'blur(4px)',
                y: revealed ? 0 : 10,
              }}
              transition={{ duration: 0.85, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="my-auto grid grid-cols-1 items-start gap-5 py-4 md:grid-cols-[minmax(0,1fr)_auto] md:gap-7 lg:gap-9"
            >
              {/* 巨型双行展示主标 + 明朝体中文名 */}
              <div className="min-w-0">
                <h1
                  className="font-display font-light uppercase text-ink select-none"
                  style={{
                    fontSize: 'clamp(3.35rem, min(7.6vw, 11.4vh), 7.6rem)',
                    lineHeight: 0.89,
                    letterSpacing: '0.06em',
                  }}
                >
                  <span className="block">LING</span>
                  <span className="block">YUAN</span>
                </h1>

                <div className="mt-4 flex flex-wrap items-baseline gap-3.5 md:mt-5">
                  <span className="font-mincho text-xl font-medium tracking-[0.28em] text-ink lg:text-2xl">
                    零源
                  </span>
                  <span aria-hidden="true" className="h-px w-8 bg-hairline-strong" />
                  <span className="font-mincho text-xs tracking-[0.24em] text-ink-muted">
                    零源的书房
                  </span>
                </div>

                {/* 移动端横排时令短句 */}
                <p className="mt-3 font-mincho text-xs leading-6 tracking-[0.18em] text-ink-secondary md:hidden">
                  {sceneCopy.periodLabel} · {sceneCopy.verticalPoem}
                </p>
              </div>

              {/* 桌面端独立竖排短句轨道（物理隔离，与英文主标至少 28px 硬间距） */}
              <div className="hidden shrink-0 items-start gap-3 pt-1.5 md:flex">
                <div className="flex flex-col items-center gap-2 pt-0.5">
                  <span
                    className="h-8 w-px"
                    style={{ backgroundColor: isNight ? 'rgba(140, 178, 245, 0.55)' : '#1B3578' }}
                  />
                  <span className="vertical-poem font-mono text-[10px] tracking-[0.24em] text-ink-faint">
                    {sceneCopy.periodLabel}
                  </span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={`${timeOfDay}-${mode}`}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.3 }}
                    className="vertical-poem whitespace-nowrap font-mincho text-[13px] text-ink-secondary lg:text-[14px]"
                  >
                    {sceneCopy.verticalPoem}
                  </motion.p>
                </AnimatePresence>
              </div>
            </motion.div>

            {/* 左下双模式共生区：日常陪伴极简留白引导 / 小小优等生极简专注计时器 */}
            <div className="border-t border-hairline pt-4">
              <AnimatePresence mode="wait">
                {mode === 'scholar' ? (
                  <FocusTimerPanel key="hero-focus-timer" {...focusTimer} />
                ) : (
                  <motion.div
                    key="hero-companion-footer"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.35 }}
                    className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
                  >
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-ink-faint">
                        {dateLabel}
                      </p>
                      <p className="mt-1.5 font-mincho text-xs tracking-[0.14em] text-ink-muted">
                        {sceneCopy.marqueeStatus}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={onScrollToStudy}
                      className="group inline-flex shrink-0 items-center gap-3 self-start border-b border-transparent pb-0.5 font-mono text-[10px] uppercase tracking-[0.24em] text-ink-muted transition-colors hover:border-ink hover:text-ink sm:self-end"
                    >
                      <span>SCROLL TO EXPLORE ↓</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* ================================================================
           * 右侧（55%）：大尺幅视觉舞台（占据主体 88% 高度 + 深钴蓝实体垂直展签带）
           * ================================================================ */}
          <div className="order-1 flex min-h-0 flex-col items-center justify-center md:order-2 md:items-end">
            <motion.div
              animate={{
                opacity: revealed ? 1 : 0,
                y: revealed ? 0 : 12,
              }}
              transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex max-h-full max-w-full flex-col items-center md:h-[90%] md:items-end"
            >
              {/* 大尺幅立绘 + 贴靠右缘的实体深钴蓝垂直展签带 */}
              <div className="relative flex min-h-0 flex-1 items-stretch justify-center">
                {/* 主立绘容器（4:5 比例，撑满 86%~90% 主体高度） */}
                <div
                  onMouseEnter={() => setPlateHovered(true)}
                  onMouseLeave={() => setPlateHovered(false)}
                  className="relative aspect-[4/5] w-[min(78vw,320px)] sm:w-[min(60vw,390px)] md:h-full md:w-auto md:max-w-[calc(52vw-44px)]"
                >
                  {/* 背后极克制 1px 构图细框（微视差） */}
                  <motion.div
                    aria-hidden="true"
                    style={{ x: frameX, y: frameY }}
                    className={`pointer-events-none absolute -bottom-2.5 -left-2.5 right-2.5 top-2.5 border transition-colors duration-700 ${
                      isNight ? 'border-lampgold/25' : 'border-cobalt/35'
                    }`}
                  />

                  {/* 无界大尺幅画片（白天纯 multiply 融纸 / 夜晚四边柔暗羽化） */}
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

                    {/* 3 枚微光菱形交互锚点：默认隐藏，仅悬停画片时浮现，严格避开五官与兔脸 */}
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

                  {/* 轻触锚点或计时提示浮笺（稳稳收在画幅左下角内侧，绝不跨栏碰字） */}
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

                {/* 核心视觉锚点：高纯度深钴蓝实体垂直展签带（零圆角、贯穿立绘主轴） */}
                <div
                  aria-hidden="true"
                  className="exhibition-ribbon ml-2 flex w-[24px] shrink-0 select-none flex-col items-center justify-between py-3 sm:ml-3 sm:w-[30px] sm:py-4"
                >
                  <span className="h-1.5 w-1.5 bg-current opacity-85" />
                  <span className="exhibition-ribbon-text whitespace-nowrap font-mono text-[8.5px] uppercase sm:text-[9.5px]">
                    EXHIBITION 01 · LING YUAN · SUNLIT STUDY
                  </span>
                  <span className="font-mono text-[8px] opacity-75">
                    {plate.code}
                  </span>
                </div>
              </div>

              {/* 画片底部极轻细线角标：纯净视图开关（移动端同列附双模式直切） */}
              <div className="mt-3 flex w-full items-center justify-between gap-4 border-t border-hairline pt-2 text-[11px] tracking-[0.16em] md:justify-end">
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
                  </div>
                )}

                <div className="ml-auto flex items-center gap-4">
                  <span className="hidden font-mono text-[10px] tracking-[0.18em] text-ink-faint md:inline">
                    {plate.caption}
                  </span>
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
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Row 3：固定 32px 底部状态跑马灯（稳稳锁在最底行，绝不被裁切挤压） */}
      <div className="marquee-shell relative z-20 flex h-[32px] w-full items-center overflow-hidden border-t border-hairline bg-canvas/90">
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
