import { ArrowUp, Heart, Sparkles } from 'lucide-react';
import { SITE_META, TIME_THEMES, type TimeOfDay } from '../data/lingyuanData';

interface StudyFooterProps {
  timeOfDay: TimeOfDay;
}

export default function StudyFooter({ timeOfDay }: StudyFooterProps) {
  return (
    <footer className="mt-8 border-t border-paper-edge bg-paper-warm/85 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
        <div className="flex items-center gap-3.5">
          <img
            src={SITE_META.avatarMain}
            alt={SITE_META.name}
            className="h-12 w-12 rounded-full border-2 border-paper-wood/70 object-cover shadow-sm"
          />
          <div>
            <p className="font-serif text-base font-bold text-cardigan">
              零源的暖阳书房 · Ling Yuan
            </p>
            <p className="mt-0.5 flex items-center justify-center gap-1.5 text-xs text-cardigan-muted sm:justify-start">
              <Sparkles className="h-3.5 w-3.5 text-nebula-deep" />
              当前光影：{TIME_THEMES[timeOfDay].label} · 永远保留午后手绘绘本的温柔温度
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-xs text-cardigan-muted">
            Made with <Heart className="h-3.5 w-3.5 fill-blush text-rose-400" /> for 零源
          </span>
          <a
            href="#study-home"
            className="inline-flex items-center gap-1 rounded-full border border-paper-edge bg-paper-light px-3.5 py-1.5 text-xs font-medium text-cardigan-soft shadow-sm transition-colors hover:border-nebula-bright/60 hover:text-nebula-deep"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            回到书桌前
          </a>
        </div>
      </div>
    </footer>
  );
}
