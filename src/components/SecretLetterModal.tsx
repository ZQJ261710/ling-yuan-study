import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SECRET_NOTES } from '../data/lingyuanData';
import { CloseHairline } from './HairlineDecor';

interface SecretLetterModalProps {
  open: boolean;
  index: number;
  onChangeIndex: (next: number) => void;
  onClose: () => void;
}

export default function SecretLetterModal({
  open,
  index,
  onChangeIndex,
  onClose,
}: SecretLetterModalProps) {
  const note = SECRET_NOTES[index] ?? SECRET_NOTES[0];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="深蓝天鹅绒珍珠发夹下的秘密信笺"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md border border-hairline-strong bg-canvas p-6 text-ink sm:p-8"
          >
            {/* 极轻折痕 */}
            <div
              aria-hidden="true"
              className="letter-crease pointer-events-none absolute inset-x-0 top-1/2 h-3 -translate-y-1/2"
            />

            <div className="relative z-10 flex items-center justify-between border-b border-hairline pb-3">
              <span className="font-mincho text-xs tracking-[0.2em] text-ink">
                深蓝珍珠发夹 · 折起的纸条
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="折起收好"
                className="inline-flex items-center gap-1.5 text-xs text-ink-muted transition-colors hover:text-ink"
              >
                折起
                <CloseHairline className="h-3 w-3" />
              </button>
            </div>

            <div className="relative z-10 mt-5 space-y-3">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-ink-muted">
                <span>{note.dateLabel}</span>
                <span>
                  0{index + 1} / 0{SECRET_NOTES.length}
                </span>
              </div>
              <h3 className="font-mincho text-base font-medium tracking-[0.12em] text-ink">
                {note.title}
              </h3>
              <p className="text-[13px] leading-8 text-ink-secondary">{note.content}</p>
              <p className="pt-2 text-right font-hand text-lg text-nebula">{note.ps}</p>
            </div>

            <div className="relative z-10 mt-6 flex items-center justify-between border-t border-hairline pt-4 text-xs">
              <button
                type="button"
                onClick={() =>
                  onChangeIndex((index - 1 + SECRET_NOTES.length) % SECRET_NOTES.length)
                }
                className="font-mincho tracking-[0.14em] text-ink-secondary transition-colors hover:text-cobalt"
              >
                ← 上一封
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((index + 1) % SECRET_NOTES.length)}
                className="font-mincho tracking-[0.14em] text-ink-secondary transition-colors hover:text-cobalt"
              >
                下一封 →
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
