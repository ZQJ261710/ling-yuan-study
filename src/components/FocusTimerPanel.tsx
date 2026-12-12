import { useState } from 'react';
import { motion } from 'framer-motion';
import type { DeskTask, FocusDailyStats } from '../data/lingyuanData';
import { CheckHairline } from './HairlineDecor';

export type FocusPresetKey = '25' | '45' | '5';

export interface FocusTimerPanelProps {
  preset: FocusPresetKey;
  secondsLeft: number;
  totalSeconds: number;
  running: boolean;
  stats: FocusDailyStats;
  rainLinked: boolean;
  activeGoalTask: DeskTask | null;
  onToggleRun: () => void;
  onReset: () => void;
  onSelectPreset: (preset: FocusPresetKey) => void;
  onToggleRainLink: () => void;
  onSetGoal: (text: string) => void;
  onToggleActiveGoalDone: () => void;
}

const PRESETS: { key: FocusPresetKey; label: string }[] = [
  { key: '25', label: '25m' },
  { key: '45', label: '45m' },
  { key: '5', label: '5m 休息' },
];

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * 首屏极简专注计时器（仅在「小小优等生」模式平滑淡入）
 * 严格遵循印刷排印美学：细体衬线等宽大数字 + 1px 水平进度墨线 + 1px 单行目标输入，零圆角卡片与阴影盒。
 */
export default function FocusTimerPanel({
  preset,
  secondsLeft,
  totalSeconds,
  running,
  stats,
  rainLinked,
  activeGoalTask,
  onToggleRun,
  onReset,
  onSelectPreset,
  onToggleRainLink,
  onSetGoal,
  onToggleActiveGoalDone,
}: FocusTimerPanelProps) {
  const [goalDraft, setGoalDraft] = useState('');

  const progress =
    totalSeconds > 0 ? Math.min(1, Math.max(0, (totalSeconds - secondsLeft) / totalSeconds)) : 0;

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = goalDraft.trim();
    if (!cleaned) return;
    onSetGoal(cleaned);
    setGoalDraft('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[360px]"
      aria-label="小小优等生专注计时器"
    >
      {/* 顶部编目行与今日统计 */}
      <div className="flex items-baseline justify-between gap-2 font-mono text-[10px] tracking-[0.18em] text-ink-faint">
        <span>{preset === '5' ? 'BREAK · 休息' : 'FOCUS · 计时'}</span>
        <span>
          今日 {stats.sessions} 轮 · {stats.totalMinutes}m
        </span>
      </div>

      {/* 细体衬线大数字（tabular-nums 防秒数跳动） */}
      <div className="mt-1.5 flex items-baseline justify-between gap-3">
        <span
          className="font-display text-4xl font-light leading-none tracking-[0.04em] text-ink lg:text-[3.1rem]"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {formatClock(secondsLeft)}
        </span>
        <span className="font-mono text-[10px] tracking-[0.18em] text-cobalt">
          {running ? (preset === '5' ? '休息中' : '进行中') : '待命'}
        </span>
      </div>

      {/* 1px 极细水平进度墨线 */}
      <div className="mt-2.5 h-px w-full bg-hairline">
        <div
          className="h-full bg-nebula transition-transform duration-500 ease-out"
          style={{
            transform: `scaleX(${progress})`,
            transformOrigin: 'left',
          }}
        />
      </div>

      {/* 极简文字按钮：开始 / 暂停 · 重置 & 预设 */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs tracking-[0.14em]">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onToggleRun}
            className="border-b border-ink pb-0.5 font-mincho text-ink transition-colors hover:border-nebula hover:text-nebula"
          >
            {running ? '暂停' : '开始'}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="border-b border-transparent pb-0.5 font-mincho text-ink-muted transition-colors hover:border-ink hover:text-ink"
          >
            重置
          </button>
        </div>

        {/* 25m · 45m · 5m 休息 */}
        <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.06em]">
          {PRESETS.map((item, idx) => {
            const active = preset === item.key;
            return (
              <span key={item.key} className="inline-flex items-center gap-2">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-ink-faint">
                    ·
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onSelectPreset(item.key)}
                  aria-pressed={active}
                  className={`whitespace-nowrap border-b pb-0.5 transition-colors ${
                    active
                      ? 'border-cobalt text-cobalt'
                      : 'border-transparent text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              </span>
            );
          })}
        </div>
      </div>

      {/* 单行 1px 下划线专注目标输入框（回车与 03 WORKBENCH 双向同步） */}
      <form onSubmit={handleGoalSubmit} className="mt-3.5">
        <input
          type="text"
          value={goalDraft}
          onChange={(e) => setGoalDraft(e.target.value)}
          maxLength={60}
          placeholder="这轮准备完成什么？"
          aria-label="设置本轮专注目标"
          className="w-full border-b border-hairline-strong bg-transparent pb-1 text-xs text-ink placeholder:text-ink-faint focus:border-cobalt focus:outline-none"
        />
      </form>

      {/* 当前目标同步状态 + 极轻「计时联动细雨声」开关 */}
      <div className="mt-2 flex flex-col gap-2">
        {activeGoalTask && (
          <div className="flex items-start gap-2 text-[11px] leading-5 text-ink-secondary">
            <button
              type="button"
              onClick={onToggleActiveGoalDone}
              aria-label={activeGoalTask.done ? '取消完成本轮目标' : '勾选完成本轮目标'}
              className={`mt-0.5 flex h-3 w-3 shrink-0 items-center justify-center border transition-colors ${
                activeGoalTask.done
                  ? 'border-cobalt bg-cobalt text-canvas'
                  : 'border-hairline-strong hover:border-ink'
              }`}
            >
              {activeGoalTask.done && <CheckHairline className="h-2.5 w-2.5" />}
            </button>
            <span
              className={`line-clamp-1 ${activeGoalTask.done ? 'text-ink-faint line-through' : ''}`}
              title={activeGoalTask.text}
            >
              本轮：{activeGoalTask.text}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-hairline pt-2 text-[11px]">
          <button
            type="button"
            onClick={onToggleRainLink}
            aria-pressed={rainLinked}
            className="inline-flex items-center gap-2 text-ink-muted transition-colors hover:text-ink"
          >
            <span
              className={`inline-flex h-2.5 w-2.5 items-center justify-center border ${
                rainLinked ? 'border-nebula bg-nebula' : 'border-hairline-strong'
              }`}
            />
            <span className="tracking-[0.12em]">计时联动细雨声</span>
          </button>
          <span className="font-mono text-[10px] text-ink-faint">
            {rainLinked ? 'ON' : 'OFF'}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
