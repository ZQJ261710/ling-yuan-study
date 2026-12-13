import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
  overHeroMedia?: boolean;
  focusDimmed?: boolean;
  onChangeMode: (mode: StudyMode) => void;
  onChangeTime: (time: TimeOfDay, origin?: InkTransitionOrigin) => void;
  onChangeSound: (sound: AmbientSoundKey) => void;
  onOpenMenu: () => void;
  onScrollTop: () => void;
}

const TIME_KEYS: TimeOfDay[] = ['day', 'dusk', 'night'];
const SOUND_KEYS: AmbientSoundKey[] = ['mute', 'rain', 'breeze'];

/**
 * 减法重构后的固定极简悬浮顶栏 — 严格只保留 3 组清晰视觉锚点：
 * 1. 左：品牌字标 LING YUAN
 * 2. 中偏左：高辨识度主视图切换 日常陪伴 | 小小优等生
 * 3. 右：轻量「环境（光影/白噪音）」收纳浮层按钮（附播音时快捷静音声波）+ MENU
 */
export default function FloatingHeader({
  mode,
  timeOfDay,
  ambientSound,
  overDarkSection,
  overHeroMedia = false,
  focusDimmed = false,
  onChangeMode,
  onChangeTime,
  onChangeSound,
  onOpenMenu,
  onScrollTop,
}: FloatingHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [envOpen, setEnvOpen] = useState(false);
  const lastSoundRef = useRef<Exclude<AmbientSoundKey, 'mute'>>('rain');
  const popoverRef = useRef<HTMLDivElement>(null);

  if (ambientSound !== 'mute') {
    lastSoundRef.current = ambientSound;
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!envOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setEnvOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEnvOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [envOpen]);

  const toggleQuickMute = () => {
    if (ambientSound !== 'mute') {
      onChangeSound('mute');
    } else {
      onChangeSound(lastSoundRef.current);
    }
  };

  const invertOverDarkroom = !overHeroMedia && timeOfDay !== 'night' && overDarkSection;
  const shouldDim = focusDimmed && !envOpen;

  return (
    <header
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 px-4 py-3 transition-all duration-400 sm:px-8 sm:py-3.5 lg:px-10 ${
        overHeroMedia ? 'header-over-summer' : invertOverDarkroom ? 'header-darkroom-invert' : ''
      } ${shouldDim ? 'opacity-[0.18] hover:opacity-100 focus-within:opacity-100' : 'opacity-100'}`}
    >
      {/* 盛夏满屏首屏上方：极柔和顶部暗色渐变托底，保证象牙白字 100% 清晰 */}
      {overHeroMedia ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b from-[#061024]/70 via-[#061024]/30 to-transparent"
        />
      ) : (
        <div
          aria-hidden="true"
          className={`header-scroll-fade pointer-events-none absolute inset-x-0 top-0 -z-10 h-20 transition-opacity duration-500 ${
            scrolled ? 'opacity-95' : 'opacity-0'
          }`}
        />
      )}

      <div className="mx-auto flex max-w-[1640px] items-center justify-between gap-3">
        {/* 锚点 1 + 2：品牌字标 + 分段式高可示性双视图切换器 */}
        <div className="pointer-events-auto flex min-w-0 items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={onScrollTop}
            className="shrink-0 whitespace-nowrap font-display text-[13px] font-medium uppercase tracking-[0.24em] text-ink transition-colors hover:text-cobalt sm:text-sm sm:tracking-[0.32em]"
          >
            LING YUAN
          </button>

          <nav
            aria-label="主视图切换"
            className="relative hidden items-center border border-hairline-strong bg-paper-inset/90 whitespace-nowrap sm:flex"
          >
            <button
              type="button"
              onClick={() => onChangeMode('companion')}
              aria-current={mode === 'companion' ? 'page' : undefined}
              className={`relative z-10 whitespace-nowrap px-3.5 py-1.5 font-mincho text-[13px] tracking-[0.14em] transition-colors ${
                mode === 'companion'
                  ? 'font-medium text-canvas'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {mode === 'companion' && (
                <motion.span
                  layoutId="header-mode-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 -z-10 bg-ink"
                />
              )}
              日常陪伴
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('scholar')}
              aria-current={mode === 'scholar' ? 'page' : undefined}
              className={`relative z-10 whitespace-nowrap border-l border-hairline-strong px-3.5 py-1.5 font-mincho text-[13px] tracking-[0.14em] transition-colors ${
                mode === 'scholar'
                  ? 'font-medium text-[var(--cta-primary-ink)]'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {mode === 'scholar' && (
                <motion.span
                  layoutId="header-mode-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 -z-10"
                  style={{ backgroundColor: 'var(--cta-primary-bg)' }}
                />
              )}
              小小优等生
            </button>
          </nav>
        </div>

        {/* 锚点 3：收纳式「环境」轻量浮层 + MENU */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-3 sm:gap-5">
          {/* 快捷声波图标（播放时直接一键静音，静音时可一键恢复上次白噪音） */}
          <button
            type="button"
            onClick={toggleQuickMute}
            aria-label={
              ambientSound !== 'mute'
                ? `快捷静音（当前：${AMBIENT_SOUND_LABELS[ambientSound]}）`
                : '快捷开启白噪音'
            }
            title={
              ambientSound !== 'mute'
                ? `点击静音（${AMBIENT_SOUND_LABELS[ambientSound]}）`
                : '点击开启书房白噪音'
            }
            className="inline-flex h-7 w-7 items-center justify-center transition-opacity hover:opacity-100"
          >
            <AudioWaveBars active={ambientSound !== 'mute'} />
          </button>

          {/* 「环境」收纳按钮与无圆角极简浮层 */}
          <div ref={popoverRef} className="relative">
            <button
              type="button"
              onClick={() => setEnvOpen((v) => !v)}
              aria-expanded={envOpen}
              aria-haspopup="dialog"
              className={`ink-link-underline inline-flex items-center gap-1.5 whitespace-nowrap pb-0.5 text-[13px] tracking-[0.12em] transition-colors ${
                envOpen ? 'text-cobalt' : 'text-ink hover:text-cobalt'
              }`}
            >
              <span className="font-mincho">环境</span>
              <span className="font-mono text-[12px] text-ink-muted">
                · {TIME_LABELS[timeOfDay]}
              </span>
            </button>

            <AnimatePresence>
              {envOpen && (
                <motion.div
                  key="env-popover"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  role="dialog"
                  aria-label="书房光影与白噪音设置"
                  className="absolute right-0 top-full mt-3 w-[236px] border border-ink/40 bg-paper-card p-4 text-ink"
                >
                  {/* 光影设置（保留精确点击坐标墨水扩散） */}
                  <div>
                    <p className="font-mono text-[11.5px] uppercase tracking-[0.2em] text-ink-muted">
                      LIGHTING · 光影
                    </p>
                    <div className="mt-2.5 grid grid-cols-3 border border-hairline-strong">
                      {TIME_KEYS.map((key, idx) => {
                        const active = timeOfDay === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={(e) => onChangeTime(key, getClickOriginFromEvent(e))}
                            aria-pressed={active}
                            className={`py-2 text-center font-mincho text-[13px] tracking-[0.12em] transition-colors ${
                              idx > 0 ? 'border-l border-hairline-strong' : ''
                            } ${
                              active
                                ? 'bg-ink font-medium text-canvas'
                                : 'text-ink-secondary hover:bg-surface hover:text-ink'
                            }`}
                          >
                            {TIME_LABELS[key]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 白噪音设置 */}
                  <div className="mt-4 border-t border-hairline pt-3.5">
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-[11.5px] uppercase tracking-[0.2em] text-ink-muted">
                        AMBIENT · 白噪音
                      </p>
                      <AudioWaveBars active={ambientSound !== 'mute'} />
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 border border-hairline-strong">
                      {SOUND_KEYS.map((key, idx) => {
                        const active = ambientSound === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => onChangeSound(key)}
                            aria-pressed={active}
                            className={`py-2 text-center font-mincho text-[13px] tracking-[0.12em] transition-colors ${
                              idx > 0 ? 'border-l border-hairline-strong' : ''
                            } ${
                              active
                                ? 'bg-ink font-medium text-canvas'
                                : 'text-ink-secondary hover:bg-surface hover:text-ink'
                            }`}
                          >
                            {AMBIENT_SOUND_LABELS[key]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <span aria-hidden="true" className="h-3 w-px bg-hairline-strong" />

          {/* 宽字距 MENU 按钮 */}
          <button
            type="button"
            onClick={() => {
              setEnvOpen(false);
              onOpenMenu();
            }}
            aria-label="打开全屏目录索引"
            className="group inline-flex shrink-0 items-center gap-2 whitespace-nowrap py-0.5 font-display text-[13px] font-medium uppercase tracking-[0.24em] text-ink transition-colors hover:text-nebula sm:gap-2.5 sm:tracking-[0.32em]"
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
