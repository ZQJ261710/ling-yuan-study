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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/28 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="深蓝天鹅绒珍珠发夹下的秘密信笺"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="paper-surface ruled-sheet relative w-full max-w-md border border-ink/30 bg-paper-light p-6 shadow-[0_20px_44px_-16px_rgba(78,56,36,0.28)] sm:p-8"
          >
            {/* Subtle Folded Paper Horizontal Crease */}
            <div
              aria-hidden="true"
              className="letter-crease pointer-events-none absolute inset-x-0 top-1/2 h-3 -translate-y-1/2"
            />

            {/* Minimal Top Ribbon Header */}
            <div className="relative z-10 flex items-center justify-between border-b border-ink/20 pb-3">
              <span className="font-serif text-xs tracking-[0.18em] text-ink">
                深蓝珍珠发夹 · 折起的纸条
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="折起收好"
                className="inline-flex items-center gap-1 text-xs text-ink-muted transition-colors hover:text-ink"
              >
                折起
                <CloseHairline className="h-3 w-3" />
              </button>
            </div>

            <div className="relative z-10 mt-4 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-ink-muted">
                <span>{note.dateLabel}</span>
                <span>
                  {index + 1} / {SECRET_NOTES.length}
                </span>
              </div>
              <h3 className="font-serif text-base font-semibold text-ink">{note.title}</h3>
              <p className="text-[13px] leading-8 text-ink-soft">{note.content}</p>
              <p className="pt-2 text-right font-hand text-lg text-nebula-deep">{note.ps}</p>
            </div>

            {/* Quiet Pagination */}
            <div className="relative z-10 mt-6 flex items-center justify-between border-t border-dashed border-ink/20 pt-3.5 text-xs">
              <button
                type="button"
                onClick={() =>
                  onChangeIndex((index - 1 + SECRET_NOTES.length) % SECRET_NOTES.length)
                }
                className="font-serif tracking-[0.1em] text-ink-soft transition-colors hover:text-nebula-deep"
              >
                ← 上一封
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((index + 1) % SECRET_NOTES.length)}
                className="font-serif tracking-[0.1em] text-ink-soft transition-colors hover:text-nebula-deep"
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
