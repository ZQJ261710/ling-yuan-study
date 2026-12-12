import { useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import {
  HOME_PLATES,
  POMODORO_SCHEMES,
  formatCalendarDate,
  type AmbientSoundKey,
  type DeskTask,
  type FocusDailyStats,
  type PomodoroPhase,
  type PomodoroSchemeKey,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';
import { CheckHairline } from './HairlineDecor';
import HeroKomorebiLayer from './HeroKomorebiLayer';

export function formatPomodoroClock(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface PomodoroControllerProps {
  scheme: PomodoroSchemeKey;
  phase: PomodoroPhase;
  cycleCompleted: number; // 0..4 within current 4-round cycle
  secondsLeft: number;
  totalSeconds: number;
  running: boolean;
  autoContinue: boolean;
  audioLinked: boolean;
  linkedSoundType: Exclude<AmbientSoundKey, 'mute'>;
  notifyEnabled: boolean;
  notifySupported: boolean;
  whisper: string;
  stats: FocusDailyStats;
  tasks: DeskTask[];
  activeTask: DeskTask | null;
  onSelectScheme: (scheme: PomodoroSchemeKey) => void;
  onToggleRun: () => void;
  onSkipPhase: () => void;
  onResetPhase: () => void;
  onToggleAutoContinue: () => void;
  onToggleAudioLink: () => void;
  onCycleLinkedSound: () => void;
  onToggleNotify: () => void;
  onCreateAndBindTask: (text: string) => void;
  onBindExistingTask: (id: string) => void;
  onToggleTaskDone: (id: string) => void;
  onEnterImmersive: () => void;
}

interface FocusStageHeroProps extends PomodoroControllerProps {
  timeOfDay: TimeOfDay;
  pureMode: boolean;
  onTogglePureMode: () => void;
  onChangeMode: (mode: StudyMode) => void;
  onScrollToWorkbench: () => void;
}

const PHASE_LABELS: Record<PomodoroPhase, string> = {
  focus: '专注中',
  shortBreak: '短休',
  longBreak: '长休',
};

/**
 * 视图 B「小小优等生」· 00 FOCUS STAGE 番茄钟专注舞台
 * - 左侧（45%）：完整大气的极简印刷番茄钟（25/5 & 50/10、4 颗深钴蓝几何墨点、1px 进度墨线、单行任务绑定、自动连贯/联动白噪音/通知/沉浸开关）
 * - 右侧（55%）：锁定 plate-study.png 大幅写字专注立绘 + 深钴蓝 FOCUS STUDIO · LING YUAN 实体展签带
 */
export default function FocusStageHero({
  timeOfDay,
  pureMode,
  scheme,
  phase,
  cycleCompleted,
  secondsLeft,
  totalSeconds,
  running,
  autoContinue,
  audioLinked,
  linkedSoundType,
  notifyEnabled,
  notifySupported,
  whisper,
  stats,
  tasks,
  activeTask,
  onSelectScheme,
  onToggleRun,
  onSkipPhase,
  onResetPhase,
  onToggleAutoContinue,
  onToggleAudioLink,
  onCycleLinkedSound,
  onToggleNotify,
  onCreateAndBindTask,
  onBindExistingTask,
  onToggleTaskDone,
  onEnterImmersive,
  onTogglePureMode,
  onChangeMode,
  onScrollToWorkbench,
}: FocusStageHeroProps) {
  const [taskDraft, setTaskDraft] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 90, damping: 24, mass: 0.8 });
  const smoothY = useSpring(rawY, { stiffness: 90, damping: 24, mass: 0.8 });
  const plateX = useTransform(smoothX, [-1, 1], [-3, 3]);
  const plateY = useTransform(smoothY, [-1, 1], [-2.5, 2.5]);
  const frameX = useTransform(smoothX, [-1, 1], [4, -4]);
  const frameY = useTransform(smoothY, [-1, 1], [3, -3]);

  const plate = HOME_PLATES.study;
  const isNight = timeOfDay === 'night';
  const schemeCfg = POMODORO_SCHEMES[scheme];
  const progress =
    totalSeconds > 0 ? Math.min(1, Math.max(0, (totalSeconds - secondsLeft) / totalSeconds)) : 0;

  const uncompletedTasks = tasks.filter((t) => !t.done);
  const dateLabel = formatCalendarDate();
  const phaseTag = running
    ? `${PHASE_LABELS[phase]} · ${formatPomodoroClock(secondsLeft)}`
    : `${schemeCfg.label} · ${PHASE_LABELS[phase]}待命`;

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = taskDraft.trim();
    if (!cleaned) return;
    onCreateAndBindTask(cleaned);
    setTaskDraft('');
    setPickerOpen(false);
  };

  const filledDotCount =
    phase === 'longBreak' ? 4 : Math.min(4, Math.max(0, cycleCompleted % 4));

  return (
    <section
      id="section-focus-stage"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        rawX.set(((e.clientX - rect.left) / rect.width - 0.5) * 2);
        rawY.set(((e.clientY - rect.top) / rect.height - 0.5) * 2);
      }}
      onMouseLeave={() => {
        rawX.set(0);
        rawY.set(0);
      }}
      className="relative grid min-h-[100dvh] w-full grid-cols-[minmax(0,1fr)] grid-rows-[var(--header-height)_minmax(0,1fr)_32px] overflow-hidden md:h-[100dvh] md:min-h-[700px]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-x-0 top-[var(--header-height)] h-px bg-hairline" />
      </div>

      <HeroKomorebiLayer timeOfDay={timeOfDay} />

      {/* Row 1：悬浮顶栏占位 */}
      <div aria-hidden="true" className="w-full" />

      {/* Row 2：非对称双栏番茄钟专注舞台 */}
      <div className="relative z-20 mx-auto flex h-full min-h-0 w-full min-w-0 max-w-[1580px] px-5 py-5 sm:px-8 md:px-10 md:py-5 lg:px-14 lg:py-6 xl:pr-36 2xl:pr-28">
        <div className="grid h-full min-h-0 w-full min-w-0 grid-cols-1 gap-7 md:grid-cols-[minmax(0,46%)_minmax(0,54%)] md:gap-8 lg:gap-12">
          {/* 左 46%：完整印刷策展风番茄钟系统 */}
          <div
            data-hero-panel="left"
            className={`order-2 flex min-h-0 flex-col justify-between transition-opacity duration-500 md:order-1 md:border-r md:border-hairline md:pr-8 lg:pr-11 ${
              pureMode ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            {/* 顶部抬头与当日统计入口 */}
            <div
              data-hero-block="focus-header"
              className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-3"
            >
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-ink-muted">
                  FOCUS MODE
                </span>
                <span className="text-ink-faint">·</span>
                <span className="font-mincho text-xs tracking-[0.2em] text-ink">小小优等生</span>
              </div>

              <button
                type="button"
                onClick={onScrollToWorkbench}
                className="font-mono text-[10px] tracking-[0.18em] text-cobalt transition-colors hover:text-ink"
              >
                今日 {String(stats.sessions).padStart(2, '0')} 轮 ·{' '}
                {String(stats.totalMinutes).padStart(2, '0')} MIN →
              </button>
            </div>

            {/* 核心番茄钟主体 */}
            <div data-hero-block="focus-timer" className="my-auto py-4">
              {/* 双档切换 + 4 颗深钴蓝几何墨点 */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div role="group" aria-label="番茄钟档位" className="flex items-center gap-4 text-xs">
                  {(['25-5', '50-10'] as PomodoroSchemeKey[]).map((key) => {
                    const active = scheme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onSelectScheme(key)}
                        aria-pressed={active}
                        className={`border-b pb-0.5 font-mono text-[11px] tracking-[0.12em] transition-colors ${
                          active
                            ? 'border-ink text-ink'
                            : 'border-transparent text-ink-muted hover:text-ink'
                        }`}
                      >
                        {POMODORO_SCHEMES[key].label}
                      </button>
                    );
                  })}
                </div>

                {/* 4 颗深钴蓝几何周期墨点（● ● ○ ○） */}
                <div className="flex items-center gap-3">
                  <div
                    className="flex items-center gap-1.5"
                    aria-label={`四轮周期进度：已完成 ${filledDotCount} 轮`}
                  >
                    {[0, 1, 2, 3].map((dotIdx) => {
                      const filled = dotIdx < filledDotCount;
                      const isCurrent = !filled && dotIdx === filledDotCount && phase === 'focus';
                      return (
                        <span
                          key={dotIdx}
                          className="block h-2 w-2 rounded-full border transition-colors duration-300"
                          style={{
                            borderColor: isNight ? '#8CB2F5' : '#1B3578',
                            backgroundColor: filled
                              ? isNight
                                ? '#8CB2F5'
                                : '#1B3578'
                              : isCurrent && running
                                ? isNight
                                  ? 'rgba(140, 178, 245, 0.35)'
                                  : 'rgba(27, 53, 120, 0.25)'
                                : 'transparent',
                          }}
                        />
                      );
                    })}
                  </div>
                  <span className="font-mono text-[10px] tracking-[0.18em] text-ink-muted">
                    {phase === 'focus'
                      ? `第 ${Math.min(4, filledDotCount + 1)}/4 轮`
                      : phase === 'longBreak'
                        ? `长休 ${schemeCfg.longBreakMinutes}m`
                        : `短休 ${schemeCfg.shortBreakMinutes}m`}
                  </span>
                </div>
              </div>

              {/* 极大细体衬线等宽倒计时 */}
              <div className="mt-4 flex items-baseline justify-between gap-4">
                <div
                  className="select-none font-display font-light leading-none tracking-[0.04em] text-ink"
                  style={{
                    fontSize: 'clamp(4rem, min(7.6vw, 11.2vh), 6.8rem)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatPomodoroClock(secondsLeft)}
                </div>

                <span
                  className="font-mono text-[11px] uppercase tracking-[0.22em]"
                  style={{
                    color:
                      phase === 'focus'
                        ? isNight
                          ? '#8CB2F5'
                          : '#1B3578'
                        : 'var(--accent-violet)',
                  }}
                >
                  {running ? PHASE_LABELS[phase] : `${PHASE_LABELS[phase]} · 待命`}
                </span>
              </div>

              {/* 1px 极细水平进度墨线 */}
              <div className="mt-4 h-px w-full bg-hairline">
                <div
                  className="h-full transition-transform duration-500 ease-out"
                  style={{
                    backgroundColor:
                      phase === 'focus'
                        ? isNight
                          ? '#8CB2F5'
                          : '#1B3578'
                        : 'var(--accent-violet)',
                    transform: `scaleX(${progress})`,
                    transformOrigin: 'left',
                  }}
                />
              </div>

              {/* 无框极简操作栏：开始/暂停 · 跳过本段 · 重置 · 自动连贯 · 沉浸 */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5 text-xs tracking-[0.14em]">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={onToggleRun}
                    className="border-b border-ink pb-0.5 font-mincho text-sm text-ink transition-colors hover:border-cobalt hover:text-cobalt"
                  >
                    {running ? '暂停' : '开始'}
                  </button>
                  <button
                    type="button"
                    onClick={onSkipPhase}
                    className="border-b border-transparent pb-0.5 font-mincho text-ink-muted transition-colors hover:border-ink hover:text-ink"
                  >
                    跳过本段
                  </button>
                  <button
                    type="button"
                    onClick={onResetPhase}
                    className="border-b border-transparent pb-0.5 font-mincho text-ink-muted transition-colors hover:border-ink hover:text-ink"
                  >
                    重置
                  </button>
                </div>

                <div className="flex items-center gap-4 text-[11px]">
                  <button
                    type="button"
                    onClick={onToggleAutoContinue}
                    aria-pressed={autoContinue}
                    className={`border-b pb-0.5 transition-colors ${
                      autoContinue
                        ? 'border-cobalt text-cobalt'
                        : 'border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    自动连贯 {autoContinue ? '· 开' : ''}
                  </button>

                  <span aria-hidden="true" className="h-3 w-px bg-hairline-strong" />

                  <button
                    type="button"
                    onClick={onEnterImmersive}
                    title="进入沉浸伴学全屏视图（快捷键 F）"
                    className="border-b border-ink pb-0.5 font-mincho text-ink transition-colors hover:border-nebula hover:text-nebula"
                  >
                    沉浸 <span className="font-mono text-[10px] text-ink-faint">F</span>
                  </button>
                </div>
              </div>

              {/* 克制零源伴学短句（直接开口，无第三人称旁白） */}
              <AnimatePresence mode="wait">
                <motion.p
                  key={whisper}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="mt-5 border-l pl-3 font-mincho text-xs leading-6 tracking-[0.08em] text-ink-secondary"
                  style={{ borderColor: isNight ? '#8CB2F5' : '#1B3578' }}
                >
                  “{whisper}”
                </motion.p>
              </AnimatePresence>
            </div>

            {/* 底部：单行任务绑定与联动设置 */}
            <div data-hero-block="focus-task" className="border-t border-hairline pt-3.5">
              {/* 当前绑定任务展示 + 快捷从待办选择 */}
              <div className="flex items-center justify-between gap-3 text-[11px]">
                {activeTask ? (
                  <div className="flex min-w-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleTaskDone(activeTask.id)}
                      aria-label={activeTask.done ? '取消完成当前任务' : '标记完成当前任务'}
                      className={`flex h-3 w-3 shrink-0 items-center justify-center border transition-colors ${
                        activeTask.done
                          ? 'border-cobalt bg-cobalt text-canvas'
                          : 'border-hairline-strong hover:border-ink'
                      }`}
                    >
                      {activeTask.done && <CheckHairline className="h-2.5 w-2.5" />}
                    </button>
                    <span
                      className={`truncate font-mincho text-ink ${
                        activeTask.done ? 'text-ink-faint line-through' : ''
                      }`}
                      title={activeTask.text}
                    >
                      本轮：{activeTask.text}
                    </span>
                    {activeTask.pomodoros > 0 && (
                      <span
                        className="shrink-0 font-mono text-[10px]"
                        style={{ color: isNight ? '#8CB2F5' : '#1B3578' }}
                      >
                        {'●'.repeat(Math.min(5, activeTask.pomodoros))}
                        {activeTask.pomodoros > 5 ? `+${activeTask.pomodoros - 5}` : ''}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="font-mincho text-ink-muted">未绑定本轮任务</span>
                )}

                {uncompletedTasks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPickerOpen((v) => !v)}
                    className="shrink-0 whitespace-nowrap font-mono text-[10px] tracking-[0.14em] text-ink-muted transition-colors hover:text-ink"
                  >
                    {pickerOpen ? '收起待办' : '选待办 ▾'}
                  </button>
                )}
              </div>

              {/* 展开点选 WORKBENCH 未完成待办 */}
              <AnimatePresence>
                {pickerOpen && uncompletedTasks.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-2 overflow-hidden border border-hairline bg-canvas/95"
                  >
                    <div className="max-h-28 divide-y divide-hairline overflow-y-auto">
                      {uncompletedTasks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            onBindExistingTask(t.id);
                            setPickerOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[11px] transition-colors hover:bg-surface ${
                            activeTask?.id === t.id ? 'text-cobalt' : 'text-ink-secondary'
                          }`}
                        >
                          <span className="truncate">{t.text}</span>
                          <span className="shrink-0 font-mono text-[10px] text-ink-faint">
                            {activeTask?.id === t.id ? '当前' : '绑定'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 1px 下划线回车新建并双向同步 */}
              <form onSubmit={handleTaskSubmit} className="mt-2.5 flex items-end gap-3">
                <input
                  type="text"
                  value={taskDraft}
                  onChange={(e) => setTaskDraft(e.target.value)}
                  maxLength={60}
                  placeholder="输入新任务回车，双向同步至下方工作台……"
                  aria-label="输入本轮专注任务"
                  className="flex-1 border-b border-hairline-strong bg-transparent pb-1 text-xs text-ink placeholder:text-ink-faint focus:border-cobalt focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!taskDraft.trim()}
                  className="shrink-0 whitespace-nowrap border-b border-ink pb-1 font-mono text-[10px] tracking-[0.16em] text-ink transition-colors hover:border-cobalt hover:text-cobalt disabled:opacity-30"
                >
                  绑定
                </button>
              </form>

              {/* 联动白噪音 + 到点通知 */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-ink-muted">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onToggleAudioLink}
                    aria-pressed={audioLinked}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-ink"
                  >
                    <span
                      className={`block h-2.5 w-2.5 border ${
                        audioLinked ? 'border-cobalt bg-cobalt' : 'border-hairline-strong'
                      }`}
                    />
                    <span>专注联动白噪音</span>
                  </button>
                  {audioLinked && (
                    <button
                      type="button"
                      onClick={onCycleLinkedSound}
                      className="border-b border-hairline-strong pb-0.5 font-mono text-[10px] text-cobalt hover:border-cobalt"
                    >
                      {linkedSoundType === 'rain' ? '细雨' : '微风'}
                    </button>
                  )}
                </div>

                {notifySupported && (
                  <button
                    type="button"
                    onClick={onToggleNotify}
                    aria-pressed={notifyEnabled}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-ink"
                  >
                    <span
                      className={`block h-2.5 w-2.5 border ${
                        notifyEnabled ? 'border-nebula bg-nebula' : 'border-hairline-strong'
                      }`}
                    />
                    <span>到点通知 {notifyEnabled ? '· 开' : ''}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 右 54%：锁定 plate-study.png 大尺幅安静写字舞台 + 深钴蓝 FOCUS STUDIO 展签带 */}
          <div className="order-1 flex min-h-0 flex-col items-center justify-center md:order-2 md:items-end">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex max-h-full max-w-full flex-col items-center md:h-[90%] md:items-end"
            >
              <div className="relative flex min-h-0 flex-1 items-stretch justify-center">
                <div
                  data-hero-block="plate"
                  className="relative aspect-[4/5] w-[min(74vw,296px)] sm:w-[min(56vw,380px)] md:h-full md:w-auto md:max-w-[calc(48vw-56px)]"
                >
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
                    <img
                      src={plate.src}
                      alt={plate.alt}
                      className={`h-full w-full select-none object-contain ${
                        isNight ? 'plate-blend-night' : 'plate-blend-day-ivory'
                      }`}
                      draggable={false}
                    />
                  </motion.div>
                </div>

                {/* 深钴蓝实体垂直展签带：FOCUS STUDIO · LING YUAN */}
                <div
                  data-hero-block="ribbon"
                  role="note"
                  aria-label="专注工坊竖排展签"
                  className="exhibition-ribbon ml-2 flex w-[24px] shrink-0 select-none flex-col items-center justify-between py-3 sm:ml-3 sm:w-[30px] sm:py-4"
                >
                  <span className="h-1.5 w-1.5 bg-current opacity-85" />
                  <span className="exhibition-ribbon-text whitespace-nowrap font-mono text-[8.5px] uppercase sm:text-[9.5px]">
                    FOCUS STUDIO · LING YUAN
                  </span>
                  <span className="font-mono text-[8px] opacity-75">02</span>
                </div>
              </div>

              {/* 底部极轻操作角标 */}
              <div className="mt-3 flex w-full items-center justify-between gap-4 border-t border-hairline pt-2 text-[11px] tracking-[0.16em] md:justify-end">
                {!pureMode && (
                  <div
                    role="group"
                    aria-label="移动端主视图切换"
                    className="flex items-center gap-2.5 sm:hidden"
                  >
                    <button
                      type="button"
                      onClick={() => onChangeMode('companion')}
                      className="border-b border-transparent pb-0.5 text-ink-muted hover:text-ink"
                    >
                      日常陪伴
                    </button>
                    <span aria-hidden="true" className="text-ink-faint">
                      |
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeMode('scholar')}
                      aria-pressed
                      className="border-b border-cobalt pb-0.5 text-cobalt"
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

      {/* Row 3：安静静态 32px 底部专注状态栏（无滚动干扰、零裁切） */}
      <div
        data-hero-block="bottom-bar"
        className="relative z-20 flex h-[32px] w-full min-w-0 items-center overflow-hidden border-t border-hairline bg-canvas/90 px-4 sm:px-8 md:px-10 lg:px-14"
      >
        <div className="mx-auto flex w-full min-w-0 max-w-[1580px] items-center justify-between gap-3 font-mono text-[10px] tracking-[0.1em] text-ink-muted sm:gap-4 sm:tracking-[0.2em]">
          <span className="min-w-0 flex-1 truncate">
            {dateLabel} · {phaseTag}
          </span>
          <button
            type="button"
            onClick={onScrollToWorkbench}
            className="shrink-0 whitespace-nowrap transition-colors hover:text-ink"
          >
            00 / 02 · 向下查看任务账本
          </button>
        </div>
      </div>
    </section>
  );
}
