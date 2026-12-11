import { useCallback, useEffect, useState } from 'react';
import HardcoverBookShell from './components/HardcoverBookShell';
import StudyAtmosphereCanvas from './components/StudyAtmosphereCanvas';
import StudyHomeSpread from './components/StudyHomeSpread';
import GallerySpread from './components/GallerySpread';
import WorkDeskSpread from './components/WorkDeskSpread';
import CommissionSpread from './components/CommissionSpread';
import DiarySpread from './components/DiarySpread';
import SecretLetterModal from './components/SecretLetterModal';
import {
  DESK_PROP_ACTIONS,
  INITIAL_DIALOGUES,
  craftDadNoteReply,
  type AmbientSoundKey,
  type DadNote,
  type DeskItemKey,
  type EasterEggKey,
  type PlateKey,
  type SpreadKey,
  type StudyDialogue,
  type StudyMode,
  type TimeOfDay,
} from './data/lingyuanData';
import { disposeStudyAudio, setAmbientSound } from './utils/studyAudio';

const DAD_NOTES_STORAGE_KEY = 'lingyuan_dad_notes_v1';

function detectLocalTimeOfDay(): TimeOfDay {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

function loadDadNotes(): DadNote[] {
  try {
    const raw = window.localStorage.getItem(DAD_NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DadNote[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeSpread, setActiveSpread] = useState<SpreadKey>('home');
  const [mode, setMode] = useState<StudyMode>('companion');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => detectLocalTimeOfDay());
  const [isManualTime, setIsManualTime] = useState(false);

  const [activePlate, setActivePlate] = useState<PlateKey>(() =>
    detectLocalTimeOfDay() === 'night' ? 'lamp' : 'afternoon',
  );
  const [ambientSound, setAmbientSoundState] = useState<AmbientSoundKey>('mute');

  const [hasWarmedUp, setHasWarmedUp] = useState(false);
  const [activeEgg, setActiveEgg] = useState<EasterEggKey | null>(null);
  const [dialogue, setDialogue] = useState<StudyDialogue>(INITIAL_DIALOGUES.shy);

  const [propCounters, setPropCounters] = useState<Record<DeskItemKey, number>>({
    cocoa: 0,
    cake: 0,
    bunny: 0,
    ahoge: 0,
  });

  const [dadNotes, setDadNotes] = useState<DadNote[]>(loadDadNotes);
  const [secretOpen, setSecretOpen] = useState(false);
  const [secretIdx, setSecretIdx] = useState(0);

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

  useEffect(() => {
    return () => disposeStudyAudio();
  }, []);

  // Persist Dad's delivered notes cleanly in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(DAD_NOTES_STORAGE_KEY, JSON.stringify(dadNotes.slice(0, 30)));
    } catch {
      // ignore storage quota
    }
  }, [dadNotes]);

  // “外静内皮”自然演进：安静停留 6 秒后自然放松，无需任何说明提示
  useEffect(() => {
    if (hasWarmedUp || mode === 'scholar') return;
    const timer = window.setTimeout(() => {
      setHasWarmedUp(true);
      setDialogue(timeOfDay === 'night' ? INITIAL_DIALOGUES.lamp : INITIAL_DIALOGUES.relaxed);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [hasWarmedUp, mode, timeOfDay]);

  // Esc closes folded secret letter cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && secretOpen) setSecretOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [secretOpen]);

  // 切「小小优等生」保持首页安静不跳页，仅联动 02 专注画片与轻亮「书桌工作台」书签
  const handleChangeMode = useCallback(
    (next: StudyMode) => {
      if (next === mode) return;
      setMode(next);
      setActiveEgg(null);
      if (next === 'scholar') {
        setHasWarmedUp(true);
        setActivePlate('study');
        setDialogue(INITIAL_DIALOGUES.scholar);
      } else {
        setActivePlate(timeOfDay === 'night' ? 'lamp' : 'afternoon');
        setDialogue(
          timeOfDay === 'night'
            ? INITIAL_DIALOGUES.lamp
            : hasWarmedUp
              ? INITIAL_DIALOGUES.relaxed
              : INITIAL_DIALOGUES.shy,
        );
      }
    },
    [mode, timeOfDay, hasWarmedUp],
  );

  // 切「台灯」自动联动 03 台灯画片；切回午后/余晖则按模式恢复 01 暖阳 / 02 专注
  const handleSelectTime = (next: TimeOfDay) => {
    setIsManualTime(true);
    setTimeOfDay(next);
    if (next === 'night') {
      setActivePlate('lamp');
      if (mode === 'companion') {
        setHasWarmedUp(true);
        setDialogue(INITIAL_DIALOGUES.lamp);
      }
    } else if (activePlate === 'lamp') {
      setActivePlate(mode === 'scholar' ? 'study' : 'afternoon');
    }
  };

  const handleResetAutoTime = () => {
    const detected = detectLocalTimeOfDay();
    setIsManualTime(false);
    setTimeOfDay(detected);
    if (detected === 'night') {
      setActivePlate('lamp');
    } else {
      setActivePlate(mode === 'scholar' ? 'study' : 'afternoon');
    }
  };

  const handleSelectSound = (sound: AmbientSoundKey) => {
    setAmbientSoundState(sound);
    setAmbientSound(sound);
  };

  const handleDeskProp = (key: DeskItemKey) => {
    setHasWarmedUp(true);
    setActiveEgg(key === 'ahoge' ? 'ahoge' : key === 'bunny' ? 'bunny' : null);
    const prop = DESK_PROP_ACTIONS.find((p) => p.key === key);
    if (!prop) return;
    const idx = propCounters[key] % prop.responses.length;
    setPropCounters((prev) => ({ ...prev, [key]: prev[key] + 1 }));
    setDialogue(prop.responses[idx]);
  };

  const handleTriggerEgg = (key: EasterEggKey) => {
    setHasWarmedUp(true);
    setActiveEgg(key);
    if (key === 'ahoge') {
      handleDeskProp('ahoge');
      return;
    }
    if (key === 'bunny') {
      handleDeskProp('bunny');
      return;
    }
    setSecretOpen(true);
    setDialogue({
      action: '（脸颊微红，轻轻扶住左耳上的深蓝天鹅绒丝带发夹）',
      line: '诶，爸爸居然找到我偷偷折在发夹下面的纸条啦……只许在这里悄悄看，不许念出声。',
      mood: 'shy',
    });
  };

  const handleSubmitDadNote = (content: string) => {
    setHasWarmedUp(true);
    const reply = craftDadNoteReply(content);
    setDialogue(reply);
    const now = new Date();
    const dateStamp = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    const note: DadNote = {
      id: `dad-${Date.now()}`,
      dateStamp,
      content,
      lingyuanReply: reply.line,
    };
    setDadNotes((prev) => [note, ...prev]);
  };

  const handleDeleteDadNote = (id: string) => {
    setDadNotes((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <>
      <HardcoverBookShell
        activeSpread={activeSpread}
        mode={mode}
        timeOfDay={timeOfDay}
        isManualTime={isManualTime}
        onChangeSpread={setActiveSpread}
        onChangeMode={handleChangeMode}
        onSelectTime={handleSelectTime}
        onResetAutoTime={handleResetAutoTime}
      >
        {activeSpread === 'home' && (
          <StudyHomeSpread
            activePlate={activePlate}
            ambientSound={ambientSound}
            dialogue={dialogue}
            activeEgg={activeEgg}
            latestDadNote={dadNotes[0] ?? null}
            onSelectPlate={setActivePlate}
            onSelectSound={handleSelectSound}
            onTriggerEgg={handleTriggerEgg}
            onDeskProp={handleDeskProp}
            onQuizReact={(nextDialogue) => {
              setHasWarmedUp(true);
              setDialogue(nextDialogue);
            }}
            onSubmitDadNote={handleSubmitDadNote}
          />
        )}
        {activeSpread === 'gallery' && <GallerySpread />}
        {activeSpread === 'desk' && <WorkDeskSpread />}
        {activeSpread === 'commission' && <CommissionSpread />}
        {activeSpread === 'diary' && (
          <DiarySpread dadNotes={dadNotes} onDeleteDadNote={handleDeleteDadNote} />
        )}
      </HardcoverBookShell>

      {/* Realistic Optical Environmental Light Overlay across Desk & Book */}
      <StudyAtmosphereCanvas timeOfDay={timeOfDay} mode={mode} />

      {/* Pearl Hairpin Folded Secret Letter Modal */}
      <SecretLetterModal
        open={secretOpen}
        index={secretIdx}
        onChangeIndex={setSecretIdx}
        onClose={() => setSecretOpen(false)}
      />
    </>
  );
}
