import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  DAILY_QUIZZES,
  DESK_PROP_ACTIONS,
  SCHOLAR_ACTIONS,
  SITE_META,
  type DadNote,
  type DeskItemKey,
  type ScholarActionKey,
  type StudyDialogue,
  type StudyMode,
} from '../data/lingyuanData';
import EditorialSectionHeader from './EditorialSectionHeader';
import { AhogeMoodMark } from './HairlineDecor';

interface StudySectionProps {
  mode: StudyMode;
  dialogue: StudyDialogue;
  quizIdx: number;
  selectedOption: number | null;
  lastNoteReceipt: DadNote | null;
  onFeedItem: (key: DeskItemKey) => void;
  onScholarAction: (key: ScholarActionKey) => void;
  onSelectQuizOption: (idx: number) => void;
  onNextQuiz: () => void;
  onSubmitDadNote: (content: string) => void;
  onOpenSecretLetter: () => void;
}

/**
 * 01 STUDY · 零源的书房
 * 左栏：无边界头像、1px 呆毛折线、直接开口台词 + 随模式切换的 4 项互动触发器
 * 右栏：源源的每日一题 + 给书房留一张纸条（邮戳归档同步 05 NOTES）
 */
export default function StudySection({
  mode,
  dialogue,
  quizIdx,
  selectedOption,
  lastNoteReceipt,
  onFeedItem,
  onScholarAction,
  onSelectQuizOption,
  onNextQuiz,
  onSubmitDadNote,
  onOpenSecretLetter,
}: StudySectionProps) {
  const [noteInput, setNoteInput] = useState('');

  const quiz = useMemo(() => DAILY_QUIZZES[quizIdx] ?? DAILY_QUIZZES[0], [quizIdx]);
  const isAnswered = selectedOption !== null;
  const isCorrect = selectedOption === quiz.correctIndex;

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = noteInput.trim();
    if (!cleaned) return;
    onSubmitDadNote(cleaned);
    setNoteInput('');
  };

  return (
    <section
      id="section-study"
      className="relative mx-auto w-full max-w-[1380px] scroll-mt-20 px-6 py-24 sm:px-10 md:py-32 lg:px-14"
    >
      <EditorialSectionHeader
        index="01"
        spacedEn="STUDY"
        zhTitle="零源的书房"
        subtitle="日常对话、每日一题与书桌纸条"
      />

      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
        {/* 左栏：零边界对话 + 随双模式整套切换的 4 项触发器 */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col justify-between lg:col-span-6 lg:border-r lg:border-hairline lg:pr-14"
        >
          <div>
            {/* 精巧头像 + 零源 + 1px 呆毛线稿 */}
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden border border-hairline-strong p-0.5">
                <img
                  src={SITE_META.avatar}
                  alt="零源头像"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-mincho text-lg tracking-[0.26em] text-ink">零源</h3>
                  <AhogeMoodMark mood={dialogue.mood} />
                </div>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.24em] text-ink-faint">
                  {mode === 'scholar' ? 'SCHOLAR · 专注陪伴' : 'LING YUAN · SUNLIT STUDY'}
                </p>
              </div>
            </div>

            {/* 直接开口台词（严格无第三人称小说旁白、无状态说明书） */}
            <div className="mt-8 min-h-[126px]">
              <AnimatePresence mode="wait">
                <motion.p
                  key={dialogue.line}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="font-mincho text-base leading-9 tracking-[0.06em] text-ink sm:text-[17px]"
                >
                  “{dialogue.line}”
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          {/* 随模式整套切换的 4 项细线互动触发器 */}
          <div className="mt-10 border-t border-hairline pt-6">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.24em] text-ink-faint">
              {mode === 'scholar' ? 'SCHOLAR TOOLS · 专注协作' : 'STUDY TABLE · 书桌互动'}
            </p>

            {mode === 'companion' ? (
              <div className="grid grid-cols-2 border-y border-hairline sm:grid-cols-4">
                {DESK_PROP_ACTIONS.map((item, idx) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onFeedItem(item.key)}
                    className={`group relative py-3.5 text-center font-mincho text-xs tracking-[0.16em] text-ink-secondary transition-colors hover:bg-surface hover:text-ink ${
                      idx % 2 === 1 ? 'border-l border-hairline' : ''
                    } ${idx >= 2 ? 'border-t border-hairline sm:border-l sm:border-t-0' : ''}`}
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-4 bottom-0 h-px scale-x-0 bg-cobalt transition-transform duration-300 group-hover:scale-x-100"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 border-y border-hairline sm:grid-cols-4">
                {SCHOLAR_ACTIONS.map((item, idx) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onScholarAction(item.key)}
                    className={`group relative py-3.5 text-center font-mincho text-xs tracking-[0.14em] text-ink-secondary transition-colors hover:bg-surface hover:text-ink ${
                      idx % 2 === 1 ? 'border-l border-hairline' : ''
                    } ${idx >= 2 ? 'border-t border-hairline sm:border-l sm:border-t-0' : ''}`}
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-4 bottom-0 h-px scale-x-0 bg-nebula transition-transform duration-300 group-hover:scale-x-100"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between text-[11px] text-ink-muted">
              <span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                {mode === 'scholar' ? 'SYNCED WITH FOCUS TIMER' : 'DESK COMPANION'}
              </span>
              <button
                type="button"
                onClick={onOpenSecretLetter}
                className="border-b border-transparent pb-0.5 font-mincho tracking-[0.14em] text-ink-muted transition-colors hover:border-nebula hover:text-nebula"
              >
                翻看珍珠发夹下折起的纸条 →
              </button>
            </div>
          </div>
        </motion.div>

        {/* 右栏：双微互动（每日一题 + 给书房留一张纸条） */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-12 lg:col-span-6"
        >
          {/* 上：源源的每日一题 */}
          <div>
            <div className="flex items-baseline justify-between gap-4 border-b border-hairline pb-3">
              <div className="flex items-baseline gap-3">
                <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                  源源的每日一题
                </h3>
                <span className="font-mono text-[10px] tracking-[0.18em] text-cobalt">
                  {quiz.category} · {String(quizIdx + 1).padStart(2, '0')}/
                  {String(DAILY_QUIZZES.length).padStart(2, '0')}
                </span>
              </div>
              <button
                type="button"
                onClick={onNextQuiz}
                className="border-b border-transparent pb-0.5 text-xs tracking-[0.16em] text-ink-muted transition-colors hover:border-ink hover:text-ink"
              >
                换一题 →
              </button>
            </div>

            <p className="mt-4 text-sm leading-7 text-ink-secondary">{quiz.question}</p>

            <div className="mt-4 divide-y divide-hairline border-y border-hairline">
              {quiz.options.map((opt, idx) => {
                const prefix = ['A', 'B', 'C'][idx] ?? String(idx + 1);
                const chosen = selectedOption === idx;
                const rightOpt = idx === quiz.correctIndex;
                let stateClass = 'text-ink-secondary hover:bg-surface hover:text-ink';
                if (isAnswered) {
                  if (rightOpt) {
                    stateClass = 'bg-surface text-cobalt font-medium';
                  } else if (chosen && !rightOpt) {
                    stateClass = 'text-blush line-through opacity-80';
                  } else {
                    stateClass = 'text-ink-faint';
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => onSelectQuizOption(idx)}
                    className={`flex w-full items-baseline gap-3 px-2 py-2.5 text-left text-[13px] transition-colors ${stateClass}`}
                  >
                    <span className="font-mono text-[11px] tracking-[0.16em] opacity-70">
                      {prefix}.
                    </span>
                    <span className="flex-1 leading-6">{opt}</span>
                    {isAnswered && rightOpt && (
                      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-cobalt">
                        CORRECT
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {isAnswered ? (
                <motion.div
                  key={`ans-${quiz.id}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-3.5 border-l border-cobalt pl-3.5 text-xs leading-6 text-ink-secondary"
                >
                  <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.18em] text-cobalt">
                    {isCorrect ? '答对了' : '解析'}
                  </span>
                  {isCorrect ? quiz.correctReply : quiz.wrongExplanation}
                </motion.div>
              ) : (
                <p className="mt-3 font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                  任选一项查看解析
                </p>
              )}
            </AnimatePresence>
          </div>

          {/* 下：给书房留一张纸条 */}
          <div className="border-t border-hairline pt-10">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                给书房留一张纸条
              </h3>
              <span className="font-mono text-[10px] tracking-[0.16em] text-ink-faint">
                盖当日邮戳收入 05 NOTES
              </span>
            </div>

            <form onSubmit={handleNoteSubmit} className="mt-5 flex items-end gap-4">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                maxLength={120}
                placeholder="记一句今天的事，或者留张纸条在桌角……"
                aria-label="给零源留一张纸条"
                className="flex-1 border-b border-hairline-strong bg-transparent pb-2 text-sm text-ink placeholder:text-ink-faint focus:border-cobalt focus:outline-none"
              />
              <button
                type="submit"
                disabled={!noteInput.trim()}
                className="shrink-0 border border-hairline-strong px-5 py-2 font-mincho text-xs tracking-[0.22em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-canvas disabled:opacity-35"
              >
                投递
              </button>
            </form>

            {lastNoteReceipt && (
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-l border-nebula pl-3.5 text-xs text-ink-muted">
                <span>
                  已盖 <span className="font-mono text-ink">{lastNoteReceipt.dateStamp}</span>{' '}
                  邮戳收入 05 NOTES：“{lastNoteReceipt.content}”
                </span>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
