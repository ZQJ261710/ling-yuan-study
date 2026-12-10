import { useEffect, useState } from 'react';
import StudyHeader from './components/StudyHeader';
import SunlitStudyHero from './components/SunlitStudyHero';
import ModeBookmarkSwitcher from './components/ModeBookmarkSwitcher';
import HonorStudentDesk from './components/HonorStudentDesk';
import CommissionJournal from './components/CommissionJournal';
import PolaroidGallery from './components/PolaroidGallery';
import StudyDiary from './components/StudyDiary';
import StudyFooter from './components/StudyFooter';
import type { StudyMode, TimeOfDay } from './data/lingyuanData';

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

  useEffect(() => {
    document.documentElement.setAttribute('data-time-of-day', timeOfDay);
  }, [timeOfDay]);

  useEffect(() => {
    if (isManualTime) return;
    const interval = window.setInterval(() => {
      setTimeOfDay(detectLocalTimeOfDay());
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [isManualTime]);

  const handleSelectTime = (next: TimeOfDay) => {
    setIsManualTime(true);
    setTimeOfDay(next);
  };

  const handleResetAutoTime = () => {
    setIsManualTime(false);
    setTimeOfDay(detectLocalTimeOfDay());
  };

  return (
    <div className="min-h-screen paper-grain text-cardigan">
      <StudyHeader
        mode={mode}
        timeOfDay={timeOfDay}
        isManualTime={isManualTime}
        onSelectTime={handleSelectTime}
        onResetAutoTime={handleResetAutoTime}
      />
      <main>
        <SunlitStudyHero
          mode={mode}
          timeOfDay={timeOfDay}
          isManualTime={isManualTime}
          modeSwitcherSlot={<ModeBookmarkSwitcher mode={mode} onChange={setMode} />}
        />
        <HonorStudentDesk mode={mode} onSwitchMode={setMode} />
        <CommissionJournal />
        <PolaroidGallery />
        <StudyDiary />
      </main>
      <StudyFooter timeOfDay={timeOfDay} />
    </div>
  );
}
