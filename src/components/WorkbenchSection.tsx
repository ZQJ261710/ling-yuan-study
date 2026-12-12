import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ARCHIVE_TEMPLATES,
  askLingYuanDesk,
  type DeskReply,
  type DeskTask,
} from '../data/lingyuanData';
import EditorialSectionHeader from './EditorialSectionHeader';
import { AhogeMoodMark, CheckHairline, CloseHairline, CopyHairline } from './HairlineDecor';

interface WorkbenchSectionProps {
  tasks: DeskTask[];
  activeGoalTaskId: string | null;
  onAddTask: (text: string) => void;
  onToggleTask: (id: string) => void;
  onSetFocusGoalTask: (id: string) => void;
  onRemoveTask: (id: string) => void;
}

const QUICK_PROMPTS = [
  { label: '排查代码报错', text: '帮我整理一套前端 Bug 排查步骤' },
  { label: '拆解今日任务', text: '把一个复杂的重构任务拆解成可执行计划' },
  { label: '测试诚实说明', text: '查一下今天最新股价和实时天气' },
  { label: '核对约稿色卡', text: '帮我列出给画师的约稿核心配色锚点' },
];

/**
 * 03 WORKBENCH · 书桌工作台
 * 左栏：与首屏专注计时器双向同步的待办清单 + 3 套归档模板一键复制
 * 右栏：小小优等生拆解便签（结构化拆解 + 未知事项诚实说明 + 外部 API 预留接口）
 */
export default function WorkbenchSection({
  tasks,
  activeGoalTaskId,
  onAddTask,
  onToggleTask,
  onSetFocusGoalTask,
  onRemoveTask,
}: WorkbenchSectionProps) {
  const [newTaskText, setNewTaskText] = useState('');
  const [copiedTplId, setCopiedTplId] = useState<string | null>(null);
  const [expandedTplId, setExpandedTplId] = useState<string>(ARCHIVE_TEMPLATES[0].id);

  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [replies, setReplies] = useState<DeskReply[]>([
    {
      id: 'welcome-scholar',
      honestFallback: false,
      opening: '先把要做的事列清楚，再动手。',
      body: '左栏待办与首屏「小小优等生」专注目标双向同步；右栏可以直接问代码排查步骤、任务拆解或约稿锚点。\n遇到需要联网查证的实时数据，我会直接说查不到，不会编数字。',
      closing: '环境变量预留了 VITE_LINGYUAN_API_URL，接上接口就能直接连外部模型。',
      timestamp: 'READY',
    },
  ]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTaskText.trim();
    if (!cleaned) return;
    onAddTask(cleaned);
    setNewTaskText('');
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

  const submitQuestion = async (promptText: string) => {
    const cleaned = promptText.trim();
    if (!cleaned || loading) return;
    setLoading(true);
    try {
      const res = await askLingYuanDesk(cleaned);
      setReplies((prev) => [res, ...prev.slice(0, 4)]);
      setQuestion('');
    } finally {
      setLoading(false);
    }
  };

  const completedCount = tasks.filter((t) => t.done).length;

  return (
    <section
      id="section-workbench"
      className="relative mx-auto w-full max-w-[1380px] scroll-mt-20 px-6 py-24 sm:px-10 md:py-32 lg:px-14"
    >
      <EditorialSectionHeader
        index="03"
        spacedEn="WORKBENCH"
        zhTitle="书桌工作台"
        subtitle="待办清单、归档模板与问题拆解"
      />

      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
        {/* 左栏：双向同步待办清单 + 归档模板 */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col gap-12 lg:col-span-5 lg:border-r lg:border-hairline lg:pr-12"
        >
          {/* 待办清单 */}
          <div>
            <div className="flex items-baseline justify-between border-b border-hairline pb-3">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                今日待办清单
              </h3>
              <span className="font-mono text-[10px] tracking-[0.2em] text-ink-faint">
                {completedCount} / {tasks.length} DONE
              </span>
            </div>

            <form onSubmit={handleAddTask} className="mt-4 flex items-end gap-3">
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="记下一件要拆解的小事……"
                aria-label="新增待办事项"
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
                const isActiveGoal = task.id === activeGoalTaskId;
                return (
                  <li key={task.id} className="group flex items-start justify-between gap-3 py-3">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex flex-1 items-start gap-3 text-left"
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
                      <span
                        className={`text-[13px] leading-6 transition-colors ${
                          task.done ? 'text-ink-faint line-through' : 'text-ink-secondary'
                        }`}
                      >
                        {task.text}
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-2.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onSetFocusGoalTask(task.id)}
                        className={`whitespace-nowrap font-mono text-[10px] tracking-[0.12em] transition-colors ${
                          isActiveGoal
                            ? 'border-b border-nebula text-nebula'
                            : 'text-ink-faint hover:text-ink'
                        }`}
                      >
                        {isActiveGoal ? '本轮目标' : '设为本轮'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveTask(task.id)}
                        aria-label={`删除待办：${task.text}`}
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

          {/* 归档模板 */}
          <div>
            <div className="flex items-baseline justify-between border-b border-hairline pb-3">
              <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
                快捷归档模板
              </h3>
              <span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                03 TEMPLATES
              </span>
            </div>

            <div className="divide-y divide-hairline border-b border-hairline">
              {ARCHIVE_TEMPLATES.map((tpl) => {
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
        </motion.div>

        {/* 右栏：小小优等生拆解便签 */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.08 }}
          className="flex flex-col lg:col-span-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-3">
            <h3 className="font-mincho text-sm font-medium tracking-[0.22em] text-ink">
              小小优等生 · 拆解便签
            </h3>
            <span className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
              OFFLINE DEMO · API READY
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-faint">
              试问：
            </span>
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => void submitQuestion(item.text)}
                className="border-b border-hairline-strong pb-0.5 text-ink-secondary transition-colors hover:border-nebula hover:text-nebula"
              >
                {item.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQuestion(question);
            }}
            className="mt-6 flex items-end gap-4"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="输入报错思路、任务拆解，或问实时天气/股价测试未知项说明……"
              aria-label="向小小优等生提问"
              className="flex-1 border-b border-hairline-strong bg-transparent pb-2 text-sm text-ink placeholder:text-ink-faint focus:border-nebula focus:outline-none"
            />
            <button
              type="submit"
              disabled={!question.trim() || loading}
              className="shrink-0 border border-hairline-strong px-5 py-2 font-mincho text-xs tracking-[0.22em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-canvas disabled:opacity-35"
            >
              {loading ? '整理中…' : '递给源源'}
            </button>
          </form>

          <div className="mt-8 divide-y divide-hairline border-t border-hairline">
            {replies.map((reply) => (
              <article key={reply.id} className="py-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mincho text-xs tracking-[0.2em] text-ink">零源</span>
                    <AhogeMoodMark mood={reply.honestFallback ? 'shy' : 'focused'} />
                    <span
                      className={`font-mono text-[10px] tracking-[0.18em] ${
                        reply.honestFallback ? 'text-blush' : 'text-cobalt'
                      }`}
                    >
                      {reply.honestFallback ? 'UNVERIFIED · 诚实说明' : 'SCHOLAR NOTES'}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-ink-faint">{reply.timestamp}</span>
                </div>

                <p className="mt-2.5 font-mincho text-xs text-ink">{reply.opening}</p>
                <div className="mt-3 whitespace-pre-line border-l border-hairline-strong pl-4 text-[13px] leading-7 text-ink-secondary">
                  {reply.body}
                </div>
                <p className="mt-3 font-mincho text-xs tracking-[0.06em] text-ink-muted">
                  “{reply.closing}”
                </p>
              </article>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
