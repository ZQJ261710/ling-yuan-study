import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  HOME_PLATES,
  POMODORO_SCHEMES,
  formatCalendarDate,
  formatPomodoroClock,
  type AmbientSoundKey,
  type DeskTask,
  type FocusDailyStats,
  type PomodoroPhase,
  type PomodoroSchemeKey,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';
import { useSpatialParallax } from '../hooks/useSpatialParallax';
import { getEmotionPresentation, normalizeLingyuanAction, type LingyuanAction } from '../utils/emotionPresentation';
import type { EmotionSnapshot } from '../utils/studyCloud';
import { CheckHairline, CropCornerMarks, GearHairline } from './HairlineDecor';
import HeroKomorebiLayer from './HeroKomorebiLayer';

export { formatPomodoroClock };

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
  cloud: import('../hooks/useStudyCloud').StudyCloud;
  lingyuanAction?: LingyuanAction;
  lingyuanEmotion?: EmotionSnapshot | null;
  timeOfDay: TimeOfDay;
  pureMode: boolean;
  workbenchUnread?: boolean;
  onTogglePureMode: () => void;
  onChangeMode: (mode: StudyMode) => void;
  onScrollToWorkbench: () => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * 视图 B「小小优等生」· 00 FOCUS STAGE（博朗精密仪表 × 博物馆级纸面装裱）
 * - 左栏（48%）：三层纸面阶梯 + 1→2→3 单向控制台 + 丝滑滑动档位 + 墨色扫光主按钮 + 设置渐进式披露
 * - 右栏（52%）：博物馆无酸卡纸装裱 plate-study.png + 裁切十字微标 + 错位深钴蓝展签 + 3 层 rAF 视差
 */
