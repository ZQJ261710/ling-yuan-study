import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  HERO_HOTSPOTS,
  SITE_META,
  WHITELIST_ASSETS,
  type EasterEggKey,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';
import { DiamondAnchorMark } from './HairlineDecor';

interface StudyStageProps {
  mode: StudyMode;
  timeOfDay: TimeOfDay;
  activeEgg: EasterEggKey | null;
  onTriggerEgg: (key: EasterEggKey) => void;
}

const EGG_KEYS: EasterEggKey[] = ['ahoge', 'hairpin', 'bunny'];

export default function StudyStage({
  mode,
  timeOfDay,
  activeEgg,
  onTriggerEgg,
}: StudyStageProps) {
  const [pureView, setPureView] = useState(false);

  return (
    <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 pb-8 pt-3 sm:px-10 sm:pb-9 sm:pt-5 md:pr-16">
      {/* Centered Museum-Mat Double Hairline Frame (preserves full 1128x1152 portrait, never crops head/ahoge) */}
      <div className="relative flex h-full max-h-full w-full items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="study-stage relative flex max-h-full max-w-full flex-col items-end"
          style={{ height: '100%', maxHeight: 'min(100%, 660px)' }}
        >
          {/* Outer 1px Mat Frame */}
          <div
            className={`relative h-full max-h-full aspect-[1128/1152] max-w-full border p-2 transition-colors duration-500 sm:p-3 ${
              mode === 'scholar'
                ? 'border-ink/35 bg-paper-light/95'
                : 'border-ink/22 bg-paper-light/90'
            }`}
            style={{
              boxShadow: '0 14px 36px -18px rgba(78, 56, 36, 0.22)',
            }}
          >
            {/* Inner 1px Artwork Plate */}
            <div className="relative h-full w-full overflow-hidden border border-ink/15 bg-paper-warm">
              <img
                src={WHITELIST_ASSETS.heroPortrait}
                alt={`${SITE_META.name}在暖阳书房怀抱米白色垂耳兔`}
                className={`h-full w-full select-none object-contain transition-[filter] duration-700 ${
                  timeOfDay === 'dusk'
                    ? 'sepia-[0.07] saturate-[1.04]'
                    : timeOfDay === 'night'
                      ? 'brightness-[0.94] sepia-[0.09]'
                      : ''
                }`}
              />

              {/* Subtle scholarly focus wash along outer frame edges (zero dark/sci-fi effect) */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
                  mode === 'scholar' ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  background:
                    'radial-gradient(ellipse 76% 76% at 48% 45%, transparent 56%, rgba(40, 53, 75, 0.11) 100%)',
                }}
              />

              {/* 3 Quiet Diamond Hairline Anchors (very faint at rest, gently revealed on frame hover) */}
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
                      <span className="block transition-transform duration-200 group-hover/pin:scale-115">
                        <DiamondAnchorMark active={isActive} />
                      </span>
                      <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap border border-ink/25 bg-paper-light/95 px-2 py-0.5 font-serif text-[11px] tracking-[0.12em] text-ink opacity-0 transition-opacity duration-200 group-hover/pin:opacity-100">
                        {pt.label}
                      </span>
                    </button>
                  );
                })}
            </div>

            {/* Single Low-Profile "纯净" Toggle tucked at bottom-right frame margin */}
            <button
              type="button"
              onClick={() => setPureView((v) => !v)}
              title={pureView ? '恢复画面互动锚点' : '隐藏画面锚点，纯净观赏立绘'}
              className={`absolute -bottom-5 right-0 font-serif text-[11px] leading-none tracking-[0.14em] transition-colors focus:outline-none ${
                pureView ? 'text-nebula-deep' : 'text-ink-muted/75 hover:text-ink'
              }`}
            >
              {pureView ? '恢复锚点' : '纯净'}
            </button>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
