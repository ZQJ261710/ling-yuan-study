import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AMBIENT_SOUND_LABELS,
  COMPANION_SECTIONS,
  SCHOLAR_SECTIONS,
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
  onNavigate: (id: SectionId, targetView: StudyMode) => void;
  onChangeMode: (mode: StudyMode) => void;
  onChangeTime: (time: TimeOfDay, origin?: InkTransitionOrigin) => void;
  onChangeSound: (sound: AmbientSoundKey) => void;
}

const TIME_KEYS: TimeOfDay[] = ['day', 'dusk', 'night'];
const SOUND_KEYS: AmbientSoundKey[] = ['mute', 'rain', 'breeze'];

/**
 * 全屏反色 MENU 动态视图目录：
 * - 自动匹配当前视图（日常陪伴 / 小小优等生），绝不出现跨视图死链
 * - 可在目录内直接切换浏览另一套视图并一键跨视图直达目标章节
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
  const [browsingView, setBrowsingView] = useState<StudyMode>(mode);
  const [hoveredIndex, setHoveredIndex] = useState(0);

  // 每次打开目录时默认对齐当前所处的主视图
  useEffect(() => {
    if (open) {
      setBrowsingView(mode);
      setHoveredIndex(0);
    }
  }, [open, mode]);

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

  const sections = browsingView === 'companion' ? COMPANION_SECTIONS : SCHOLAR_SECTIONS;
  const activePreview = sections[hoveredIndex] ?? sections[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="curatorial-menu"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[80] flex flex-col justify-between overflow-y-auto px-6 py-5 sm:px-10 sm:py-7 lg:px-14"
          style={{
            backgroundColor: 'var(--menu-bg)',
            color: 'var(--menu-ink)',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="全站策展索引目录"
        >
          {/* 顶栏：视图目录切换 + 右上角 CLOSE */}
          <div
            className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 border-b pb-4"
            style={{ borderColor: 'var(--menu-line)' }}
          >
            <div className="flex flex-wrap items-center gap-5">
              <div className="hidden items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.28em] opacity-65 sm:flex">
                <CrosshairMark className="h-2.5 w-2.5" />
                <span>DIRECTORY</span>
              </div>

              <div
                role="tablist"
                aria-label="目录视图切换"
                className="flex items-center gap-3 text-xs tracking-[0.14em] sm:gap-4 sm:tracking-[0.18em]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={browsingView === 'companion'}
                  onClick={() => {
                    setBrowsingView('companion');
                    setHoveredIndex(0);
                  }}
                  className={`whitespace-nowrap border-b pb-1 font-mincho transition-opacity ${
                    browsingView === 'companion'
                      ? 'border-current opacity-100'
                      : 'border-transparent opacity-55 hover:opacity-90'
                  }`}
                >
                  日常陪伴<span className="hidden sm:inline"> · 展览档案</span>
                </button>
                <span className="opacity-35">/</span>
                <button
                  type="button"
                  role="tab"
                  aria-selected={browsingView === 'scholar'}
                  onClick={() => {
                    setBrowsingView('scholar');
                    setHoveredIndex(0);
                  }}
                  className={`whitespace-nowrap border-b pb-1 font-mincho transition-opacity ${
                    browsingView === 'scholar'
                      ? 'border-current opacity-100'
                      : 'border-transparent opacity-55 hover:opacity-90'
                  }`}
                >
                  小小优等生<span className="hidden sm:inline"> · 专注工作台</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-xs uppercase tracking-[0.36em] transition-opacity hover:opacity-70 sm:text-sm"
            >
              <span>CLOSE</span>
              <CloseHairline className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-90" />
            </button>
          </div>

          {/* 主体：左动态视图章节列表 + 右预览图与短句 */}
          <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-10 py-8 lg:grid-cols-12 lg:gap-14">
            <nav aria-label="章节跳转" className="lg:col-span-7">
              <ul className="divide-y" style={{ borderColor: 'var(--menu-line)' }}>
                {sections.map((item, idx) => {
                  const isHovered = hoveredIndex === idx;
                  return (
                    <motion.li
                      key={`${browsingView}-${item.id}`}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.35,
                        delay: 0.03 + idx * 0.04,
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
                          onNavigate(item.id, item.view);
                        }}
                        className="group flex w-full items-baseline justify-between gap-4 py-4 text-left transition-all sm:py-5"
                      >
                        <div className="flex min-w-0 items-baseline gap-4 sm:gap-6">
                          <span className="shrink-0 font-mono text-xs tracking-[0.22em] opacity-55 transition-opacity group-hover:opacity-100">
                            {item.index}
                          </span>
                          <span
                            className={`whitespace-nowrap font-display text-xl font-light uppercase tracking-[0.2em] transition-transform duration-300 sm:text-3xl sm:tracking-[0.28em] lg:text-[2.2rem] xl:text-[2.5rem] ${
                              isHovered ? 'translate-x-2' : 'translate-x-0'
                            }`}
                          >
                            {item.enTitle}
                          </span>
                        </div>
                        <span className="shrink-0 whitespace-nowrap font-mincho text-[11px] tracking-[0.16em] opacity-65 transition-opacity group-hover:opacity-100 sm:text-sm sm:tracking-[0.22em]">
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
              <div className="w-full max-w-[350px]">
                <div
                  className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.24em]"
                  style={{ color: 'var(--menu-muted)' }}
                >
                  <span>{activePreview.tag}</span>
                  <span>
                    {activePreview.index} / 0{sections.length - 1}
                  </span>
                </div>

                <div
                  className="relative aspect-[4/5] w-full overflow-hidden border p-3"
                  style={{ borderColor: 'var(--menu-line)' }}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${browsingView}-${activePreview.id}`}
                      initial={{ opacity: 0, scale: 1.02 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="flex h-full w-full items-center justify-center bg-[#FAF8F0]/95 p-2"
                    >
                      <img
                        src={activePreview.previewSrc}
                        alt={activePreview.zhTitle}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain"
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                <AnimatePresence mode="wait">
                  <motion.p
                    key={`${browsingView}-${activePreview.id}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.24 }}
                    className="mt-4 font-mincho text-xs leading-7 tracking-[0.14em]"
                    style={{ color: 'var(--menu-muted)' }}
                  >
                    “{activePreview.whisper}”
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* 底部共享控制条（全局光影与白噪音全程不断线） */}
          <div
            className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t pt-4 text-[11px] tracking-[0.16em]"
            style={{ borderColor: 'var(--menu-line)', color: 'var(--menu-muted)' }}
          >
            <div className="flex flex-wrap items-center gap-5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onChangeMode('companion');
                    onClose();
                  }}
                  className={`border-b pb-0.5 transition-opacity ${
                    mode === 'companion'
                      ? 'border-current opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                  style={{ color: 'var(--menu-ink)' }}
                >
                  进入日常陪伴
                </button>
                <span className="opacity-40">|</span>
                <button
                  type="button"
                  onClick={() => {
                    onChangeMode('scholar');
                    onClose();
                  }}
                  className={`border-b pb-0.5 transition-opacity ${
                    mode === 'scholar'
                      ? 'border-current opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                  style={{ color: 'var(--menu-ink)' }}
                >
                  进入小小优等生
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
              LING YUAN · SUNLIT STUDY
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
