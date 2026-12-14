import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AMBIENT_SOUND_LABELS,
  HOME_PLATES,
  POMODORO_SCHEMES,
  TIME_LABELS,
  formatPomodoroClock,
  type AmbientSoundKey,
  type DeskTask,
  type PomodoroPhase,
  type PomodoroSchemeKey,
  type TimeOfDay,
} from '../data/lingyuanData';
import {
  getClickOriginFromEvent,
  type InkTransitionOrigin,
} from '../utils/themeTransition';
import { AudioWaveBars } from './HairlineDecor';
import HeroKomorebiLayer from './HeroKomorebiLayer';

interface ImmersiveFocusOverlayProps {
  open: boolean;
  timeOfDay: TimeOfDay;
  ambientSound: AmbientSoundKey;
  scheme: PomodoroSchemeKey;
  phase: PomodoroPhase;
  cycleCompleted: number;
  secondsLeft: number;
  totalSeconds: number;
  running: boolean;
  whisper: string;
  activeTask: DeskTask | null;
  onToggleRun: () => void;
  onSkipPhase: () => void;
  onChangeTime: (time: TimeOfDay, origin?: InkTransitionOrigin) => void;
  onChangeSound: (sound: AmbientSoundKey) => void;
  onClose: () => void;
}

const TIME_KEYS: TimeOfDay[] = ['day', 'dusk', 'night'];
const SOUND_KEYS: AmbientSoundKey[] = ['mute', 'rain', 'breeze'];

/**
 * 一键「沉浸伴学」全屏视图（Study With Me）：
 * - 隐藏顶栏、跑马灯与所有多余元素，锁定滚动
 * - 屏幕仅保留左侧极大衬线倒计时、4 颗周期墨点、当前任务与 1px 进度线 + 右侧大幅安静写字的零源
 * - 底部极低透明度悬停控制条（暂停 / 跳过 / 光影 / 白噪音 / 退出沉浸），支持 Esc 退出
 */
