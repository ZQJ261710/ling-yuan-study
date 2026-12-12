import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  COMPANION_SECTIONS,
  DESK_PROP_ACTIONS,
  INITIAL_DESK_TASKS,
  INITIAL_DIALOGUES,
  POMODORO_SCHEMES,
  POMODORO_WHISPERS,
  SCHOLAR_SECTIONS,
  craftDadNoteReply,
  getInitialTimeOfDay,
  getTodayDateKey,
  type AmbientSoundKey,
  type DadNote,
  type DeskItemKey,
  type DeskTask,
  type EasterEggKey,
  type FocusDailyStats,
  type FocusLedgerEntry,
  type PlateKey,
  type PomodoroPhase,
  type PomodoroSchemeKey,
  type SectionId,
  type StudyDialogue,
  type StudyMode,
  type TimeOfDay,
} from './data/lingyuanData';
import {
  disposeStudyAudio,
  playBreakCompleteChime,
  playFocusCompleteChime,
  setAmbientSound,
} from './utils/studyAudio';
import {
  runInkSpreadTransition,
  type InkTransitionOrigin,
} from './utils/themeTransition';
import CustomInkCursor from './components/CustomInkCursor';
import CuratorialMenuOverlay from './components/CuratorialMenuOverlay';
import FloatingHeader from './components/FloatingHeader';
import FocusStageHero, { formatPomodoroClock } from './components/FocusStageHero';
import GallerySection from './components/GallerySection';
import HeroSection from './components/HeroSection';
import ImmersiveFocusOverlay from './components/ImmersiveFocusOverlay';
import NotesSection from './components/NotesSection';
import OpeningCurtain from './components/OpeningCurtain';
import PaperGrainAndLight from './components/PaperGrainAndLight';
import PracticeSection from './components/PracticeSection';
import SecretLetterModal from './components/SecretLetterModal';
import SectionCoordinateRuler from './components/SectionCoordinateRuler';
import StudySection from './components/StudySection';
import WorkbenchSection from './components/WorkbenchSection';

const DAD_NOTES_STORAGE_KEY = 'lingyuan_dad_notes_v1';
const TASKS_STORAGE_KEY = 'lingyuan_desk_tasks_v1';
const FOCUS_STATS_STORAGE_KEY = 'lingyuan_focus_stats_v1';
const DEFAULT_PAGE_TITLE = 'LING YUAN — 零源的书房';

