import { useState } from 'react';
import {
  ARCHIVE_TEMPLATES,
  POMODORO_SCHEMES,
  replyLocally,
  buildGoalBreakdownLine,
  type DeskReply,
  type DeskTask,
  type FocusDailyStats,
  type PomodoroSchemeKey,
} from '../data/lingyuanData';
import EditorialSectionHeader from './EditorialSectionHeader';
import { AhogeMoodMark, CheckHairline, CloseHairline, CopyHairline } from './HairlineDecor';
import ScrollReveal from './ScrollReveal';

interface WorkbenchSectionProps {
  onBreakdown?: (task: DeskTask) => Promise<string[] | undefined>;
  onChat?: (prompt: string) => Promise<string | undefined>;
  tasks: DeskTask[];
  activeTaskId: string | null;
  scheme: PomodoroSchemeKey;
  stats: FocusDailyStats;
  onAddTask: (text: string) => void;
  onToggleTask: (id: string) => void;
  onBindTask: (id: string) => void;
  onRemoveTask: (id: string) => void;
}

const SCHOLAR_TEMPLATES = ARCHIVE_TEMPLATES.filter((t) => t.id !== 'tpl-commission');

/**
 * 视图 B「小小优等生」· 01 WORKBENCH 任务清单与专注账本
 * 左栏：与番茄钟双向绑定的待办列表（每完成 1 轮自动 +1 枚深钴蓝墨点）+ 帮我拆步骤
 * 右栏：按自然日持久化的今日专注流水账本 + 快捷归档模板
 */