export default function FocusStageHero({
  cloud,
  lingyuanAction = 'neutral',
  lingyuanEmotion = null,
  timeOfDay,
  pureMode,
  workbenchUnread = false,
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
  const reducedMotion = useReducedMotion();

  const { stageRef, matRef, artworkRef, ribbonRef, onMouseMove, onMouseLeave } =
    useSpatialParallax<HTMLElement>();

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

  // 纯净观画态按 Esc 退出（不抢占下拉/设置/抽屉弹窗自身的 Esc）
  useEffect(() => {
    if (!pureMode) return;
    const onEscPure = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (pickerOpen || settingsOpen || document.querySelector('dialog[open]')) return;
      onTogglePureMode();
    };
    window.addEventListener('keydown', onEscPure);
    return () => window.removeEventListener('keydown', onEscPure);
  }, [pureMode, pickerOpen, settingsOpen, onTogglePureMode]);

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
  const isGoalDirty =
    isEditingGoal && taskDraft.trim().length > 0 && taskDraft.trim() !== activeTask?.text;

  return (
    <section
      id="section-focus-stage"
      ref={stageRef}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className={`relative grid min-h-[100dvh] w-full grid-cols-[minmax(0,1fr)] overflow-hidden md:h-[100dvh] md:min-h-[700px] ${
        pureMode
          ? 'grid-rows-[44px_minmax(0,1fr)_44px]'
          : 'grid-rows-[var(--header-height)_minmax(0,1fr)_36px]'
      }`}
    >
      {!pureMode && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <div className="absolute inset-x-0 top-[var(--header-height)] h-px bg-hairline" />
        </div>
      )}

      <HeroKomorebiLayer timeOfDay={timeOfDay} />

      {/* Row 1：悬浮顶栏占位 */}
      <div aria-hidden="true" className="w-full" />

      {/* Row 2：左 48% 博朗精密控制台 / 右 52% 博物馆装裱安静写字舞台（纯净模式下全幅居中展示画作） */}
      <div
        className={`relative z-20 mx-auto flex h-full min-h-0 w-full min-w-0 max-w-[1580px] px-5 py-5 sm:px-8 md:px-10 md:py-5 lg:px-14 lg:py-6 ${
          pureMode ? '' : 'xl:pr-40 2xl:pr-32'
        }`}
      >
        <div
          className={`grid h-full min-h-0 w-full min-w-0 ${
            pureMode
              ? 'grid-cols-1 place-items-center'
              : 'grid-cols-1 gap-7 md:grid-cols-[minmax(0,48%)_minmax(0,52%)] md:gap-8 lg:gap-12'
          }`}
        >
          {/* 左 48%：垂直居中紧密编组的 1→2→3 精密伴学控制台（纯净模式下隐藏避免左半屏空洞） */}
          <div
            data-hero-panel="left"
            className={`order-2 min-h-0 flex-col justify-center gap-6 transition-opacity duration-500 md:order-1 md:border-r md:border-hairline md:pr-8 lg:gap-7 lg:pr-11 ${
              pureMode ? 'hidden' : 'flex opacity-100'
            }`}
          >
            {/* STEP 01 · 顶部凹陷纸槽输入/选择区（运行态 StandBy 柔和退潮，悬停/聚焦即刻唤醒） */}
            <motion.div
              ref={pickerRef}
              data-hero-block="focus-goal"
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{
                opacity: running && !pickerOpen ? 0.34 : 1,
                y: running && !pickerOpen && !reducedMotion ? -8 : 0,
                scale: running && !pickerOpen && !reducedMotion ? 0.985 : 1,
              }}
              transition={{ type: 'spring', stiffness: 210, damping: 28 }}
              className="relative z-30 origin-left hover:!opacity-100 focus-within:!opacity-100"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono text-[12px] font-medium uppercase tracking-[0.14em] text-ink-secondary">
                  01 · 本轮专注目标
                </span>
                <button
                  type="button"
                  onClick={onScrollToWorkbench}
                  className="ink-link-underline whitespace-nowrap font-mono text-[12px] font-medium uppercase tracking-[0.12em] text-cobalt transition-colors hover:text-ink"
                >
                  今日 {String(stats.sessions).padStart(2, '0')} 轮 ·{' '}
                  {String(stats.totalMinutes).padStart(2, '0')} MIN →
                </button>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => cloud.setDrawer(true)}
                  className="ink-link-underline inline-flex max-w-[10em] items-center gap-1.5 font-mincho text-[12px] tracking-[.1em] text-cobalt"
                >
                  {cloud.account && (
                    <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${timeOfDay === 'night' ? 'bg-ink' : 'bg-current'} ${cloud.online ? '' : 'opacity-30'}`} />
                  )}
                  <span className="truncate">{cloud.account?.user.nickname ?? '云端档案'}</span>
                </button>
              </div>

              <form
                onSubmit={handleTaskSubmit}
                className="input-focus-rail mt-2.5 flex h-[44px] w-full items-stretch border border-hairline-strong bg-paper-inset transition-colors hover:border-cobalt focus-within:border-cobalt focus-within:bg-paper-card"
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
                          : 'border-hairline-strong bg-paper-card hover:border-cobalt'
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
                  className={`min-w-0 flex-1 bg-transparent px-3 font-mincho text-[14px] font-medium text-ink placeholder:text-ink-muted focus:outline-none ${
                    !isEditingGoal && activeTask?.done ? 'text-ink-muted line-through' : ''
                  }`}
                />

                {isGoalDirty ? (
                  <button
                    type="submit"
                    className="shrink-0 whitespace-nowrap border-l border-hairline-strong bg-paper-card px-3.5 font-mincho text-[13px] font-medium text-cobalt transition-colors hover:bg-cobalt hover:text-canvas"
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
                      : 'bg-paper-card text-ink-secondary hover:bg-paper-inset hover:text-ink'
                  }`}
                >
                  从清单选 ▾
                </button>
              </form>

              {/* 凸起纸卡待办选择下拉 */}
              <AnimatePresence>
                {pickerOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 2 }}
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                    role="listbox"
                    aria-label="从工作台清单选择本轮目标"
                    className="absolute left-0 right-0 top-full z-40 mt-1.5 border border-hairline-strong bg-paper-card"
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
                              className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-[13px] transition-colors hover:bg-paper-inset ${
                                isCurrent ? 'bg-paper-inset font-medium text-cobalt' : 'text-ink'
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
                      className="flex w-full items-center justify-between border-t border-hairline-strong bg-paper-inset px-3.5 py-2 text-left font-mincho text-[13px] text-ink-secondary transition-colors hover:bg-surface hover:text-ink"
                    >
                      <span>+ 输入新的本轮目标</span>
                      <span className="font-mono text-[11.5px] text-ink-muted">ENTER</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* STEP 02 · 雕塑感巨型倒计时（运行态仅对数字本身做 StandBy 弹簧放大，防止顶部档位指示块与进度条被缩放撑歪） */}
            <motion.div
              data-hero-block="focus-timer"
              data-standby-active={running ? 'true' : 'false'}
              initial={reducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{
                opacity: 1,
                y: running && !reducedMotion ? -4 : 0,
              }}
              transition={{ type: 'spring', stiffness: 200, damping: 27 }}
              className="py-1"
            >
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
                    className="font-mincho text-[13.5px] font-medium tracking-[0.12em]"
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

                {/* 确定性纯 CSS 等分滑动档位切换（避免 Framer Motion layoutId 在父级变换下错位） */}
                <div
                  role="group"
                  aria-label="番茄钟档位"
                  className={`relative grid grid-cols-2 overflow-hidden border border-hairline-strong bg-paper-inset transition-opacity duration-300 ${
                    running ? 'opacity-[0.65] hover:opacity-100' : 'opacity-100'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    data-scheme-indicator="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-ink transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                    style={{ transform: scheme === '50-10' ? 'translateX(100%)' : 'translateX(0%)' }}
                  />
                  {(['25-5', '50-10'] as PomodoroSchemeKey[]).map((key, idx) => {
                    const active = scheme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onSelectScheme(key)}
                        aria-pressed={active}
                        className={`relative z-10 whitespace-nowrap px-3.5 py-1.5 text-center font-mono text-[12px] tracking-[0.06em] transition-colors ${
                          idx > 0 ? 'border-l border-hairline-strong' : ''
                        } ${
                          active ? 'font-medium text-canvas' : 'text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {POMODORO_SCHEMES[key].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 超巨型杂志封面级 Cormorant Garamond 等高对齐倒计时（lnum + tnum 避免 3/4/5/7/9 下沉碰进度条） */}
              <motion.div
                data-clock-numerals="true"
                initial={false}
                animate={{ scale: running && !reducedMotion ? 1.055 : 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 27 }}
                className="mt-3 origin-left select-none font-display font-normal leading-[1] text-ink will-change-transform"
                style={{
                  fontSize: 'clamp(4.6rem, min(8.8vw, 15vh), 9rem)',
                  letterSpacing: '-0.03em',
                  fontVariantNumeric: 'lining-nums tabular-nums',
                  fontFeatureSettings: '"lnum" 1, "tnum" 1',
                }}
              >
                {formatPomodoroClock(secondsLeft)}
              </motion.div>

              {/* 博朗精密刻度进度轨 */}
              <div data-focus-progress-rail="true" className="mt-5">
                <div className="relative h-[4px] w-full bg-paper-inset">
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
            </motion.div>

            {/* STEP 03 · 唯一高可示性墨色扫光主按钮 + 次级按钮 + 设置浮层渐进式披露 */}
            <motion.div
              data-hero-block="focus-actions"
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.62, delay: 0.2, ease: EASE_OUT_EXPO }}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"
            >
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onToggleRun}
                  className={`inline-flex h-[48px] items-center justify-center whitespace-nowrap px-7 font-mincho text-[14px] font-medium tracking-[0.14em] ${
                    running
                      ? 'btn-secondary-press border-[1.5px] border-ink bg-paper-card text-ink hover:bg-paper-inset'
                      : 'btn-primary-cobalt'
                  }`}
                >
                  {primaryButtonLabel}
                </button>

                <button
                  type="button"
                  onClick={onEnterImmersive}
                  title="进入沉浸伴学全屏视图（快捷键 F）"
                  className={`btn-secondary-press inline-flex h-[48px] items-center justify-center whitespace-nowrap border border-hairline-strong bg-paper-card px-5 font-mincho text-[13.5px] font-medium tracking-[0.12em] text-ink transition-opacity duration-300 hover:border-ink hover:bg-paper-inset hover:opacity-100 ${
                    running ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  沉浸全屏 ↗
                </button>
              </div>

              {/* 低权重控制 + 渐进式披露「设置」浮层（运行态柔和退潮，打开浮层或悬停 100% 清晰） */}
              <div
                className={`relative z-30 flex items-center gap-4 text-[13px] transition-opacity duration-300 ${
                  running && !settingsOpen
                    ? 'opacity-40 hover:opacity-100 focus-within:opacity-100'
                    : 'opacity-100'
                }`}
              >
                <button
                  type="button"
                  onClick={onSkipPhase}
                  className="ink-link-underline whitespace-nowrap pb-0.5 font-mincho text-ink-secondary transition-colors hover:text-ink"
                >
                  跳过
                </button>
                <button
                  type="button"
                  onClick={onResetPhase}
                  className="ink-link-underline whitespace-nowrap pb-0.5 font-mincho text-ink-secondary transition-colors hover:text-ink"
                >
                  重置
                </button>

                <span aria-hidden="true" className="h-3.5 w-px bg-hairline-strong" />

                <div ref={settingsRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen((v) => !v)}
                    aria-expanded={settingsOpen}
                    aria-haspopup="dialog"
                    className={`ink-link-underline inline-flex items-center gap-1.5 whitespace-nowrap pb-0.5 font-mincho text-[13px] transition-colors ${
                      settingsOpen ? 'text-cobalt' : 'text-ink-secondary hover:text-ink'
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
                        transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                        role="dialog"
                        aria-label="番茄钟专注设置"
                        className="absolute bottom-full right-0 z-50 mb-2.5 w-[276px] border border-ink bg-paper-card p-4 text-ink"
                      >
                        <p className="border-b border-hairline pb-2 font-mono text-[11.5px] uppercase tracking-[0.16em] text-ink-muted">
                          TIMER SETTINGS · 专注偏好
                        </p>

                        <div className="divide-y divide-hairline">
                          <div className="flex items-center justify-between gap-3 py-3">
                            <div>
                              <p className="font-mincho text-[13px] font-medium text-ink">
                                自动连贯
                              </p>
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
                                  : 'border-hairline-strong bg-paper-inset text-ink-secondary hover:border-ink hover:text-ink'
                              }`}
                            >
                              {autoContinue ? '开启' : '关闭'}
                            </button>
                          </div>

                          <div className="py-3">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="font-mincho text-[13px] font-medium text-ink">
                                  专注联动白噪音
                                </p>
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
                                    : 'border-hairline-strong bg-paper-inset text-ink-secondary hover:border-ink hover:text-ink'
                                }`}
                              >
                                {audioLinked ? '开启' : '关闭'}
                              </button>
                            </div>

                            {audioLinked && (
                              <div className="mt-2.5 grid grid-cols-2 border border-hairline-strong bg-paper-inset">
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
                                          : 'text-ink-secondary hover:text-ink'
                                      }`}
                                    >
                                      {soundKey === 'rain' ? '细雨声' : '微风声'}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {notifySupported && (
                            <div className="flex items-center justify-between gap-3 pt-3">
                              <div>
                                <p className="font-mincho text-[13px] font-medium text-ink">
                                  到点桌面通知
                                </p>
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
                                    : 'border-hairline-strong bg-paper-inset text-ink-secondary hover:border-ink hover:text-ink'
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
            </motion.div>

            {/* STEP 04 · 零源伴学提示引用槽 */}
            {(() => {
              const normalizedAction = normalizeLingyuanAction(lingyuanAction);
              const emotionUi = getEmotionPresentation(normalizedAction);
              const quoteBorder =
                normalizedAction === 'neutral'
                  ? (isNight ? '#8CB2F5' : '#1B3578')
                  : emotionUi.accentColor;
              const statusTag =
                normalizedAction !== 'neutral' && emotionUi.zhLabel
                  ? emotionUi.zhLabel
                  : lingyuanEmotion?.emotion_label || '';
              return (
                <motion.div
                  data-hero-block="focus-quote"
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.6, delay: 0.28, ease: EASE_OUT_EXPO }}
                  className="border-l-2 py-1 pl-4 transition-colors duration-300"
                  style={{ borderColor: quoteBorder }}
                >
                  {(statusTag || typeof lingyuanEmotion?.energy === 'number') && (
                    <div
                      data-focus-emotion-cue={normalizedAction}
                      className="mb-1.5 flex items-center gap-2 font-mono text-[10.5px] tracking-[0.14em] text-ink-muted"
                    >
                      <svg viewBox="0 0 18 16" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                        <path
                          d={emotionUi.ahogePath}
                          fill="none"
                          stroke={quoteBorder}
                          strokeWidth="1.35"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span>
                        零源{statusTag ? ` · ${statusTag}` : ''}
                        {typeof lingyuanEmotion?.energy === 'number'
                          ? ` · 精力 ${Math.round(lingyuanEmotion.energy)}`
                          : ''}
                      </span>
                    </div>
                  )}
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
                </motion.div>
              );
            })()}
          </div>

          {/* 右 52%：博物馆级无酸卡纸装裱 plate-study.png + 裁切十字 + 错位深钴蓝展签 + 3 层 rAF 视差 */}
          <div
            className={`flex min-h-0 flex-col items-center justify-center ${
              pureMode ? 'h-full w-full' : 'order-1 md:order-2 md:items-end'
            }`}
          >
            <div
              className={`relative flex max-h-full max-w-full flex-col items-center ${
                pureMode ? 'md:h-[88%] md:items-center' : 'md:h-[90%] md:items-end'
              }`}
            >
              <div className="relative flex min-h-0 flex-1 items-stretch justify-center">
                {/* Layer 1：无酸卡纸装裱盒 */}
                <div
                  ref={matRef}
                  data-hero-block="plate"
                  className={`museum-mat-card relative aspect-[4/5] w-[min(74vw,296px)] p-2.5 sm:w-[min(56vw,380px)] sm:p-3.5 md:h-full md:w-auto md:p-4 ${
                    pureMode ? 'md:max-w-[min(76vw,640px)]' : 'md:max-w-[calc(46vw-60px)]'
                  }`}
                  style={{ willChange: 'transform' }}
                >
                  <CropCornerMarks />

                  {isNight && (
                    <div
                      aria-hidden="true"
                      className="night-plate-halo pointer-events-none absolute inset-1"
                    />
                  )}

                  {/* 0.85s 掀纸揭幕遮罩 + StandBy 运行态安静写字画幅微幅推近 */}
                  <motion.div
                    initial={
                      reducedMotion
                        ? false
                        : { clipPath: 'inset(0% 0% 100% 0%)', scale: 1.04 }
                    }
                    animate={{
                      clipPath: 'inset(0% 0% 0% 0%)',
                      scale: running && !reducedMotion ? 1.045 : 1,
                    }}
                    transition={{
                      clipPath: { duration: reducedMotion ? 0 : 0.85, ease: EASE_OUT_EXPO },
                      scale: { duration: reducedMotion ? 0 : 0.85, ease: EASE_OUT_EXPO },
                    }}
                    className="relative h-full w-full overflow-hidden"
                  >
                    {/* Layer 2：画片本体独立视差平面 */}
                    <div
                      ref={artworkRef}
                      className="relative h-full w-full"
                      style={{ willChange: 'transform' }}
                    >
                      <img
                        src={plate.src}
                        alt={plate.alt}
                        loading="lazy"
                        decoding="async"
                        className={`h-full w-full select-none object-contain ${
                          isNight ? 'plate-framed-night' : 'plate-blend-day-ivory'
                        }`}
                        draggable={false}
                      />
                    </div>
                  </motion.div>
                </div>

                {/* Layer 3：错位深钴蓝实体垂直展签带（运行态微退隐，聚焦写字画面） */}
                <motion.div
                  ref={ribbonRef}
                  data-hero-block="ribbon"
                  role="note"
                  aria-label="专注工坊竖排展签"
                  initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: running ? 0.52 : 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.65, ease: EASE_OUT_EXPO }}
                  className="exhibition-ribbon exhibition-ribbon-elevated -my-2.5 ml-3 flex w-[24px] shrink-0 select-none flex-col items-center justify-between py-3.5 sm:-my-3 sm:ml-4 sm:w-[30px] sm:py-4"
                  style={{ willChange: 'transform' }}
                >
                  <span className="h-1.5 w-1.5 bg-current opacity-85" />
                  <span className="exhibition-ribbon-text whitespace-nowrap font-mono text-[9.5px] uppercase sm:text-[10.5px]">
                    FOCUS STUDIO · LING YUAN
                  </span>
                  <span className="font-mono text-[9px] opacity-85">02</span>
                </motion.div>
              </div>

              {/* 底部极轻操作角标（留足空间容纳探出展签下缘） */}
              <div
                className={`mt-5 flex w-full items-center justify-between gap-4 border-t border-hairline pt-2.5 text-[12px] tracking-[0.14em] ${
                  pureMode ? 'md:justify-center' : 'md:justify-end'
                }`}
              >
                {!pureMode && (
                  <div
                    role="group"
                    aria-label="移动端主视图切换"
                    className="inline-flex border border-hairline-strong bg-paper-inset sm:hidden"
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

                <div className={`flex items-center gap-4 ${pureMode ? '' : 'ml-auto'}`}>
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

      {/* Row 3：清晰可读的静态 36px 底部状态栏（运行态柔和退潮，悬停清晰；纯净模式下隐藏） */}
      <div
        data-hero-block="bottom-bar"
        className={`relative z-20 flex h-[36px] w-full min-w-0 items-center overflow-hidden border-t border-hairline bg-paper-card px-4 transition-opacity duration-500 sm:px-8 md:px-10 lg:px-14 ${
          pureMode
            ? 'pointer-events-none opacity-0'
            : running
              ? 'opacity-[0.22] hover:opacity-100'
              : 'opacity-100'
        }`}
      >
        <div className="mx-auto flex w-full min-w-0 max-w-[1580px] items-center justify-between gap-3 text-[12px] tracking-[0.08em] text-ink-secondary sm:gap-4 sm:tracking-[0.14em]">
          <span className="min-w-0 flex-1 truncate font-mono">
            {dateLabel} · {schemeCfg.label} · {statusLabel}
          </span>
          <button
            type="button"
            onClick={onScrollToWorkbench}
            className="ink-link-underline inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mincho text-[12px] font-medium text-ink transition-colors hover:text-cobalt"
          >
            <span className="arrow-breathe-down text-cobalt" aria-hidden="true">
              ↓
            </span>
            <span>向下查看任务清单与专注账本</span>
            {workbenchUnread && (
              <span
                data-unread-dot="focus-bar"
                className="inline-flex items-center gap-1 font-mono text-[10.5px] tracking-[0.1em] text-cobalt"
              >
                <span className="inline-block h-1.5 w-1.5 rotate-45 bg-cobalt" aria-hidden="true" />
                新消息
              </span>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