function formatNowHHMM(date: Date = new Date()): string {
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function getPhaseSeconds(scheme: PomodoroSchemeKey, phase: PomodoroPhase): number {
  const cfg = POMODORO_SCHEMES[scheme];
  if (phase === 'focus') return cfg.focusMinutes * 60;
  if (phase === 'shortBreak') return cfg.shortBreakMinutes * 60;
  return cfg.longBreakMinutes * 60;
}

function readTodayFocusStats(): FocusDailyStats {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(FOCUS_STATS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FocusDailyStats>;
      if (parsed.date === today) {
        return {
          date: today,
          sessions: typeof parsed.sessions === 'number' ? parsed.sessions : 0,
          totalMinutes: typeof parsed.totalMinutes === 'number' ? parsed.totalMinutes : 0,
          entries: Array.isArray(parsed.entries) ? (parsed.entries as FocusLedgerEntry[]) : [],
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { date: today, sessions: 0, totalMinutes: 0, entries: [] };
}

function readStoredTasks(): DeskTask[] {
  try {
    const saved = localStorage.getItem(TASKS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<DeskTask>[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((t, i) => ({
          id: t.id ?? `task-migrated-${i}`,
          text: t.text ?? '',
          done: Boolean(t.done),
          priority: t.priority === 'focus' ? 'focus' : 'normal',
          pomodoros: typeof t.pomodoros === 'number' ? t.pomodoros : 0,
        }));
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_DESK_TASKS;
}

export default function App() {
  const [revealed, setRevealed] = useState(false);

  // 两套彻底分离的主视图 + 全局共享光影与白噪音
  const [mode, setMode] = useState<StudyMode>('companion');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => getInitialTimeOfDay());
  const [ambientSound, setAmbientSoundState] = useState<AmbientSoundKey>('mute');
  const [pureMode, setPureMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [overDarkSection, setOverDarkSection] = useState(false);
  const [overDarkRuler, setOverDarkRuler] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<SectionId>('top');
  const [immersiveOpen, setImmersiveOpen] = useState(false);

  // 日常陪伴状态
  const companionPlate: PlateKey = timeOfDay === 'night' ? 'lamp' : 'afternoon';
  const [dialogue, setDialogue] = useState<StudyDialogue>(() => {
    const initTime = getInitialTimeOfDay();
    return initTime === 'night'
      ? INITIAL_DIALOGUES.companionNight
      : initTime === 'dusk'
        ? INITIAL_DIALOGUES.companionDusk
        : INITIAL_DIALOGUES.companionDay;
  });
  const [heroWhisper, setHeroWhisper] = useState<StudyDialogue | null>(null);
  const [secretOpen, setSecretOpen] = useState(false);
  const [secretIndex, setSecretIndex] = useState(0);

  // 爸爸的纸条（日常陪伴 01 STUDY ↔ 04 NOTES）
  const [dadNotes, setDadNotes] = useState<DadNote[]>(() => {
    try {
      const saved = localStorage.getItem(DAD_NOTES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as DadNote[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [lastNoteReceipt, setLastNoteReceipt] = useState<DadNote | null>(null);

  // 小小优等生：双向同步任务清单 + 四轮番茄钟系统
  const [tasks, setTasks] = useState<DeskTask[]>(() => readStoredTasks());
  const [activeTaskId, setActiveTaskId] = useState<string | null>(() => {
    const initial = readStoredTasks();
    const firstFocus = initial.find((t) => !t.done && t.priority === 'focus');
    return firstFocus?.id ?? initial.find((t) => !t.done)?.id ?? initial[0]?.id ?? null;
  });

  const activeTask = useMemo(() => {
    if (activeTaskId) {
      const found = tasks.find((t) => t.id === activeTaskId);
      if (found) return found;
    }
    return tasks.find((t) => !t.done) ?? tasks[0] ?? null;
  }, [tasks, activeTaskId]);

  const [scheme, setScheme] = useState<PomodoroSchemeKey>('25-5');
  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [cycleCompleted, setCycleCompleted] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(() => getPhaseSeconds('25-5', 'focus'));
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [autoContinue, setAutoContinue] = useState<boolean>(false);
  const [audioLinked, setAudioLinked] = useState<boolean>(false);
  const [linkedSoundType, setLinkedSoundType] = useState<Exclude<AmbientSoundKey, 'mute'>>('rain');
  const [notifyEnabled, setNotifyEnabled] = useState<boolean>(false);
  const [focusWhisper, setFocusWhisper] = useState<string>(POMODORO_WHISPERS.idle);
  const [focusStats, setFocusStats] = useState<FocusDailyStats>(() => readTodayFocusStats());

  const notifySupported = typeof window !== 'undefined' && 'Notification' in window;

  // Refs for clean interval callbacks without stale closures
  const stateRef = useRef({
    scheme,
    phase,
    cycleCompleted,
    autoContinue,
    audioLinked,
    linkedSoundType,
    notifyEnabled,
    activeTask,
  });
  stateRef.current = {
    scheme,
    phase,
    cycleCompleted,
    autoContinue,
    audioLinked,
    linkedSoundType,
    notifyEnabled,
    activeTask,
  };

  const sessionStartTimeRef = useRef<string>(formatNowHHMM());
  const pendingScrollTargetRef = useRef<SectionId | null>(null);
  const propCursorRef = useRef<Record<DeskItemKey, number>>({
    cocoa: 0,
    cake: 0,
    bunny: 0,
    ahoge: 0,
  });

  // 实时监测固定顶栏、右侧空间坐标标尺与深蓝暗房及当前章节的滚动位置
  useEffect(() => {
    const sections = mode === 'companion' ? COMPANION_SECTIONS : SCHOLAR_SECTIONS;

    const syncScrollSpy = () => {
      // 1) 顶栏与坐标标尺是否覆盖深蓝美术馆暗房
      if (mode === 'companion') {
        const gallery = document.getElementById('section-gallery');
        if (gallery) {
          const rect = gallery.getBoundingClientRect();
          setOverDarkSection(rect.top <= 42 && rect.bottom >= 22);
          const midY = window.innerHeight * 0.5;
          setOverDarkRuler(rect.top <= midY && rect.bottom >= midY);
        } else {
          setOverDarkSection(false);
          setOverDarkRuler(false);
        }
      } else {
        setOverDarkSection(false);
        setOverDarkRuler(false);
      }

      // 2) 当前所处章节索引（按视口 38% 基准线确定）
      const probeY = window.innerHeight * 0.38;
      let matched: SectionId = sections[0].id;
      for (const sec of sections) {
        const el = document.getElementById(`section-${sec.id}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY) {
          matched = sec.id;
        }
      }
      setActiveSectionId(matched);
    };

    const timer = window.setTimeout(syncScrollSpy, 80);
    window.addEventListener('scroll', syncScrollSpy, { passive: true });
    window.addEventListener('resize', syncScrollSpy, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', syncScrollSpy);
      window.removeEventListener('resize', syncScrollSpy);
    };
  }, [mode]);

  // 跨视图跳转后等待目标视图挂载再平滑滚动
  useEffect(() => {
    const target = pendingScrollTargetRef.current;
    if (!target) return;
    pendingScrollTargetRef.current = null;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`section-${target}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 290);
    return () => window.clearTimeout(timer);
  }, [mode]);

  // 快捷键 F 进出沉浸伴学（仅在小小优等生视图且未聚焦输入框时）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (mode !== 'scholar' || menuOpen) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.toLowerCase() !== 'f') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      setImmersiveOpen((v) => !v);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, menuOpen]);

  // 同步昼夜极性 data-theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', timeOfDay);
  }, [timeOfDay]);

  // 持久化纸条、待办与今日专注流水
  useEffect(() => {
    try {
      localStorage.setItem(DAD_NOTES_STORAGE_KEY, JSON.stringify(dadNotes));
    } catch {
      // ignore
    }
  }, [dadNotes]);

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // ignore
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(FOCUS_STATS_STORAGE_KEY, JSON.stringify(focusStats));
    } catch {
      // ignore
    }
  }, [focusStats]);

  // 倒计时运行时实时同步浏览器标签页标题
  useEffect(() => {
    if (timerRunning) {
      const phaseWord = phase === 'focus' ? '专注' : phase === 'longBreak' ? '长休' : '短休';
      document.title = `${formatPomodoroClock(secondsLeft)} ${phaseWord} · LING YUAN`;
    } else {
      document.title = DEFAULT_PAGE_TITLE;
    }
  }, [timerRunning, secondsLeft, phase]);

  // 卸载清理音频与标题
  useEffect(() => {
    return () => {
      document.title = DEFAULT_PAGE_TITLE;
      disposeStudyAudio();
    };
  }, []);

  const handleChangeSound = useCallback((nextSound: AmbientSoundKey) => {
    setAmbientSoundState(nextSound);
    setAmbientSound(nextSound);
  }, []);

  const sendOptionalNotification = useCallback((title: string, body: string) => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(title, { body });
      } catch {
        // ignore notification errors
      }
    }
  }, []);

  // 番茄钟每秒推进与阶段自然完成结算
  useEffect(() => {
    if (!timerRunning) return;

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        window.clearInterval(interval);
        const curr = stateRef.current;
        const cfg = POMODORO_SCHEMES[curr.scheme];

        if (curr.phase === 'focus') {
          playFocusCompleteChime();

          // 记入自然日账本流水 + 给绑定任务 +1 枚深钴蓝墨点
          const today = getTodayDateKey();
          const endTime = formatNowHHMM();
          const startTime = sessionStartTimeRef.current || endTime;
          const boundTitle = curr.activeTask?.text ?? '自由专注';
          const newEntry: FocusLedgerEntry = {
            id: `ledger-${Date.now()}`,
            startTime,
            endTime,
            minutes: cfg.focusMinutes,
            taskTitle: boundTitle,
            scheme: curr.scheme,
          };

          setFocusStats((prevStats) => {
            const base =
              prevStats.date === today
                ? prevStats
                : { date: today, sessions: 0, totalMinutes: 0, entries: [] };
            return {
              date: today,
              sessions: base.sessions + 1,
              totalMinutes: base.totalMinutes + cfg.focusMinutes,
              entries: [newEntry, ...base.entries],
            };
          });

          if (curr.activeTask) {
            const targetId = curr.activeTask.id;
            setTasks((prevTasks) =>
              prevTasks.map((t) =>
                t.id === targetId ? { ...t, pomodoros: (t.pomodoros ?? 0) + 1 } : t
              )
            );
          }

          const nextCycle = curr.cycleCompleted + 1;
          const enteringLongBreak = nextCycle >= cfg.cyclesPerLongBreak;
          const nextPhase: PomodoroPhase = enteringLongBreak ? 'longBreak' : 'shortBreak';
          const nextBreakMins = enteringLongBreak
            ? cfg.longBreakMinutes
            : cfg.shortBreakMinutes;
          const nextWhisper = enteringLongBreak
            ? POMODORO_WHISPERS.longBreak(cfg.longBreakMinutes)
            : POMODORO_WHISPERS.shortBreak(cfg.shortBreakMinutes);

          setCycleCompleted(enteringLongBreak ? 4 : nextCycle);
          setPhase(nextPhase);
          setFocusWhisper(nextWhisper);

          if (curr.notifyEnabled) {
            sendOptionalNotification('LING YUAN · 专注结束', nextWhisper);
          }

          // 进休息时若开启白噪音联动，平滑淡出暂停
          if (curr.audioLinked) {
            setAmbientSoundState('mute');
            setAmbientSound('mute');
          }

          setTimerRunning(curr.autoContinue);
          return nextBreakMins * 60;
        }

        // 休息阶段结束
        playBreakCompleteChime();
        const resetCycle = curr.phase === 'longBreak' ? 0 : curr.cycleCompleted;
        setCycleCompleted(resetCycle);
        setPhase('focus');

        if (curr.notifyEnabled) {
          sendOptionalNotification('LING YUAN · 休息结束', POMODORO_WHISPERS.breakFinished);
        }

        if (curr.autoContinue) {
          sessionStartTimeRef.current = formatNowHHMM();
          setFocusWhisper(POMODORO_WHISPERS.focusing);
          if (curr.audioLinked) {
            setAmbientSoundState(curr.linkedSoundType);
            setAmbientSound(curr.linkedSoundType);
          }
          setTimerRunning(true);
        } else {
          setFocusWhisper(POMODORO_WHISPERS.breakFinished);
          setTimerRunning(false);
        }

        return cfg.focusMinutes * 60;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timerRunning, sendOptionalNotification]);

  const handleRevealStart = useCallback(() => {
    setRevealed(true);
  }, []);

  // 主视图切换（温和淡入淡出并回到顶部，绝不中断正在播放的白噪音）
  const handleChangeMode = useCallback(
    (nextMode: StudyMode) => {
      if (nextMode === mode) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setImmersiveOpen(false);
      setPureMode(false);
      setMode(nextMode);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [mode]
  );

  // 动态 MENU 导航（支持当前视图平滑滚动 + 跨视图自动切换再定位，零死链）
  const handleNavigate = useCallback(
    (id: SectionId, targetView?: StudyMode) => {
      const resolvedView: StudyMode =
        targetView ??
        (id === 'focus-stage' || id === 'workbench' || id === 'practice'
          ? 'scholar'
          : 'companion');

      if (resolvedView !== mode) {
        pendingScrollTargetRef.current = id;
        setImmersiveOpen(false);
        setPureMode(false);
        setMode(resolvedView);
        return;
      }

      const el = document.getElementById(`section-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [mode]
  );

  // 点击坐标墨水扩散光影转场（双视图通用）
  const handleChangeTime = useCallback(
    (nextTime: TimeOfDay, origin?: InkTransitionOrigin) => {
      if (nextTime === timeOfDay) return;

      const applyChange = () => {
        document.documentElement.setAttribute('data-theme', nextTime);
        setTimeOfDay(nextTime);
        setDialogue(
          nextTime === 'night'
            ? INITIAL_DIALOGUES.companionNight
            : nextTime === 'dusk'
              ? INITIAL_DIALOGUES.companionDusk
              : INITIAL_DIALOGUES.companionDay
        );
      };

      runInkSpreadTransition(applyChange, origin);
    },
    [timeOfDay]
  );

  // 番茄钟操作
  const handleSelectScheme = useCallback(
    (nextScheme: PomodoroSchemeKey) => {
      if (nextScheme === scheme) return;
      setTimerRunning(false);
      setScheme(nextScheme);
      setPhase('focus');
      setCycleCompleted(0);
      setSecondsLeft(getPhaseSeconds(nextScheme, 'focus'));
      setFocusWhisper(POMODORO_WHISPERS.idle);
      if (audioLinked) {
        handleChangeSound('mute');
      }
    },
    [scheme, audioLinked, handleChangeSound]
  );

  const handleToggleRun = useCallback(() => {
    setTimerRunning((wasRunning) => {
      const nextRunning = !wasRunning;
      const cfg = POMODORO_SCHEMES[scheme];

      if (nextRunning) {
        if (phase === 'focus') {
          sessionStartTimeRef.current = formatNowHHMM();
          setFocusWhisper(POMODORO_WHISPERS.focusing);
          if (audioLinked) {
            handleChangeSound(linkedSoundType);
          }
        } else if (phase === 'longBreak') {
          setFocusWhisper(POMODORO_WHISPERS.longBreak(cfg.longBreakMinutes));
        } else {
          setFocusWhisper(POMODORO_WHISPERS.shortBreak(cfg.shortBreakMinutes));
        }
      } else {
        setFocusWhisper(POMODORO_WHISPERS.paused);
        if (audioLinked) {
          handleChangeSound('mute');
        }
      }
      return nextRunning;
    });
  }, [scheme, phase, audioLinked, linkedSoundType, handleChangeSound]);

  const handleSkipPhase = useCallback(() => {
    const cfg = POMODORO_SCHEMES[scheme];

    if (phase === 'focus') {
      const enteringLong = cycleCompleted >= cfg.cyclesPerLongBreak - 1;
      const nextPhase: PomodoroPhase = enteringLong ? 'longBreak' : 'shortBreak';
      setPhase(nextPhase);
      setSecondsLeft(getPhaseSeconds(scheme, nextPhase));
      setFocusWhisper(
        enteringLong
          ? POMODORO_WHISPERS.longBreak(cfg.longBreakMinutes)
          : POMODORO_WHISPERS.shortBreak(cfg.shortBreakMinutes)
      );
      if (audioLinked) {
        handleChangeSound('mute');
      }
      setTimerRunning(autoContinue);
    } else {
      const nextCycle = phase === 'longBreak' ? 0 : cycleCompleted;
      setCycleCompleted(nextCycle);
      setPhase('focus');
      setSecondsLeft(getPhaseSeconds(scheme, 'focus'));
      setFocusWhisper(
        autoContinue ? POMODORO_WHISPERS.focusing : POMODORO_WHISPERS.breakFinished
      );
      if (autoContinue) {
        sessionStartTimeRef.current = formatNowHHMM();
        if (audioLinked) handleChangeSound(linkedSoundType);
      }
      setTimerRunning(autoContinue);
    }
  }, [scheme, phase, cycleCompleted, autoContinue, audioLinked, linkedSoundType, handleChangeSound]);

  const handleResetPhase = useCallback(() => {
    setTimerRunning(false);
    setSecondsLeft(getPhaseSeconds(scheme, phase));
    setFocusWhisper(POMODORO_WHISPERS.idle);
    if (audioLinked) {
      handleChangeSound('mute');
    }
  }, [scheme, phase, audioLinked, handleChangeSound]);

  const handleToggleAudioLink = useCallback(() => {
    setAudioLinked((prev) => {
      const next = !prev;
      if (next && timerRunning && phase === 'focus') {
        handleChangeSound(linkedSoundType);
      } else if (!next && timerRunning && phase === 'focus') {
        handleChangeSound('mute');
      }
      return next;
    });
  }, [timerRunning, phase, linkedSoundType, handleChangeSound]);

  const handleCycleLinkedSound = useCallback(() => {
    setLinkedSoundType((prev) => {
      const next = prev === 'rain' ? 'breeze' : 'rain';
      if (audioLinked && timerRunning && phase === 'focus') {
        handleChangeSound(next);
      }
      return next;
    });
  }, [audioLinked, timerRunning, phase, handleChangeSound]);

  const handleToggleNotify = useCallback(() => {
    if (!notifySupported) return;
    if (notifyEnabled) {
      setNotifyEnabled(false);
      return;
    }
    if (Notification.permission === 'granted') {
      setNotifyEnabled(true);
      return;
    }
    if (Notification.permission !== 'denied') {
      void Notification.requestPermission().then((perm) => {
        if (perm === 'granted') setNotifyEnabled(true);
      });
    }
  }, [notifyEnabled, notifySupported]);

  // 任务双向同步（选定或新建目标时同步更新零源伴学提示）
  const handleCreateAndBindTask = useCallback((text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    setTasks((prev) => {
      const existing = prev.find((t) => t.text === cleaned);
      if (existing) {
        setActiveTaskId(existing.id);
        return [
          { ...existing, done: false, priority: 'focus' },
          ...prev.filter((t) => t.id !== existing.id),
        ];
      }
      const created: DeskTask = {
        id: `task-${Date.now()}`,
        text: cleaned,
        done: false,
        priority: 'focus',
        pomodoros: 0,
      };
      setActiveTaskId(created.id);
      return [created, ...prev];
    });
    if (!timerRunning) {
      setFocusWhisper(POMODORO_WHISPERS.taskSelected(cleaned));
    }
  }, [timerRunning]);

  const handleAddTask = useCallback((text: string) => {
    const created: DeskTask = {
      id: `task-${Date.now()}`,
      text,
      done: false,
      priority: 'normal',
      pomodoros: 0,
    };
    setTasks((prev) => [created, ...prev]);
  }, []);

  const handleToggleTask = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }, []);

  const handleBindExistingTask = useCallback(
    (id: string) => {
      setActiveTaskId(id);
      const found = tasks.find((t) => t.id === id);
      if (found && !timerRunning) {
        setFocusWhisper(POMODORO_WHISPERS.taskSelected(found.text));
      }
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, priority: 'focus' } : t)));
    },
    [tasks, timerRunning]
  );

  const handleRemoveTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setActiveTaskId((curr) => (curr === id ? null : curr));
  }, []);

  // 日常陪伴 4 项互动与锚点
  const triggerPropResponse = useCallback((key: DeskItemKey, showInHero = false) => {
    const group = DESK_PROP_ACTIONS.find((item) => item.key === key);
    if (!group || group.responses.length === 0) return;
    const idx = propCursorRef.current[key] % group.responses.length;
    propCursorRef.current[key] = idx + 1;
    const reply = group.responses[idx];
    setDialogue(reply);
    if (showInHero) setHeroWhisper(reply);
  }, []);

  const handleHeroHotspot = useCallback(
    (key: EasterEggKey) => {
      if (key === 'hairpin') {
        setSecretOpen(true);
        return;
      }
      if (key === 'ahoge') triggerPropResponse('ahoge', true);
      else if (key === 'bunny') triggerPropResponse('bunny', true);
    },
    [triggerPropResponse]
  );

  const handleSubmitDadNote = useCallback((content: string) => {
    const reply = craftDadNoteReply(content);
    setDialogue(reply);

    const now = new Date();
    const dateStamp = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const newNote: DadNote = {
      id: `dad-note-${Date.now()}`,
      dateStamp,
      content,
      lingyuanReply: reply.line,
    };
    setDadNotes((prev) => [newNote, ...prev]);
    setLastNoteReceipt(newNote);
  }, []);

  const totalPhaseSeconds = getPhaseSeconds(scheme, phase);

  return (
    <div className="relative min-h-[100dvh] w-full bg-canvas text-ink">
      <OpeningCurtain onRevealStart={handleRevealStart} />
      <CustomInkCursor timeOfDay={timeOfDay} menuOpen={menuOpen} />
      <PaperGrainAndLight timeOfDay={timeOfDay} />

      <FloatingHeader
        mode={mode}
        timeOfDay={timeOfDay}
        ambientSound={ambientSound}
        overDarkSection={overDarkSection}
        focusDimmed={mode === 'scholar' && timerRunning && !menuOpen}
        onChangeMode={handleChangeMode}
        onChangeTime={handleChangeTime}
        onChangeSound={handleChangeSound}
        onOpenMenu={() => setMenuOpen(true)}
        onScrollTop={() => handleNavigate(mode === 'scholar' ? 'focus-stage' : 'top', mode)}
      />

      <CuratorialMenuOverlay
        open={menuOpen}
        mode={mode}
        timeOfDay={timeOfDay}
        ambientSound={ambientSound}
        onClose={() => setMenuOpen(false)}
        onNavigate={handleNavigate}
        onChangeMode={handleChangeMode}
        onChangeTime={handleChangeTime}
        onChangeSound={handleChangeSound}
      />

      {/* 桌面端右侧空间坐标标尺（随当前视图与暗房自动切换反色） */}
      <SectionCoordinateRuler
        mode={mode}
        timeOfDay={timeOfDay}
        activeSectionId={activeSectionId}
        overDarkSection={overDarkRuler}
        hidden={pureMode || menuOpen || immersiveOpen}
        focusDimmed={mode === 'scholar' && timerRunning}
        onNavigate={handleNavigate}
      />

      {/* 两套彻底分家的独立视图（轻柔淡入淡出过渡） */}
      <main className="relative z-20">
        <AnimatePresence mode="wait">
          {mode === 'companion' ? (
            <motion.div
              key="view-companion"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <HeroSection
                revealed={revealed}
                activePlate={companionPlate}
                timeOfDay={timeOfDay}
                pureMode={pureMode}
                heroWhisper={heroWhisper}
                onChangeMode={handleChangeMode}
                onTogglePureMode={() => setPureMode((v) => !v)}
                onTriggerHotspot={handleHeroHotspot}
                onDismissWhisper={() => setHeroWhisper(null)}
                onScrollToStudy={() => handleNavigate('study', 'companion')}
              />

              <StudySection
                dialogue={dialogue}
                lastNoteReceipt={lastNoteReceipt}
                onFeedItem={(key) => triggerPropResponse(key, false)}
                onSubmitDadNote={handleSubmitDadNote}
                onOpenSecretLetter={() => setSecretOpen(true)}
              />

              <GallerySection />

              <NotesSection
                dadNotes={dadNotes}
                onScrollTop={() => handleNavigate('top', 'companion')}
              />
            </motion.div>
          ) : (
            <motion.div
              key="view-scholar"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <FocusStageHero
                timeOfDay={timeOfDay}
                pureMode={pureMode}
                scheme={scheme}
                phase={phase}
                cycleCompleted={cycleCompleted}
                secondsLeft={secondsLeft}
                totalSeconds={totalPhaseSeconds}
                running={timerRunning}
                autoContinue={autoContinue}
                audioLinked={audioLinked}
                linkedSoundType={linkedSoundType}
                notifyEnabled={notifyEnabled}
                notifySupported={notifySupported}
                whisper={focusWhisper}
                stats={focusStats}
                tasks={tasks}
                activeTask={activeTask}
                onSelectScheme={handleSelectScheme}
                onToggleRun={handleToggleRun}
                onSkipPhase={handleSkipPhase}
                onResetPhase={handleResetPhase}
                onToggleAutoContinue={() => setAutoContinue((v) => !v)}
                onToggleAudioLink={handleToggleAudioLink}
                onCycleLinkedSound={handleCycleLinkedSound}
                onToggleNotify={handleToggleNotify}
                onCreateAndBindTask={handleCreateAndBindTask}
                onBindExistingTask={handleBindExistingTask}
                onToggleTaskDone={handleToggleTask}
                onEnterImmersive={() => setImmersiveOpen(true)}
                onTogglePureMode={() => setPureMode((v) => !v)}
                onChangeMode={handleChangeMode}
                onScrollToWorkbench={() => handleNavigate('workbench', 'scholar')}
              />

              <WorkbenchSection
                tasks={tasks}
                activeTaskId={activeTask?.id ?? null}
                scheme={scheme}
                stats={focusStats}
                onAddTask={handleAddTask}
                onToggleTask={handleToggleTask}
                onBindTask={handleBindExistingTask}
                onRemoveTask={handleRemoveTask}
              />

              <PracticeSection
                onScrollTop={() => handleNavigate('focus-stage', 'scholar')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 一键「沉浸伴学」全屏视图（Study With Me） */}
      <ImmersiveFocusOverlay
        open={immersiveOpen}
        timeOfDay={timeOfDay}
        ambientSound={ambientSound}
        scheme={scheme}
        phase={phase}
        cycleCompleted={cycleCompleted}
        secondsLeft={secondsLeft}
        totalSeconds={totalPhaseSeconds}
        running={timerRunning}
        whisper={focusWhisper}
        activeTask={activeTask}
        onToggleRun={handleToggleRun}
        onSkipPhase={handleSkipPhase}
        onChangeTime={handleChangeTime}
        onChangeSound={handleChangeSound}
        onClose={() => setImmersiveOpen(false)}
      />

      {/* 珍珠发夹秘密信笺弹窗（视图 A 专属彩蛋） */}
      <SecretLetterModal
        open={secretOpen}
        index={secretIndex}
        onChangeIndex={setSecretIndex}
        onClose={() => setSecretOpen(false)}
      />
    </div>
  );
}
