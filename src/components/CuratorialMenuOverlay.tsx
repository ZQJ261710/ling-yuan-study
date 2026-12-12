import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AMBIENT_SOUND_LABELS,
  CURATORIAL_SECTIONS,
  TIME_LABELS,
  type AmbientSoundKey,
  type SectionId,
  type StudyMode,
  type TimeOfDay,
} from '../data/lingyuanData';
import {
  getClickOriginFromEvent,
  type InkTransitionOrigin,
} from '../utils/themeTransition';
import { AudioWaveBars, CloseHairline, CrosshairMark } from './HairlineDecor';

interface CuratorialMenuOverlayProps {
  open: boolean;
  mode: StudyMode;
  timeOfDay: TimeOfDay;
  ambientSound: AmbientSoundKey;
  onClose: () => void;
  onNavigate: (id: SectionId) => void;
  onChangeMode: (mode: StudyMode) => void;
  onChangeTime: (time: TimeOfDay, origin?: InkTransitionOrigin) => void;
  onChangeSound: (sound: AmbientSoundKey) => void;
}

const TIME_KEYS: TimeOfDay[] = ['day', 'dusk', 'night'];
const SOUND_KEYS: AmbientSoundKey[] = ['mute', 'rain', 'breeze'];

/**
 * 全屏反色 MENU 索引遮罩（致敬 hoshimachi-suisei.jp）：
 * - 白天点开为深藏青夜幕，夜晚点开为象牙白画幕
 * - 左侧超大超宽字距 00 TOP ~ 05 NOTES，右侧悬停显示缩略预览与短句
 */
