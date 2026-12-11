import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  HERO_HOTSPOTS,
  SITE_META,
  STUDY_WHISPERS,
  TIME_AMBIENT_PHRASES,
  TIME_LONG_LABELS,
  WHITELIST_ASSETS,
  type AhogeMood,
  type EasterEggKey,
  type StudyDialogue,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';
import { AhogeMoodMark, DiamondAnchorMark } from './HairlineDecor';

interface BookSpreadStageProps {
  mode: StudyMode;
  timeOfDay: TimeOfDay;
  ahogeMood: AhogeMood;
  hasWarmedUp: boolean;
  activeEgg: EasterEggKey | null;
  dialogue: StudyDialogue;
  onTriggerEgg: (key: EasterEggKey) => void;
  onNextLine: () => void;
}

const EGG_KEYS: EasterEggKey[] = ['ahoge', 'hairpin', 'bunny'];

function formatChineseDate(): string {
  const now = new Date();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${month} 月 ${day} 日 · ${weekdays[now.getDay()]}`;
}

export default function BookSpreadStage({
  mode,
  timeOfDay,
  ahogeMood,
  hasWarmedUp,
  activeEgg,
  dialogue,
  onTriggerEgg,
  onNextLine,
}: BookSpreadStageProps) {
  const [pureView, setPureView] = useState(false);
  const [whisperIdx, setWhisperIdx] = useState(0);

  const dateStamp = useMemo(() => formatChineseDate(), []);
  const ambientPhrase = TIME_AMBIENT_PHRASES[timeOfDay][mode];
  const actionButtonLabel =
    mode === 'scholar' ? '换一条笔记' : hasWarmedUp ? '再听一句' : '合上门 · 摸摸头';

  return (
    <main className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
      {/* Subtle Open-Hardcover Center Spine Crease (Desktop 52% / 48% split) */}
      <div
        aria-hidden="true"
        className="spread-spine pointer-events-none absolute inset-y-0 left-[52%] z-10 hidden w-12 -translate-x-1/2 md:block"
      />

      {/* LEFT PAGE (~52% desktop): Enlarged Museum Card-Stock Mounted Portrait */}
      <section
        aria-label="零源书房主画幅"
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-3 md:h-full md:w-[52%] md:flex-none md:px-7 md:py-5 lg:px-10 lg:py-7"
      >
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="study-stage artbook-mat flex h-full max-h-full max-w-full flex-col p-2 sm:p-3 lg:p-3.5"
          style={{
            aspectRatio: '1128 / 1188',
            maxHeight: 'min(100%, 700px)',
          }}
        >
          {/* Inner 1px Artwork Plate */}
          <div className="relative min-h-0 flex-1 overflow-hidden border border-ink/15 bg-paper-warm">
            <img
              src={WHITELIST_ASSETS.heroPortrait}
              alt={`${SITE_META.name}在暖阳书房怀抱米白色垂耳兔`}
              className={`h-full w-full select-none object-contain transition-[filter] duration-700 ${
                timeOfDay === 'dusk'
                  ? 'sepia-[0.06] saturate-[1.04]'
                  : timeOfDay === 'night'
                    ? 'brightness-[0.95] sepia-[0.08]'
                    : ''
              }`}
            />

            {/* Gentle scholarly focal shading at outer picture edge */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
                mode === 'scholar' ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                background:
                  'radial-gradient(ellipse 78% 78% at 48% 45%, transparent 56%, rgba(40, 53, 75, 0.12) 100%)',
              }}
            />

            {/* 3 Quiet Hover-Revealed Diamond Anchors */}
            {!pureView &&
              EGG_KEYS.map((key) => {
                const pt = HERO_HOTSPOTS[key];
                const isActive = activeEgg === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onTriggerEgg(key)}
                    style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                    aria-label={`轻触${pt.label}`}
                    className="stage-anchor group/pin absolute z-20 -translate-x-1/2 -translate-y-1/2 p-1.5 focus:opacity-100 focus:outline-none"
                  >
                    <span className="block transition-transform duration-200 group-hover/pin:scale-110">
                      <DiamondAnchorMark active={isActive} />
                    </span>
                    <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap border border-ink/25 bg-paper-light/95 px-2 py-0.5 font-serif text-[11px] tracking-[0.12em] text-ink opacity-0 transition-opacity duration-200 group-hover/pin:opacity-100">
                      {pt.label}
                    </span>
                  </button>
                );
              })}
          </div>

          {/* Integrated Matte Paper Passe-Partout Lower Margin (never overflows bottom) */}
          <div className="flex h-6 shrink-0 items-end justify-between px-0.5 pt-1.5">
            <span className="font-serif text-[10px] tracking-[0.2em] text-ink-faint">
              PLATE 01 · LING YUAN
            </span>
            <button
              type="button"
              onClick={() => setPureView((v) => !v)}
              title={pureView ? '恢复画面互动锚点' : '隐藏画面锚点，纯净观赏立绘'}
              className={`font-serif text-[11px] leading-none tracking-[0.14em] transition-colors focus:outline-none ${
                pureView ? 'text-nebula-deep' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {pureView ? '恢复锚点' : '纯净'}
            </button>
          </div>
        </motion.div>
      </section>

      {/* RIGHT PAGE (~48% desktop): Editorial Picture-Book Text, Dialogue & Study Whisper */}
      <section
        aria-label="书房手账与对话页"
        className="relative flex shrink-0 flex-col justify-between border-t border-ink/15 px-4 py-3 md:h-full md:min-h-0 md:w-[48%] md:border-t-0 md:px-8 md:py-6 md:pr-16 lg:px-11 lg:py-8 lg:pr-20"
      >
        {/* 1. Magazine-Style Masthead (Desktop / Tablet right folio top) */}
        <div className="hidden shrink-0 space-y-3 md:block">
          <div className="flex items-center justify-between gap-2 text-[11px] tracking-[0.16em] text-ink-muted">
            <span>{dateStamp}</span>
            <span className="font-serif text-ink-soft">{TIME_LONG_LABELS[timeOfDay]}</span>
          </div>

          <div className="flex items-baseline gap-3.5">
            <h1 className="font-serif text-3xl font-semibold leading-none tracking-[0.28em] text-ink lg:text-[2.4rem]">
              {SITE_META.name}
            </h1>
            <span className="font-serif text-xs tracking-[0.16em] text-ink-muted lg:text-[13px]">
              {SITE_META.englishName} · 暖阳书房
            </span>
          </div>

          <div className="border-t border-ink/25 pt-2.5">
            <p className="text-xs leading-relaxed tracking-[0.04em] text-ink-soft lg:text-[13px]">
              {ambientPhrase}
            </p>
          </div>
        </div>

        {/* 2. Ling Yuan's Dialogue & Expression Zone (ample breathing room, never clipped) */}
        <div className="flex min-h-0 flex-col justify-center md:my-auto md:py-4">
          <div className="border-l border-ink/25 pl-3.5 sm:pl-5">
            <div className="flex items-center gap-3">
              <img
                src={WHITELIST_ASSETS.avatar}
                alt={SITE_META.name}
                className="h-10 w-10 shrink-0 border border-ink/25 bg-paper-warm object-cover md:h-12 md:w-12"
              />
              <div className="flex items-center gap-1.5">
                <span className="font-serif text-sm font-semibold tracking-[0.22em] text-ink md:text-base">
                  {SITE_META.name}
                </span>
                <AhogeMoodMark mood={ahogeMood} />
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${dialogue.action}-${dialogue.line}`}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className="mt-2.5 space-y-1.5 md:mt-4 md:space-y-2.5"
              >
                <p className="text-[11px] italic leading-relaxed text-ink-muted md:text-xs">
                  {dialogue.action}
                </p>
                <p className="font-serif text-[13px] leading-6 text-ink md:text-[15px] md:leading-8 lg:text-[17px] lg:leading-9">
                  “{dialogue.line}”
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-2.5 flex justify-end md:mt-5">
              <button
                type="button"
                onClick={onNextLine}
                className="border-b border-ink/30 pb-0.5 font-serif text-xs tracking-[0.14em] text-ink-soft transition-colors hover:border-nebula-deep hover:text-nebula-deep focus:outline-none"
              >
                {actionButtonLabel}
              </button>
            </div>
          </div>
        </div>

        {/* 3. Minimal Study Short Note / Atmosphere Footer (Desktop right folio bottom) */}
        <div className="hidden shrink-0 space-y-2 border-t border-dashed border-ink/20 pt-3.5 md:block">
          <div className="flex items-baseline justify-between gap-3">
            <AnimatePresence mode="wait">
              <motion.p
                key={whisperIdx}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.2 }}
                className="font-hand text-base leading-snug text-ink-soft lg:text-lg"
              >
                “{STUDY_WHISPERS[whisperIdx]}”
              </motion.p>
            </AnimatePresence>
            <button
              type="button"
              onClick={() => setWhisperIdx((prev) => (prev + 1) % STUDY_WHISPERS.length)}
              className="shrink-0 font-serif text-[11px] tracking-[0.12em] text-ink-muted transition-colors hover:text-nebula-deep focus:outline-none"
            >
              换一笺
            </button>
          </div>
          <p className="text-[11px] tracking-[0.06em] text-ink-faint">
            移至左侧画幅轻触呆毛 · 垂耳兔 · 珍珠发夹，可拾起书房小互动
          </p>
        </div>
      </section>
    </main>
  );
}