export default function WorkbenchSection({
  onBreakdown,
  onChat,
  tasks,
  activeTaskId,
  scheme,
  stats,
  onAddTask,
  onToggleTask,
  onBindTask,
  onRemoveTask,
}: WorkbenchSectionProps) {
  const [newTaskText, setNewTaskText] = useState('');
  const [copiedTplId, setCopiedTplId] = useState<string | null>(null);
  const [expandedTplId, setExpandedTplId] = useState<string>('');

  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState<'task' | 'question' | null>(null);
  const [breakdownReply, setBreakdownReply] = useState<DeskReply | null>(null);

  const activeTask = tasks.find((t) => t.id === activeTaskId) ?? tasks.find((t) => !t.done) ?? null;
  const completedCount = tasks.filter((t) => t.done).length;
  const schemeCfg = POMODORO_SCHEMES[scheme];

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTaskText.trim();
    if (!cleaned) return;
    onAddTask(cleaned);
    setNewTaskText('');
  };

  const handleBreakdownActiveTask = async () => {
    if (loading) return;
    const target = activeTask?.text ?? '';
    let steps = activeTask?.substeps;
    if (activeTask && onBreakdown) {
      setLoading('task');
      try { steps = (await onBreakdown(activeTask)) ?? steps; }
      finally { setLoading(null); }
    }
    const now = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    setBreakdownReply({
      id: `bd-${Date.now()}`,
      honestFallback: false,
      opening: target ? `围绕「${target}」按三步拆开：` : '先绑定一件待办，再按三步走：',
      body: steps?.length ? steps.map((step, i) => (i + 1) + '. ' + step).join('\n') : buildGoalBreakdownLine(target),
      closing: '每完成一小步就回来勾掉，一轮专注只盯主干。',
      timestamp: now,
    });
  };

  const handleAskWorkbench = async (promptText: string) => {
    const cleaned = promptText.trim();
    if (!cleaned || loading) return;
    setLoading('question');
    try {
      const text = await onChat?.(cleaned);
      setBreakdownReply(text ? {
        id: `reply-${Date.now()}`,
        honestFallback: false,
        opening: '',
        body: text,
        closing: '',
        timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      } : replyLocally(cleaned));
      setQuestion(current => current.trim() === cleaned ? '' : current);
    } finally {
      setLoading(null);
    }
  };

  const copyTemplate = async (id: string, body: string) => {
    try {
      await navigator.clipboard.writeText(body);
      setCopiedTplId(id);
      window.setTimeout(() => setCopiedTplId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      id="section-workbench"
      className="relative mx-auto w-full max-w-[1380px] scroll-mt-20 px-6 py-24 sm:px-10 md:py-28 lg:px-14"
    >
      <EditorialSectionHeader
        index="01"
        spacedEn="WORKBENCH"
        zhTitle="任务清单与专注账本"
        subtitle="与首屏番茄钟双向绑定，完成一轮自动记一枚墨点"
      />

      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
        {/* 左栏：待办清单（带专注墨点）+ 帮我拆步骤 */}
        <ScrollReveal className="flex flex-col gap-12 lg:col-span-6 lg:border-r lg:border-hairline lg:pr-12">
          {/* 双向待办列表 */}
          <div>
            <div className="flex items-baseline justify-between border-b border-hairline pb-3">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                任务清单
              </h3>
              <span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint">
                {completedCount} / {tasks.length} DONE
              </span>
            </div>

            <form onSubmit={handleAddTask} className="mt-4 flex items-end gap-3">
              <input
                type="text"
                value={newTaskText}
                maxLength={1000}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="记下一件待办，可直接绑定到首屏番茄钟……"
                aria-label="新增任务"
                className="flex-1 border-b border-hairline-strong bg-transparent pb-1.5 text-xs text-ink placeholder:text-ink-faint focus:border-cobalt focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newTaskText.trim()}
                className="whitespace-nowrap border-b border-ink pb-1 text-xs tracking-[0.18em] text-ink transition-colors hover:border-cobalt hover:text-cobalt disabled:opacity-35"
              >
                + 记入
              </button>
            </form>

            <ul className="mt-4 divide-y divide-hairline border-b border-hairline">
              {tasks.map((task) => {
                const isBound = task.id === activeTaskId;
                return (
                  <li key={task.id} className="group flex items-start justify-between gap-3 py-3.5">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <span
                        className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center border transition-colors ${
                          task.done
                            ? 'border-cobalt bg-cobalt text-canvas'
                            : 'border-hairline-strong'
                        }`}
                      >
                        {task.done && <CheckHairline className="h-2.5 w-2.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span
                          className={`block text-[13px] leading-6 transition-colors ${
                            task.done ? 'text-ink-faint line-through' : 'text-ink-secondary'
                          }`}
                        >
                          {task.text}
                        </span>
                        {/* 每完成一轮专注累加的深钴蓝墨点 */}
                        {task.pomodoros > 0 && (
                          <span className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] text-cobalt">
                            {'●'.repeat(Math.min(8, task.pomodoros))}
                            {task.pomodoros > 8 ? ` +${task.pomodoros - 8}` : ''}
                            <span className="ml-1 text-ink-faint">已完成 {task.pomodoros} 轮</span>
                          </span>
                        )}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-2.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onBindTask(task.id)}
                        className={`whitespace-nowrap font-mono text-[10px] tracking-[0.12em] transition-colors ${
                          isBound
                            ? 'border-b border-cobalt text-cobalt'
                            : 'text-ink-faint hover:text-ink'
                        }`}
                      >
                        {isBound ? '当前绑定' : '绑定本轮'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveTask(task.id)}
                        aria-label={`删除任务：${task.text}`}
                        className="text-ink-faint opacity-50 transition-opacity hover:text-ink group-hover:opacity-100"
                      >
                        <CloseHairline className="h-3 w-3" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* 帮我拆步骤 */}
          <div className="border-t border-hairline pt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                帮我拆步骤
              </h3>
              <button
                type="button"
                onClick={handleBreakdownActiveTask}
                disabled={!!loading}
                aria-busy={loading === 'task'}
                className="whitespace-nowrap border-b border-ink pb-0.5 font-mincho text-xs tracking-[0.14em] text-ink transition-colors hover:border-cobalt hover:text-cobalt"
              >
                {loading === 'task' ? <span className="motion-safe:animate-pulse">正在拆分…</span> : '按当前绑定任务拆 1 / 2 / 3 →'}
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAskWorkbench(question);
              }}
              className="mt-2 flex items-end gap-3"
            >
              <input
                type="text"
                value={question}
                maxLength={2000}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="问零源一句，也可以请她拆步骤……"
                aria-label="给零源的消息"
                className="flex-1 border-b border-hairline-strong bg-transparent pb-1.5 text-xs text-ink placeholder:text-ink-faint focus:border-nebula focus:outline-none"
              />
              <button
                type="submit"
                disabled={!question.trim() || !!loading}
                className="whitespace-nowrap border border-hairline-strong px-4 py-1.5 font-mincho text-xs tracking-[0.16em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-canvas disabled:opacity-35"
              >
                {loading === 'question' ? '整理中…' : '发送'}
              </button>
            </form>

            {!breakdownReply && activeTask?.substeps?.length === 3 && (
              <ol className="mt-5 list-inside list-decimal border-l border-cobalt pl-4 text-[13px] leading-7 text-ink-secondary">
                {activeTask.substeps.map((step, i) => <li key={i}>{step}</li>)}
              </ol>
            )}
            {breakdownReply && (
              <div role="status" className="mt-5 border-l border-cobalt pl-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mincho text-xs tracking-[0.18em] text-ink">零源</span>
                    <AhogeMoodMark mood={breakdownReply.honestFallback ? 'shy' : 'focused'} />
                  </div>
                  <span className="font-mono text-[10px] text-ink-faint">
                    {breakdownReply.timestamp}
                  </span>
                </div>
                {breakdownReply.opening && <p className="mt-2 font-mincho text-xs text-ink">{breakdownReply.opening}</p>}
                <div className="mt-2 whitespace-pre-line break-words text-[13px] leading-7 text-ink-secondary">
                  {breakdownReply.body}
                </div>
                {breakdownReply.closing && <p className="mt-2 text-xs text-ink-muted">“{breakdownReply.closing}”</p>}
              </div>
            )}
          </div>
        </ScrollReveal>

        {/* 右栏：今日专注流水账本（按自然日记录）+ 快捷归档模板 */}
        <ScrollReveal delayMs={80} className="flex flex-col gap-12 lg:col-span-6">
          {/* 今日专注流水账本 */}
          <div>
            <div className="flex items-baseline justify-between border-b border-hairline pb-3">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                今日专注流水账本
              </h3>
              <span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                {stats.date}
              </span>
            </div>

            {/* 三格数字总览 */}
            <div className="grid grid-cols-3 divide-x divide-hairline border-b border-hairline py-5">
              <div className="pr-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-faint">
                  ROUNDS
                </p>
                <p
                  className="mt-1 font-display text-3xl font-light text-ink"
                  style={{ fontVariantNumeric: 'lining-nums tabular-nums', fontFeatureSettings: '"lnum" 1, "tnum" 1' }}
                >
                  {String(stats.sessions).padStart(2, '0')}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">今日完成轮数</p>
              </div>

              <div className="px-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-faint">
                  MINUTES
                </p>
                <p
                  className="mt-1 font-display text-3xl font-light text-ink"
                  style={{ fontVariantNumeric: 'lining-nums tabular-nums', fontFeatureSettings: '"lnum" 1, "tnum" 1' }}
                >
                  {String(stats.totalMinutes).padStart(2, '0')}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">累计专注分钟</p>
              </div>

              <div className="pl-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-faint">
                  SCHEME
                </p>
                <p className="mt-2 font-mono text-sm text-cobalt">{schemeCfg.label}</p>
                <p className="mt-1 text-[11px] text-ink-muted">
                  长休 {schemeCfg.longBreakMinutes}m
                </p>
              </div>
            </div>

            {/* 当日专注流水表 */}
            {stats.entries.length === 0 ? (
              <div className="border-b border-hairline py-10 text-center font-mincho text-xs leading-7 tracking-[0.14em] text-ink-muted">
                今日尚未记入专注流水。在上方番茄钟跑完一轮后，这里会自动记录时段与对应任务。
              </div>
            ) : (
              <ul className="divide-y divide-hairline border-b border-hairline">
                {stats.entries.map((entry, idx) => (
                  <li
                    key={entry.id}
                    className="flex items-baseline justify-between gap-4 py-3.5 text-xs"
                  >
                    <div className="flex min-w-0 items-baseline gap-3">
                      <span className="font-mono text-[10px] text-cobalt">
                        #{String(stats.entries.length - idx).padStart(2, '0')}
                      </span>
                      <span
                        className="shrink-0 font-mono text-[11px] text-ink-muted"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {entry.startTime} – {entry.endTime}
                      </span>
                      <span className="truncate font-mincho text-ink">{entry.taskTitle}</span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-cobalt">
                      +{entry.minutes}m
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 归档模板 */}
          <div>
            <div className="flex items-baseline justify-between border-b border-hairline pb-3">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                效率归档模板
              </h3>
              <span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                02 TEMPLATES
              </span>
            </div>

            <div className="divide-y divide-hairline border-b border-hairline">
              {SCHOLAR_TEMPLATES.map((tpl) => {
                const expanded = expandedTplId === tpl.id;
                const copied = copiedTplId === tpl.id;
                return (
                  <div key={tpl.id} className="py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setExpandedTplId(expanded ? '' : tpl.id)}
                        className="text-left"
                      >
                        <p className="font-mincho text-xs font-medium tracking-[0.16em] text-ink">
                          {tpl.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">{tpl.summary}</p>
                      </button>

                      <button
                        type="button"
                        onClick={() => void copyTemplate(tpl.id, tpl.body)}
                        className="inline-flex shrink-0 items-center gap-1.5 border border-hairline px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-ink-secondary transition-colors hover:border-ink hover:text-ink"
                      >
                        {copied ? (
                          <>
                            <CheckHairline className="h-3 w-3 text-cobalt" />
                            <span>已复制</span>
                          </>
                        ) : (
                          <>
                            <CopyHairline className="h-3 w-3" />
                            <span>复制</span>
                          </>
                        )}
                      </button>
                    </div>

                    {expanded && (
                      <pre className="mt-3 overflow-x-auto border-l border-hairline-strong pl-3 font-mono text-[11px] leading-6 text-ink-muted whitespace-pre-wrap">
                        {tpl.body}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
