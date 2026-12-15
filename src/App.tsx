import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStudyCloud } from './hooks/useStudyCloud';
import {
  recordId,
  type ClientCommand,
  type EmotionSnapshot,
  type Preferences,
  type WebChatMessage,
} from './utils/studyCloud';
import type { LingyuanAction } from './utils/emotionPresentation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  COMPANION_SECTIONS,
  DESK_PROP_ACTIONS,
  INITIAL_DIALOGUES,
  POMODORO_SCHEMES,
  POMODORO_WHISPERS,
  SCHOLAR_SECTIONS,
  craftDadNoteReply,
  formatPomodoroClock,
  getInitialTimeOfDay,
  type AmbientSoundKey,
  type DadNote,
  type DeskItemKey,
  type DeskTask,
  type FocusLedgerEntry,
  type PomodoroPhase,
  type PomodoroSchemeKey,
  type SectionId,
  type StudyDialogue,
  type StudyMode,
  type TimeOfDay,
} from './data/lingyuanData';
import { smoothScrollToElement, useLenisScroll } from './hooks/useLenisScroll';
import {
  markFullscreenPrologueSeen,
  resolveOpeningEntryMode,
  useFullscreen,
} from './hooks/useFullscreen';
import {
  disposeStudyAudio,
  playBreakCompleteChime,
  playFocusCompleteChime,
  setAmbientSound,
  setAmbientSoundChecked,
} from './utils/studyAudio';
import {
  runInkSpreadTransition,
  type InkTransitionOrigin,
} from './utils/themeTransition';
import CustomInkCursor from './components/CustomInkCursor';
import FloatingHeader from './components/FloatingHeader';
import FullscreenEntryCurtain, {
  type CinemaGateStage,
  type OpeningEntryMode,
} from './components/FullscreenEntryCurtain';
import HeroSection from './components/HeroSection';
import PaperGrainAndLight from './components/PaperGrainAndLight';
import SectionCoordinateRuler from './components/SectionCoordinateRuler';

// 视图与非首屏模块按需代码分割（缩小首包 JS，首屏秒开）
const StudySection = lazy(() => import('./components/StudySection'));
const GallerySection = lazy(() => import('./components/GallerySection'));
const NotesSection = lazy(() => import('./components/NotesSection'));
const FocusStageHero = lazy(() => import('./components/FocusStageHero'));
const WorkbenchSection = lazy(() => import('./components/WorkbenchSection'));
const PracticeSection = lazy(() => import('./components/PracticeSection'));
const CuratorialMenuOverlay = lazy(() => import('./components/CuratorialMenuOverlay'));
const ImmersiveFocusOverlay = lazy(() => import('./components/ImmersiveFocusOverlay'));
const SecretLetterModal = lazy(() => import('./components/SecretLetterModal'));

const DAD_NOTES_STORAGE_KEY = 'lingyuan_dad_notes_v1';
const PassportDrawer = lazy(() => import('./components/PassportDrawer'));
const DEFAULT_PAGE_TITLE = 'LING YUAN — 零源的书房';
const MAX_LOCAL_CHAT_MESSAGES = 30;
const CHAT_POLL_INTERVAL_MS = 18000;
const CHAT_WAKE_THROTTLE_MS = 2500;

function extractServerId(msg: WebChatMessage): number {
  if (typeof msg.serverId === 'number' && Number.isFinite(msg.serverId)) {
    return msg.serverId;
  }
  const match = /^srv-(\d+)$/.exec(msg.id);
  return match ? Number(match[1]) : 0;
}

function readLocalChatMessages(storageKey: string): WebChatMessage[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is WebChatMessage =>
          Boolean(m) &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string'
      )
      .slice(-MAX_LOCAL_CHAT_MESSAGES);
  } catch {
    return [];
  }
}

function writeLocalChatMessages(storageKey: string, list: WebChatMessage[]): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(list.slice(-MAX_LOCAL_CHAT_MESSAGES)));
  } catch {
    // ignore storage errors
  }
}

function mergeServerChatMessages(
  prev: WebChatMessage[],
  incoming: WebChatMessage[]
): { next: WebChatMessage[]; addedAssistant: WebChatMessage[]; maxServerId: number } {
  const result = [...prev];
  const seenIds = new Set(prev.map((m) => m.id));
  const seenServerIds = new Set<number>();
  let maxServerId = 0;

  for (const m of prev) {
    const sid = extractServerId(m);
    if (sid > 0) {
      seenServerIds.add(sid);
      if (sid > maxServerId) maxServerId = sid;
    }
  }

  const addedAssistant: WebChatMessage[] = [];
  for (const srvMsg of incoming) {
    const srvId = extractServerId(srvMsg);
    if (srvId > maxServerId) maxServerId = srvId;
    if ((srvId > 0 && seenServerIds.has(srvId)) || seenIds.has(srvMsg.id)) {
      continue;
    }

    const searchFrom = Math.max(0, result.length - 8);
    let matchedIdx = -1;
    for (let i = result.length - 1; i >= searchFrom; i -= 1) {
      const candidate = result[i];
      if (extractServerId(candidate) > 0) continue;
      if (
        candidate.role === srvMsg.role &&
        candidate.content.trim() === srvMsg.content.trim()
      ) {
        matchedIdx = i;
        break;
      }
    }

    if (matchedIdx >= 0) {
      const existing = result[matchedIdx];
      result[matchedIdx] = {
        ...existing,
        id: srvMsg.id,
        serverId: srvId || existing.serverId,
        metaTag: srvMsg.metaTag ?? existing.metaTag,
        action: srvMsg.action ?? existing.action,
      };
      seenIds.add(srvMsg.id);
      if (srvId > 0) seenServerIds.add(srvId);
      continue;
    }

    result.push(srvMsg);
    seenIds.add(srvMsg.id);
    if (srvId > 0) seenServerIds.add(srvId);
    if (srvMsg.role === 'assistant') {
      addedAssistant.push(srvMsg);
    }
  }

  return {
    next: result.slice(-100),
    addedAssistant,
    maxServerId,
  };
}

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

