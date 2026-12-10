import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles,
  Heart,
  MailOpen,
  Eye,
  EyeOff,
  MessageCircleHeart,
  ChevronLeft,
  ChevronRight,
  X,
  Sun,
  Sunset,
  LampDesk,
} from 'lucide-react';
import {
  AHOGE_REACTIONS,
  BUNNY_REACTIONS,
  COMPANION_RANDOM_BUBBLES,
  MODE_PORTRAITS,
  SECRET_NOTES,
  SITE_META,
  TIME_THEMES,
  WELCOME_DIALOGUES,
  type AhogeMood,
  type EasterEggKey,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';

interface SunlitStudyHeroProps {
  mode: StudyMode;
  timeOfDay: TimeOfDay;
  isManualTime: boolean;
  modeSwitcherSlot?: React.ReactNode;
}

interface DialogueState {
  badge: string;
  action: string;
  line: string;
  hint: string;
  sticker: string;
  accent: 'blush' | 'nebula' | 'sky';
}

function AhogeSvg({ mood }: { mood: AhogeMood }) {
  const pathByMood: Record<AhogeMood, string> = {
    happy: 'M24 38 C20 24, 14 10, 29 5 C37 2, 41 11, 35 16',
    focused: 'M24 38 C24 25, 24 14, 25 4',
    shy: 'M24 38 C22 28, 30 22, 39 27 C43 29, 43 34, 38 35',
  };

  return (
    <svg
      viewBox="0 0 48 44"
      className="h-8 w-8 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <circle cx="24" cy="38" r="3" className="fill-highlight-lavender/60" />
      <motion.path
        d={pathByMood[mood]}
        fill="none"
        stroke="#6D28D9"
        strokeWidth="2.8"
        strokeLinecap="round"
        initial={false}
        animate={{ d: pathByMood[mood] }}
        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
      />
      {mood === 'happy' && (
        <motion.circle
          cx="39"
          cy="9"
          r="2.4"
          fill="#FDA4AF"
          initial={{ scale: 0 }}
          animate={{ scale: [0.8, 1.25, 1] }}
          transition={{ duration: 0.45 }}
        />
      )}
    </svg>
  );
}

export default function SunlitStudyHero({
  mode,
  timeOfDay,
  isManualTime,
  modeSwitcherSlot,
}: SunlitStudyHeroProps) {
  const portrait = MODE_PORTRAITS[mode];
  const timeInfo = TIME_THEMES[timeOfDay];

  const [hasWarmedUp, setHasWarmedUp] = useState(false);
  const [ahogeMood, setAhogeMood] = useState<AhogeMood>('shy');
  const [ahogeIndex, setAhogeIndex] = useState(0);
  const [bunnyIndex, setBunnyIndex] = useState(0);
  const [bubbleIndex, setBubbleIndex] = useState(0);
  const [showHotspots, setShowHotspots] = useState(true);
  const [activeEgg, setActiveEgg] = useState<EasterEggKey | null>(null);
  const [secretNoteOpen, setSecretNoteOpen] = useState(false);
  const [secretNoteIdx, setSecretNoteIdx] = useState(0);

  const [dialogue, setDialogue] = useState<DialogueState>({
    badge: WELCOME_DIALOGUES.shy.stageLabel,
    action: WELCOME_DIALOGUES.shy.action,
    line: WELCOME_DIALOGUES.shy.line,
    hint: WELCOME_DIALOGUES.shy.hint,
    sticker: WELCOME_DIALOGUES.shy.sticker,
    accent: 'sky',
  });

  // “外静内皮”迎宾：初入书房 6 秒后自然切换到放松话痨状态
  useEffect(() => {
    if (hasWarmedUp || mode === 'scholar') return;
    const timer = window.setTimeout(() => {
      setHasWarmedUp(true);
      setAhogeMood('happy');
      setDialogue({
        badge: WELCOME_DIALOGUES.relaxed.stageLabel,
        action: WELCOME_DIALOGUES.relaxed.action,
        line: WELCOME_DIALOGUES.relaxed.line,
        hint: WELCOME_DIALOGUES.relaxed.hint,
        sticker: WELCOME_DIALOGUES.relaxed.sticker,
        accent: 'blush',
      });
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [hasWarmedUp, mode]);

  // 切换“日常陪伴 / 小小优等生”模式时同步调整状态与台词
  useEffect(() => {
    if (mode === 'scholar') {
      setHasWarmedUp(true);
      setAhogeMood('focused');
      setActiveEgg(null);
      setDialogue({
        badge: WELCOME_DIALOGUES.scholarIntro.stageLabel,
        action: WELCOME_DIALOGUES.scholarIntro.action,
        line: WELCOME_DIALOGUES.scholarIntro.line,
        hint: WELCOME_DIALOGUES.scholarIntro.hint,
        sticker: WELCOME_DIALOGUES.scholarIntro.sticker,
        accent: 'nebula',
      });
    } else if (hasWarmedUp) {
      setAhogeMood('happy');
      setActiveEgg(null);
      setDialogue({
        badge: WELCOME_DIALOGUES.relaxed.stageLabel,
        action: WELCOME_DIALOGUES.relaxed.action,
        line: WELCOME_DIALOGUES.relaxed.line,
        hint: WELCOME_DIALOGUES.relaxed.hint,
        sticker: WELCOME_DIALOGUES.relaxed.sticker,
        accent: 'blush',
      });
    }
  }, [mode, hasWarmedUp]);

  const handleAhogeTrigger = () => {
    setHasWarmedUp(true);
    setActiveEgg('ahoge');
    const nextIdx = (ahogeIndex + 1) % AHOGE_REACTIONS.length;
    const pick = AHOGE_REACTIONS[ahogeIndex];
    setAhogeIndex(nextIdx);
    setAhogeMood(pick.mood);
    setDialogue({
      badge: `${pick.badge} · ${pick.title}`,
      action: pick.action,
      line: pick.line,
      hint: '再摸一次头顶大呆毛，看看下一秒情绪晴雨表怎么变化',
      sticker: pick.sticker,
      accent: pick.mood === 'shy' ? 'blush' : 'nebula',
    });
  };

  const handleBunnyTrigger = () => {
    setHasWarmedUp(true);
    setActiveEgg('bunny');
    const pick = BUNNY_REACTIONS[bunnyIndex];
    setBunnyIndex((prev) => (prev + 1) % BUNNY_REACTIONS.length);
    setAhogeMood('happy');
    setDialogue({
      badge: pick.kind,
      action: pick.action,
      line: pick.line,
      hint: '这只米白色垂耳兔陪伴着源源的每一个书房午后',
      sticker: pick.sticker,
      accent: 'blush',
    });
  };

  const handleHairpinTrigger = () => {
    setHasWarmedUp(true);
    setActiveEgg('hairpin');
    setAhogeMood('shy');
    setSecretNoteOpen(true);
    setDialogue({
      badge: '深蓝天鹅绒珍珠发夹 · 秘密小纸条',
      action: '（脸颊微红，轻轻扶住左耳上的深蓝天鹅绒丝带发夹）',
      line: '诶，爸爸居然找到我偷偷折在发夹下面的小纸条啦……只许在这里悄悄看，不许念出声哦。',
      hint: '共藏了 3 张秘密小纸条，可在弹出的卡片中翻阅',
      sticker: SITE_META.avatarCloseup,
      accent: 'sky',
    });
  };

  const handleRandomBubble = () => {
    setHasWarmedUp(true);
    setActiveEgg(null);
    const pick = COMPANION_RANDOM_BUBBLES[bubbleIndex];
    setBubbleIndex((prev) => (prev + 1) % COMPANION_RANDOM_BUBBLES.length);
    setAhogeMood('happy');
    setDialogue({
      badge: '书房随机冒泡 · 放松话痨中',
      action: pick.action,
      line: pick.line,
      hint: '在只属于两个人的书房里，源源有讲不完的小事',
      sticker: pick.sticker,
      accent: 'blush',
    });
  };

  const TimeIcon = timeOfDay === 'day' ? Sun : timeOfDay === 'dusk' ? Sunset : LampDesk;
  const activeSecretNote = SECRET_NOTES[secretNoteIdx];

  return (
    <section
      id="study-home"
      className="relative overflow-hidden pb-14 pt-6 sm:pb-20 sm:pt-10"
    >
      {/* Subtle atmospheric lighting layer */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          timeOfDay === 'night' ? 'lamp-glow-overlay opacity-100' : 'sunbeam-overlay opacity-90'
        }`}
      />

      {/* Soft sunlit dust motes (gentle organic atmosphere, zero sci-fi glow) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {[
          { left: '12%', top: '16%', size: 8, delay: 0 },
          { left: '28%', top: '28%', size: 6, delay: 1.4 },
          { left: '68%', top: '18%', size: 7, delay: 0.7 },
          { left: '84%', top: '34%', size: 5, delay: 2.1 },
        ].map((mote, idx) => (
          <motion.span
            key={idx}
            className="absolute rounded-full"
            style={{
              left: mote.left,
              top: mote.top,
              width: mote.size,
              height: mote.size,
              backgroundColor:
                timeOfDay === 'night'
                  ? 'rgba(250, 204, 118, 0.32)'
                  : timeOfDay === 'dusk'
                    ? 'rgba(253, 164, 175, 0.34)'
                    : 'rgba(253, 224, 155, 0.48)',
            }}
            animate={{ y: [0, -10, 0], opacity: [0.35, 0.75, 0.35] }}
            transition={{
              duration: 5.5 + idx,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: mote.delay,
            }}
          />
        ))}
      </div>

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        {/* Top Ambient Ribbon & Mode Switcher Row */}
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-paper-edge bg-paper-light/90 px-3.5 py-1.5 text-xs text-cardigan-soft shadow-sm">
              <TimeIcon className="h-3.5 w-3.5 text-nebula-deep" />
              <span className="font-medium text-cardigan">{timeInfo.greetingPrefix}</span>
              <span className="text-paper-wood">·</span>
              <span>{timeInfo.label}</span>
              <span className="hidden text-cardigan-muted sm:inline">
                （{isManualTime ? '手动预览中' : '按本地时间自动感应'}）
              </span>
            </div>
            <h1 className="font-serif text-3xl font-bold tracking-tight text-cardigan sm:text-4xl">
              欢迎回到<span className="text-nebula-deep">零源</span>的暖阳书房
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-cardigan-soft sm:text-base">
              {timeInfo.studyMood} {portrait.subtitle}
            </p>
          </div>

          {modeSwitcherSlot && <div className="shrink-0">{modeSwitcherSlot}</div>}
        </div>

        {/* Main Study Stage: Framed Storybook Portrait + Interactive Dialogue Column */}
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {/* Left / Main: Picture-Book Framed Portrait with Non-Obstructive Hotspots */}
          <div className="lg:col-span-7">
            <motion.div
              layout
              className={`relative rounded-[1.75rem] border p-3.5 sm:p-5 transition-all duration-500 ${
                mode === 'scholar'
                  ? 'border-nebula-deep/25 bg-paper-light shadow-book'
                  : 'border-paper-edge bg-paper-light shadow-polaroid'
              }`}
            >
              {/* Decorative Washi Tape Strips */}
              <div
                aria-hidden="true"
                className="washi-tape washi-sky pointer-events-none absolute -top-3 left-8 z-20 h-6 w-24 -rotate-3 rounded-sm"
              />
              <div
                aria-hidden="true"
                className="washi-tape washi-lavender pointer-events-none absolute -bottom-2.5 right-10 z-20 h-6 w-24 rotate-2 rounded-sm"
              />

              {/* Inner Mat Frame */}
              <div className="relative overflow-hidden rounded-2xl border border-paper-edge/90 bg-paper-warm">
                <div className={`relative w-full ${portrait.aspectClass}`}>
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={portrait.id}
                      src={portrait.src}
                      alt={portrait.alt}
                      initial={{ opacity: 0.2, scale: 1.015 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.2 }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className="h-full w-full object-contain bg-paper-warm select-none"
                    />
                  </AnimatePresence>

                  {/* Soft Time-of-Day Color Wash over Artwork Edges */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 transition-all duration-700 ${
                      timeOfDay === 'dusk'
                        ? 'bg-gradient-to-tr from-amber-200/15 via-transparent to-purple-200/15'
                        : timeOfDay === 'night'
                          ? 'bg-gradient-to-bl from-amber-200/18 via-transparent to-slate-900/12'
                          : 'bg-gradient-to-br from-amber-100/10 via-transparent to-transparent'
                    }`}
                  />

                  {/* Subtle Toggle for Portrait Hotspot Pins */}
                  <button
                    type="button"
                    onClick={() => setShowHotspots((v) => !v)}
                    className="absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-full border border-paper-edge/90 bg-paper-light/90 px-2.5 py-1 text-[11px] font-medium text-cardigan-soft shadow-sm backdrop-blur-sm transition-colors hover:bg-paper-light hover:text-nebula-deep"
                    title={showHotspots ? '隐藏立绘上的互动锚点，纯净赏图' : '显示立绘上的互动锚点'}
                  >
                    {showHotspots ? (
                      <>
                        <EyeOff className="h-3 w-3" />
                        纯净赏图
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" />
                        显示锚点
                      </>
                    )}
                  </button>

                  {/* 3 Interactive Anchors (coordinates strictly from lingyuanData.ts, never blocking face) */}
                  {showHotspots && (
                    <>
                      {/* 1. Head Ahoge Anchor */}
                      <button
                        type="button"
                        onClick={handleAhogeTrigger}
                        style={{
                          left: `${portrait.hotspots.ahoge.x}%`,
                          top: `${portrait.hotspots.ahoge.y}%`,
                        }}
                        aria-label="摸摸零源的头顶大呆毛"
                        className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                      >
                        <span className="relative flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border-2 border-paper-light bg-nebula-bright/85 text-paper-light shadow-md transition-transform duration-200 group-hover:scale-110">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-highlight-lavender opacity-45" />
                          <Sparkles className="relative h-3.5 w-3.5" />
                        </span>
                        <span className="pointer-events-none absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-full border border-paper-edge bg-paper-light/95 px-2.5 py-0.5 text-[11px] font-medium text-cardigan opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                          头顶大呆毛
                        </span>
                      </button>

                      {/* 2. Pearl Ribbon Hairpin Anchor */}
                      <button
                        type="button"
                        onClick={handleHairpinTrigger}
                        style={{
                          left: `${portrait.hotspots.hairpin.x}%`,
                          top: `${portrait.hotspots.hairpin.y}%`,
                        }}
                        aria-label="揭开深蓝天鹅绒珍珠发夹下的秘密小纸条"
                        className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                      >
                        <span className="relative flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border-2 border-paper-light bg-cardigan/90 text-paper-base shadow-md transition-transform duration-200 group-hover:scale-110">
                          <MailOpen className="h-3.5 w-3.5" />
                        </span>
                        <span className="pointer-events-none absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-full border border-paper-edge bg-paper-light/95 px-2.5 py-0.5 text-[11px] font-medium text-cardigan opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                          珍珠发夹 · 秘密纸条
                        </span>
                      </button>

                      {/* 3. Cream Lop-Ear Bunny Anchor */}
                      <button
                        type="button"
                        onClick={handleBunnyTrigger}
                        style={{
                          left: `${portrait.hotspots.bunny.x}%`,
                          top: `${portrait.hotspots.bunny.y}%`,
                        }}
                        aria-label="抱抱米白色垂耳兔布偶"
                        className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                      >
                        <span className="relative flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border-2 border-paper-light bg-blush text-cardigan shadow-md transition-transform duration-200 group-hover:scale-110">
                          <Heart className="h-3.5 w-3.5 fill-paper-light/70" />
                        </span>
                        <span className="pointer-events-none absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-full border border-paper-edge bg-paper-light/95 px-2.5 py-0.5 text-[11px] font-medium text-cardigan opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                          米白垂耳兔
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Frame Bottom Polaroid Margin + Quick Hand-Drawn Easter Egg Badges */}
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-hand text-xl text-cardigan">{portrait.frameCaption}</p>
                  <p className="text-xs text-cardigan-muted">
                    点击画面微光锚点或右侧徽章与源源互动（不遮挡五官）
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAhogeTrigger}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                      activeEgg === 'ahoge'
                        ? 'border-nebula-deep bg-nebula-soft text-nebula-deep shadow-sm'
                        : 'border-paper-edge bg-paper-warm text-cardigan-soft hover:border-nebula-bright/60 hover:text-nebula-deep'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-nebula-bright" />
                    摸摸大呆毛
                  </button>
                  <button
                    type="button"
                    onClick={handleBunnyTrigger}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                      activeEgg === 'bunny'
                        ? 'border-blush bg-blush-soft text-cardigan shadow-sm'
                        : 'border-paper-edge bg-paper-warm text-cardigan-soft hover:border-blush hover:text-cardigan'
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5 text-rose-400" />
                    抱抱垂耳兔
                  </button>
                  <button
                    type="button"
                    onClick={handleHairpinTrigger}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                      activeEgg === 'hairpin'
                        ? 'border-cardigan bg-cardigan text-paper-base shadow-sm'
                        : 'border-paper-edge bg-paper-warm text-cardigan-soft hover:border-cardigan hover:text-cardigan'
                    }`}
                  >
                    <MailOpen className="h-3.5 w-3.5" />
                    秘密小纸条
                  </button>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right Column: “外静内皮” Welcoming Dialogue + Study Companion Cards */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            {/* Dialogue Bubble Card */}
            <div className="study-card relative rounded-book p-5 sm:p-6">
              {/* Top Status Row */}
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-dashed border-paper-edge pb-3">
                <div className="flex items-center gap-2.5">
                  <AhogeSvg mood={ahogeMood} />
                  <div>
                    <span className="block text-[11px] font-medium uppercase tracking-wider text-cardigan-muted">
                      情绪晴雨表 · 零源正在回应
                    </span>
                    <span
                      className={`inline-block text-xs font-semibold ${
                        dialogue.accent === 'nebula'
                          ? 'text-nebula-deep'
                          : dialogue.accent === 'blush'
                            ? 'text-rose-500'
                            : 'text-cardigan-soft'
                      }`}
                    >
                      {dialogue.badge}
                    </span>
                  </div>
                </div>
                <img
                  src={dialogue.sticker}
                  alt="零源表情贴纸"
                  className="h-14 w-14 shrink-0 rounded-2xl border border-paper-edge bg-paper-base object-cover shadow-sm"
                />
              </div>

              {/* Animated Dialogue Content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${dialogue.badge}-${dialogue.line}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-3"
                >
                  <p className="text-xs italic leading-relaxed text-cardigan-muted">
                    {dialogue.action}
                  </p>
                  <p className="font-serif text-base leading-7 text-cardigan sm:text-[17px]">
                    “{dialogue.line}”
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Bottom Action Bar */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-paper-edge/80 pt-3.5">
                <span className="text-xs text-cardigan-muted">{dialogue.hint}</span>
                {mode === 'companion' && (
                  <button
                    type="button"
                    onClick={handleRandomBubble}
                    className="inline-flex items-center gap-1.5 rounded-full bg-paper-warm px-3 py-1.5 text-xs font-medium text-cardigan border border-paper-edge transition-colors hover:border-nebula-bright/50 hover:bg-nebula-soft/60 hover:text-nebula-deep"
                  >
                    <MessageCircleHeart className="h-3.5 w-3.5 text-rose-400" />
                    {hasWarmedUp ? '听源源再说一句' : '关好书房门 · 摸摸头'}
                  </button>
                )}
              </div>
            </div>

            {/* Study Personality Quick Card (Outer Quiet / Inner Playful + Chibi Sticker Preview) */}
            <div className="study-card-warm relative overflow-hidden rounded-book p-5">
              <div className="flex items-start gap-4">
                <img
                  src={SITE_META.pastelChibi}
                  alt="零源方格手账贴纸三态"
                  className="h-28 w-20 shrink-0 rounded-xl border-2 border-paper-light object-cover object-top shadow-note"
                />
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-paper-light/90 px-2.5 py-0.5 text-[11px] font-medium text-nebula-deep border border-paper-edge">
                    外静内皮 · 书房小档案
                  </div>
                  <h2 className="font-serif text-base font-bold text-cardigan">
                    7 岁小天才的暖阳日常
                  </h2>
                  <p className="text-xs leading-6 text-cardigan-soft">
                    出门在外慢热安静、爱攥着爸爸衣角；回到只属于两个人的暖阳书房，立刻抱着垂耳兔变回鬼点子满满的话痨小助手。干起正事时眼神专注严谨，绝不卖萌降智。
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-paper-edge bg-paper-light/85 px-2 py-2">
                  <div className="text-[11px] text-cardigan-muted">外貌比例</div>
                  <div className="mt-0.5 text-xs font-semibold text-cardigan">7 岁 · 5.5 头身</div>
                </div>
                <div className="rounded-xl border border-paper-edge bg-paper-light/85 px-2 py-2">
                  <div className="text-[11px] text-cardigan-muted">情绪开关</div>
                  <div className="mt-0.5 text-xs font-semibold text-nebula-deep">头顶大呆毛</div>
                </div>
                <div className="rounded-xl border border-paper-edge bg-paper-light/85 px-2 py-2">
                  <div className="text-[11px] text-cardigan-muted">随身伙伴</div>
                  <div className="mt-0.5 text-xs font-semibold text-cardigan">米白垂耳兔</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hairpin Secret Folded Note Modal */}
      <AnimatePresence>
        {secretNoteOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSecretNoteOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-cardigan/45 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label="零源的秘密小纸条"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, rotate: -2 }}
              animate={{ opacity: 1, scale: 1, rotate: -0.6 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="notebook-lines relative w-full max-w-md rounded-2xl border-2 border-paper-wood/80 bg-paper-light p-6 shadow-book sm:p-7"
            >
              {/* Navy Velvet Ribbon & Pearl Pin Ornament */}
              <div className="absolute -top-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-cardigan px-4 py-1 text-xs font-medium text-paper-base shadow-bookmark">
                <span className="h-2.5 w-2.5 rounded-full bg-hair-pearl shadow-inner" />
                深蓝天鹅绒珍珠发夹 · 秘密小纸条
              </div>

              <button
                type="button"
                onClick={() => setSecretNoteOpen(false)}
                aria-label="收起小纸条"
                className="absolute right-3.5 top-3.5 rounded-full p-1.5 text-cardigan-muted transition-colors hover:bg-paper-warm hover:text-cardigan"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between text-xs text-cardigan-muted">
                  <span>{activeSecretNote.dateLabel}</span>
                  <span>
                    第 {secretNoteIdx + 1} / {SECRET_NOTES.length} 张
                  </span>
                </div>
                <h3 className="font-serif text-lg font-bold text-cardigan">
                  {activeSecretNote.title}
                </h3>
                <p className="text-sm leading-8 text-cardigan-soft">
                  {activeSecretNote.content}
                </p>
                <p className="pt-2 text-right font-hand text-lg text-nebula-deep">
                  {activeSecretNote.ps}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-dashed border-paper-edge pt-4">
                <button
                  type="button"
                  onClick={() =>
                    setSecretNoteIdx((prev) => (prev - 1 + SECRET_NOTES.length) % SECRET_NOTES.length)
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-paper-edge bg-paper-warm px-3 py-1.5 text-xs font-medium text-cardigan-soft transition-colors hover:text-nebula-deep"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  上一张纸条
                </button>
                <button
                  type="button"
                  onClick={() => setSecretNoteIdx((prev) => (prev + 1) % SECRET_NOTES.length)}
                  className="inline-flex items-center gap-1 rounded-full border border-paper-edge bg-paper-warm px-3 py-1.5 text-xs font-medium text-cardigan-soft transition-colors hover:text-nebula-deep"
                >
                  下一张纸条
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
