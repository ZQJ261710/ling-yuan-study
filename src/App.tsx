import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DESK_PROP_ACTIONS,
  INITIAL_DIALOGUES,
  craftDadNoteReply,
  type AmbientSoundKey,
  type DadNote,
  type DeskItemKey,
  type EasterEggKey,
  type PlateKey,
  type SectionId,
  type StudyDialogue,
  type StudyMode,
  type TimeOfDay,
} from './data/lingyuanData';
import { disposeStudyAudio, setAmbientSound } from './utils/studyAudio';
import CustomInkCursor from './components/CustomInkCursor';
import CuratorialMenuOverlay from './components/CuratorialMenuOverlay';
import FloatingHeader from './components/FloatingHeader';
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

export default function App() {
  const [revealed, setRevealed] = useState(false);
  const [mode, setMode] = useState<StudyMode>('companion');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [activePlate, setActivePlate] = useState<PlateKey>('afternoon');
  const [ambientSound, setAmbientSoundState] = useState<AmbientSoundKey>('mute');
  const [pureMode, setPureMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [dialogue, setDialogue] = useState<StudyDialogue>(INITIAL_DIALOGUES.shy);
  const [heroWhisper, setHeroWhisper] = useState<StudyDialogue | null>(null);

  const [secretOpen, setSecretOpen] = useState(false);
  const [secretIndex, setSecretIndex] = useState(0);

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

  // 记录每项互动轮播索引，避免连续点击重复台词
  const propCursorRef = useRef<Record<DeskItemKey, number>>({
    cocoa: 0,
    cake: 0,
    bunny: 0,
    ahoge: 0,
  });

  // 同步整站昼夜极性 data-theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', timeOfDay);
  }, [timeOfDay]);

  // 持久化爸爸的纸条
  useEffect(() => {
    try {
      localStorage.setItem(DAD_NOTES_STORAGE_KEY, JSON.stringify(dadNotes));
    } catch {
      // ignore storage errors
    }
  }, [dadNotes]);

  // 组件卸载释放 Web Audio
  useEffect(() => {
    return () => {
      disposeStudyAudio();
    };
  }, []);

  const handleRevealStart = useCallback(() => {
    setRevealed(true);
  }, []);

  const handleNavigate = useCallback((id: SectionId) => {
    const el = document.getElementById(`section-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleChangeMode = useCallback(
    (nextMode: StudyMode) => {
      setMode(nextMode);
      if (nextMode === 'scholar') {
        setActivePlate('study');
        if (timeOfDay === 'night') setTimeOfDay('day');
        setDialogue(INITIAL_DIALOGUES.scholar);
      } else {
        setActivePlate(timeOfDay === 'night' ? 'lamp' : 'afternoon');
        setDialogue(timeOfDay === 'night' ? INITIAL_DIALOGUES.lamp : INITIAL_DIALOGUES.relaxed);
      }
    },
    [timeOfDay]
  );

  const handleChangeTime = useCallback(
    (nextTime: TimeOfDay) => {
      setTimeOfDay(nextTime);
      if (nextTime === 'night') {
        setActivePlate('lamp');
        setDialogue(INITIAL_DIALOGUES.lamp);
      } else if (activePlate === 'lamp') {
        setActivePlate(mode === 'scholar' ? 'study' : 'afternoon');
        setDialogue(mode === 'scholar' ? INITIAL_DIALOGUES.scholar : INITIAL_DIALOGUES.relaxed);
      }
    },
    [activePlate, mode]
  );

  const handleSelectPlate = useCallback((nextPlate: PlateKey) => {
    setActivePlate(nextPlate);
    if (nextPlate === 'lamp') {
      setTimeOfDay('night');
      setDialogue(INITIAL_DIALOGUES.lamp);
    } else {
      setTimeOfDay((prev) => (prev === 'night' ? 'day' : prev));
      if (nextPlate === 'study') {
        setMode('scholar');
        setDialogue(INITIAL_DIALOGUES.scholar);
      } else {
        setMode('companion');
        setDialogue(INITIAL_DIALOGUES.relaxed);
      }
    }
  }, []);

  const handleChangeSound = useCallback((nextSound: AmbientSoundKey) => {
    setAmbientSoundState(nextSound);
    setAmbientSound(nextSound);
  }, []);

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

  const handleQuizOutcome = useCallback((correct: boolean, reply: string) => {
    setDialogue({
      action: correct
        ? '（头顶纤细的银白呆毛开心地向上翘起，眼睛弯成月牙）'
        : '（自然坐直身子，拿笔尖在横线本上轻轻圈出关键一步）',
      line: reply,
      mood: correct ? 'happy' : 'focused',
    });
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

  return (
    <div className="relative min-h-[100dvh] w-full bg-canvas text-ink">
      {/* 开屏仪式（约 1 秒轻盈上揭） */}
      <OpeningCurtain onRevealStart={handleRevealStart} />

      {/* 桌面精细指针极简墨点光标 */}
      <CustomInkCursor timeOfDay={timeOfDay} menuOpen={menuOpen} />

      {/* 全局美术纸纤维噪点与昼夜光影层 */}
      <PaperGrainAndLight timeOfDay={timeOfDay} />

      {/* 固定极简无底框悬浮顶栏 */}
      <FloatingHeader
        mode={mode}
        timeOfDay={timeOfDay}
        ambientSound={ambientSound}
        onChangeMode={handleChangeMode}
        onChangeTime={handleChangeTime}
        onChangeSound={handleChangeSound}
        onOpenMenu={() => setMenuOpen(true)}
        onScrollTop={() => handleNavigate('top')}
      />

      {/* 全屏反色 MENU 索引遮罩 */}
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

      {/* 纵向策展六大章节 */}
      <main className="relative z-20">
        <HeroSection
          revealed={revealed}
          activePlate={activePlate}
          timeOfDay={timeOfDay}
          mode={mode}
          pureMode={pureMode}
          heroWhisper={heroWhisper}
          onSelectPlate={handleSelectPlate}
          onTogglePureMode={() => setPureMode((v) => !v)}
          onTriggerHotspot={handleHeroHotspot}
          onDismissWhisper={() => setHeroWhisper(null)}
          onScrollToStudy={() => handleNavigate('study')}
        />

        <StudySection
          dialogue={dialogue}
          lastNoteReceipt={lastNoteReceipt}
          onFeedItem={(key) => triggerPropResponse(key, false)}
          onQuizOutcome={handleQuizOutcome}
          onSubmitDadNote={handleSubmitDadNote}
          onOpenSecretLetter={() => setSecretOpen(true)}
        />

        <GallerySection />

        <WorkbenchSection />

        <ReferenceSection />

        <NotesSection dadNotes={dadNotes} onScrollTop={() => handleNavigate('top')} />
      </main>

      {/* 深蓝珍珠发夹秘密信笺弹窗 */}
      <SecretLetterModal
        open={secretOpen}
        index={secretIndex}
        onChangeIndex={setSecretIndex}
        onClose={() => setSecretOpen(false)}
      />
    </div>
  );
}
