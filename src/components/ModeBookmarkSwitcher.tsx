import { motion } from 'framer-motion';
import { Rabbit, BookMarked } from 'lucide-react';
import type { StudyMode } from '../data/lingyuanData';

interface ModeBookmarkSwitcherProps {
  mode: StudyMode;
  onChange: (mode: StudyMode) => void;
}

const MODES: {
  id: StudyMode;
  label: string;
  sub: string;
  icon: typeof Rabbit;
}[] = [
  {
    id: 'companion',
    label: '垂耳兔 · 日常陪伴',
    sub: '暖阳闲聊与互动',
    icon: Rabbit,
  },
  {
    id: 'scholar',
    label: '笔记本 · 小小优等生',
    sub: '专注书桌与工作台',
    icon: BookMarked,
  },
];

export default function ModeBookmarkSwitcher({ mode, onChange }: ModeBookmarkSwitcherProps) {
  return (
    <div
      className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border-2 border-paper-edge bg-paper-warm/95 p-1.5 shadow-paper"
      role="tablist"
      aria-label="日常陪伴与小小优等生双模式切换"
    >
      {MODES.map((item) => {
        const active = mode === item.id;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-left transition-colors focus:outline-none ${
              active ? 'text-paper-base' : 'text-cardigan-soft hover:text-cardigan'
            }`}
          >
            {active && (
              <motion.span
                layoutId="study-mode-bookmark-pill"
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                className={`absolute inset-0 rounded-xl border shadow-bookmark ${
                  item.id === 'scholar'
                    ? 'border-nebula-deep/30 bg-cardigan'
                    : 'border-cardigan/20 bg-cardigan-soft'
                }`}
              />
            )}

            {/* Subtle woven stitch bookmark accent */}
            <span
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                active
                  ? item.id === 'scholar'
                    ? 'border-highlight-lavender/40 bg-nebula-deep/80 text-paper-base'
                    : 'border-blush/50 bg-blush/25 text-blush-soft'
                  : 'border-paper-edge bg-paper-light text-cardigan-soft'
              }`}
            >
              <Icon className="h-4 w-4" />
            </span>

            <span className="relative z-10">
              <span className="block text-xs font-semibold leading-tight sm:text-sm">
                {item.label}
              </span>
              <span
                className={`mt-0.5 block text-[11px] leading-tight ${
                  active ? 'text-paper-warm/80' : 'text-cardigan-muted'
                }`}
              >
                {item.sub}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
