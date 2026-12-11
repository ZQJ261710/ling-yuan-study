import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AMBIENT_SOUND_LABELS,
  DAILY_QUIZZES,
  DESK_PROP_ACTIONS,
  HOME_PLATES,
  PLATE_ORDER,
  SITE_META,
  getRealTimeRoutine,
  getTodayQuizIndex,
  type AmbientSoundKey,
  type DadNote,
  type DeskItemKey,
  type EasterEggKey,
  type PlateKey,
  type StudyDialogue,
} from '../data/lingyuanData';
import { AhogeMoodMark, AudioWaveBars, DiamondAnchorMark } from './HairlineDecor';

interface StudyHomeSpreadProps {
  activePlate: PlateKey;
  ambientSound: AmbientSoundKey;
  dialogue: StudyDialogue;
  activeEgg: EasterEggKey | null;
  latestDadNote: DadNote | null;
  onSelectPlate: (plate: PlateKey) => void;
  onSelectSound: (sound: AmbientSoundKey) => void;
  onTriggerEgg: (key: EasterEggKey) => void;
  onDeskProp: (key: DeskItemKey) => void;
  onQuizReact: (dialogue: StudyDialogue) => void;
  onSubmitDadNote: (content: string) => void;
}

const EGG_KEYS: EasterEggKey[] = ['ahoge', 'hairpin', 'bunny'];
const SOUND_KEYS: AmbientSoundKey[] = ['mute', 'rain', 'breeze'];

