import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DAILY_QUIZZES, getTodayQuizIndex } from '../data/lingyuanData';
import EditorialSectionHeader from './EditorialSectionHeader';
import { CrosshairMark } from './HairlineDecor';

interface PracticeSectionProps {
  onScrollTop: () => void;
}

/**
 * 视图 B「小小优等生」· 02 PRACTICE 每日一题与短休抽题
 * 专为专注间隙 5 分钟换脑设计：支持随机/顺序抽题、克制思路提示切换与解析
 */
export default function PracticeSection({ onScrollTop }: PracticeSectionProps) {
  const [quizIdx, setQuizIdx] = useState(() => getTodayQuizIndex());
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  const quiz = useMemo(() => DAILY_QUIZZES[quizIdx] ?? DAILY_QUIZZES[0], [quizIdx]);
  const isAnswered = selectedOption !== null;
  const isCorrect = selectedOption === quiz.correctIndex;

  const handleChoose = (idx: number) => {
    if (isAnswered) return;
    setSelectedOption(idx);
    setAnsweredCount((n) => n + 1);
    if (idx === quiz.correctIndex) {
      setCorrectCount((n) => n + 1);
    }
  };

  const handleDrawNext = () => {
    setSelectedOption(null);
    setShowHint(false);
    setQuizIdx((prev) => (prev + 1) % DAILY_QUIZZES.length);
  };

  return (
    <section
      id="section-practice"
      className="relative mx-auto w-full max-w-[1380px] scroll-mt-20 px-6 pb-20 pt-24 sm:px-10 md:pt-28 lg:px-14"
    >
      <EditorialSectionHeader
        index="02"
        spacedEn="PRACTICE"
        zhTitle="每日一题与短休抽题"
        subtitle="专注间隙换换脑子，附克制思路提示"
      />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        {/* 左栏：题干、抽一道题与思路提示切换 */}
        <div className="flex flex-col justify-between lg:col-span-6 lg:border-r lg:border-hairline lg:pr-12">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-hairline pb-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-[11px] tracking-[0.2em] text-cobalt">
                  NO. {String(quizIdx + 1).padStart(2, '0')} /{' '}
                  {String(DAILY_QUIZZES.length).padStart(2, '0')}
                </span>
                <span className="font-mincho text-xs tracking-[0.18em] text-ink-muted">
                  {quiz.category}
                </span>
              </div>

              <button
                type="button"
                onClick={handleDrawNext}
                className="whitespace-nowrap border-b border-ink pb-0.5 font-mincho text-xs tracking-[0.16em] text-ink transition-colors hover:border-cobalt hover:text-cobalt"
              >
                抽一道题 →
              </button>
            </div>

            <AnimatePresence mode="wait">
              <motion.p
                key={quiz.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className="mt-6 font-mincho text-base leading-9 tracking-[0.06em] text-ink sm:text-[17px]"
              >
                {quiz.question}
              </motion.p>
            </AnimatePresence>

            {/* 克制思路提示切换 */}
            <div className="mt-6">
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="border-b border-hairline-strong pb-0.5 font-mono text-[11px] tracking-[0.16em] text-ink-muted transition-colors hover:border-cobalt hover:text-cobalt"
              >
                {showHint ? '收起思路提示' : '查看思路提示'}
              </button>

              <AnimatePresence>
                {showHint && (
                  <motion.p
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-3 border-l border-cobalt pl-3.5 text-xs leading-6 text-ink-secondary"
                  >
                    {quiz.hint}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-10 flex items-center justify-between border-t border-hairline pt-4 font-mono text-[10px] tracking-[0.18em] text-ink-faint">
            <span>SHORT BREAK EXERCISE</span>
            <span>
              本次答对 {correctCount} / {answeredCount}
            </span>
          </div>
        </div>

        {/* 右栏：选项与直接解析 */}
        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <p className="border-b border-hairline pb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-ink-faint">
              SELECT ONE OPTION
            </p>

            <div className="divide-y divide-hairline border-b border-hairline">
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
                    onClick={() => handleChoose(idx)}
                    className={`flex w-full items-baseline gap-3.5 px-2 py-4 text-left text-sm transition-colors ${stateClass}`}
                  >
                    <span className="font-mono text-xs tracking-[0.16em] opacity-70">
                      {prefix}.
                    </span>
                    <span className="flex-1 leading-7">{opt}</span>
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
              {isAnswered && (
                <motion.div
                  key={`res-${quiz.id}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-6 space-y-2 border-l border-cobalt pl-4"
                >
                  <p className="font-mincho text-xs text-ink">
                    “{isCorrect ? quiz.correctReply : '差一点，看下面的关键一步。'}”
                  </p>
                  <p className="text-xs leading-7 text-ink-secondary">{quiz.wrongExplanation}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* 优等生视图版尾 */}
      <footer className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-6 font-mono text-[10px] uppercase tracking-[0.26em] text-ink-faint">
        <div className="flex items-center gap-2.5">
          <CrosshairMark className="h-2.5 w-2.5" />
          <span>LING YUAN · FOCUS STUDIO · 2026</span>
        </div>

        <button
          type="button"
          onClick={onScrollTop}
          className="border-b border-transparent pb-0.5 text-ink-muted transition-colors hover:border-ink hover:text-ink"
        >
          Back to Focus Stage ↑
        </button>
      </footer>
    </section>
  );
}