export default function App() {
  const [openingEntryMode] = useState<OpeningEntryMode>(() => resolveOpeningEntryMode());
  const [gateStage, setGateStage] = useState<CinemaGateStage>('slit');
  const [uiRevealed, setUiRevealed] = useState<boolean>(false);
  const prologueOpen = gateStage !== 'done';
  const expandTimersRef = useRef<number[]>([]);
  const {
    supported: fullscreenSupported,
    isFullscreen,
    enterFullscreen,
    toggleFullscreen,
  } = useFullscreen();

  // 两套彻底分离的主视图 + 全局共享光影与白噪音
  const [mode, setMode] = useState<StudyMode>('companion');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => getInitialTimeOfDay());
  const [ambientSound, setAmbientSoundState] = useState<AmbientSoundKey>('mute');
  const [pureMode, setPureMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const [overDarkSection, setOverDarkSection] = useState(false);
  const [overDarkRuler, setOverDarkRuler] = useState(false);
  const [overHeroMedia, setOverHeroMedia] = useState(true);
  const [activeSectionId, setActiveSectionId] = useState<SectionId>('top');
  const [immersiveOpen, setImmersiveOpen] = useState(false);
  const [immersiveMounted, setImmersiveMounted] = useState(false);
  const [secretMounted, setSecretMounted] = useState(false);
  const companionContentRef = useRef<HTMLDivElement>(null);
  const overHeroRef = useRef(true);
  const overDarkRef = useRef(false);
  const activeSectionRef = useRef<SectionId>('top');
  const lastDarkMixRef = useRef(-1);

  // 日常陪伴状态
  const [dialogue, setDialogue] = useState<StudyDialogue>(() => {
    const initTime = getInitialTimeOfDay();
    return initTime === 'night'
      ? INITIAL_DIALOGUES.companionNight
      : initTime === 'dusk'
        ? INITIAL_DIALOGUES.companionDusk
        : INITIAL_DIALOGUES.companionDay;
  });
  const [secretOpen, setSecretOpen] = useState(false);
  const [secretIndex, setSecretIndex] = useState(0);

  // 桌面端启用 Lenis 阻尼惯性平滑滚动（弹窗/沉浸模式/全屏序幕自动暂停）
  const cloud = useStudyCloud(mode === 'scholar');
  const { setTasks, finish, prefer, account, space: { tasks, stats: focusStats, preferences } } = cloud;
  useLenisScroll(menuOpen || immersiveOpen || secretOpen || prologueOpen || cloud.drawer);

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
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const activeTask = useMemo(() => {
    if (activeTaskId) {
      const found = tasks.find((t) => t.id === activeTaskId);
      if (found) return found;
    }
    return tasks.find(t => !t.done && t.priority === 'focus') ?? tasks.find(t => !t.done) ?? tasks[0] ?? null;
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
  const [lingyuanAction, setLingyuanAction] = useState<LingyuanAction>('neutral');
  const [lingyuanEmotion, setLingyuanEmotion] = useState<EmotionSnapshot | null>(null);
  const chatStorageKey = account
    ? `lingyuan_web_chat_v1:${account.user.id}`
    : 'lingyuan_web_chat_guest_v1';
  const [chatMessages, setChatMessages] = useState<WebChatMessage[]>(() =>
    readLocalChatMessages(chatStorageKey)
  );
  const [incomingPushVersion, setIncomingPushVersion] = useState(0);
  const [workbenchUnread, setWorkbenchUnread] = useState(false);
  const chatMessagesRef = useRef<WebChatMessage[]>(chatMessages);
  chatMessagesRef.current = chatMessages;
  const chatStorageKeyRef = useRef(chatStorageKey);
  chatStorageKeyRef.current = chatStorageKey;
  const lastChatServerIdRef = useRef(0);
  const chatHistoryLoadedRef = useRef(false);
  const chatPollInFlightRef = useRef(false);
  const lastChatPollAtRef = useRef(0);
  const activeLocationRef = useRef({ mode, activeSectionId });
  activeLocationRef.current = { mode, activeSectionId };
  const secondsRef = useRef(secondsLeft);
  secondsRef.current = secondsLeft;
  const previousAccount = useRef(account);
  const appliedPrefsRef = useRef<{ uid: number | null; prefs: Preferences }>({ uid: null, prefs: {} });
  const timerMetaRef = useRef({ timerRunning, phase, scheme, audioLinked });
  timerMetaRef.current = { timerRunning, phase, scheme, audioLinked };

  const whisper = cloud.line && (cloud.line.kind === 'greeting'
    ? phase === 'focus' && focusWhisper === POMODORO_WHISPERS.idle
    : phase !== 'focus') ? cloud.line.text : focusWhisper;

  useEffect(() => {
    if (previousAccount.current === account) return;
    const leavingAccount = !!previousAccount.current;
    previousAccount.current = account;
    appliedPrefsRef.current = { uid: account?.user.id ?? null, prefs: {} };
    setActiveTaskId(null);
    if (!timerMetaRef.current.timerRunning || leavingAccount) setFocusWhisper(POMODORO_WHISPERS.idle);
    if (leavingAccount) {
      const initTime = getInitialTimeOfDay();
      setLingyuanAction('neutral');
      setLingyuanEmotion(null);
      setTimerRunning(false);
      setScheme('25-5');
      setPhase('focus');
      setCycleCompleted(0);
      setSecondsLeft(getPhaseSeconds('25-5', 'focus'));
      setAudioLinked(false);
      setLinkedSoundType('rain');
      setAmbientSoundState('mute');
      setAmbientSound('mute');
      setTimeOfDay(initTime);
      setDialogue(
        initTime === 'night'
          ? INITIAL_DIALOGUES.companionNight
          : initTime === 'dusk'
            ? INITIAL_DIALOGUES.companionDusk
            : INITIAL_DIALOGUES.companionDay
      );
    }
  }, [account]);

  useEffect(() => {
    if (!account || mode !== 'scholar') return;
    if (appliedPrefsRef.current.uid !== account.user.id) {
      appliedPrefsRef.current = { uid: account.user.id, prefs: {} };
    }
    const prev = appliedPrefsRef.current.prefs;
    const tm = timerMetaRef.current;

    if (preferences.theme && preferences.theme !== prev.theme) {
      setTimeOfDay(preferences.theme);
      setDialogue(
        preferences.theme === 'night'
          ? INITIAL_DIALOGUES.companionNight
          : preferences.theme === 'dusk'
            ? INITIAL_DIALOGUES.companionDusk
            : INITIAL_DIALOGUES.companionDay
      );
    }
    if (preferences.audio_linked !== undefined && preferences.audio_linked !== prev.audio_linked) {
      setAudioLinked(preferences.audio_linked);
    }
    if (preferences.linked_sound && preferences.linked_sound !== prev.linked_sound) {
      setLinkedSoundType(preferences.linked_sound);
    }
    if (preferences.sound && preferences.sound !== prev.sound) {
      const effectiveLinked = preferences.audio_linked ?? tm.audioLinked;
      if (!tm.timerRunning && (preferences.sound === 'mute' || !effectiveLinked)) {
        setAmbientSoundState(preferences.sound);
        setAmbientSound(preferences.sound);
      }
    }
    if (
      preferences.scheme &&
      preferences.scheme !== prev.scheme &&
      !tm.timerRunning &&
      tm.phase === 'focus' &&
      preferences.scheme !== tm.scheme &&
      secondsRef.current === getPhaseSeconds(tm.scheme, 'focus')
    ) {
      setScheme(preferences.scheme);
      setSecondsLeft(getPhaseSeconds(preferences.scheme, 'focus'));
    }

    appliedPrefsRef.current = {
      uid: account.user.id,
      prefs: { ...prev, ...preferences },
    };
  }, [account, mode, preferences]);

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

  const sessionStartTimeRef = useRef(new Date());
  const pendingScrollTargetRef = useRef<SectionId | null>(null);
  const propCursorRef = useRef<Record<DeskItemKey, number>>({
    cocoa: 0,
    cake: 0,
    bunny: 0,
    ahoge: 0,
  });

  // 实时监测首屏满图反白、连续滚动暗房变色（0→1 插值沉入 #080D1A）及当前章节坐标
  useEffect(() => {
    const sections = mode === 'companion' ? COMPANION_SECTIONS : SCHOLAR_SECTIONS;
    let rafId = 0;

    const lerpRgb = (a: [number, number, number], b: [number, number, number], t: number) =>
      `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)}, ${Math.round(a[1] + (b[1] - a[1]) * t)}, ${Math.round(a[2] + (b[2] - a[2]) * t)})`;

    const clearContinuousVars = () => {
      const el = companionContentRef.current;
      if (!el) return;
      [
        '--bg-canvas',
        '--bg-paper-card',
        '--bg-paper-inset',
        '--bg-elevated',
        '--ink-primary',
        '--ink-secondary',
        '--ink-muted',
        '--ink-faint',
        '--line-hairline',
        '--line-strong',
        '--accent-blue',
      ].forEach((prop) => el.style.removeProperty(prop));
      el.removeAttribute('data-dark-mix');
    };

    const syncScrollSpy = () => {
      rafId = 0;
      const vh = window.innerHeight || 900;

      // 1) 首屏满屏盛夏铁道透明反白态检测 + 滚动连续暗房插值（仅在数值真实变化时写样式/状态，零冗余重渲染）
      if (mode === 'companion') {
        const studyEl = document.getElementById('section-study');
        const nextOverHero = studyEl ? studyEl.getBoundingClientRect().top > 56 : true;
        if (nextOverHero !== overHeroRef.current) {
          overHeroRef.current = nextOverHero;
          setOverHeroMedia(nextOverHero);
        }

        const gallery = document.getElementById('section-gallery');
        const shell = companionContentRef.current;
        if (gallery && shell && timeOfDay !== 'night') {
          const rect = gallery.getBoundingClientRect();
          // 滚近 GALLERY 过渡区（top 从 88vh → 10vh）平滑 0→1，滚离（bottom 从 92vh → 14vh）平滑 1→0
          const enterT = Math.max(0, Math.min(1, (vh * 0.88 - rect.top) / (vh * 0.78)));
          const exitT = Math.max(0, Math.min(1, (rect.bottom - vh * 0.14) / (vh * 0.78)));
          const rawMix = Math.min(enterT, exitT);
          const mix = rawMix * rawMix * (3 - 2 * rawMix);

          if (Math.abs(mix - lastDarkMixRef.current) > 0.002) {
            lastDarkMixRef.current = mix;
            shell.setAttribute('data-dark-mix', mix.toFixed(3));
            shell.style.setProperty('--bg-canvas', lerpRgb([245, 242, 233], [8, 13, 26], mix));
            shell.style.setProperty('--bg-paper-card', lerpRgb([251, 249, 243], [14, 22, 41], mix));
            shell.style.setProperty('--bg-paper-inset', lerpRgb([236, 231, 219], [19, 29, 52], mix));
            shell.style.setProperty('--bg-elevated', lerpRgb([236, 231, 219], [20, 31, 56], mix));
            shell.style.setProperty('--ink-primary', lerpRgb([18, 24, 38], [246, 243, 235], mix));
            shell.style.setProperty('--ink-secondary', lerpRgb([43, 52, 72], [212, 220, 235], mix));
            shell.style.setProperty('--ink-muted', lerpRgb([74, 85, 104], [161, 175, 199], mix));
            shell.style.setProperty('--ink-faint', lerpRgb([90, 101, 122], [139, 155, 183], mix));
            shell.style.setProperty('--accent-blue', lerpRgb([27, 53, 120], [140, 178, 245], mix));
            shell.style.setProperty(
              '--line-hairline',
              mix > 0.5
                ? `rgba(246, 243, 235, ${(0.14 + (mix - 0.5) * 0.08).toFixed(3)})`
                : `rgba(20, 26, 41, ${(0.12 + (0.5 - mix) * 0.04).toFixed(3)})`
            );
            shell.style.setProperty(
              '--line-strong',
              mix > 0.5 ? 'rgba(246, 243, 235, 0.38)' : 'rgba(20, 26, 41, 0.34)'
            );
          }

          const isDark = mix >= 0.45;
          if (isDark !== overDarkRef.current) {
            overDarkRef.current = isDark;
            setOverDarkSection(isDark);
            setOverDarkRuler(isDark);
          }
        } else {
          if (lastDarkMixRef.current !== -1) {
            lastDarkMixRef.current = -1;
            clearContinuousVars();
          }
          if (overDarkRef.current) {
            overDarkRef.current = false;
            setOverDarkSection(false);
            setOverDarkRuler(false);
          }
        }
      } else {
        if (lastDarkMixRef.current !== -1) {
          lastDarkMixRef.current = -1;
          clearContinuousVars();
        }
        if (overHeroRef.current) {
          overHeroRef.current = false;
          setOverHeroMedia(false);
        }
        if (overDarkRef.current) {
          overDarkRef.current = false;
          setOverDarkSection(false);
          setOverDarkRuler(false);
        }
      }

      // 2) 当前所处章节索引（按视口 38% 基准线确定，仅章节切换时触发 setState）
      const probeY = vh * 0.38;
      let matched: SectionId = sections[0].id;
      for (const sec of sections) {
        const el = document.getElementById(`section-${sec.id}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY) {
          matched = sec.id;
        }
      }
      if (matched !== activeSectionRef.current) {
        activeSectionRef.current = matched;
        setActiveSectionId(matched);
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScrollSpy);
    };

    const timer = window.setTimeout(schedule, 60);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.clearTimeout(timer);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      clearContinuousVars();
    };
  }, [mode, timeOfDay]);

  // 跨视图跳转后等待目标视图（含 React.lazy chunk）挂载再平滑滚动
  useEffect(() => {
    const target = pendingScrollTargetRef.current;
    if (!target) return;
    pendingScrollTargetRef.current = null;
    let pollId = 0;
    let cancelled = false;
    const startAt = Date.now();

    const tryScroll = () => {
      if (cancelled) return;
      if (target === 'top' || target === 'focus-stage') {
        smoothScrollToElement(0);
        return;
      }
      const el = document.getElementById(`section-${target}`);
      if (el) {
        smoothScrollToElement(el);
        return;
      }
      if (Date.now() - startAt < 2400) {
        pollId = window.setTimeout(tryScroll, 60);
      }
    };

    const initialId = window.setTimeout(tryScroll, 260);
    return () => {
      cancelled = true;
      window.clearTimeout(initialId);
      if (pollId) window.clearTimeout(pollId);
    };
  }, [mode]);

  // 快捷键 F 进出沉浸伴学（仅在小小优等生视图且未聚焦输入框时）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (mode !== 'scholar' || menuOpen || prologueOpen || cloud.drawer) return;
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
      setImmersiveMounted(true);
      setImmersiveOpen((v) => !v);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, menuOpen, prologueOpen, cloud.drawer]);

  // 仅在开屏已卸载后记录本次会话，扩幕中途刷新仍可重新选择。
  useEffect(() => {
    if (!prologueOpen) markFullscreenPrologueSeen();
  }, [prologueOpen]);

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

  // 倒计时运行时实时同步浏览器标签页标题
  useEffect(() => {
    if (timerRunning) {
      const phaseWord = phase === 'focus' ? '专注' : phase === 'longBreak' ? '长休' : '短休';
      document.title = `${formatPomodoroClock(secondsLeft)} ${phaseWord} · LING YUAN`;
    } else {
      document.title = DEFAULT_PAGE_TITLE;
    }
  }, [timerRunning, secondsLeft, phase]);

  // 卸载清理音频、标题与扩幕定时器
  useEffect(() => {
    return () => {
      document.title = DEFAULT_PAGE_TITLE;
      disposeStudyAudio();
      expandTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleChangeSound = useCallback((nextSound: AmbientSoundKey) => {
    setAmbientSoundState(nextSound);
    setAmbientSound(nextSound);
  }, []);

  const changeUserSound = useCallback((sound: AmbientSoundKey) => {
    handleChangeSound(sound);
    prefer({ sound });
  }, [handleChangeSound, prefer]);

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

  const handleChatMessagesChange = useCallback(
    (updater: (prev: WebChatMessage[]) => WebChatMessage[]) => {
      setChatMessages((prev) => {
        const next = updater(prev).slice(-100);
        writeLocalChatMessages(chatStorageKeyRef.current, next);
        let maxId = lastChatServerIdRef.current;
        for (const m of next) {
          const sid = extractServerId(m);
          if (sid > maxId) maxId = sid;
        }
        lastChatServerIdRef.current = maxId;
        return next;
      });
    },
    []
  );

  // 账号切换或登出时切换本机对话槽并重置增量游标
  useEffect(() => {
    const initial = readLocalChatMessages(chatStorageKey);
    chatMessagesRef.current = initial;
    setChatMessages(initial);
    let maxId = 0;
    for (const m of initial) {
      const sid = extractServerId(m);
      if (sid > maxId) maxId = sid;
    }
    lastChatServerIdRef.current = maxId;
    chatHistoryLoadedRef.current = false;
    chatPollInFlightRef.current = false;
    lastChatPollAtRef.current = 0;
    setWorkbenchUnread(false);
  }, [chatStorageKey]);

  // 进入 01 WORKBENCH 章节时自动清除未读到达提示点
  useEffect(() => {
    if (mode === 'scholar' && activeSectionId === 'workbench') {
      setWorkbenchUnread(false);
    }
  }, [mode, activeSectionId]);

  // 前台低频增量拉取：首屏与切回可见时用 after_id 无感同步零源主动搭话 / 提醒 / 轻语
  useEffect(() => {
    if (!account) return;
    let cancelled = false;
    const { loadChatHistory } = cloud;

    const handleNewAssistantMessages = (
      addedAssistant: WebChatMessage[],
      allowDesktopNotify: boolean
    ) => {
      if (addedAssistant.length === 0) return;
      setIncomingPushVersion((v) => v + 1);
      const latestAssistant = addedAssistant[addedAssistant.length - 1];
      if (latestAssistant.action) {
        setLingyuanAction(latestAssistant.action);
      }
      const inWorkbench =
        activeLocationRef.current.mode === 'scholar' &&
        activeLocationRef.current.activeSectionId === 'workbench';
      if (!inWorkbench) {
        setWorkbenchUnread(true);
      }
      if (!allowDesktopNotify || !stateRef.current.notifyEnabled) return;
      const pushMsgs = addedAssistant.filter(
        (m) => m.metaTag === 'proactive' || m.metaTag === 'reminder' || m.metaTag === 'mutter'
      );
      if (pushMsgs.length === 0) return;
      const latestPush = pushMsgs[pushMsgs.length - 1];
      const title =
        latestPush.metaTag === 'reminder'
          ? '零源 · 定时提醒'
          : latestPush.metaTag === 'mutter'
            ? '零源 · 轻语'
            : '零源发来新消息';
      sendOptionalNotification(title, latestPush.content.slice(0, 120));
    };

    const runInitialLoad = async () => {
      if (chatPollInFlightRef.current) return;
      chatPollInFlightRef.current = true;
      const hadCachedServerIds = chatMessagesRef.current.some((m) => extractServerId(m) > 0);
      try {
        const remote = await loadChatHistory(40);
        if (cancelled || remote === null) return;
        chatHistoryLoadedRef.current = true;
        lastChatPollAtRef.current = Date.now();
        const merged = mergeServerChatMessages(chatMessagesRef.current, remote);
        const nextList = hadCachedServerIds ? merged.next : remote.slice(-100);
        chatMessagesRef.current = nextList;
        setChatMessages(nextList);
        writeLocalChatMessages(chatStorageKey, nextList);
        let maxId = merged.maxServerId;
        for (const m of nextList) {
          const sid = extractServerId(m);
          if (sid > maxId) maxId = sid;
        }
        lastChatServerIdRef.current = maxId;

        const latestAssistant = [...nextList].reverse().find((m) => m.role === 'assistant');
        if (latestAssistant?.action) {
          setLingyuanAction(latestAssistant.action);
        }
        if (hadCachedServerIds) {
          const pushAdditions = merged.addedAssistant.filter(
            (m) =>
              m.metaTag === 'proactive' ||
              m.metaTag === 'reminder' ||
              m.metaTag === 'mutter'
          );
          if (pushAdditions.length > 0) {
            handleNewAssistantMessages(pushAdditions, false);
          }
        }
      } finally {
        chatPollInFlightRef.current = false;
      }
    };

    const pollIncremental = async (fromWake: boolean) => {
      if (cancelled || document.visibilityState !== 'visible' || chatPollInFlightRef.current) {
        return;
      }
      if (!chatHistoryLoadedRef.current) {
        await runInitialLoad();
        return;
      }
      const now = Date.now();
      const minGap = fromWake ? CHAT_WAKE_THROTTLE_MS : CHAT_POLL_INTERVAL_MS - 1500;
      if (now - lastChatPollAtRef.current < minGap) return;

      chatPollInFlightRef.current = true;
      lastChatPollAtRef.current = now;
      try {
        const remote = await loadChatHistory(40, lastChatServerIdRef.current);
        if (cancelled || remote === null || remote.length === 0) return;
        const merged = mergeServerChatMessages(chatMessagesRef.current, remote);
        if (merged.maxServerId > lastChatServerIdRef.current) {
          lastChatServerIdRef.current = merged.maxServerId;
        }
        if (
          merged.next.length !== chatMessagesRef.current.length ||
          merged.addedAssistant.length > 0 ||
          merged.next.some((m, idx) => m !== chatMessagesRef.current[idx])
        ) {
          chatMessagesRef.current = merged.next;
          setChatMessages(merged.next);
          writeLocalChatMessages(chatStorageKey, merged.next);
        }
        handleNewAssistantMessages(merged.addedAssistant, true);
      } finally {
        chatPollInFlightRef.current = false;
      }
    };

    void runInitialLoad();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void pollIncremental(false);
      }
    }, CHAT_POLL_INTERVAL_MS);

    const handleWake = () => {
      if (document.visibilityState === 'visible') {
        void pollIncremental(true);
      }
    };

    document.addEventListener('visibilitychange', handleWake);
    window.addEventListener('focus', handleWake);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleWake);
      window.removeEventListener('focus', handleWake);
    };
  }, [account, chatStorageKey, cloud.loadChatHistory, sendOptionalNotification]);

  // 番茄钟每秒推进与阶段自然完成结算
  useEffect(() => {
    if (!timerRunning) return;

    const interval = window.setInterval(() => {
      // 结算只在真实计时回调执行，避免 StrictMode 重放状态更新造成重复入账。
      const tick = (prev: number) => {
        if (prev > 1) return prev - 1;

        window.clearInterval(interval);
        const curr = stateRef.current;
        const cfg = POMODORO_SCHEMES[curr.scheme];

        if (curr.phase === 'focus') {
          playFocusCompleteChime();

          // 记入自然日账本流水 + 给绑定任务 +1 枚深钴蓝墨点
          const endTime = formatNowHHMM();
          const startTime = formatNowHHMM(sessionStartTimeRef.current);
          const boundTitle = curr.activeTask?.text ?? '自由专注';
          const newEntry: FocusLedgerEntry = {
            id: recordId(),
            startedAt: sessionStartTimeRef.current.toISOString(),
            taskId: curr.activeTask?.id,
            completedAt: new Date().toISOString(),
            startTime,
            endTime,
            minutes: cfg.focusMinutes,
            taskTitle: boundTitle,
            scheme: curr.scheme,
          };

          finish(newEntry);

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
          sessionStartTimeRef.current = new Date();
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
      };
      secondsRef.current = tick(secondsRef.current);
      setSecondsLeft(secondsRef.current);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timerRunning, phase, sendOptionalNotification, finish]);

  const handleGateFrameOpen = useCallback(() => {
    setGateStage((curr) => (curr === 'slit' ? 'frame' : curr));
  }, []);

  const handleGateStartExpand = useCallback(
    (withFullscreen: boolean) => {
      // 点击事件内同步调用原生全屏请求（保留浏览器用户手势权限，被拦截时静默降级）
      if (withFullscreen) {
        enterFullscreen();
      }
      const prefersReduced =
        typeof window !== 'undefined' &&
        (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

      expandTimersRef.current.forEach((id) => window.clearTimeout(id));
      expandTimersRef.current = [];

      if (prefersReduced) {
        setUiRevealed(true);
        setGateStage('done');
        return;
      }

      // 1) 顶部与底部海报排版文字 240ms 向边缘滑出淡出
      setGateStage('exiting-text');

      // 2) 让插画与画框在 820ms 内一起展开
      const tExpand = window.setTimeout(() => {
        setGateStage('expanding');
      }, 220);

      // 3) 扩幕接近尾声（约 550ms 处）柔和显影 logo.webp、顶栏与底部双路径引导栏
      const tRevealUi = window.setTimeout(() => {
        setUiRevealed(true);
      }, 220 + 550);

      // 4) 扩幕结束彻底卸载开屏文字层 DOM 并移除 clip-path，正式激活 4 层鼠标视差
      const tDone = window.setTimeout(() => {
        setGateStage('done');
      }, 220 + 860);

      expandTimersRef.current = [tExpand, tRevealUi, tDone];
    },
    [enterFullscreen]
  );

  // 主视图切换（温和淡入淡出并回到顶部，绝不中断正在播放的白噪音）
  const handleChangeMode = useCallback(
    (nextMode: StudyMode) => {
      if (nextMode === mode) {
        smoothScrollToElement(0);
        return;
      }
      setImmersiveOpen(false);
      setPureMode(false);
      setMode(nextMode);
      window.scrollTo({ top: 0, behavior: 'auto' });
      window.__lingyuanLenis?.scrollTo(0, { immediate: true });
    },
    [mode]
  );

  // 动态 MENU 导航（支持当前视图 Lenis 平滑滚动 + 跨视图自动切换再定位，零死链）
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

      if (id === 'top' || id === 'focus-stage') {
        smoothScrollToElement(0);
        return;
      }

      const el = document.getElementById(`section-${id}`);
      if (el) {
        smoothScrollToElement(el);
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
        prefer({ theme: nextTime });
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
    [timeOfDay, prefer]
  );

  // 番茄钟操作
  const handleSelectScheme = useCallback(
    (nextScheme: PomodoroSchemeKey) => {
      if (nextScheme === scheme) return;
      setTimerRunning(false);
      setScheme(nextScheme);
      prefer({ scheme: nextScheme });
      setPhase('focus');
      setCycleCompleted(0);
      setSecondsLeft(getPhaseSeconds(nextScheme, 'focus'));
      setFocusWhisper(POMODORO_WHISPERS.idle);
      if (audioLinked) {
        handleChangeSound('mute');
      }
    },
    [scheme, audioLinked, handleChangeSound, prefer]
  );

  const handleToggleRun = useCallback(() => {
    setTimerRunning((wasRunning) => {
      const nextRunning = !wasRunning;
      const cfg = POMODORO_SCHEMES[scheme];

      if (nextRunning) {
        if (phase === 'focus') {
          if (secondsRef.current === getPhaseSeconds(scheme, 'focus')) sessionStartTimeRef.current = new Date();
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
        sessionStartTimeRef.current = new Date();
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
    prefer({ audio_linked: !audioLinked });
    setAudioLinked((prev) => {
      const next = !prev;
      if (next && timerRunning && phase === 'focus') {
        handleChangeSound(linkedSoundType);
      } else if (!next && timerRunning && phase === 'focus') {
        handleChangeSound('mute');
      }
      return next;
    });
  }, [timerRunning, phase, linkedSoundType, handleChangeSound, prefer, audioLinked]);

  const handleCycleLinkedSound = useCallback(() => {
    prefer({ linked_sound: linkedSoundType === 'rain' ? 'breeze' : 'rain' });
    setLinkedSoundType((prev) => {
      const next = prev === 'rain' ? 'breeze' : 'rain';
      if (audioLinked && timerRunning && phase === 'focus') {
        handleChangeSound(next);
      }
      return next;
    });
  }, [audioLinked, timerRunning, phase, handleChangeSound, prefer, linkedSoundType]);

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
    let boundId = '';
    setTasks((prev) => {
      const existing = prev.find((t) => t.text === cleaned);
      if (existing) {
        boundId = existing.id;
        return [
          { ...existing, done: false, priority: 'focus' },
          ...prev.filter((t) => t.id !== existing.id),
        ];
      }
      const created: DeskTask = {
        id: recordId(),
        text: cleaned,
        done: false,
        priority: 'focus',
        pomodoros: 0,
      };
      boundId = created.id;
      return [created, ...prev];
    });
    if (boundId) {
      setActiveTaskId(boundId);
    }
    if (!timerRunning) {
      setFocusWhisper(POMODORO_WHISPERS.taskSelected(cleaned));
    }
  }, [timerRunning, setTasks]);

  const handleAddTask = useCallback((text: string) => {
    const created: DeskTask = {
      id: recordId(),
      text,
      done: false,
      priority: 'normal',
      pomodoros: 0,
    };
    setTasks((prev) => [created, ...prev]);
  }, [setTasks]);

  const handleToggleTask = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }, [setTasks]);

  const handleBindExistingTask = useCallback(
    (id: string) => {
      setActiveTaskId(id);
      const found = tasks.find((t) => t.id === id);
      if (found && !timerRunning) {
        setFocusWhisper(POMODORO_WHISPERS.taskSelected(found.text));
      }
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, priority: 'focus' } : t)));
    },
    [tasks, timerRunning, setTasks]
  );

  const handleRemoveTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setActiveTaskId((curr) => (curr === id ? null : curr));
  }, [setTasks]);

  // 日常陪伴 4 项互动
  const triggerPropResponse = useCallback((key: DeskItemKey) => {
    const group = DESK_PROP_ACTIONS.find((item) => item.key === key);
    if (!group || group.responses.length === 0) return;
    const idx = propCursorRef.current[key] % group.responses.length;
    propCursorRef.current[key] = idx + 1;
    const reply = group.responses[idx];
    setDialogue(reply);
  }, []);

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

  const applyClientCommands = useCallback(
    async (commands: ClientCommand[]): Promise<string[]> => {
      const extraNotes: string[] = [];
      let localScheme = stateRef.current.scheme;
      let localPhase = stateRef.current.phase;

      for (const cmd of commands) {
        if (cmd.type === 'set_atmosphere') {
          if (cmd.theme) {
            const nextTheme: TimeOfDay =
              cmd.theme === 'afternoon' ? 'day' : cmd.theme === 'lamp' ? 'night' : 'dusk';
            handleChangeTime(nextTheme);
          }
          if (cmd.ambient) {
            const nextSound: AmbientSoundKey =
              cmd.ambient === 'rain' ? 'rain' : cmd.ambient === 'wind' ? 'breeze' : 'mute';
            const ok = await setAmbientSoundChecked(nextSound);
            if (nextSound === 'mute' || ok) {
              setAmbientSoundState(nextSound);
              prefer({ sound: nextSound });
            } else {
              setAmbientSoundState('mute');
              extraNotes.push('点一下顶栏环境即可开启声音');
            }
          }
          continue;
        }

        if (cmd.type === 'control_pomodoro') {
          if (cmd.action === 'switch_scheme' && cmd.scheme) {
            const nextScheme: PomodoroSchemeKey = cmd.scheme === '50/10' ? '50-10' : '25-5';
            localScheme = nextScheme;
            localPhase = 'focus';
            setTimerRunning(false);
            setScheme(nextScheme);
            prefer({ scheme: nextScheme });
            setPhase('focus');
            setCycleCompleted(0);
            const nextSecs = getPhaseSeconds(nextScheme, 'focus');
            secondsRef.current = nextSecs;
            setSecondsLeft(nextSecs);
            setFocusWhisper(POMODORO_WHISPERS.idle);
            if (stateRef.current.audioLinked) handleChangeSound('mute');
          } else if (cmd.action === 'start') {
            const cfg = POMODORO_SCHEMES[localScheme];
            if (localPhase === 'focus') {
              if (secondsRef.current === getPhaseSeconds(localScheme, 'focus')) {
                sessionStartTimeRef.current = new Date();
              }
              setFocusWhisper(POMODORO_WHISPERS.focusing);
              if (stateRef.current.audioLinked) {
                handleChangeSound(stateRef.current.linkedSoundType);
              }
            } else if (localPhase === 'longBreak') {
              setFocusWhisper(POMODORO_WHISPERS.longBreak(cfg.longBreakMinutes));
            } else {
              setFocusWhisper(POMODORO_WHISPERS.shortBreak(cfg.shortBreakMinutes));
            }
            setTimerRunning(true);
          } else if (cmd.action === 'pause') {
            setFocusWhisper(POMODORO_WHISPERS.paused);
            if (stateRef.current.audioLinked) handleChangeSound('mute');
            setTimerRunning(false);
          } else if (cmd.action === 'reset') {
            const nextSecs = getPhaseSeconds(localScheme, localPhase);
            secondsRef.current = nextSecs;
            setSecondsLeft(nextSecs);
            setTimerRunning(false);
            setFocusWhisper(POMODORO_WHISPERS.idle);
            if (stateRef.current.audioLinked) handleChangeSound('mute');
          } else if (cmd.action === 'start_break') {
            const cfg = POMODORO_SCHEMES[localScheme];
            if (localPhase === 'focus') {
              const enteringLong = stateRef.current.cycleCompleted >= cfg.cyclesPerLongBreak - 1;
              localPhase = enteringLong ? 'longBreak' : 'shortBreak';
              const breakSecs = getPhaseSeconds(localScheme, localPhase);
              secondsRef.current = breakSecs;
              setPhase(localPhase);
              setSecondsLeft(breakSecs);
              setFocusWhisper(
                enteringLong
                  ? POMODORO_WHISPERS.longBreak(cfg.longBreakMinutes)
                  : POMODORO_WHISPERS.shortBreak(cfg.shortBreakMinutes)
              );
              if (stateRef.current.audioLinked) handleChangeSound('mute');
            }
            setTimerRunning(true);
          } else if (cmd.action === 'toggle_immersive') {
            const enabled = cmd.enabled !== false;
            if (enabled) setImmersiveMounted(true);
            setImmersiveOpen(enabled);
          }
        }
      }
      return extraNotes;
    },
    [handleChangeSound, handleChangeTime, prefer]
  );

  const handleCloudChat = useCallback(
    async (prompt: string) => {
      const result = await cloud.chat(prompt);
      if (!result) return result;

      setLingyuanAction(result.action);
      if (result.emotion) {
        setLingyuanEmotion(result.emotion);
      }

      if (
        result.tasksChanged &&
        result.taskActions.some(
          (a) =>
            a.includes('绑定焦点') ||
            a.includes('切换焦点') ||
            a.includes('设为焦点') ||
            a.includes('完成待办')
        )
      ) {
        setActiveTaskId(null);
      }

      const extraNotes = result.clientCommands.length
        ? await applyClientCommands(result.clientCommands)
        : [];
      if (extraNotes.length > 0) {
        const filteredUi = result.uiActions.filter(
          (lbl) => !lbl.includes('白噪音')
        );
        return {
          ...result,
          uiActions: [...filteredUi, ...extraNotes],
        };
      }
      return result;
    },
    [cloud.chat, applyClientCommands]
  );

  const totalPhaseSeconds = getPhaseSeconds(scheme, phase);

  return (
    <div className="relative min-h-[100dvh] w-full bg-canvas text-ink">
      {prologueOpen && (
        <FullscreenEntryCurtain
          entryMode={openingEntryMode}
          stage={gateStage}
          timeOfDay={timeOfDay}
          onFrameOpen={handleGateFrameOpen}
          onStartExpand={handleGateStartExpand}
        />
      )}
      {!prologueOpen && !cloud.drawer && <CustomInkCursor timeOfDay={timeOfDay} menuOpen={menuOpen} />}
      <PaperGrainAndLight
        timeOfDay={timeOfDay}
        suppressPaperGrain={mode === 'companion' && overHeroMedia}
      />

      <FloatingHeader
        mode={mode}
        timeOfDay={timeOfDay}
        ambientSound={ambientSound}
        overDarkSection={overDarkSection}
        overHeroMedia={mode === 'companion' && overHeroMedia}
        focusDimmed={mode === 'scholar' && timerRunning && !menuOpen}
        hidden={!uiRevealed || (pureMode && (mode === 'scholar' ? activeSectionId === 'focus-stage' : overHeroMedia))}
        fullscreenSupported={fullscreenSupported}
        isFullscreen={isFullscreen}
        scholarUnread={workbenchUnread}
        onChangeMode={handleChangeMode}
        onChangeTime={handleChangeTime}
        onChangeSound={changeUserSound}
        onToggleFullscreen={toggleFullscreen}
        onOpenMenu={() => {
          setMenuMounted(true);
          setMenuOpen(true);
        }}
        onScrollTop={() => handleNavigate(mode === 'scholar' ? 'focus-stage' : 'top', mode)}
      />

      {menuMounted && (
        <Suspense fallback={null}>
          <CuratorialMenuOverlay
            open={menuOpen}
            mode={mode}
            timeOfDay={timeOfDay}
            ambientSound={ambientSound}
            onClose={() => setMenuOpen(false)}
            onNavigate={handleNavigate}
            onChangeMode={handleChangeMode}
            onChangeTime={handleChangeTime}
            onChangeSound={changeUserSound}
          />
        </Suspense>
      )}

      {/* 桌面端右侧空间坐标标尺（随盛夏铁道首屏、深蓝暗房与 StandBy 专注自动适配） */}
      <SectionCoordinateRuler
        mode={mode}
        timeOfDay={timeOfDay}
        activeSectionId={activeSectionId}
        overDarkSection={overDarkRuler}
        overHeroMedia={mode === 'companion' && activeSectionId === 'top'}
        hidden={pureMode || menuOpen || immersiveOpen || prologueOpen}
        focusDimmed={mode === 'scholar' && timerRunning}
        workbenchUnread={workbenchUnread}
        onNavigate={handleNavigate}
      />

      {/* 两套彻底分家的独立视图（按需代码分割 + 轻柔淡入淡出过渡） */}
      <main className="relative z-20" {...(prologueOpen ? { inert: '' } : {})}>
        <AnimatePresence mode="wait">
          {mode === 'companion' ? (
            <motion.div
              key="view-companion"
              initial={prologueOpen ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <HeroSection
                gateStage={gateStage}
                uiRevealed={uiRevealed}
                timeOfDay={timeOfDay}
                pureMode={pureMode}
                onChangeMode={handleChangeMode}
                onTogglePureMode={() => setPureMode((v) => !v)}
                onScrollToStudy={() => handleNavigate('study', 'companion')}
              />

              {/* 电影帷幕纸面承接层：无缝覆盖 Sticky 首屏并在滚近 GALLERY 时连续插值变暗至 #080D1A */}
              <div
                ref={companionContentRef}
                className="relative z-20 bg-canvas text-ink md:shadow-[0_-24px_64px_rgba(6,16,36,0.28)]"
              >
                <Suspense fallback={<div className="min-h-[60dvh] bg-canvas" />}>
                  <StudySection
                    dialogue={dialogue}
                    lastNoteReceipt={lastNoteReceipt}
                    onFeedItem={(key) => triggerPropResponse(key)}
                    onSubmitDadNote={handleSubmitDadNote}
                    onOpenSecretLetter={() => {
                      setSecretMounted(true);
                      setSecretOpen(true);
                    }}
                  />

                  <GallerySection />

                  <NotesSection
                    dadNotes={dadNotes}
                    onScrollTop={() => handleNavigate('top', 'companion')}
                  />
                </Suspense>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="view-scholar"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <Suspense
                fallback={
                  <div className="flex min-h-[100dvh] items-center justify-center bg-canvas font-mono text-xs tracking-[0.22em] text-ink-muted">
                    LOADING FOCUS STUDIO...
                  </div>
                }
              >
                <FocusStageHero
                  key={account?.user.id ?? 'guest'}
                  cloud={cloud}
                  lingyuanAction={lingyuanAction}
                  lingyuanEmotion={lingyuanEmotion}
                  timeOfDay={timeOfDay}
                  pureMode={pureMode}
                  workbenchUnread={workbenchUnread}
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
                  whisper={whisper}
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
                  onEnterImmersive={() => {
                    setImmersiveMounted(true);
                    setImmersiveOpen(true);
                  }}
                  onTogglePureMode={() => setPureMode((v) => !v)}
                  onChangeMode={handleChangeMode}
                  onScrollToWorkbench={() => handleNavigate('workbench', 'scholar')}
                />

                <WorkbenchSection
                  key={'work-' + (account?.user.id ?? 'guest')}
                  userNickname={account?.user.nickname}
                  chatStorageKey={chatStorageKey}
                  messages={chatMessages}
                  onMessagesChange={handleChatMessagesChange}
                  incomingPushVersion={incomingPushVersion}
                  onBreakdown={account ? cloud.breakdown : undefined}
                  onChat={account ? handleCloudChat : undefined}
                  onLoadChatHistory={account ? cloud.loadChatHistory : undefined}
                  onClearChatHistory={account ? cloud.clearChatHistory : undefined}
                  onSyncLatestAction={setLingyuanAction}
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
              </Suspense>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      {cloud.drawer && (
        <Suspense fallback={null}><PassportDrawer cloud={cloud} /></Suspense>
      )}

      {/* 一键「沉浸伴学」全屏视图（首次开启时按需加载） */}
      {immersiveMounted && (
        <Suspense fallback={null}>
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
            whisper={whisper}
            activeTask={activeTask}
            onToggleRun={handleToggleRun}
            onSkipPhase={handleSkipPhase}
            onChangeTime={handleChangeTime}
            onChangeSound={changeUserSound}
            onClose={() => setImmersiveOpen(false)}
          />
        </Suspense>
      )}

      {/* 珍珠发夹秘密信笺弹窗（首次开启时按需加载） */}
      {secretMounted && (
        <Suspense fallback={null}>
          <SecretLetterModal
            open={secretOpen}
            index={secretIndex}
            onChangeIndex={setSecretIndex}
            onClose={() => setSecretOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
