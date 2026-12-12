import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DAILY_QUIZZES,
  DESK_PROP_ACTIONS,
  INITIAL_DESK_TASKS,
  INITIAL_DIALOGUES,
  buildGoalBreakdownLine,
  craftDadNoteReply,
  getInitialTimeOfDay,
  getTodayDateKey,
  getTodayQuizIndex,
  type AmbientSoundKey,
  type DadNote,
  type DeskItemKey,
  type DeskTask,
  type EasterEggKey,
  type FocusDailyStats,
  type PlateKey,
  type ScholarActionKey,
  type SectionId,
  type StudyDialogue,
  type StudyMode,
  type TimeOfDay,
} from './data/lingyuanData';
import { disposeStudyAudio, playFocusChime, setAmbientSound } from './utils/studyAudio';
import {
  runInkSpreadTransition,
  type InkTransitionOrigin,
} from './utils/themeTransition';
import CustomInkCursor from './components/CustomInkCursor';
import CuratorialMenuOverlay from './components/CuratorialMenuOverlay';
import FloatingHeader from './components/FloatingHeader';
import { formatClock, type FocusPresetKey } from './components/FocusTimerPanel';
import GallerySection from './components/GallerySection';
import HeroSection from './components/HeroSection';
import NotesSection from './components/NotesSection';
import OpeningCurtain from './components/OpeningCurtain';
import PaperGrainAndLight from './components/PaperGrainAndLight';
import ReferenceSection from './components/ReferenceSection';
import SecretLetterModal from './components/SecretLetterModal';
import StudySection from './components/StudySection';
import WorkbenchSection from './components/WorkbenchSection';

const DAD_NOTES_STORAGE_KEY = 'lingyuan_dad_notes_v1';
const TASKS_STORAGE_KEY = 'lingyuan_desk_tasks_v1';
const FOCUS_STATS_STORAGE_KEY = 'lingyuan_focus_stats_v1';
const DEFAULT_PAGE_TITLE = 'LING YUAN — 零源的书房';

const PRESET_SECONDS: Record<FocusPresetKey, number> = {
  '25': 25 * 60,
  '45': 45 * 60,
  '5': 5 * 60,
};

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
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { date: today, sessions: 0, totalMinutes: 0 };
}

