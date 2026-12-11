import { useCallback, useEffect, useState } from 'react';
import StudyAtmosphereCanvas from './components/StudyAtmosphereCanvas';
import StudyTopBar from './components/StudyTopBar';
import StudyStage from './components/StudyStage';
import VerticalBookmarks from './components/VerticalBookmarks';
import DialogueBar from './components/DialogueBar';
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

  const [ahogeIdx, setAhogeIdx] = useState(0);
  const [bunnyIdx, setBunnyIdx] = useState(0);
  const [bubbleIdx, setBubbleIdx] = useState(0);
  const [scholarIdx, setScholarIdx] = useState(0);

  const [dialogue, setDialogue] = useState<StudyDialogue>(WELCOME_DIALOGUES.shy);

  // Apply warm paper color theme variables per time-of-day
  useEffect(() => {
    document.documentElement.setAttribute('data-time-of-day', timeOfDay);
  }, [timeOfDay]);

  // Auto-refresh time-of-day unless user manually previewed
  useEffect(() => {
    if (isManualTime) return;
    const timer = window.setInterval(() => {
      setTimeOfDay(detectLocalTimeOfDay());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [isManualTime]);

  // “外静内皮”自然切换：安静停留 6 秒后自然放松，无需任何状态提示语
  useEffect(() => {
    if (hasWarmedUp || mode === 'scholar') return;
    const timer = window.setTimeout(() => {
      setHasWarmedUp(true);
      setAhogeMood('happy');
      setDialogue(WELCOME_DIALOGUES.relaxed);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [hasWarmedUp, mode]);

  // Esc closes any active drawer quietly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveDrawer(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Switching between 日常陪伴 & 小小优等生 keeps the study serene (never auto-pops drawer!)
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

    // Hairpin secret folded note
    setAhogeMood('shy');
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
    <div className="paper-surface relative h-[100dvh] w-screen overflow-hidden p-2.5 sm:p-5">
      {/* Tactile cotton-paper & window-light dust-mote atmospheric canvas */}
      <StudyAtmosphereCanvas timeOfDay={timeOfDay} mode={mode} />

      {/* Outer Kyoto Editorial 1px Framed Single-Screen Study Sheet */}
      <div className="hairline-frame relative z-10 flex h-full w-full flex-col overflow-hidden bg-paper-base/55">
        <CornerHairlines />

        {/* Single-Row Ultra-Minimal Top Bar */}
        <StudyTopBar
          mode={mode}
          timeOfDay={timeOfDay}
          isManualTime={isManualTime}
          onChangeMode={handleChangeMode}
          onSelectTime={handleSelectTime}
          onResetAutoTime={handleResetAutoTime}
        />

        {/* Quiet Breathing Center Study Stage + Pure-Text Right-Edge Bookmarks */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <StudyStage
            mode={mode}
            timeOfDay={timeOfDay}
            activeEgg={activeEgg}
            onTriggerEgg={handleTriggerEgg}
          />

          <VerticalBookmarks
            mode={mode}
            activeDrawer={activeDrawer}
            onToggleDrawer={handleToggleDrawer}
          />
        </div>

        {/* Restrained Picture-Book Bottom Dialogue Bar */}
        <DialogueBar
          mode={mode}
          ahogeMood={ahogeMood}
          hasWarmedUp={hasWarmedUp}
          dialogue={dialogue}
          onNextLine={handleNextLine}
        />
      </div>
    </div>
  );
}
