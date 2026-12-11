import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ARCHIVE_TEMPLATES,
  INITIAL_DESK_TASKS,
  askLingYuanDesk,
  type DeskReply,
  type DeskTask,
} from '../data/lingyuanData';
import { AhogeMoodMark, CheckHairline, CloseHairline, CopyHairline } from './HairlineDecor';

interface DeskDrawerProps {
  open: boolean;
  onClose: () => void;
}

type DeskTab = 'tasks' | 'chat' | 'templates';

interface ChatRecord {
  id: string;
  question: string;
  reply: DeskReply;
}

const TASKS_STORAGE_KEY = 'lingyuan_study_tasks_v1';
const CHAT_STORAGE_KEY = 'lingyuan_desk_chat_v1';

const QUICK_PROMPTS = [
  { label: '排查页面报错', prompt: '如何排查页面报错？' },
  { label: '拆解工作计划', prompt: '帮我拆解今天的工作计划' },
  { label: '核对约稿色卡', prompt: '给画师约稿要注意什么？' },
  { label: '测试诚实认怂', prompt: '今天天气和股价怎么样？' },
];

function loadTasks(): DeskTask[] {
  try {
    const raw = window.localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return INITIAL_DESK_TASKS;
    const parsed = JSON.parse(raw) as DeskTask[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_DESK_TASKS;
  } catch {
    return INITIAL_DESK_TASKS;
  }
}

function loadChat(): ChatRecord[] {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}

export default function DeskDrawer({ open, onClose }: DeskDrawerProps) {
  const [tab, setTab] = useState<DeskTab>('tasks');
  const [tasks, setTasks] = useState<DeskTask[]>(loadTasks);
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'normal' | 'focus'>('normal');

  const [chatRecords, setChatRecords] = useState<ChatRecord[]>(loadChat);
  const [questionInput, setQuestionInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);

  const [activeTemplateId, setActiveTemplateId] = useState(ARCHIVE_TEMPLATES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const hasCustomApi = Boolean(import.meta.env.VITE_LINGYUAN_API_URL);

  useEffect(() => {
    try {
      window.localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // ignore storage quota
    }
  }, [tasks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chatRecords.slice(-12)));
    } catch {
      // ignore storage quota
    }
  }, [chatRecords]);

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newTaskText.trim();
    if (!cleaned) return;
    setTasks((prev) => [
      { id: `task-${Date.now()}`, text: cleaned, done: false, priority: newTaskPriority },
      ...prev,
    ]);
    setNewTaskText('');
    setNewTaskPriority('normal');
  };

  const toggleDone = (id: string) =>
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  const toggleFocus = (id: string) =>
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, priority: t.priority === 'focus' ? 'normal' : 'focus' } : t,
      ),
    );

  const removeTask = (id: string) => setTasks((prev) => prev.filter((t) => t.id !== id));

  const submitQuestion = async (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned || isThinking) return;
    setIsThinking(true);
    setQuestionInput('');
    await new Promise((r) => window.setTimeout(r, 220));
    const reply = await askLingYuanDesk(cleaned);
    setChatRecords((prev) => [...prev, { id: reply.id, question: cleaned, reply }]);
    setIsThinking(false);
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuestion(questionInput);
  };

  const handleCopyTemplate = async (id: string, body: string) => {
    await copyText(body);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
  };

  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.priority !== b.priority) return a.priority === 'focus' ? -1 : 1;
    return 0;
  });
  const doneCount = tasks.filter((t) => t.done).length;
  const activeTemplate =
    ARCHIVE_TEMPLATES.find((t) => t.id === activeTemplateId) ?? ARCHIVE_TEMPLATES[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-40 flex justify-end bg-ink/20 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="书桌工作台"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="paper-surface flex h-full w-full max-w-[540px] flex-col border-l border-ink/25 bg-paper-light shadow-[-12px_0_32px_-16px_rgba(78,56,36,0.2)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-ink/20 px-6 py-4">
              <div>
                <h2 className="font-serif text-base font-semibold tracking-[0.22em] text-ink">
                  书桌工作台
                </h2>
                <p className="mt-0.5 text-[11px] tracking-[0.08em] text-ink-muted">
                  源源的横线笔记本 · 本地自动保存
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 border border-ink/20 px-2.5 py-1 font-serif text-xs tracking-[0.14em] text-ink-soft transition-colors hover:border-ink/45 hover:text-ink"
              >
                合上
                <CloseHairline className="h-3 w-3" />
              </button>
            </div>

            {/* Flat Paper Sub-Tabs (no 3-column SaaS cramming) */}
            <div
              role="tablist"
              aria-label="工作台纸页切换"
              className="flex items-center gap-6 border-b border-ink/15 bg-paper-warm/45 px-6 text-xs"
            >
              {(
                [
                  { id: 'tasks', label: `便签待办 (${doneCount}/${tasks.length})` },
                  { id: 'chat', label: '优等生对话' },
                  { id: 'templates', label: '归档卡' },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(item.id)}
                    className={`relative py-3 font-serif tracking-[0.1em] transition-colors focus:outline-none ${
                      active ? 'font-semibold text-ink' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-nebula-deep" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tab Content Area */}
            <div className="paper-scroll flex-1 overflow-y-auto px-6 py-5">
              {tab === 'tasks' && (
                <div className="space-y-5">
                  <form onSubmit={handleAddTask} className="space-y-2.5">
                    <div className="flex items-stretch gap-2">
                      <input
                        type="text"
                        value={newTaskText}
                        onChange={(e) => setNewTaskText(e.target.value)}
                        placeholder="写下一件要拆解的小事…"
                        className="w-full border-b border-ink/30 bg-transparent px-1 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-nebula-deep focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="shrink-0 border border-ink/30 bg-paper-warm px-3.5 py-1.5 font-serif text-xs tracking-[0.12em] text-ink transition-colors hover:border-nebula-deep hover:text-nebula-deep"
                      >
                        记下
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-ink-muted">
                      <label className="inline-flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={newTaskPriority === 'focus'}
                          onChange={(e) =>
                            setNewTaskPriority(e.target.checked ? 'focus' : 'normal')
                          }
                          className="accent-nebula-deep"
                        />
                        标为优先专注项
                      </label>
                      <div className="flex items-center gap-3">
                        {doneCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setTasks((prev) => prev.filter((t) => !t.done))}
                            className="hover:text-ink"
                          >
                            清理已完成
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setTasks(INITIAL_DESK_TASKS)}
                          className="hover:text-ink"
                        >
                          恢复示例
                        </button>
                      </div>
                    </div>
                  </form>

                  <ul className="ruled-sheet divide-y divide-dashed divide-ink/15 border-t border-ink/15">
                    {sortedTasks.length === 0 ? (
                      <li className="py-8 text-center font-serif text-xs text-ink-muted">
                        这一页待办已经全部勾完了。
                      </li>
                    ) : (
                      sortedTasks.map((t) => (
                        <li key={t.id} className="group flex items-start gap-3 py-3">
                          <button
                            type="button"
                            onClick={() => toggleDone(t.id)}
                            aria-label={t.done ? '标记未完成' : '标记已完成'}
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border transition-colors ${
                              t.done
                                ? 'border-nebula-deep bg-nebula-deep text-paper-base'
                                : 'border-ink/35 bg-paper-light hover:border-nebula-deep'
                            }`}
                          >
                            {t.done && <CheckHairline className="h-3 w-3" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm leading-6 ${
                                t.done ? 'text-ink-faint line-through' : 'text-ink'
                              }`}
                            >
                              {t.text}
                            </p>
                            {t.priority === 'focus' && !t.done && (
                              <span className="mt-0.5 inline-block border-l-2 border-nebula-deep pl-1.5 text-[11px] text-nebula-deep">
                                优先专注
                              </span>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-2.5 text-[11px] text-ink-muted opacity-70 group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => toggleFocus(t.id)}
                              className={
                                t.priority === 'focus' ? 'text-nebula-deep' : 'hover:text-ink'
                              }
                            >
                              {t.priority === 'focus' ? '取消优先' : '优先'}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeTask(t.id)}
                              className="hover:text-rose-700"
                            >
                              删
                            </button>
                          </div>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              )}

              {tab === 'chat' && (
                <div className="flex h-full flex-col">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-ink/15 pb-3 text-[11px] text-ink-muted">
                    <span>
                      {hasCustomApi
                        ? '已接入自定义 API 接口'
                        : '本地严谨模式 · 预留 VITE_LINGYUAN_API_URL 接入位点'}
                    </span>
                    {chatRecords.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setChatRecords([])}
                        className="hover:text-ink"
                      >
                        清空便签
                      </button>
                    )}
                  </div>

                  {/* Quick Prompt Text Links */}
                  <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => void submitQuestion(q.prompt)}
                        className="border-b border-ink/20 pb-0.5 text-ink-soft transition-colors hover:border-nebula-deep hover:text-nebula-deep"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>

                  {/* Notebook Thread */}
                  <div className="ruled-sheet flex-1 space-y-5 pb-4">
                    {chatRecords.length === 0 ? (
                      <div className="border-l-2 border-ink/25 pl-4 py-1 text-xs leading-7 text-ink-soft">
                        <p className="font-serif text-sm text-ink">
                          （自然坐直身子，把钢笔摆在横线本旁）爸爸，需要梳理的步骤或排查清单，直接写在这页便签上就好。
                        </p>
                        <p className="mt-2 text-ink-muted">
                          正文保持清爽严谨、绝不卖萌；遇到未知的实时外部信息，源源会直接让呆毛耷拉下来诚实认怂，绝不编造。
                        </p>
                      </div>
                    ) : (
                      chatRecords.map((rec) => (
                        <div key={rec.id} className="space-y-3 border-b border-dashed border-ink/15 pb-5">
                          <div className="text-right">
                            <span className="text-[11px] text-ink-muted">
                              爸爸 · {rec.reply.timestamp}
                            </span>
                            <p className="mt-0.5 inline-block border border-ink/20 bg-paper-warm/70 px-3 py-1.5 text-left text-sm text-ink">
                              {rec.question}
                            </p>
                          </div>

                          <div
                            className={`border-l-2 pl-4 ${
                              rec.reply.honestFallback
                                ? 'border-blush bg-blush-wash/45 py-2 pr-3'
                                : 'border-nebula-deep/60 py-1'
                            }`}
                          >
                            <div className="mb-1.5 flex items-center gap-1.5">
                              <span className="font-serif text-xs font-semibold tracking-[0.14em] text-ink">
                                零源
                              </span>
                              <AhogeMoodMark mood={rec.reply.honestFallback ? 'shy' : 'focused'} />
                              {rec.reply.honestFallback && (
                                <span className="ml-1 text-[11px] text-rose-700">
                                  呆毛耷拉 · 诚实认怂
                                </span>
                              )}
                            </div>

                            <p className="text-xs italic text-ink-muted">{rec.reply.opening}</p>
                            <div className="mt-2 whitespace-pre-line border border-ink/15 bg-paper-base/80 px-3.5 py-2.5 text-[13px] leading-7 text-ink">
                              {rec.reply.body}
                            </div>
                            <p className="mt-2 text-xs text-nebula-deep">{rec.reply.closing}</p>
                          </div>
                        </div>
                      ))
                    )}

                    {isThinking && (
                      <p className="font-serif text-xs text-ink-muted">源源正在翻书架核对思路…</p>
                    )}
                  </div>

                  {/* Bottom Input */}
                  <form
                    onSubmit={handleChatSubmit}
                    className="mt-3 flex items-stretch gap-2 border-t border-ink/20 pt-3"
                  >
                    <input
                      type="text"
                      value={questionInput}
                      onChange={(e) => setQuestionInput(e.target.value)}
                      placeholder="写下问题，或问“今天股价多少”测试诚实认怂…"
                      className="w-full border border-ink/25 bg-paper-base/75 px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-nebula-deep focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isThinking || !questionInput.trim()}
                      className="shrink-0 border border-ink/35 bg-ink px-4 py-2 font-serif text-xs tracking-[0.14em] text-paper-base transition-colors hover:bg-nebula-deep disabled:opacity-45"
                    >
                      递纸条
                    </button>
                  </form>
                </div>
              )}

              {tab === 'templates' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-3 border-b border-dashed border-ink/15 pb-3 text-xs">
                    {ARCHIVE_TEMPLATES.map((tpl) => {
                      const active = tpl.id === activeTemplate.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setActiveTemplateId(tpl.id)}
                          className={`pb-0.5 font-serif tracking-[0.08em] transition-colors ${
                            active
                              ? 'border-b border-nebula-deep font-semibold text-ink'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {tpl.title}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-ink-muted">{activeTemplate.summary}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopyTemplate(activeTemplate.id, activeTemplate.body)}
                      className="inline-flex items-center gap-1.5 border border-ink/25 bg-paper-warm px-3 py-1 text-xs text-ink transition-colors hover:border-nebula-deep hover:text-nebula-deep"
                    >
                      {copiedId === activeTemplate.id ? (
                        <>
                          <CheckHairline className="h-3.5 w-3.5 text-nebula-deep" />
                          已复制
                        </>
                      ) : (
                        <>
                          <CopyHairline className="h-3.5 w-3.5" />
                          复制模板
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="ruled-sheet whitespace-pre-wrap border border-ink/15 bg-paper-base/75 p-4 font-sans text-xs leading-7 text-ink-soft">
                    {activeTemplate.body}
                  </pre>
                </div>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
