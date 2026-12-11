import { AnimatePresence, motion } from 'framer-motion';
import {
  SITE_META,
  WHITELIST_ASSETS,
  type AhogeMood,
  type StudyDialogue,
  type StudyMode,
} from '../data/lingyuanData';
import { AhogeMoodMark } from './HairlineDecor';

interface DialogueBarProps {
  mode: StudyMode;
  ahogeMood: AhogeMood;
  hasWarmedUp: boolean;
  dialogue: StudyDialogue;
  onNextLine: () => void;
}

export default function DialogueBar({
  mode,
  ahogeMood,
  hasWarmedUp,
  dialogue,
  onNextLine,
}: DialogueBarProps) {
  const actionButtonLabel =
    mode === 'scholar' ? '换一条笔记' : hasWarmedUp ? '再听一句' : '合上门 · 摸摸头';

  return (
    <section
      aria-label="书房对话"
      className="relative z-20 shrink-0 border-t border-ink/20 bg-paper-light/85 px-4 py-3.5 sm:px-7 sm:py-4"
    >
      <div className="mx-auto flex max-w-4xl items-start gap-3.5 sm:gap-5">
        {/* Crisp 1px Square Portrait Avatar */}
        <img
          src={WHITELIST_ASSETS.avatar}
          alt={SITE_META.name}
          className="h-12 w-12 shrink-0 border border-ink/25 bg-paper-warm object-cover sm:h-14 sm:w-14"
        />

        {/* Minimal Speaker Name + 1px Ahoge Motion + Natural Dialogue Only (Zero Status Instructions) */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="font-serif text-sm font-semibold tracking-[0.2em] text-ink">
              {SITE_META.name}
            </span>
            <AhogeMoodMark mood={ahogeMood} />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${dialogue.action}-${dialogue.line}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.25 }}
              className="mt-1 space-y-0.5"
            >
              <p className="text-[11px] italic leading-relaxed text-ink-muted sm:text-xs">
                {dialogue.action}
              </p>
              <p className="font-serif text-[13px] leading-6 text-ink sm:text-[15px] sm:leading-7">
                “{dialogue.line}”
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Single Quiet Bottom-Right Text Control */}
        <button
          type="button"
          onClick={onNextLine}
          className="shrink-0 self-end border-b border-ink/25 pb-0.5 font-serif text-xs tracking-[0.12em] text-ink-soft transition-colors hover:border-nebula-deep hover:text-nebula-deep focus:outline-none"
        >
          {actionButtonLabel}
        </button>
      </div>
    </section>
  );
}
