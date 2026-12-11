import { useEffect, useState } from 'react';
import HardcoverBookShell from './components/HardcoverBookShell';
import StudyAtmosphereCanvas from './components/StudyAtmosphereCanvas';
import {
  HOME_PLATES,
  SITE_META,
  type SpreadKey,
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
  const [activeSpread, setActiveSpread] = useState<SpreadKey>('home');
  const [mode, setMode] = useState<StudyMode>('companion');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => detectLocalTimeOfDay());
  const [isManualTime, setIsManualTime] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-time-of-day', timeOfDay);
  }, [timeOfDay]);

  return (
    <>
      <HardcoverBookShell
        activeSpread={activeSpread}
        mode={mode}
        timeOfDay={timeOfDay}
        isManualTime={isManualTime}
        onChangeSpread={setActiveSpread}
        onChangeMode={setMode}
        onSelectTime={(t) => {
          setIsManualTime(true);
          setTimeOfDay(t);
        }}
        onResetAutoTime={() => {
          setIsManualTime(false);
          setTimeOfDay(detectLocalTimeOfDay());
        }}
      >
        <div className="flex flex-1 items-center justify-center p-8">
          <img
            src={HOME_PLATES.afternoon.src}
            alt={SITE_META.name}
            className="max-h-full w-auto object-contain"
          />
        </div>
      </HardcoverBookShell>
      <StudyAtmosphereCanvas timeOfDay={timeOfDay} mode={mode} />
    </>
  );
}
