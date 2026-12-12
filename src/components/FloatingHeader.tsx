import { useEffect, useState } from 'react';
import {
  AMBIENT_SOUND_LABELS,
  TIME_LABELS,
  type AmbientSoundKey,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';
import {
  getClickOriginFromEvent,
  type InkTransitionOrigin,
} from '../utils/themeTransition';
import { AudioWaveBars } from './HairlineDecor';

interface FloatingHeaderProps {
  mode: StudyMode;
  timeOfDay: TimeOfDay;
  ambientSound: AmbientSoundKey;
  overDarkSection: boolean;
  onChangeMode: (mode: StudyMode) => void;
  onChangeTime: (time: TimeOfDay, origin?: InkTransitionOrigin) => void;
  onChangeSound: (sound: AmbientSoundKey) => void;
  onOpenMenu: () => void;
  onScrollTop: () => void;
}

const TIME_KEYS: TimeOfDay[] = ['day', 'dusk', 'night'];
const SOUND_KEYS: AmbientSoundKey[] = ['mute', 'rain', 'breeze'];

/**
 * 固定极简悬浮顶栏（无实体背景框；滚动离开首屏顶部后仅叠加极轻顶部同色渐隐层防正文叠字）：
 * 左上：宽字距字标 L I N G  Y U A N + 日常陪伴 | 小小优等生
 * 右上：午后 · 余晖 · 台灯 + Web Audio 白噪音（静音/细雨/微风 + 3 根跳动声纹）+ M E N U
 */
export default function FloatingHeader({
  mode,
  timeOfDay,
  ambientSound,
  overDarkSection,
  onChangeMode,
  onChangeTime,
  onChangeSound,
  onOpenMenu,
  onScrollTop,
}: FloatingHeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const cycleSound = () => {
    const idx = SOUND_KEYS.indexOf(ambientSound);
    onChangeSound(SOUND_KEYS[(idx + 1) % SOUND_KEYS.length]);
  };

  const invertOverDarkroom = timeOfDay !== 'night' && overDarkSection;

  return (
    <header
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 px-4 py-4 transition-colors duration-300 sm:px-8 sm:py-5 lg:px-10 ${
        invertOverDarkroom ? 'header-darkroom-invert' : ''
      }`}
    >
      {/* 滚动后浮现的极轻同色羽化顶幕，无卡片框线，彻底避免正文从透明顶栏字后穿过 */}
      <div
        aria-hidden="true"
        className={`header-scroll-fade pointer-events-none absolute inset-x-0 top-0 -z-10 h-20 transition-opacity duration-500 ${
          scrolled ? 'opacity-95' : 'opacity-0'
        }`}
      />

      <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-2 sm:gap-4">
        {/* 左上：宽字距字标 + 双模式细下划线切换 */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-3 sm:gap-6">
          <button
            type="button"
            onClick={onScrollTop}
            className="whitespace-nowrap font-display text-xs font-medium uppercase tracking-[0.22em] text-ink transition-colors hover:text-cobalt sm:text-sm sm:tracking-[0.34em]"
          >
            LING YUAN
          </button>

          <span aria-hidden="true" className="hidden h-3 w-px bg-hairline-strong md:block" />

          <div
            role="group"
            aria-label="互动模式切换"
            className="hidden items-center gap-3.5 whitespace-nowrap text-[11px] tracking-[0.16em] md:flex"
          >
            <button
              type="button"
              onClick={() => onChangeMode('companion')}
              aria-pressed={mode === 'companion'}
              className={`whitespace-nowrap border-b pb-0.5 transition-colors ${
                mode === 'companion'
                  ? 'border-ink text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              日常陪伴
            </button>
            <span aria-hidden="true" className="text-ink-faint">
              |
            </span>
            <button
              type="button"
              onClick={() => onChangeMode('scholar')}
              aria-pressed={mode === 'scholar'}
              className={`whitespace-nowrap border-b pb-0.5 transition-colors ${
                mode === 'scholar'
                  ? 'border-nebula text-nebula'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              小小优等生
            </button>
          </div>
        </div>

        {/* 右上：光影切换 + 白噪音 + M E N U */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-2.5 sm:gap-6 lg:gap-7">
          {/* 光影：午后 · 余晖 · 台灯 */}
          <div
            role="group"
            aria-label="书房光影"
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] tracking-[0.08em] sm:gap-2.5 sm:tracking-[0.16em]"
          >
            {TIME_KEYS.map((key, idx) => {
              const active = timeOfDay === key;
              return (
                <span key={key} className="inline-flex items-center gap-1.5 sm:gap-2.5">
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-ink-faint">
                      ·
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => onChangeTime(key, getClickOriginFromEvent(e))}
                    aria-pressed={active}
                    className={`whitespace-nowrap border-b pb-0.5 transition-colors ${
                      active
                        ? key === 'night'
                          ? 'border-lampgold text-lampgold'
                          : 'border-cobalt text-cobalt'
                        : 'border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    {TIME_LABELS[key]}
                  </button>
                </span>
              );
            })}
          </div>

          <span aria-hidden="true" className="hidden h-3 w-px bg-hairline-strong md:block" />

          {/* 原生 Web Audio 环境白噪音开关 */}
          <div className="hidden shrink-0 items-center gap-2.5 whitespace-nowrap md:flex">
            <AudioWaveBars active={ambientSound !== 'mute'} />
            <div className="hidden items-center gap-1.5 text-[11px] tracking-[0.12em] xl:flex">
              {SOUND_KEYS.map((key, idx) => {
                const active = ambientSound === key;
                return (
                  <span key={key} className="inline-flex items-center gap-1.5">
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-ink-faint">
                        /
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onChangeSound(key)}
                      aria-pressed={active}
                      className={`whitespace-nowrap border-b pb-0.5 transition-colors ${
                        active
                          ? 'border-nebula text-ink'
                          : 'border-transparent text-ink-muted hover:text-ink'
                      }`}
                    >
                      {AMBIENT_SOUND_LABELS[key]}
                    </button>
                  </span>
                );
              })}
            </div>
            <button
              type="button"
              onClick={cycleSound}
              aria-label={`切换书房环境音，当前：${AMBIENT_SOUND_LABELS[ambientSound]}`}
              className="whitespace-nowrap border-b border-transparent pb-0.5 text-[11px] tracking-[0.14em] text-ink-muted transition-colors hover:border-ink hover:text-ink xl:hidden"
            >
              {AMBIENT_SOUND_LABELS[ambientSound]}
            </button>
          </div>

          <span aria-hidden="true" className="h-3 w-px bg-hairline-strong" />

          {/* 宽字距 M E N U 按钮 */}
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="打开全屏目录索引"
            className="group inline-flex shrink-0 items-center gap-2 whitespace-nowrap py-0.5 font-display text-[11px] font-medium uppercase tracking-[0.26em] text-ink transition-colors hover:text-nebula sm:gap-2.5 sm:text-[13px] sm:tracking-[0.34em]"
          >
            <span>MENU</span>
            <span className="flex flex-col items-end gap-[4px]" aria-hidden="true">
              <span className="block h-px w-4 bg-current transition-all duration-300 group-hover:w-5 sm:w-5 sm:group-hover:w-6" />
              <span className="block h-px w-2.5 bg-current transition-all duration-300 group-hover:w-4 sm:w-3.5 sm:group-hover:w-5" />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