export default function ImmersiveFocusOverlay({
  open,
  timeOfDay,
  ambientSound,
  scheme,
  phase,
  cycleCompleted,
  secondsLeft,
  totalSeconds,
  running,
  whisper,
  activeTask,
  onToggleRun,
  onSkipPhase,
  onChangeTime,
  onChangeSound,
  onClose,
}: ImmersiveFocusOverlayProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  const isNight = timeOfDay === 'night';
  const progress =
    totalSeconds > 0 ? Math.min(1, Math.max(0, (totalSeconds - secondsLeft) / totalSeconds)) : 0;
  const filledDotCount =
    phase === 'longBreak' ? 4 : Math.min(4, Math.max(0, cycleCompleted % 4));
  const schemeCfg = POMODORO_SCHEMES[scheme];

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="immersive-study-with-me"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[92] grid h-[100dvh] w-screen grid-rows-[minmax(0,1fr)_auto] overflow-hidden bg-canvas text-ink"
          role="dialog"
          aria-modal="true"
          aria-label="沉浸伴学全屏专注视图"
        >
          <HeroKomorebiLayer timeOfDay={timeOfDay} />

          {/* 主舞台：左极大号衬线倒计时 + 右大幅安静写字零源 */}
          <div className="relative z-20 mx-auto grid h-full min-h-0 w-full max-w-[1520px] grid-cols-1 items-center gap-8 px-6 py-8 sm:px-12 md:grid-cols-[minmax(0,46%)_minmax(0,54%)] md:gap-12">
            {/* 左：极大号倒计时、4 颗周期墨点、当前任务与 1px 进度线 */}
            <div className="order-2 flex flex-col justify-center md:order-1">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  {[0, 1, 2, 3].map((dotIdx) => {
                    const filled = dotIdx < filledDotCount;
                    return (
                      <span
                        key={dotIdx}
                        className="block h-2.5 w-2.5 rounded-full border transition-colors"
                        style={{
                          borderColor: isNight ? '#8CB2F5' : '#1B3578',
                          backgroundColor: filled
                            ? isNight
                              ? '#8CB2F5'
                              : '#1B3578'
                            : 'transparent',
                        }}
                      />
                    );
                  })}
                </div>
                <span className="font-mono text-[11px] uppercase tracking-[0.24em] text-ink-muted">
                  {schemeCfg.label} ·{' '}
                  {phase === 'focus'
                    ? `第 ${Math.min(4, filledDotCount + 1)}/4 轮`
                    : phase === 'longBreak'
                      ? '长休中'
                      : '短休中'}
                </span>
              </div>

              <div
                className="mt-5 select-none font-display font-light leading-none tracking-[0.04em] text-ink"
                style={{
                  fontSize: 'clamp(4.5rem, 10.5vw, 9.2rem)',
                  fontVariantNumeric: 'lining-nums tabular-nums',
                  fontFeatureSettings: '"lnum" 1, "tnum" 1',
                }}
              >
                {formatPomodoroClock(secondsLeft)}
              </div>

              <div className="mt-6 h-px w-full max-w-[480px] bg-hairline">
                <div
                  className="h-full transition-transform duration-500 ease-out"
                  style={{
                    backgroundColor: isNight ? '#8CB2F5' : '#1B3578',
                    transform: `scaleX(${progress})`,
                    transformOrigin: 'left',
                  }}
                />
              </div>

              {activeTask && (
                <p className="mt-5 max-w-[480px] font-mincho text-sm tracking-[0.14em] text-ink">
                  {activeTask.text}
                </p>
              )}

              <p className="mt-3 max-w-[460px] font-mincho text-xs tracking-[0.1em] text-ink-muted">
                “{whisper}”
              </p>
            </div>

            {/* 右：大幅安静写字的零源 */}
            <div className="order-1 flex h-full min-h-0 items-center justify-center md:order-2 md:justify-end">
              <div className="relative aspect-[4/5] w-[min(70vw,300px)] md:h-[86%] md:w-auto">
                {isNight && (
                  <div
                    aria-hidden="true"
                    className="night-plate-halo pointer-events-none absolute -inset-6"
                  />
                )}
                <img
                  src={HOME_PLATES.study.src}
                  alt={HOME_PLATES.study.alt}
                  loading="lazy"
                  decoding="async"
                  className={`relative h-full w-full select-none object-contain ${
                    isNight ? 'plate-blend-night' : 'plate-blend-day-ivory'
                  }`}
                  draggable={false}
                />
              </div>
            </div>
          </div>

          {/* 底部极低透明度悬停控制条 */}
          <div className="relative z-30 border-t border-hairline bg-canvas px-6 py-3.5 opacity-30 transition-opacity duration-300 focus-within:opacity-100 hover:opacity-100 sm:px-10">
            <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-4 text-[11px] tracking-[0.16em]">
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={onToggleRun}
                  className="border-b border-ink pb-0.5 font-mincho text-ink hover:border-cobalt hover:text-cobalt"
                >
                  {running ? '暂停' : '继续'}
                </button>
                <button
                  type="button"
                  onClick={onSkipPhase}
                  className="font-mincho text-ink-muted hover:text-ink"
                >
                  跳过本段
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                {/* 光影切换（保留点击坐标墨水扩散） */}
                <div className="flex items-center gap-2">
                  {TIME_KEYS.map((key, idx) => (
                    <span key={key} className="inline-flex items-center gap-2">
                      {idx > 0 && <span className="text-ink-faint">·</span>}
                      <button
                        type="button"
                        onClick={(e) => onChangeTime(key, getClickOriginFromEvent(e))}
                        className={`border-b pb-0.5 ${
                          timeOfDay === key
                            ? 'border-cobalt text-cobalt'
                            : 'border-transparent text-ink-muted hover:text-ink'
                        }`}
                      >
                        {TIME_LABELS[key]}
                      </button>
                    </span>
                  ))}
                </div>

                <span aria-hidden="true" className="hidden h-3 w-px bg-hairline-strong sm:block" />

                {/* 白噪音 */}
                <div className="hidden items-center gap-2 sm:flex">
                  <AudioWaveBars active={ambientSound !== 'mute'} />
                  {SOUND_KEYS.map((key, idx) => (
                    <span key={key} className="inline-flex items-center gap-1.5">
                      {idx > 0 && <span className="text-ink-faint">/</span>}
                      <button
                        type="button"
                        onClick={() => onChangeSound(key)}
                        className={`border-b pb-0.5 ${
                          ambientSound === key
                            ? 'border-nebula text-ink'
                            : 'border-transparent text-ink-muted hover:text-ink'
                        }`}
                      >
                        {AMBIENT_SOUND_LABELS[key]}
                      </button>
                    </span>
                  ))}
                </div>

                <span aria-hidden="true" className="h-3 w-px bg-hairline-strong" />

                <button
                  type="button"
                  onClick={onClose}
                  className="border-b border-ink pb-0.5 font-mincho text-ink hover:border-nebula hover:text-nebula"
                >
                  退出沉浸 <span className="font-mono text-[10px] text-ink-faint">ESC</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