export default function StudyHomeSpread({
  activePlate,
  ambientSound,
  dialogue,
  activeEgg,
  latestDadNote,
  onSelectPlate,
  onSelectSound,
  onTriggerEgg,
  onDeskProp,
  onQuizReact,
  onSubmitDadNote,
}: StudyHomeSpreadProps) {
  const plate = HOME_PLATES[activePlate];
  const routine = useMemo(() => getRealTimeRoutine(), []);

  const [pureView, setPureView] = useState(false);
  const [lastProp, setLastProp] = useState<DeskItemKey | null>(null);

  const [quizIdx, setQuizIdx] = useState<number>(() => getTodayQuizIndex());
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const [noteInput, setNoteInput] = useState('');
  const [noteJustSent, setNoteJustSent] = useState(false);

  const quiz = DAILY_QUIZZES[quizIdx];
  const isAnswered = selectedOption !== null;
  const isCorrect = selectedOption === quiz.correctIndex;

  const handlePropClick = (key: DeskItemKey) => {
    setLastProp(key);
    onDeskProp(key);
  };

  const handleQuizChoice = (optIndex: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIndex);
    if (optIndex === quiz.correctIndex) {
      onQuizReact({
        action: '（头顶纤细的呆毛立刻开心地翘起一个小弯，眼睛亮晶晶地看着爸爸）',
        line: quiz.correctReply,
        mood: 'happy',
      });
    } else {
      onQuizReact({
        action: '（轻轻坐直身子，用钢笔尾端在纸页旁点了一下，语气温柔而严谨）',
        line: quiz.wrongExplanation,
        mood: 'focused',
      });
    }
  };

  const handleNextQuiz = () => {
    setQuizIdx((prev) => (prev + 1) % DAILY_QUIZZES.length);
    setSelectedOption(null);
  };

  const handleNoteSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = noteInput.trim();
    if (!cleaned) return;
    onSubmitDadNote(cleaned);
    setNoteInput('');
    setNoteJustSent(true);
    window.setTimeout(() => setNoteJustSent(false), 3200);
  };

  return (
    <div className="flex flex-1 flex-col md:min-h-0 md:flex-row">
      {/* LEFT PAGE: Card-Stock Mounted 4:5 Study Plate */}
      <section
        aria-label="暖阳书房画片展区"
        className="relative flex items-center justify-center p-4 md:h-full md:min-h-0 md:w-1/2 md:flex-none md:p-5 md:pr-8 lg:p-7 lg:pr-10"
      >
        <div
          className="study-stage plate-mat flex w-full max-w-[360px] flex-col p-2.5 sm:max-w-[400px] sm:p-3 md:h-full md:w-auto md:max-h-[560px] md:max-w-full lg:max-h-[680px] lg:p-3.5"
          style={{ aspectRatio: '1122 / 1468' }}
        >
          {/* Inner 4:5 Artwork Plate */}
          <div className="relative min-h-0 flex-1 overflow-hidden border border-ink/15 bg-paper-warm">
            <AnimatePresence mode="wait">
              <motion.img
                key={plate.id}
                src={plate.src}
                alt={plate.alt}
                initial={{ opacity: 0.25 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0.25 }}
                transition={{ duration: 0.32 }}
                className="h-full w-full select-none object-contain"
              />
            </AnimatePresence>

            {/* Hover-Revealed 1px Diamond Interactive Anchors */}
            {!pureView &&
              EGG_KEYS.map((key) => {
                const pt = plate.hotspots[key];
                const isActive = activeEgg === key;
                return (
                  <button
                    key={`${plate.id}-${key}`}
                    type="button"
                    onClick={() => onTriggerEgg(key)}
                    style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                    aria-label={`轻触${pt.label}`}
                    className="stage-anchor group/pin absolute z-20 -translate-x-1/2 -translate-y-1/2 p-1.5 focus:opacity-100 focus:outline-none"
                  >
                    <span className="block transition-transform duration-200 group-hover/pin:scale-110">
                      <DiamondAnchorMark active={isActive} />
                    </span>
                    <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap border border-ink/25 bg-paper-sheet/95 px-2 py-0.5 font-serif text-[11px] tracking-[0.1em] text-ink opacity-0 transition-opacity duration-200 group-hover/pin:opacity-100">
                      {pt.label}
                    </span>
                  </button>
                );
              })}
          </div>

          {/* Minimal Plate Switcher (01 暖阳 · 02 专注 · 03 台灯) & Pure View Toggle */}
          <div className="flex h-6 shrink-0 items-end justify-between gap-2 px-0.5 pt-1.5">
            <div className="flex items-center gap-2 text-[11px]" role="group" aria-label="切换书房画片">
              {PLATE_ORDER.map((key, idx) => {
                const item = HOME_PLATES[key];
                const active = key === activePlate;
                return (
                  <div key={key} className="flex items-center gap-2">
                    {idx > 0 && (
                      <span className="text-ink/25 select-none" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectPlate(key)}
                      className={`font-serif leading-none tracking-[0.08em] transition-colors focus:outline-none ${
                        active
                          ? 'border-b border-nebula-deep pb-0.5 font-semibold text-ink'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {item.shortLabel}
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPureView((v) => !v)}
              className={`font-serif text-[11px] leading-none tracking-[0.12em] transition-colors focus:outline-none ${
                pureView ? 'text-nebula-deep' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {pureView ? '锚点' : '纯净'}
            </button>
          </div>
        </div>
      </section>

      {/* RIGHT PAGE: Three Distinct Companion Sections Separated by 1px Ink Rules */}
      <section
        aria-label="书房陪伴互动页"
        className="flex flex-col gap-4 border-t border-ink/15 p-4 pb-6 md:h-full md:min-h-0 md:w-1/2 md:flex-none md:justify-between md:gap-0 md:border-t-0 md:p-5 md:pl-8 lg:p-7 lg:pl-10"
      >
        {/* ZONE 1 (Top): Editorial Masthead + Real-Time Routine + Ambient Audio Switch */}
        <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-ink/20 pb-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-serif text-2xl font-semibold leading-none tracking-[0.24em] text-ink lg:text-[28px]">
                {SITE_META.name}
              </h1>
              <span className="font-serif text-xs tracking-[0.14em] text-ink-muted">
                {SITE_META.englishName}
              </span>
            </div>
            <p className="text-[11px] leading-5 text-ink-soft lg:text-xs">
              <span className="font-serif font-medium text-ink">{routine.period}</span>
              <span className="mx-1.5 text-ink/30">·</span>
              <span>{routine.detail}</span>
            </p>
          </div>

          {/* Minimal Web Audio Sound Switcher + 3-Bar Hairline Equalizer */}
          <div className="flex shrink-0 flex-col items-end gap-1 pt-0.5">
            <div className="flex items-center gap-2 text-[11px]" role="group" aria-label="书房环境音">
              <AudioWaveBars active={ambientSound !== 'mute'} />
              {SOUND_KEYS.map((key, idx) => {
                const active = ambientSound === key;
                return (
                  <div key={key} className="flex items-center gap-1.5">
                    {idx > 0 && (
                      <span className="text-ink/20 select-none" aria-hidden="true">
                        /
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectSound(key)}
                      className={`relative py-0.5 font-serif tracking-[0.06em] transition-colors focus:outline-none ${
                        active ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {AMBIENT_SOUND_LABELS[key]}
                      {active && (
                        <span className="absolute inset-x-0 bottom-0 h-px bg-nebula-deep" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
            <span className="text-[10px] tracking-[0.12em] text-ink-faint">{routine.dateLabel}</span>
          </div>
        </div>

        {/* ZONE 2 (Middle): Dialogue + 4-Cell 1px Gridded Desk Prop Interaction Bar */}
        <div className="flex shrink-0 flex-col gap-3 border-b border-ink/20 py-3 lg:py-4">
          <div className="flex items-start gap-3">
            <img
              src={SITE_META.avatar}
              alt={SITE_META.name}
              className="mt-0.5 h-11 w-11 shrink-0 border border-ink/25 bg-paper-warm object-cover lg:h-12 lg:w-12"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-serif text-sm font-semibold tracking-[0.2em] text-ink">
                  {SITE_META.name}
                </span>
                <AhogeMoodMark mood={dialogue.mood} />
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${dialogue.action}-${dialogue.line}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.22 }}
                  className="mt-1 min-h-[68px] space-y-1 lg:min-h-[76px]"
                >
                  <p className="text-[11px] italic leading-relaxed text-ink-muted">
                    {dialogue.action}
                  </p>
                  <p className="font-serif text-[13px] leading-6 text-ink lg:text-[15px] lg:leading-7">
                    “{dialogue.line}”
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* 1px Gridded "Hand to Ling Yuan" Desk Prop Bar */}
          <div
            role="group"
            aria-label="递给源源的书桌小物件"
            className="grid grid-cols-4 divide-x divide-ink/20 border border-ink/20 bg-paper-sheet/75"
          >
            {DESK_PROP_ACTIONS.map((item) => {
              const active = lastProp === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handlePropClick(item.key)}
                  className={`py-2 text-center font-serif text-xs tracking-[0.08em] transition-colors focus:outline-none ${
                    active
                      ? 'bg-nebula-wash/80 font-medium text-nebula-deep'
                      : 'text-ink-soft hover:bg-paper-warm hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ZONE 3 (Bottom): Fine Vertical Split — Daily Quiz (Left) & Leave a Note for Study (Right) */}
        <div className="flex flex-col gap-5 pt-1 sm:grid sm:grid-cols-2 sm:gap-0 md:min-h-0 md:flex-1 md:pt-3 lg:pt-4">
          {/* Bottom-Left: 源源的每日一题 (Folded Corner Mini Quiz Card) */}
          <div className="flex flex-col sm:border-r sm:border-ink/15 sm:pr-4 md:min-h-0">
            <div className="folded-quiz-card flex flex-col justify-between gap-2.5 p-3 md:h-full md:min-h-0">
              <div className="space-y-2 md:min-h-0">
                <div className="flex items-baseline justify-between gap-2 pr-3">
                  <span className="font-serif text-xs font-semibold tracking-[0.12em] text-ink">
                    源源的每日一题
                    <span className="ml-1.5 font-sans text-[10px] font-normal text-ink-muted">
                      {quiz.category}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleNextQuiz}
                    className="font-serif text-[11px] text-ink-muted transition-colors hover:text-nebula-deep focus:outline-none"
                  >
                    换一题
                  </button>
                </div>

                <p className="text-[11px] leading-[1.6] text-ink-soft lg:text-xs">
                  {quiz.question}
                </p>

                <div className="space-y-1.5 pt-1">
                  {quiz.options.map((opt, idx) => {
                    const chosen = selectedOption === idx;
                    const rightChoice = isAnswered && idx === quiz.correctIndex;
                    const wrongChoice = isAnswered && chosen && !isCorrect;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleQuizChoice(idx)}
                        className={`block w-full truncate border px-2.5 py-1 text-left text-[11px] transition-colors focus:outline-none ${
                          rightChoice
                            ? 'border-nebula-deep bg-nebula-wash/90 font-medium text-nebula-deep'
                            : wrongChoice
                              ? 'border-blush bg-blush-wash text-rose-800 line-through'
                              : isAnswered
                                ? 'border-ink/10 text-ink-faint'
                                : 'border-ink/20 bg-paper-base/60 text-ink-soft hover:border-ink/45 hover:bg-paper-warm hover:text-ink'
                        }`}
                        title={opt}
                      >
                        {String.fromCharCode(65 + idx)}. {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-[10px] tracking-[0.06em] text-ink-faint">
                {isAnswered
                  ? isCorrect
                    ? '答对啦 · 可点击右上「换一题」继续挑战'
                    : '解析已写在上方对话栏 · 可「换一题」再试'
                  : '点选一项，看看源源的回应与解析'}
              </p>
            </div>
          </div>

          {/* Bottom-Right: 给书房留一张纸条 (Ruled Input + Ink Stamp Deliver -> Synced to 碎碎念) */}
          <div className="flex flex-col justify-between gap-3 sm:pl-4 md:min-h-0 md:gap-0">
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-serif text-xs font-semibold tracking-[0.12em] text-ink">
                  给书房留一张纸条
                </span>
                <span className="text-[10px] tracking-[0.08em] text-ink-faint">
                  邮戳同步至碎碎念
                </span>
              </div>

              <div className="ruled-sheet border border-dashed border-ink/20 bg-paper-sheet/65 px-3 py-2.5">
                {latestDadNote ? (
                  <div className="space-y-1">
                    <p className="text-[10px] tracking-[0.1em] text-ink-muted">
                      最近投递 · {latestDadNote.dateStamp}
                    </p>
                    <p className="line-clamp-2 font-hand text-base leading-snug text-ink-soft">
                      “{latestDadNote.content}”
                    </p>
                  </div>
                ) : (
                  <p className="font-hand text-base leading-relaxed text-ink-muted">
                    “把今天的一小句心情写下来，源源会盖好邮戳收进手账里。”
                  </p>
                )}
              </div>
            </div>

            <form onSubmit={handleNoteSubmit} className="mt-2 space-y-1.5">
              <div className="flex items-end gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="写一句今天的心情给源源……"
                  maxLength={120}
                  className="w-full border-b border-ink/30 bg-transparent px-0.5 py-1.5 text-xs text-ink placeholder:text-ink-faint focus:border-nebula-deep focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!noteInput.trim()}
                  className="shrink-0 border border-ink/40 bg-ink px-3 py-1 font-serif text-xs tracking-[0.14em] text-paper-base transition-colors hover:border-nebula-deep hover:bg-nebula-deep disabled:opacity-40"
                >
                  投递
                </button>
              </div>
              <p className="h-4 text-[10px] text-nebula-deep">
                {noteJustSent ? '已盖上今日日期邮戳，同步收录至「碎碎念」页。' : ''}
              </p>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
