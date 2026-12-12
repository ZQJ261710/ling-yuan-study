import { useEffect, useRef, useState } from 'react';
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
import { CheckHairline, GearHairline } from './HairlineDecor';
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

/**
 * 视图 B「小小优等生」· 00 FOCUS STAGE（博朗精密仪表 × 日系平面海报）
 * - 左栏（48%）：垂直居中紧密编组的 1 → 2 → 3 单向伴学控制台
 *   STEP 01 本轮专注目标（44px 锐利细框输入/选清单槽 + 当日账本入口）
 *   STEP 02 超巨型海报级倒计时 + 明确无歧义状态标 + 4 颗深钴蓝进度点 + 博朗刻度轨道 + 分段档位
 *   STEP 03 唯一深钴蓝实体主按钮（48px，夜色自动高对比反色）+ 沉浸全屏 + 跳过/重置 + 设置浮层渐进式披露
 *   STEP 04 零源清晰正文字号伴学引用槽
 * - 右栏（52%）：锁定 plate-study.png 大尺幅写字立绘 + 深钴蓝 FOCUS STUDIO · LING YUAN 实体展签带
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
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [taskDraft, setTaskDraft] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const pickerRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const goalInputRef = useRef<HTMLInputElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 90, damping: 24, mass: 0.8 });
  const smoothY = useSpring(rawY, { stiffness: 90, damping: 24, mass: 0.8 });
  const plateX = useTransform(smoothX, [-1, 1], [-3, 3]);
  const plateY = useTransform(smoothY, [-1, 1], [-2.5, 2.5]);
  const frameX = useTransform(smoothX, [-1, 1], [4, -4]);
  const frameY = useTransform(smoothY, [-1, 1], [3, -3]);

  // 点击外部或按 Esc 关闭清单下拉与设置浮层
  useEffect(() => {
    if (!pickerOpen && !settingsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (pickerOpen && pickerRef.current && !pickerRef.current.contains(target)) {
        setPickerOpen(false);
      }
      if (settingsOpen && settingsRef.current && !settingsRef.current.contains(target)) {
        setSettingsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPickerOpen(false);
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [pickerOpen, settingsOpen]);

  const plate = HOME_PLATES.study;
  const isNight = timeOfDay === 'night';
  const schemeCfg = POMODORO_SCHEMES[scheme];
  const progress =
    totalSeconds > 0 ? Math.min(1, Math.max(0, (totalSeconds - secondsLeft) / totalSeconds)) : 0;

  const uncompletedTasks = tasks.filter((t) => !t.done);
  const dateLabel = formatCalendarDate();

  const filledDotCount =
    phase === 'longBreak' ? 4 : Math.min(4, Math.max(0, cycleCompleted % 4));
  const currentRoundIndex = Math.min(4, filledDotCount + 1);

  // 严格清晰无歧义的状态文案（彻底杜绝「专注中 · 待命」等矛盾词）
  const statusLabel =
    phase === 'shortBreak'
      ? '短休中'
      : phase === 'longBreak'
        ? '长休中'
        : running
          ? `专注进行中 · 第 ${currentRoundIndex}/4 轮`
          : secondsLeft < totalSeconds
            ? `已暂停 · 第 ${currentRoundIndex}/4 轮`
            : `待命中 · 第 ${currentRoundIndex}/4 轮`;

  const primaryButtonLabel = running
    ? phase === 'focus'
      ? '❚❚ 暂停专注'
      : '❚❚ 暂停休息'
    : phase === 'focus'
      ? secondsLeft < totalSeconds
        ? '▶ 继续这一轮专注'
        : '▶ 开始这一轮专注'
      : '▶ 开始休息倒计时';

  const hasActiveSettings = autoContinue || audioLinked || notifyEnabled;

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = taskDraft.trim();
    if (!cleaned) {
      setIsEditingGoal(false);
      return;
    }
    onCreateAndBindTask(cleaned);
    setTaskDraft('');
    setIsEditingGoal(false);
    setPickerOpen(false);
    goalInputRef.current?.blur();
  };

  const displayedGoalValue = isEditingGoal ? taskDraft : (activeTask?.text ?? '');
  const isGoalDirty = isEditingGoal && taskDraft.trim().length > 0 && taskDraft.trim() !== activeTask?.text;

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
      className="relative grid min-h-[100dvh] w-full grid-cols-[minmax(0,1fr)] grid-rows-[var(--header-height)_minmax(0,1fr)_36px] overflow-hidden md:h-[100dvh] md:min-h-[700px]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-x-0 top-[var(--header-height)] h-px bg-hairline" />
      </div>

      <HeroKomorebiLayer timeOfDay={timeOfDay} />

      {/* Row 1：悬浮顶栏占位 */}
      <div aria-hidden="true" className="w-full" />

      {/* Row 2：左 48% 博朗精密伴学控制台 / 右 52% 大幅安静写字舞台 */}
      <div className="relative z-20 mx-auto flex h-full min-h-0 w-full min-w-0 max-w-[1580px] px-5 py-5 sm:px-8 md:px-10 md:py-5 lg:px-14 lg:py-6 xl:pr-40 2xl:pr-32">
        <div className="grid h-full min-h-0 w-full min-w-0 grid-cols-1 gap-7 md:grid-cols-[minmax(0,48%)_minmax(0,52%)] md:gap-8 lg:gap-12">
          {/* 左 48%：垂直居中紧密编组的 1 → 2 → 3 单向控制台（消除割裂死白） */}
          <div
            data-hero-panel="left"
            className={`order-2 flex min-h-0 flex-col justify-center gap-6 transition-opacity duration-500 md:order-1 md:border-r md:border-hairline md:pr-8 lg:gap-7 lg:pr-11 ${
              pureMode ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            {/* STEP 01 · 顶部明确本轮专注目标（44px 锐利细框输入/选择槽） */}
            <div
              ref={pickerRef}
              data-hero-block="focus-goal"
              className={`relative z-30 transition-opacity duration-300 ${
                running && !pickerOpen
                  ? 'opacity-[0.65] hover:opacity-100 focus-within:opacity-100'
                  : 'opacity-100'
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono text-[12px] font-medium tracking-[0.16em] text-ink-secondary">
                  01 · 本轮专注目标
                </span>
                <button
                  type="button"
                  onClick={onScrollToWorkbench}
                  className="whitespace-nowrap font-mono text-[12px] font-medium tracking-[0.12em] text-cobalt transition-colors hover:text-ink"
                >
                  今日 {String(stats.sessions).padStart(2, '0')} 轮 ·{' '}
                  {String(stats.totalMinutes).padStart(2, '0')} MIN →
                </button>
              </div>

              <form
                onSubmit={handleTaskSubmit}
                className="mt-2.5 flex h-[44px] w-full items-stretch border border-hairline-strong bg-canvas transition-colors hover:border-cobalt focus-within:border-cobalt"
              >
                {activeTask && !isEditingGoal && (
                  <button
                    type="button"
                    onClick={() => onToggleTaskDone(activeTask.id)}
                    aria-label={activeTask.done ? '取消完成当前任务' : '标记完成当前任务'}
                    className="flex shrink-0 items-center justify-center pl-3 pr-1 text-ink-secondary transition-colors hover:text-cobalt"
                  >
                    <span
                      className={`flex h-3.5 w-3.5 items-center justify-center border transition-colors ${
                        activeTask.done
                          ? 'border-cobalt bg-cobalt text-canvas'
                          : 'border-hairline-strong hover:border-cobalt'
                      }`}
                    >
                      {activeTask.done && <CheckHairline className="h-2.5 w-2.5" />}
                    </span>
                  </button>
                )}

                <input
                  ref={goalInputRef}
                  type="text"
                  value={displayedGoalValue}
                  onFocus={(e) => {
                    setIsEditingGoal(true);
                    setTaskDraft(activeTask?.text ?? '');
                    window.requestAnimationFrame(() => e.target.select());
                  }}
                  onChange={(e) => {
                    if (!isEditingGoal) setIsEditingGoal(true);
                    setTaskDraft(e.target.value);
                  }}
                  onBlur={() => {
                    if (!taskDraft.trim()) setIsEditingGoal(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsEditingGoal(false);
                      setTaskDraft('');
                      e.currentTarget.blur();
                    }
                  }}
                  maxLength={60}
                  placeholder="输入本轮专注目标，回车锁定……"
                  aria-label="输入本轮专注任务"
                  className={`min-w-0 flex-1 bg-transparent px-3 font-mincho text-[14px] text-ink placeholder:text-ink-muted focus:outline-none ${
                    !isEditingGoal && activeTask?.done ? 'text-ink-muted line-through' : ''
                  }`}
                />

                {isGoalDirty ? (
                  <button
                    type="submit"
                    className="shrink-0 whitespace-nowrap border-l border-hairline-strong bg-surface px-3.5 font-mincho text-[13px] font-medium text-cobalt transition-colors hover:bg-cobalt hover:text-canvas"
                  >
                    锁定 ↵
                  </button>
                ) : (
                  activeTask &&
                  activeTask.pomodoros > 0 && (
                    <span
                      title={`该任务已完成 ${activeTask.pomodoros} 轮专注`}
                      className="hidden shrink-0 items-center px-2.5 font-mono text-[11.5px] text-cobalt sm:inline-flex"
                    >
                      {'●'.repeat(Math.min(4, activeTask.pomodoros))}
                      {activeTask.pomodoros > 4 ? `+${activeTask.pomodoros - 4}` : ''}
                    </span>
                  )
                )}

                <button
                  type="button"
                  onClick={() => setPickerOpen((v) => !v)}
                  aria-expanded={pickerOpen}
                  aria-haspopup="listbox"
                  className={`shrink-0 whitespace-nowrap border-l border-hairline-strong px-3.5 font-mincho text-[13px] transition-colors ${
                    pickerOpen
                      ? 'bg-ink text-canvas'
                      : 'text-ink-secondary hover:bg-surface hover:text-ink'
                  }`}
                >
                  从清单选 ▾
                </button>
              </form>

              {/* 锐利无圆角待办选择下拉 */}
              <AnimatePresence>
                {pickerOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 2 }}
                    transition={{ duration: 0.16 }}
                    role="listbox"
                    aria-label="从工作台清单选择本轮目标"
                    className="absolute left-0 right-0 top-full z-40 mt-1.5 border border-hairline-strong bg-canvas"
                  >
                    {uncompletedTasks.length === 0 ? (
                      <div className="px-3.5 py-3 text-[13px] text-ink-muted">
                        暂无未完成待办，直接在上方输入框回车即可新建。
                      </div>
                    ) : (
                      <div className="max-h-48 divide-y divide-hairline overflow-y-auto">
                        {uncompletedTasks.map((t) => {
                          const isCurrent = activeTask?.id === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              role="option"
                              aria-selected={isCurrent}
                              onClick={() => {
                                onBindExistingTask(t.id);
                                setIsEditingGoal(false);
                                setTaskDraft('');
                                setPickerOpen(false);
                              }}
                              className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-[13px] transition-colors hover:bg-surface ${
                                isCurrent ? 'bg-surface font-medium text-cobalt' : 'text-ink'
                              }`}
                            >
                              <span className="min-w-0 flex-1 truncate">{t.text}</span>
                              <span className="shrink-0 font-mono text-[11.5px] text-ink-muted">
                                {isCurrent ? '当前目标' : '选用'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPickerOpen(false);
                        setIsEditingGoal(true);
                        setTaskDraft('');
                        window.requestAnimationFrame(() => goalInputRef.current?.focus());
                      }}
                      className="flex w-full items-center justify-between border-t border-hairline-strong bg-surface/70 px-3.5 py-2 text-left font-mincho text-[13px] text-ink-secondary transition-colors hover:bg-surface hover:text-ink"
                    >
                      <span>+ 输入新的本轮目标</span>
                      <span className="font-mono text-[11.5px] text-ink-muted">ENTER</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* STEP 02 · 巨型海报级计时主视觉 + 清晰状态 + 精密刻度轨 + 分段档位 */}
            <div data-hero-block="focus-timer" className="py-1">
              {/* 状态标 + 4 颗深钴蓝几何进度点 + 分段式档位切换 */}
              <div className="flex flex-wrap items-center justify-between gap-3">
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
                          className="block h-2.5 w-2.5 rounded-full border-[1.5px] transition-colors duration-300"
                          style={{
                            borderColor: isNight ? '#8CB2F5' : '#1B3578',
                            backgroundColor: filled
                              ? isNight
                                ? '#8CB2F5'
                                : '#1B3578'
                              : isCurrent && running
                                ? isNight
                                  ? 'rgba(140, 178, 245, 0.38)'
                                  : 'rgba(27, 53, 120, 0.28)'
                                : 'transparent',
                          }}
                        />
                      );
                    })}
                  </div>

                  <span
                    className="font-mincho text-[13px] font-medium tracking-[0.12em]"
                    style={{
                      color:
                        phase === 'focus'
                          ? running
                            ? isNight
                              ? '#8CB2F5'
                              : '#1B3578'
                            : 'var(--ink-primary)'
                          : 'var(--accent-violet)',
                    }}
                  >
                    {statusLabel}
                  </span>
                </div>

                {/* 清晰分段式档位切换（25 / 5 标准 | 50 / 10 深度） */}
                <div
                  role="group"
                  aria-label="番茄钟档位"
                  className={`inline-flex border border-hairline-strong bg-canvas transition-opacity duration-300 ${
                    running ? 'opacity-[0.65] hover:opacity-100' : 'opacity-100'
                  }`}
                >
                  {(['25-5', '50-10'] as PomodoroSchemeKey[]).map((key, idx) => {
                    const active = scheme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onSelectScheme(key)}
                        aria-pressed={active}
                        className={`whitespace-nowrap px-3 py-1.5 font-mono text-[12px] tracking-[0.06em] transition-colors ${
                          idx > 0 ? 'border-l border-hairline-strong' : ''
                        } ${
                          active
                            ? 'bg-ink font-medium text-canvas'
                            : 'text-ink-secondary hover:bg-surface hover:text-ink'
                        }`}
                      >
                        {POMODORO_SCHEMES[key].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 超巨型海报级倒计时（clamp(5.2rem, 8.8vw, 9rem) 适配视口防溢出） */}
              <div
                className="mt-3 select-none font-display font-light leading-[0.94] tracking-[0.02em] text-ink"
                style={{
                  fontSize: 'clamp(4.6rem, min(8.8vw, 15vh), 9rem)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {formatPomodoroClock(secondsLeft)}
              </div>

              {/* 博朗精密标尺进度轨道（高对比轨道 + 10% 细刻度标尺） */}
              <div className="mt-4">
                <div className="relative h-[4px] w-full bg-hairline">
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
                <div
                  aria-hidden="true"
                  className="braun-ruler-ticks mt-1 h-[5px] w-full opacity-55"
                />
              </div>
            </div>

            {/* STEP 03 · 唯一高可示性深钴蓝主按钮 + 次级降权按钮 + 渐进式披露设置浮层 */}
            <div
              data-hero-block="focus-actions"
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"
            >
              <div className="flex flex-wrap items-center gap-3">
                {/* 唯一强主按钮（菲茨定律 48px 高，呼应右侧深钴蓝展签，夜间高对比反色） */}
                <button
                  type="button"
                  onClick={onToggleRun}
                  className={`inline-flex h-[48px] items-center justify-center whitespace-nowrap px-7 font-mincho text-[14px] font-medium tracking-[0.14em] transition-colors ${
                    running
                      ? 'border-[1.5px] border-ink bg-transparent text-ink hover:bg-surface'
                      : 'btn-primary-cobalt'
                  }`}
                >
                  {primaryButtonLabel}
                </button>

                {/* 次级描边按钮：沉浸全屏 */}
                <button
                  type="button"
                  onClick={onEnterImmersive}
                  title="进入沉浸伴学全屏视图（快捷键 F）"
                  className="inline-flex h-[48px] items-center justify-center whitespace-nowrap border border-hairline-strong bg-transparent px-5 font-mincho text-[13.5px] tracking-[0.12em] text-ink transition-colors hover:border-ink hover:bg-surface"
                >
                  沉浸全屏 ↗
                </button>
              </div>

              {/* 低权重辅助控制 + 渐进式披露「设置」浮层 */}
              <div
                className={`relative z-30 flex items-center gap-4 text-[13px] transition-opacity duration-300 ${
                  running && !settingsOpen
                    ? 'opacity-[0.65] hover:opacity-100 focus-within:opacity-100'
                    : 'opacity-100'
                }`}
              >
                <button
                  type="button"
                  onClick={onSkipPhase}
                  className="whitespace-nowrap border-b border-transparent pb-0.5 font-mincho text-ink-secondary transition-colors hover:border-ink hover:text-ink"
                >
                  跳过
                </button>
                <button
                  type="button"
                  onClick={onResetPhase}
                  className="whitespace-nowrap border-b border-transparent pb-0.5 font-mincho text-ink-secondary transition-colors hover:border-ink hover:text-ink"
                >
                  重置
                </button>

                <span aria-hidden="true" className="h-3.5 w-px bg-hairline-strong" />

                {/* 渐进式披露：设置浮层（收纳自动连贯 / 专注联动白噪音 / 到点通知） */}
                <div ref={settingsRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen((v) => !v)}
                    aria-expanded={settingsOpen}
                    aria-haspopup="dialog"
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap border-b pb-0.5 font-mincho text-[13px] transition-colors ${
                      settingsOpen
                        ? 'border-cobalt text-cobalt'
                        : 'border-transparent text-ink-secondary hover:border-ink hover:text-ink'
                    }`}
                  >
                    <GearHairline className="h-3.5 w-3.5" />
                    <span>设置</span>
                    {hasActiveSettings && (
                      <span
                        aria-label="已有专注联动选项开启"
                        className="block h-1.5 w-1.5 rounded-full bg-cobalt"
                      />
                    )}
                  </button>

                  <AnimatePresence>
                    {settingsOpen && (
                      <motion.div
                        key="pomodoro-settings-popover"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        role="dialog"
                        aria-label="番茄钟专注设置"
                        className="absolute bottom-full right-0 z-50 mb-2.5 w-[276px] border border-ink bg-canvas p-4 text-ink"
                      >
                        <p className="border-b border-hairline pb-2 font-mono text-[11.5px] uppercase tracking-[0.18em] text-ink-muted">
                          TIMER SETTINGS · 专注偏好
                        </p>

                        <div className="divide-y divide-hairline">
                          {/* 自动连贯 */}
                          <div className="flex items-center justify-between gap-3 py-3">
                            <div>
                              <p className="font-mincho text-[13px] text-ink">自动连贯</p>
                              <p className="mt-0.5 text-[11.5px] text-ink-muted">
                                结束后自动进入下一段
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={onToggleAutoContinue}
                              aria-pressed={autoContinue}
                              className={`h-7 min-w-[54px] border px-2.5 font-mono text-[12px] transition-colors ${
                                autoContinue
                                  ? 'btn-primary-cobalt'
                                  : 'border-hairline-strong text-ink-secondary hover:border-ink hover:text-ink'
                              }`}
                            >
                              {autoContinue ? '开启' : '关闭'}
                            </button>
                          </div>

                          {/* 专注联动白噪音 */}
                          <div className="py-3">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="font-mincho text-[13px] text-ink">专注联动白噪音</p>
                                <p className="mt-0.5 text-[11.5px] text-ink-muted">
                                  专注淡入、休息自动静音
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={onToggleAudioLink}
                                aria-pressed={audioLinked}
                                className={`h-7 min-w-[54px] border px-2.5 font-mono text-[12px] transition-colors ${
                                  audioLinked
                                    ? 'btn-primary-cobalt'
                                    : 'border-hairline-strong text-ink-secondary hover:border-ink hover:text-ink'
                                }`}
                              >
                                {audioLinked ? '开启' : '关闭'}
                              </button>
                            </div>

                            {audioLinked && (
                              <div className="mt-2.5 grid grid-cols-2 border border-hairline-strong">
                                {(['rain', 'breeze'] as const).map((soundKey, sIdx) => {
                                  const active = linkedSoundType === soundKey;
                                  return (
                                    <button
                                      key={soundKey}
                                      type="button"
                                      onClick={() => {
                                        if (!active) onCycleLinkedSound();
                                      }}
                                      aria-pressed={active}
                                      className={`py-1.5 text-center font-mincho text-[12.5px] transition-colors ${
                                        sIdx > 0 ? 'border-l border-hairline-strong' : ''
                                      } ${
                                        active
                                          ? 'bg-ink font-medium text-canvas'
                                          : 'text-ink-secondary hover:bg-surface'
                                      }`}
                                    >
                                      {soundKey === 'rain' ? '细雨声' : '微风声'}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* 到点通知 */}
                          {notifySupported && (
                            <div className="flex items-center justify-between gap-3 pt-3">
                              <div>
                                <p className="font-mincho text-[13px] text-ink">到点桌面通知</p>
                                <p className="mt-0.5 text-[11.5px] text-ink-muted">
                                  切屏后台时弹窗提醒
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={onToggleNotify}
                                aria-pressed={notifyEnabled}
                                className={`h-7 min-w-[54px] border px-2.5 font-mono text-[12px] transition-colors ${
                                  notifyEnabled
                                    ? 'btn-primary-cobalt'
                                    : 'border-hairline-strong text-ink-secondary hover:border-ink hover:text-ink'
                                }`}
                              >
                                {notifyEnabled ? '开启' : '关闭'}
                              </button>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* STEP 04 · 零源伴学提示引用槽（13.5px~14px 清晰正文字号） */}
            <div
              data-hero-block="focus-quote"
              className="border-l-2 pl-4 py-1"
              style={{ borderColor: isNight ? '#8CB2F5' : '#1B3578' }}
            >
              <AnimatePresence mode="wait">
                <motion.p
                  key={whisper}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24 }}
                  className="text-pretty font-mincho text-[13.5px] leading-7 tracking-[0.06em] text-ink-secondary sm:text-[14px]"
                >
                  “{whisper}”
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          {/* 右 52%：锁定 plate-study.png 大尺幅安静写字舞台 + 深钴蓝 FOCUS STUDIO 展签带 */}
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
                  className="relative aspect-[4/5] w-[min(74vw,296px)] sm:w-[min(56vw,380px)] md:h-full md:w-auto md:max-w-[calc(46vw-56px)]"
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
                  <span className="exhibition-ribbon-text whitespace-nowrap font-mono text-[9.5px] uppercase sm:text-[10.5px]">
                    FOCUS STUDIO · LING YUAN
                  </span>
                  <span className="font-mono text-[9px] opacity-80">02</span>
                </div>
              </div>

              {/* 底部极轻操作角标（移动端同列附清晰分段视图切换） */}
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
                      className="px-2.5 py-1 font-mincho text-[12.5px] text-ink-secondary"
                    >
                      日常陪伴
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeMode('scholar')}
                      aria-pressed
                      className="btn-primary-cobalt border-l border-hairline-strong px-2.5 py-1 font-mincho text-[12.5px] font-medium"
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

      {/* Row 3：清晰可读的静态 36px 底部状态栏 + 轻微呼吸向下引导箭头 */}
      <div
        data-hero-block="bottom-bar"
        className={`relative z-20 flex h-[36px] w-full min-w-0 items-center overflow-hidden border-t border-hairline bg-canvas/95 px-4 transition-opacity duration-300 sm:px-8 md:px-10 lg:px-14 ${
          running ? 'opacity-[0.6] hover:opacity-100' : 'opacity-100'
        }`}
      >
        <div className="mx-auto flex w-full min-w-0 max-w-[1580px] items-center justify-between gap-3 text-[12px] tracking-[0.08em] text-ink-secondary sm:gap-4 sm:tracking-[0.14em]">
          <span className="min-w-0 flex-1 truncate font-mono">
            {dateLabel} · {schemeCfg.label} · {statusLabel}
          </span>
          <button
            type="button"
            onClick={onScrollToWorkbench}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mincho text-[12px] font-medium text-ink transition-colors hover:text-cobalt"
          >
            <span className="arrow-breathe-down text-cobalt" aria-hidden="true">
              ↓
            </span>
            <span>向下查看任务清单与专注账本</span>
          </button>
        </div>
      </div>
    </section>
  );
}
