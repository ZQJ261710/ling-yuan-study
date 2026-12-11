import { useCallback, useEffect, useState } from 'react';
import StudyAtmosphereCanvas from './components/StudyAtmosphereCanvas';
import StudyTopBar from './components/StudyTopBar';
import BookSpreadStage from './components/BookSpreadStage';
import VerticalBookmarks from './components/VerticalBookmarks';
import DeskDrawer from './components/DeskDrawer';
import JournalDrawer from './components/JournalDrawer';
import DiaryDrawer from './components/DiaryDrawer';
import SecretLetterModal from './components/SecretLetterModal';
import { CornerHairlines } from './components/HairlineDecor';
import {
  AHOGE_REACTIONS,
  BUNNY_REACTIONS,
  COMPANION_BUBBLES,
  SCHOLAR_REMINDERS,
  WELCOME_DIALOGUES,
  type AhogeMood,
  type DrawerKey,
  type EasterEggKey,
  type StudyDialogue,
  type StudyMode,
  type TimeOfDay,
} from './data/lingyuanData';

function detectLocalTimeOfDay(): TimeOfDay {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

export default function App() {
  const [mode, setMode] = useState<StudyMode>('companion');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => detectLocalTimeOfDay());
  const [isManualTime, setIsManualTime] = useState(false);

  const [hasWarmedUp, setHasWarmedUp] = useState(false);
  const [ahogeMood, setAhogeMood] = useState<AhogeMood>('shy');
  const [activeEgg, setActiveEgg] = useState<EasterEggKey | null>(null);
  const [activeDrawer, setActiveDrawer] = useState<DrawerKey>(null);

  const [secretOpen, setSecretOpen] = useState(false);
  const [secretIdx, setSecretIdx] = useState(0);

  const [ahogeIdx, setAhogeIdx] = useState(0);
  const [bunnyIdx, setBunnyIdx] = useState(0);
  const [bubbleIdx, setBubbleIdx] = useState(0);
  const [scholarIdx, setScholarIdx] = useState(0);

  const [dialogue, setDialogue] = useState<StudyDialogue>(WELCOME_DIALOGUES.shy);

  useEffect(() => {
    document.documentElement.setAttribute('data-time-of-day', timeOfDay);
  }, [timeOfDay]);

  useEffect(() => {
    if (isManualTime) return;
    const timer = window.setInterval(() => {
      setTimeOfDay(detectLocalTimeOfDay());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [isManualTime]);

  // “外静内皮”自然演进：初入慢热，停留片刻后自然放松
  useEffect(() => {
    if (hasWarmedUp || mode === 'scholar') return;
    const timer = window.setTimeout(() => {
      setHasWarmedUp(true);
      setAhogeMood('happy');
      setDialogue(WELCOME_DIALOGUES.relaxed);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [hasWarmedUp, mode]);

  // Esc 关闭当前打开的信笺或抽屉，立刻回到安静书房
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (secretOpen) {
          setSecretOpen(false);
        } else if (activeDrawer) {
          setActiveDrawer(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [secretOpen, activeDrawer]);

  // 切换「小小优等生」保持首页安静，仅轻亮右侧「书桌工作台」书签，绝不自动弹出抽屉挡住立绘
  const handleChangeMode = useCallback(
    (next: StudyMode) => {
      if (next === mode) return;
      setMode(next);
      setActiveEgg(null);
      if (next === 'scholar') {
        setHasWarmedUp(true);
        setAhogeMood('focused');
        setDialogue(WELCOME_DIALOGUES.scholar);
      } else {
        setAhogeMood(hasWarmedUp ? 'happy' : 'shy');
        setDialogue(hasWarmedUp ? WELCOME_DIALOGUES.relaxed : WELCOME_DIALOGUES.shy);
      }
    },
    [mode, hasWarmedUp],
  );

  const handleSelectTime = (next: TimeOfDay) => {
    setIsManualTime(true);
    setTimeOfDay(next);
  };

  const handleResetAutoTime = () => {
    setIsManualTime(false);
    setTimeOfDay(detectLocalTimeOfDay());
  };

  const handleToggleDrawer = (key: Exclude<DrawerKey, null>) => {
    setSecretOpen(false);
    setActiveDrawer((curr) => (curr === key ? null : key));
  };

  const handleTriggerEgg = (key: EasterEggKey) => {
    setHasWarmedUp(true);
    setActiveEgg(key);

    if (key === 'ahoge') {
      const pick = AHOGE_REACTIONS[ahogeIdx];
      setAhogeIdx((prev) => (prev + 1) % AHOGE_REACTIONS.length);
      setAhogeMood(pick.mood);
      setDialogue({ action: pick.action, line: pick.line });
      return;
    }

    if (key === 'bunny') {
      const pick = BUNNY_REACTIONS[bunnyIdx];
      setBunnyIdx((prev) => (prev + 1) % BUNNY_REACTIONS.length);
      setAhogeMood('happy');
      setDialogue(pick);
      return;
    }

    setAhogeMood('shy');
    setActiveDrawer(null);
    setSecretOpen(true);
    setDialogue({
      action: '（脸颊微红，轻轻扶住左耳上的深蓝天鹅绒丝带发夹）',
      line: '诶，爸爸居然找到我偷偷折在发夹下面的纸条啦……只许在这里悄悄看，不许念出声哦。',
    });
  };

  const handleNextLine = () => {
    setActiveEgg(null);
    if (mode === 'scholar') {
      const pick = SCHOLAR_REMINDERS[scholarIdx];
      setScholarIdx((prev) => (prev + 1) % SCHOLAR_REMINDERS.length);
      setAhogeMood('focused');
      setDialogue(pick);
      return;
    }

    if (!hasWarmedUp) {
      setHasWarmedUp(true);
      setAhogeMood('happy');
      setDialogue(WELCOME_DIALOGUES.relaxed);
      return;
    }

    const pick = COMPANION_BUBBLES[bubbleIdx];
    setBubbleIdx((prev) => (prev + 1) % COMPANION_BUBBLES.length);
    setAhogeMood('happy');
    setDialogue(pick);
  };

  return (
    <div className="paper-surface relative flex h-dvh w-screen flex-col overflow-hidden p-2.5 sm:p-4 lg:p-5">
      {/* Ambient Sunlit / Dusk / Lamp Canvas Layer */}
      <StudyAtmosphereCanvas timeOfDay={timeOfDay} mode={mode} />

      {/* Subtle SVG Cotton-Paper Fiber Grain Overlay */}
      <div
        aria-hidden="true"
        className="paper-grain-layer pointer-events-none fixed inset-0 z-[1]"
      />

      {/* Open Hardcover Picture-Book Spread Container (transparent so Canvas light shines cleanly) */}
      <div className="hairline-frame relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden bg-transparent">
        <CornerHairlines />

        <StudyTopBar
          mode={mode}
          timeOfDay={timeOfDay}
          isManualTime={isManualTime}
          onChangeMode={handleChangeMode}
          onSelectTime={handleSelectTime}
          onResetAutoTime={handleResetAutoTime}
        />

        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          <BookSpreadStage
            mode={mode}
            timeOfDay={timeOfDay}
            ahogeMood={ahogeMood}
            hasWarmedUp={hasWarmedUp}
            activeEgg={activeEgg}
            dialogue={dialogue}
            onTriggerEgg={handleTriggerEgg}
            onNextLine={handleNextLine}
          />

          <VerticalBookmarks
            mode={mode}
            activeDrawer={activeDrawer}
            onToggleDrawer={handleToggleDrawer}
          />
        </div>
      </div>

      {/* Minimalist Paper Drawers & Folded Letter Modal */}
      <DeskDrawer open={activeDrawer === 'desk'} onClose={() => setActiveDrawer(null)} />
      <JournalDrawer open={activeDrawer === 'journal'} onClose={() => setActiveDrawer(null)} />
      <DiaryDrawer open={activeDrawer === 'diary'} onClose={() => setActiveDrawer(null)} />
      <SecretLetterModal
        open={secretOpen}
        index={secretIdx}
        onChangeIndex={setSecretIdx}
        onClose={() => setSecretOpen(false)}
      />
    </div>
  );
}
