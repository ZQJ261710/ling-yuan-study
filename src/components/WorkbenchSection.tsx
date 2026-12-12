import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ARCHIVE_TEMPLATES,
  INITIAL_DESK_TASKS,
  askLingYuanDesk,
  type DeskReply,
  type DeskTask,
} from '../data/lingyuanData';
import EditorialSectionHeader from './EditorialSectionHeader';
import { AhogeMoodMark, CheckHairline, CloseHairline, CopyHairline } from './HairlineDecor';

const TASKS_STORAGE_KEY = 'lingyuan_desk_tasks_v1';

const QUICK_PROMPTS = [
  { label: '排查代码报错', text: '帮我整理一套前端 Bug 排查步骤' },
  { label: '拆解今日任务', text: '把一个复杂的重构任务拆解成可执行计划' },
  { label: '测试诚实认怂', text: '查一下今天最新股价和实时天气' },
  { label: '核对约稿色卡', text: '帮我列出给画师的约稿核心配色锚点' },
];

/**
 * 03 WORKBENCH · 小小优等生工作台
 * 左栏：localStorage 持久化待办清单 + 3 套归档模板一键复制
 * 右栏：「小小优等生」对话便签区（结构化拆解 + 知识盲区呆毛耷拉诚实认怂 + 外部 LLM API 预留接口）
 */
export default function WorkbenchSection() {
  const [tasks, setTasks] = useState<DeskTask[]>(() => {
    try {
      const saved = localStorage.getItem(TASKS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as DeskTask[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_DESK_TASKS;
  });

  const [newTaskText, setNewTaskText] = useState('');
  const [copiedTplId, setCopiedTplId] = useState<string | null>(null);
  const [expandedTplId, setExpandedTplId] = useState<string>(ARCHIVE_TEMPLATES[0].id);

  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [replies, setReplies] = useState<DeskReply[]>([
    {
      id: 'welcome-scholar',
      honestFallback: false,
      opening: '（自然坐直身子，把横线笔记本摊平在书桌中央）',
      body: '交给我吧，爸爸。左侧是持久化待办与归档卡模板；右侧可以输入代码报错、任务拆解或约稿核对需求。\n遇到超出离线本地知识范围的实时外部信息时，源源会让呆毛耷拉下来诚实说明，绝不瞎编。',
      closing: '代码层已预留 VITE_LINGYUAN_API_URL 外部大模型接口，随时可无缝接入。',
      timestamp: 'READY',
    },
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // ignore storage errors
    }
  }, [tasks]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTaskText.trim();
    if (!cleaned) return;
    setTasks((prev) => [
      { id: `task-${Date.now()}`, text: cleaned, done: false, priority: 'normal' },
      ...prev,
    ]);
    setNewTaskText('');
  };

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const togglePriority = (id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, priority: t.priority === 'focus' ? 'normal' : 'focus' } : t
      )
    );
  };

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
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
        spacedEn="W O R K B E N C H"
        zhTitle="书桌工作台"
        metaTag="SCHOLAR MODE · TASK & ANTI-HALLUCINATION"
      />

      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
        {/* 左栏：持久化待办清单 + 归档模板 */}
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
                className="border-b border-ink pb-1 text-xs tracking-[0.18em] text-ink transition-colors hover:border-cobalt hover:text-cobalt disabled:opacity-35"
              >
                + 记入
              </button>
            </form>

            <ul className="mt-4 divide-y divide-hairline border-b border-hairline">
              {tasks.map((task) => (
                <li key={task.id} className="group flex items-start justify-between gap-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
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
                      onClick={() => togglePriority(task.id)}
                      className={`font-mono text-[10px] tracking-[0.14em] transition-colors ${
                        task.priority === 'focus'
                          ? 'text-nebula'
                          : 'text-ink-faint hover:text-ink'
                      }`}
                    >
                      {task.priority === 'focus' ? '重点' : '普通'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTask(task.id)}
                      aria-label={`删除待办：${task.text}`}
                      className="text-ink-faint opacity-50 transition-opacity hover:text-ink group-hover:opacity-100"
                    >
                      <CloseHairline className="h-3 w-3" />
                    </button>
                  </div>
                </li>
              ))}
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
                        onClick={() => copyTemplate(tpl.id, tpl.body)}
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

        {/* 右栏：「小小优等生」对话便签区 */}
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
              STRICT FACTUALITY · API READY
            </span>
          </div>

          {/* 快捷提问细线触发项 */}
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

          {/* 横线输入框 */}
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
              placeholder="输入报错思路、任务拆解，或故意问一个实时天气/股价测试诚实认怂……"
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

          {/* 便签回复流 */}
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
                      {reply.honestFallback ? 'HONEST FALLBACK · 诚实认怂' : 'SCHOLAR ANALYSIS'}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-ink-faint">{reply.timestamp}</span>
                </div>

                <p className="mt-2.5 text-xs italic text-ink-muted">{reply.opening}</p>
                <div className="mt-3 whitespace-pre-line border-l border-hairline-strong pl-4 text-[13px] leading-7 text-ink-secondary">
                  {reply.body}
                </div>
                <p className="mt-3 font-mincho text-xs tracking-[0.08em] text-ink-muted">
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