export default function App() {
  const [revealed, setRevealed] = useState(false);

  // 严格双轴正交控制：
  // 1) timeOfDay（右上角）：仅首次打开按本地时间初始化，之后全由用户切换光影与昼夜反色
  // 2) mode（左上角）：控制日常陪伴 / 小小优等生，自动推导主画片与互动工具组
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => getInitialTimeOfDay());
  const [mode, setMode] = useState<StudyMode>('companion');
  const [ambientSound, setAmbientSoundState] = useState<AmbientSoundKey>('mute');
  const [pureMode, setPureMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [overDarkSection, setOverDarkSection] = useState(false);

  // 由双轴正交唯一推导当前主画片
  const activePlate: PlateKey =
    mode === 'scholar' ? 'study' : timeOfDay === 'night' ? 'lamp' : 'afternoon';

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

  // 01 STUDY 每日一题状态提升，便于优等生「抽一道题」直接联动刷新
  const [quizIdx, setQuizIdx] = useState(() => getTodayQuizIndex());
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);

  // 爸爸的纸条持久化（01 STUDY ↔ 05 NOTES）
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

  // 待办清单持久化（首屏专注计时目标 ↔ 03 WORKBENCH 双向同步）
  const [tasks, setTasks] = useState<DeskTask[]>(() => {
    try {
      const saved = localStorage.getItem(TASKS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as DeskTask[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_DESK_TASKS;
  });

  const [activeGoalTaskId, setActiveGoalTaskId] = useState<string | null>(() => {
    const focusTask = INITIAL_DESK_TASKS.find((t) => !t.done && t.priority === 'focus');
    return focusTask?.id ?? INITIAL_DESK_TASKS[0]?.id ?? null;
  });

  const activeGoalTask = useMemo(() => {
    if (activeGoalTaskId) {
      const exact = tasks.find((t) => t.id === activeGoalTaskId);
      if (exact) return exact;
    }
    return tasks.find((t) => !t.done && t.priority === 'focus') ?? tasks.find((t) => !t.done) ?? tasks[0] ?? null;
  }, [tasks, activeGoalTaskId]);

  // 专注计时器状态（25m / 45m / 5m 休息 + 自然日 localStorage 累计 + 细雨联动）
  const [focusPreset, setFocusPreset] = useState<FocusPresetKey>('25');
  const [secondsLeft, setSecondsLeft] = useState<number>(PRESET_SECONDS['25']);
  const [timerRunning, setTimerRunning] = useState(false);
  const [rainLinked, setRainLinked] = useState(false);
  const [focusStats, setFocusStats] = useState<FocusDailyStats>(() => readTodayFocusStats());

  const rainLinkedRef = useRef(rainLinked);
  rainLinkedRef.current = rainLinked;
  const focusPresetRef = useRef(focusPreset);
  focusPresetRef.current = focusPreset;

  const propCursorRef = useRef<Record<DeskItemKey, number>>({
    cocoa: 0,
    cake: 0,
    bunny: 0,
    ahoge: 0,
  });

  // 实时监测固定顶栏是否悬浮在深蓝美术馆（02 GALLERY）上方，白天自动反色防导航隐形
  useEffect(() => {
    const checkHeaderOverlap = () => {
      const gallery = document.getElementById('section-gallery');
      if (!gallery) {
        setOverDarkSection(false);
        return;
      }
      const rect = gallery.getBoundingClientRect();
      // 固定顶栏中心约位于视口顶部 24~44px 区间
      setOverDarkSection(rect.top <= 42 && rect.bottom >= 22);
    };

    checkHeaderOverlap();

    const galleryEl = document.getElementById('section-gallery');
    let observer: IntersectionObserver | null = null;
    if (galleryEl && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(() => checkHeaderOverlap(), {
        threshold: [0, 0.02, 0.1, 0.5, 0.9, 1],
      });
      observer.observe(galleryEl);
    }

    window.addEventListener('scroll', checkHeaderOverlap, { passive: true });
    window.addEventListener('resize', checkHeaderOverlap, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', checkHeaderOverlap);
      window.removeEventListener('resize', checkHeaderOverlap);
    };
  }, []);

  // 同步整站昼夜极性 data-theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', timeOfDay);
  }, [timeOfDay]);

  // 持久化纸条、待办与当日专注记录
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

  // 倒计时运行时同步浏览器标签页标题
  useEffect(() => {
    if (timerRunning) {
      const label = focusPreset === '5' ? '休息五分钟' : '小小优等生';
      document.title = `${formatClock(secondsLeft)} · ${label} | LING YUAN`;
    } else {
      document.title = DEFAULT_PAGE_TITLE;
    }
  }, [timerRunning, secondsLeft, focusPreset]);

  // 组件卸载清理 Web Audio 与默认标题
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

  // 倒计时每秒递减与归零处理
  useEffect(() => {
    if (!timerRunning) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setTimerRunning(false);
          playFocusChime();

          if (rainLinkedRef.current) {
            setAmbientSoundState('mute');
            setAmbientSound('mute');
          }

          const finishedPreset = focusPresetRef.current;
          if (finishedPreset !== '5') {
            const addedMinutes = Number(finishedPreset);
            const today = getTodayDateKey();
            setFocusStats((curr) => {
              const base =
                curr.date === today ? curr : { date: today, sessions: 0, totalMinutes: 0 };
              return {
                date: today,
                sessions: base.sessions + 1,
                totalMinutes: base.totalMinutes + addedMinutes,
              };
            });
            const doneLine: StudyDialogue = {
              line: '时间到。先把笔放下，去喝口水再继续。',
              mood: 'happy',
            };
            setDialogue(doneLine);
            setHeroWhisper(doneLine);
          } else {
            const breakDone: StudyDialogue = {
              line: '五分钟到了，喝完水就回来接着做吧。',
              mood: 'focused',
            };
            setDialogue(breakDone);
            setHeroWhisper(breakDone);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [timerRunning]);

  const handleRevealStart = useCallback(() => {
    setRevealed(true);
  }, []);

  const handleNavigate = useCallback((id: SectionId) => {
    const el = document.getElementById(`section-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // 左上角模式切换：仅切换模式与台词，绝不篡改用户已选的光影色温
  const handleChangeMode = useCallback(
    (nextMode: StudyMode) => {
      setMode(nextMode);
      if (nextMode === 'scholar') {
        setDialogue(INITIAL_DIALOGUES.scholar);
      } else {
        setDialogue(
          timeOfDay === 'night'
            ? INITIAL_DIALOGUES.companionNight
            : timeOfDay === 'dusk'
              ? INITIAL_DIALOGUES.companionDusk
              : INITIAL_DIALOGUES.companionDay
        );
      }
    },
    [timeOfDay]
  );

  // 右上角光影切换：仅切换全局光影与昼夜反色，并以点击坐标为圆心触发墨水扩散 View Transition
  const handleChangeTime = useCallback(
    (nextTime: TimeOfDay, origin?: InkTransitionOrigin) => {
      if (nextTime === timeOfDay) return;

      const applyChange = () => {
        document.documentElement.setAttribute('data-theme', nextTime);
        setTimeOfDay(nextTime);
        if (mode === 'companion') {
          setDialogue(
            nextTime === 'night'
              ? INITIAL_DIALOGUES.companionNight
              : nextTime === 'dusk'
                ? INITIAL_DIALOGUES.companionDusk
                : INITIAL_DIALOGUES.companionDay
          );
        }
      };

      runInkSpreadTransition(applyChange, origin);
    },
    [mode, timeOfDay]
  );

  // 专注计时控制
  const handleToggleTimerRun = useCallback(() => {
    setTimerRunning((wasRunning) => {
      const nextRunning = !wasRunning;
      if (nextRunning) {
        if (secondsLeft <= 0) {
          setSecondsLeft(PRESET_SECONDS[focusPreset]);
        }
        if (rainLinked) {
          handleChangeSound('rain');
        }
        const startLine: StudyDialogue =
          focusPreset === '5'
            ? { line: '五分钟到了我会叫你，别顺手刷太久。', mood: 'happy' }
            : focusPreset === '45'
              ? { line: '计时开始了，这四十五分钟先专心把这一项做完。', mood: 'focused' }
              : { line: '计时开始了，这二十五分钟先别切窗口。', mood: 'focused' };
        setDialogue(startLine);
        setHeroWhisper(startLine);
      } else {
        if (rainLinked) {
          handleChangeSound('mute');
        }
        setDialogue({
          line: '先停一下也行，记好刚才停在哪一行，回来才接得上。',
          mood: 'shy',
        });
      }
      return nextRunning;
    });
  }, [focusPreset, rainLinked, secondsLeft, handleChangeSound]);

  const handleResetTimer = useCallback(() => {
    setTimerRunning(false);
    setSecondsLeft(PRESET_SECONDS[focusPreset]);
    if (rainLinked) {
      handleChangeSound('mute');
    }
  }, [focusPreset, rainLinked, handleChangeSound]);

  const handleSelectPreset = useCallback(
    (nextPreset: FocusPresetKey) => {
      setTimerRunning(false);
      setFocusPreset(nextPreset);
      setSecondsLeft(PRESET_SECONDS[nextPreset]);
      if (rainLinked) {
        handleChangeSound('mute');
      }
    },
    [rainLinked, handleChangeSound]
  );

  const handleToggleRainLink = useCallback(() => {
    setRainLinked((prev) => {
      const next = !prev;
      if (next && timerRunning) {
        handleChangeSound('rain');
      } else if (!next && timerRunning) {
        handleChangeSound('mute');
      }
      return next;
    });
  }, [timerRunning, handleChangeSound]);

  // 首屏输入本轮专注目标 → 双向同步到 03 WORKBENCH 待办清单顶部
  const handleSetGoalFromTimer = useCallback((text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;

    setTasks((prev) => {
      const existing = prev.find((t) => t.text === cleaned);
      if (existing) {
        setActiveGoalTaskId(existing.id);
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
      };
      setActiveGoalTaskId(created.id);
      return [created, ...prev];
    });

    const reply: StudyDialogue = {
      line: `本轮目标记好了：「${cleaned}」。已同步到下方待办，点开始就走。`,
      mood: 'focused',
    };
    setDialogue(reply);
    setHeroWhisper(reply);
  }, []);

  const handleAddTaskFromWorkbench = useCallback((text: string) => {
    const created: DeskTask = {
      id: `task-${Date.now()}`,
      text,
      done: false,
      priority: 'normal',
    };
    setTasks((prev) => [created, ...prev]);
  }, []);

  const handleToggleTask = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }, []);

  const handleSetFocusGoalTask = useCallback((id: string) => {
    setActiveGoalTaskId(id);
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, priority: 'focus' } : t))
    );
  }, []);

  const handleRemoveTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setActiveGoalTaskId((curr) => (curr === id ? null : curr));
  }, []);

  // 日常陪伴 4 项互动触发
  const triggerPropResponse = useCallback((key: DeskItemKey, showInHero = false) => {
    const group = DESK_PROP_ACTIONS.find((item) => item.key === key);
    if (!group || group.responses.length === 0) return;
    const idx = propCursorRef.current[key] % group.responses.length;
    propCursorRef.current[key] = idx + 1;
    const reply = group.responses[idx];
    setDialogue(reply);
    if (showInHero) {
      setHeroWhisper(reply);
    }
  }, []);

  const handleHeroHotspot = useCallback(
    (key: EasterEggKey) => {
      if (key === 'hairpin') {
        setSecretOpen(true);
        return;
      }
      if (key === 'ahoge') {
        triggerPropResponse('ahoge', true);
      } else if (key === 'bunny') {
        triggerPropResponse('bunny', true);
      }
    },
    [triggerPropResponse]
  );

  // 01 STUDY 每日一题交互
  const handleSelectQuizOption = useCallback(
    (idx: number) => {
      if (selectedQuizOption !== null) return;
      setSelectedQuizOption(idx);
      const quiz = DAILY_QUIZZES[quizIdx] ?? DAILY_QUIZZES[0];
      const correct = idx === quiz.correctIndex;
      setDialogue({
        line: correct ? quiz.correctReply : quiz.wrongExplanation,
        mood: correct ? 'happy' : 'focused',
      });
    },
    [quizIdx, selectedQuizOption]
  );

  const handleNextQuiz = useCallback(() => {
    setSelectedQuizOption(null);
    setQuizIdx((prev) => (prev + 1) % DAILY_QUIZZES.length);
  }, []);

  // 01 STUDY 小小优等生专属 4 项互动触发器
  const handleScholarAction = useCallback(
    (key: ScholarActionKey) => {
      if (key === 'quiz') {
        const nextIndex = (quizIdx + 1) % DAILY_QUIZZES.length;
        const nextQuiz = DAILY_QUIZZES[nextIndex] ?? DAILY_QUIZZES[0];
        setQuizIdx(nextIndex);
        setSelectedQuizOption(null);
        setDialogue({
          line: `右边刚换了一道「${nextQuiz.category}」。先别急着蒙，把题干里的限制条件看清再选。`,
          mood: 'focused',
        });
        return;
      }

      if (key === 'breakdown') {
        const targetText = activeGoalTask?.text ?? '';
        setDialogue({
          line: buildGoalBreakdownLine(targetText),
          mood: 'focused',
        });
        return;
      }

      if (key === 'stats') {
        const today = getTodayDateKey();
        const stats =
          focusStats.date === today
            ? focusStats
            : { date: today, sessions: 0, totalMinutes: 0 };
        const doneCount = tasks.filter((t) => t.done).length;
        const summary =
          stats.sessions > 0
            ? `今天已经完成 ${stats.sessions} 轮专注（累计 ${stats.totalMinutes} 分钟），待办勾掉了 ${doneCount} / ${tasks.length} 项。节奏挺稳。`
            : `今天还没开第一轮计时，待办目前勾掉了 ${doneCount} / ${tasks.length} 项。先挑最轻的一件开个头吧。`;
        setDialogue({
          line: summary,
          mood: stats.sessions > 0 ? 'happy' : 'focused',
        });
        return;
      }

      if (key === 'break5') {
        setFocusPreset('5');
        setSecondsLeft(PRESET_SECONDS['5']);
        setTimerRunning(true);
        if (rainLinked) {
          handleChangeSound('rain');
        }
        const breakLine: StudyDialogue = {
          line: '五分钟到了我会叫你，别顺手刷太久。',
          mood: 'happy',
        };
        setDialogue(breakLine);
        setHeroWhisper(breakLine);
      }
    },
    [quizIdx, activeGoalTask, focusStats, tasks, rainLinked, handleChangeSound]
  );

  // 给书房留一张纸条 → 盖当日邮戳同步至 05 NOTES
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
        onChangeMode={handleChangeMode}
        onChangeTime={handleChangeTime}
        onChangeSound={handleChangeSound}
        onOpenMenu={() => setMenuOpen(true)}
        onScrollTop={() => handleNavigate('top')}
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

      <main className="relative z-20">
        <HeroSection
          revealed={revealed}
          activePlate={activePlate}
          timeOfDay={timeOfDay}
          mode={mode}
          pureMode={pureMode}
          heroWhisper={heroWhisper}
          focusTimer={{
            preset: focusPreset,
            secondsLeft,
            totalSeconds: PRESET_SECONDS[focusPreset],
            running: timerRunning,
            stats: focusStats,
            rainLinked,
            activeGoalTask,
            onToggleRun: handleToggleTimerRun,
            onReset: handleResetTimer,
            onSelectPreset: handleSelectPreset,
            onToggleRainLink: handleToggleRainLink,
            onSetGoal: handleSetGoalFromTimer,
            onToggleActiveGoalDone: () => {
              if (activeGoalTask) handleToggleTask(activeGoalTask.id);
            },
          }}
          onChangeMode={handleChangeMode}
          onTogglePureMode={() => setPureMode((v) => !v)}
          onTriggerHotspot={handleHeroHotspot}
          onDismissWhisper={() => setHeroWhisper(null)}
          onScrollToStudy={() => handleNavigate('study')}
        />

        <StudySection
          mode={mode}
          dialogue={dialogue}
          quizIdx={quizIdx}
          selectedOption={selectedQuizOption}
          lastNoteReceipt={lastNoteReceipt}
          onFeedItem={(key) => triggerPropResponse(key, false)}
          onScholarAction={handleScholarAction}
          onSelectQuizOption={handleSelectQuizOption}
          onNextQuiz={handleNextQuiz}
          onSubmitDadNote={handleSubmitDadNote}
          onOpenSecretLetter={() => setSecretOpen(true)}
        />

        <GallerySection />

        <WorkbenchSection
          tasks={tasks}
          activeGoalTaskId={activeGoalTask?.id ?? null}
          onAddTask={handleAddTaskFromWorkbench}
          onToggleTask={handleToggleTask}
          onSetFocusGoalTask={handleSetFocusGoalTask}
          onRemoveTask={handleRemoveTask}
        />

        <ReferenceSection />

        <NotesSection dadNotes={dadNotes} onScrollTop={() => handleNavigate('top')} />
      </main>

      <SecretLetterModal
        open={secretOpen}
        index={secretIndex}
        onChangeIndex={setSecretIndex}
        onClose={() => setSecretOpen(false)}
      />
    </div>
  );
}