export default function CuratorialMenuOverlay({
  open,
  mode,
  timeOfDay,
  ambientSound,
  onClose,
  onNavigate,
  onChangeMode,
  onChangeTime,
  onChangeSound,
}: CuratorialMenuOverlayProps) {
  const [hoveredIndex, setHoveredIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const activePreview = CURATORIAL_SECTIONS[hoveredIndex] ?? CURATORIAL_SECTIONS[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="curatorial-menu"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[80] flex flex-col justify-between overflow-y-auto px-6 py-5 sm:px-10 sm:py-7 lg:px-14"
          style={{
            backgroundColor: 'var(--menu-bg)',
            color: 'var(--menu-ink)',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="全站策展索引目录"
        >
          {/* 顶栏：目录标识 + 右上角 C L O S E */}
          <div
            className="mx-auto flex w-full max-w-[1440px] items-center justify-between border-b pb-4"
            style={{ borderColor: 'var(--menu-line)' }}
          >
            <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.3em] opacity-70">
              <CrosshairMark className="h-2.5 w-2.5" />
              <span>ARCHIVE NO. 01 · INDEX</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="group inline-flex items-center gap-2.5 font-display text-xs uppercase tracking-[0.36em] transition-opacity hover:opacity-70 sm:text-sm"
            >
              <span>CLOSE</span>
              <CloseHairline className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-90" />
            </button>
          </div>

          {/* 主体：左超大锚点列表 + 右悬停预览与零源轻语 */}
          <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-10 py-8 lg:grid-cols-12 lg:gap-14">
            <nav aria-label="章节跳转" className="lg:col-span-7">
              <ul className="divide-y" style={{ borderColor: 'var(--menu-line)' }}>
                {CURATORIAL_SECTIONS.map((item, idx) => {
                  const isHovered = hoveredIndex === idx;
                  return (
                    <motion.li
                      key={item.id}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.42,
                        delay: 0.05 + idx * 0.045,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{ borderColor: 'var(--menu-line)' }}
                    >
                      <button
                        type="button"
                        onMouseEnter={() => setHoveredIndex(idx)}
                        onFocus={() => setHoveredIndex(idx)}
                        onClick={() => {
                          onClose();
                          window.setTimeout(() => onNavigate(item.id), 180);
                        }}
                        className="group flex w-full items-baseline justify-between gap-4 py-4 text-left transition-all sm:py-5"
                      >
                        <div className="flex min-w-0 items-baseline gap-4 sm:gap-6">
                          <span className="shrink-0 font-mono text-xs tracking-[0.22em] opacity-55 transition-opacity group-hover:opacity-100">
                            {item.index}
                          </span>
                          <span
                            className={`whitespace-nowrap font-display text-xl font-light uppercase tracking-[0.22em] transition-transform duration-300 sm:text-3xl sm:tracking-[0.3em] lg:text-[2.25rem] xl:text-[2.55rem] ${
                              isHovered ? 'translate-x-2' : 'translate-x-0'
                            }`}
                          >
                            {item.enTitle}
                          </span>
                        </div>
                        <span className="shrink-0 whitespace-nowrap font-mincho text-[11px] tracking-[0.16em] opacity-60 transition-opacity group-hover:opacity-100 sm:text-sm sm:tracking-[0.22em]">
                          {item.zhTitle}
                        </span>
                      </button>
                    </motion.li>
                  );
                })}
              </ul>
            </nav>

            {/* 右侧预览框（桌面端） */}
            <div className="hidden lg:col-span-5 lg:flex lg:flex-col lg:items-end">
              <div className="w-full max-w-[360px]">
                <div
                  className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.24em]"
                  style={{ color: 'var(--menu-muted)' }}
                >
                  <span>{activePreview.tag}</span>
                  <span>
                    {activePreview.index} / 05
                  </span>
                </div>

                <div
                  className="relative aspect-[4/5] w-full overflow-hidden border p-3"
                  style={{ borderColor: 'var(--menu-line)' }}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activePreview.id}
                      initial={{ opacity: 0, scale: 1.02 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      className="flex h-full w-full items-center justify-center bg-[#FAF8F0]/95 p-2"
                    >
                      <img
                        src={activePreview.previewSrc}
                        alt={activePreview.zhTitle}
                        className="h-full w-full object-contain"
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                <AnimatePresence mode="wait">
                  <motion.p
                    key={activePreview.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.25 }}
                    className="mt-4 font-mincho text-xs leading-7 tracking-[0.14em]"
                    style={{ color: 'var(--menu-muted)' }}
                  >
                    “{activePreview.whisper}”
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* 底部控制条（方便移动端与目录内直切模式 / 光影 / 环境音） */}
          <div
            className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t pt-4 text-[11px] tracking-[0.16em]"
            style={{ borderColor: 'var(--menu-line)', color: 'var(--menu-muted)' }}
          >
            <div className="flex flex-wrap items-center gap-5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onChangeMode('companion')}
                  className={`border-b pb-0.5 transition-opacity ${
                    mode === 'companion'
                      ? 'border-current opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                  style={{ color: 'var(--menu-ink)' }}
                >
                  日常陪伴
                </button>
                <span className="opacity-40">|</span>
                <button
                  type="button"
                  onClick={() => onChangeMode('scholar')}
                  className={`border-b pb-0.5 transition-opacity ${
                    mode === 'scholar'
                      ? 'border-current opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                  style={{ color: 'var(--menu-ink)' }}
                >
                  小小优等生
                </button>
              </div>

              <div className="flex items-center gap-2">
                {TIME_KEYS.map((key, idx) => (
                  <span key={key} className="inline-flex items-center gap-2">
                    {idx > 0 && <span className="opacity-35">·</span>}
                    <button
                      type="button"
                      onClick={(e) => onChangeTime(key, getClickOriginFromEvent(e))}
                      className={`border-b pb-0.5 transition-opacity ${
                        timeOfDay === key
                          ? 'border-current opacity-100'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                      style={{ color: 'var(--menu-ink)' }}
                    >
                      {TIME_LABELS[key]}
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <AudioWaveBars active={ambientSound !== 'mute'} />
                {SOUND_KEYS.map((key, idx) => (
                  <span key={key} className="inline-flex items-center gap-2">
                    {idx > 0 && <span className="opacity-35">/</span>}
                    <button
                      type="button"
                      onClick={() => onChangeSound(key)}
                      className={`border-b pb-0.5 transition-opacity ${
                        ambientSound === key
                          ? 'border-current opacity-100'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                      style={{ color: 'var(--menu-ink)' }}
                    >
                      {AMBIENT_SOUND_LABELS[key]}
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <span className="font-mono text-[10px] uppercase tracking-[0.26em] opacity-65">
              LING YUAN · SUNLIT STUDY CURATORIAL SITE
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
