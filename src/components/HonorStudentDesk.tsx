import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookMarked,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  FileText,
  Pin,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  AlertCircle,
  Plug,
} from 'lucide-react';
import {
  ARCHIVE_TEMPLATES,
  INITIAL_DESK_TASKS,
  SITE_META,
  askLingYuanDesk,
  type DeskReply,
  type DeskTask,
  type StudyMode,
} from '../data/lingyuanData';

interface HonorStudentDeskProps {
  mode: StudyMode;
  onSwitchMode: (mode: StudyMode) => void;
}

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

function loadInitialTasks(): DeskTask[] {
  try {
    const raw = window.localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return INITIAL_DESK_TASKS;
    const parsed = JSON.parse(raw) as DeskTask[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_DESK_TASKS;
  } catch {
    return INITIAL_DESK_TASKS;
  }
}

function loadInitialChat(): ChatRecord[] {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function HonorStudentDesk({ mode, onSwitchMode }: HonorStudentDeskProps) {
  const [tasks, setTasks] = useState<DeskTask[]>(loadInitialTasks);
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'normal' | 'focus'>('normal');

  const [activeTemplateId, setActiveTemplateId] = useState(ARCHIVE_TEMPLATES[0].id);
  const [copiedTemplateId, setCopiedTemplateId] = useState<string | null>(null);

  const [chatRecords, setChatRecords] = useState<ChatRecord[]>(loadInitialChat);
  const [questionInput, setQuestionInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);

  const hasCustomApi = Boolean(import.meta.env.VITE_LINGYUAN_API_URL);

  useEffect(() => {
    try {
      window.localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // ignore storage quota failures
    }
  }, [tasks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chatRecords.slice(-12)));
    } catch {
      // ignore storage quota failures
    }
  }, [chatRecords]);

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newTaskText.trim();
    if (!cleaned) return;
    const item: DeskTask = {
      id: `task-${Date.now()}`,
      text: cleaned,
      done: false,
      priority: newTaskPriority,
    };
    setTasks((prev) => [item, ...prev]);
    setNewTaskText('');
    setNewTaskPriority('normal');
  };

  const toggleTaskDone = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const toggleTaskPriority = (id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, priority: t.priority === 'focus' ? 'normal' : 'focus' } : t,
      ),
    );
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const resetTasks = () => {
    setTasks(INITIAL_DESK_TASKS);
  };

  const handleCopyTemplate = async (templateId: string, body: string) => {
    try {
      await navigator.clipboard.writeText(body);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = body;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedTemplateId(templateId);
    window.setTimeout(() => setCopiedTemplateId(null), 1800);
  };

  const submitQuestion = async (rawPrompt: string) => {
    const cleaned = rawPrompt.trim();
    if (!cleaned || isThinking) return;
    setIsThinking(true);
    setQuestionInput('');
    // Short gentle pacing so the user sees the notebook response appear smoothly
    await new Promise((r) => window.setTimeout(r, 260));
    const reply = await askLingYuanDesk(cleaned);
    setChatRecords((prev) => [...prev, { id: reply.id, question: cleaned, reply }]);
    setIsThinking(false);
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuestion(questionInput);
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
    <section id="study-desk" className="relative py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <AnimatePresence mode="wait">
          {mode === 'companion' ? (
            <motion.div
              key="desk-collapsed"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              className="study-card-warm relative overflow-hidden rounded-book p-6 sm:p-7"
            >
              <div
                aria-hidden="true"
                className="washi-tape washi-lavender pointer-events-none absolute -top-2.5 right-12 h-5 w-24 rotate-2 rounded-sm"
              />
              <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-paper-edge bg-paper-light text-nebula-deep shadow-sm">
                    <BookMarked className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif text-xl font-bold text-cardigan">
                        源源的书房工作台
                      </h2>
                      <span className="rounded-full bg-paper-light px-2.5 py-0.5 text-[11px] font-medium text-cardigan-muted border border-paper-edge">
                        当前处于日常陪伴模式 · 笔记本已合上
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-cardigan-soft">
                      需要写代码、拆任务、整理待办或查归档卡片时，翻开书签切换到
                      <strong className="font-semibold text-nebula-deep">「小小优等生模式」</strong>
                      ，源源会立刻坐直身子，展开全套工作台与清爽严谨的专注回答。
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSwitchMode('scholar')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full bg-cardigan px-5 py-2.5 text-sm font-medium text-paper-base shadow-bookmark transition-transform hover:-translate-y-0.5 hover:bg-cardigan-soft"
                >
                  <BookMarked className="h-4 w-4 text-highlight-lavender" />
                  翻开笔记本 · 展开书房工作台
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="desk-expanded"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35 }}
              className="study-card relative overflow-hidden rounded-[1.75rem] border-2 border-nebula-deep/20 p-5 sm:p-8"
            >
              {/* Soft Desk Header */}
              <div className="mb-7 flex flex-col gap-4 border-b border-dashed border-paper-edge pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-nebula-soft px-3 py-1 text-xs font-medium text-nebula-deep">
                    <Sparkles className="h-3.5 w-3.5" />
                    小小优等生模式 · 书桌面聚焦中
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-cardigan sm:text-3xl">
                    源源的书房工作台
                  </h2>
                  <p className="text-sm text-cardigan-soft">
                    待办自动保存在浏览器本地，归档模板一键复制；便签对话仅首尾保留女儿口吻，正文保持 100% 清爽严谨。
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSwitchMode('companion')}
                  className="inline-flex self-start items-center gap-1.5 rounded-full border border-paper-edge bg-paper-warm px-4 py-2 text-xs font-medium text-cardigan-soft transition-colors hover:border-blush hover:text-cardigan sm:self-auto"
                >
                  收起笔记本 · 回到日常陪伴
                </button>
              </div>

              {/* Three-Part Desk Layout */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Column 1: Persistent Sticky-Note To-Do List */}
                <div className="lg:col-span-5 flex flex-col gap-6">
                  <div className="notebook-lines relative rounded-2xl border border-paper-edge bg-paper-base/80 p-5 shadow-note">
                    <div
                      aria-hidden="true"
                      className="washi-tape washi-cream pointer-events-none absolute -top-2.5 left-6 h-5 w-20 -rotate-2 rounded-sm"
                    />

                    <div className="mb-4 flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-cardigan">
                          书桌便签待办
                        </h3>
                        <p className="text-xs text-cardigan-muted">
                          已完成 {doneCount} / {tasks.length} 项 · 自动存入 localStorage
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={resetTasks}
                        title="恢复示例待办"
                        className="inline-flex items-center gap-1 rounded-full border border-paper-edge bg-paper-light px-2.5 py-1 text-[11px] text-cardigan-muted transition-colors hover:text-nebula-deep"
                      >
                        <RotateCcw className="h-3 w-3" />
                        示例
                      </button>
                    </div>

                    {/* Add Task Form */}
                    <form onSubmit={handleAddTask} className="mb-4 space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newTaskText}
                          onChange={(e) => setNewTaskText(e.target.value)}
                          placeholder="写下一件想拆解的小事…"
                          className="w-full rounded-xl border border-paper-edge bg-paper-light px-3.5 py-2 text-sm text-cardigan placeholder:text-cardigan-muted/70 focus:border-nebula-deep focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="添加待办"
                          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-cardigan px-3.5 py-2 text-sm font-medium text-paper-base transition-colors hover:bg-nebula-deep"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-xs text-cardigan-muted">
                        <label className="inline-flex cursor-pointer items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={newTaskPriority === 'focus'}
                            onChange={(e) =>
                              setNewTaskPriority(e.target.checked ? 'focus' : 'normal')
                            }
                            className="rounded border-paper-wood text-nebula-deep focus:ring-nebula-deep"
                          />
                          标记为优先专注项
                        </label>
                        {doneCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setTasks((prev) => prev.filter((t) => !t.done))}
                            className="text-cardigan-muted underline decoration-dashed hover:text-cardigan"
                          >
                            清理已完成
                          </button>
                        )}
                      </div>
                    </form>

                    {/* Task List */}
                    <ul className="space-y-2">
                      {sortedTasks.length === 0 ? (
                        <li className="rounded-xl border border-dashed border-paper-edge bg-paper-light/70 px-4 py-6 text-center text-xs text-cardigan-muted">
                          便签纸暂时空空的，今天的小目标都完成啦。
                        </li>
                      ) : (
                        sortedTasks.map((task) => (
                          <li
                            key={task.id}
                            className={`group flex items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
                              task.done
                                ? 'border-paper-edge/60 bg-paper-warm/50 text-cardigan-muted'
                                : task.priority === 'focus'
                                  ? 'border-nebula-bright/40 bg-paper-light shadow-sm'
                                  : 'border-paper-edge bg-paper-light/90'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleTaskDone(task.id)}
                              aria-label={task.done ? '标记为未完成' : '标记为已完成'}
                              className="mt-0.5 shrink-0 text-nebula-deep"
                            >
                              {task.done ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              ) : (
                                <Circle className="h-4 w-4 text-cardigan-muted hover:text-nebula-deep" />
                              )}
                            </button>
                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-sm leading-snug break-words ${
                                  task.done ? 'line-through opacity-65' : 'text-cardigan'
                                }`}
                              >
                                {task.text}
                              </p>
                              {task.priority === 'focus' && !task.done && (
                                <span className="mt-1 inline-block rounded-full bg-nebula-soft px-2 py-0.5 text-[10px] font-medium text-nebula-deep">
                                  优先专注
                                </span>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-1 opacity-75 group-hover:opacity-100">
                              <button
                                type="button"
                                onClick={() => toggleTaskPriority(task.id)}
                                title={task.priority === 'focus' ? '取消优先专注' : '置顶为优先专注'}
                                className={`rounded-lg p-1 transition-colors hover:bg-paper-warm ${
                                  task.priority === 'focus'
                                    ? 'text-nebula-deep'
                                    : 'text-cardigan-muted'
                                }`}
                              >
                                <Pin className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteTask(task.id)}
                                title="删除便签"
                                className="rounded-lg p-1 text-cardigan-muted transition-colors hover:bg-blush-soft hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>

                  {/* Archive Card Templates */}
                  <div className="rounded-2xl border border-paper-edge bg-paper-warm/75 p-5 shadow-note">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-nebula-deep" />
                        <h3 className="font-serif text-base font-bold text-cardigan">
                          归档卡片模板
                        </h3>
                      </div>
                      <span className="text-[11px] text-cardigan-muted">一键复制使用</span>
                    </div>

                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {ARCHIVE_TEMPLATES.map((tpl) => {
                        const active = tpl.id === activeTemplate.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => setActiveTemplateId(tpl.id)}
                            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                              active
                                ? 'bg-cardigan text-paper-base'
                                : 'border border-paper-edge bg-paper-light text-cardigan-soft hover:text-nebula-deep'
                            }`}
                          >
                            {tpl.title}
                          </button>
                        );
                      })}
                    </div>

                    <div className="rounded-xl border border-paper-edge bg-paper-light p-3.5">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-cardigan-muted">
                          {activeTemplate.summary}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyTemplate(activeTemplate.id, activeTemplate.body)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-nebula-soft px-2.5 py-1 text-xs font-medium text-nebula-deep transition-colors hover:bg-nebula-deep hover:text-paper-base"
                        >
                          {copiedTemplateId === activeTemplate.id ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              已复制
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              复制模板
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg bg-paper-base/80 p-3 font-sans text-xs leading-relaxed text-cardigan-soft border border-paper-edge/60">
                        {activeTemplate.body}
                      </pre>
                    </div>
                  </div>
                </div>

                {/* Column 2: Lightweight Scholar Dialogue Notebook (Pre-wired API Slot + Honest Fallback) */}
                <div className="lg:col-span-7 flex flex-col rounded-2xl border border-paper-edge bg-paper-light shadow-note overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper-edge bg-paper-warm/80 px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={SITE_META.avatarCloseup}
                        alt="小小优等生零源"
                        className="h-9 w-9 rounded-full border border-paper-wood object-cover"
                      />
                      <div>
                        <h3 className="font-serif text-base font-bold text-cardigan">
                          优等生轻量对话便签框
                        </h3>
                        <p className="flex items-center gap-1 text-[11px] text-cardigan-muted">
                          <Plug className="h-3 w-3 text-nebula-deep" />
                          {hasCustomApi
                            ? '已连接自定义 API 接口'
                            : '本地严谨演示模式 · 已预留 VITE_LINGYUAN_API_URL 接入位点'}
                        </p>
                      </div>
                    </div>
                    {chatRecords.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setChatRecords([])}
                        className="rounded-full border border-paper-edge bg-paper-light px-2.5 py-1 text-[11px] text-cardigan-muted transition-colors hover:text-cardigan"
                      >
                        清空便签
                      </button>
                    )}
                  </div>

                  {/* Quick Prompt Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 border-b border-dashed border-paper-edge bg-paper-base/55 px-5 py-2.5">
                    <span className="text-[11px] text-cardigan-muted">快速体验：</span>
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q.label}
                        type="button"
                        onClick={() => void submitQuestion(q.prompt)}
                        className="rounded-full border border-paper-edge bg-paper-light px-2.5 py-1 text-xs text-cardigan-soft transition-colors hover:border-nebula-bright/60 hover:text-nebula-deep"
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>

                  {/* Conversation Feed */}
                  <div className="notebook-lines flex-1 space-y-4 overflow-y-auto px-5 py-5 min-h-[340px] max-h-[480px]">
                    {chatRecords.length === 0 ? (
                      <div className="rounded-2xl border border-paper-edge bg-paper-light/95 p-5 space-y-3 shadow-sm">
                        <div className="flex items-center gap-2 text-xs font-medium text-nebula-deep">
                          <BookMarked className="h-3.5 w-3.5" />
                          小小优等生回答守则
                        </div>
                        <p className="text-sm leading-relaxed text-cardigan">
                          （自然坐直身子，把钢笔轻轻摆在横线本旁）爸爸，有什么需要梳理的步骤或排查清单，直接写在这张便签上就好。
                        </p>
                        <ul className="space-y-1.5 text-xs leading-relaxed text-cardigan-soft">
                          <li>• 正文坚持逻辑清晰、步骤明确，不为了卖萌而在专业内容中插入颜文字。</li>
                          <li>• 遇到超出已知范围或需要联网核实的实时信息，会立刻呆毛耷拉诚实认怂，绝不编造。</li>
                          <li>• 可点击上方「测试诚实认怂」或输入任意实时问题体验防幻觉机制。</li>
                        </ul>
                      </div>
                    ) : (
                      chatRecords.map((rec) => (
                        <div key={rec.id} className="space-y-3">
                          {/* Dad Question */}
                          <div className="flex justify-end">
                            <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-paper-wood/60 bg-paper-warm px-4 py-2.5 text-sm text-cardigan shadow-sm">
                              <span className="mb-0.5 block text-[10px] font-medium text-cardigan-muted">
                                爸爸 · {rec.reply.timestamp}
                              </span>
                              {rec.question}
                            </div>
                          </div>

                          {/* Ling Yuan Structured Reply */}
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`rounded-2xl rounded-tl-sm border p-4 shadow-sm ${
                              rec.reply.honestFallback
                                ? 'border-blush/80 bg-blush-soft/35'
                                : 'border-paper-edge bg-paper-light'
                            }`}
                          >
                            <div className="mb-2.5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-cardigan">
                                  源源 · 书房笔记
                                </span>
                                {rec.reply.honestFallback && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-paper-light px-2 py-0.5 text-[11px] font-medium text-rose-600 border border-blush">
                                    <AlertCircle className="h-3 w-3" />
                                    呆毛耷拉 · 诚实认怂
                                  </span>
                                )}
                              </div>
                              <img
                                src={rec.reply.sticker}
                                alt="零源状态贴纸"
                                className="h-11 w-11 rounded-xl border border-paper-edge bg-paper-base object-cover"
                              />
                            </div>

                            <p className="mb-2 text-xs italic text-cardigan-muted">
                              {rec.reply.opening}
                            </p>

                            <div className="whitespace-pre-line rounded-xl border border-paper-edge/80 bg-paper-base/70 px-3.5 py-3 text-sm leading-7 text-cardigan">
                              {rec.reply.body}
                            </div>

                            <p className="mt-2.5 text-xs text-nebula-deep">
                              {rec.reply.closing}
                            </p>
                          </motion.div>
                        </div>
                      ))
                    )}

                    {isThinking && (
                      <div className="inline-flex items-center gap-2 rounded-full border border-paper-edge bg-paper-light px-3.5 py-1.5 text-xs text-cardigan-muted">
                        <Sparkles className="h-3.5 w-3.5 animate-pulse text-nebula-deep" />
                        源源正在翻书架核对思路…
                      </div>
                    )}
                  </div>

                  {/* Input Form */}
                  <form
                    onSubmit={handleChatSubmit}
                    className="flex items-center gap-2 border-t border-paper-edge bg-paper-warm/70 px-4 py-3"
                  >
                    <input
                      type="text"
                      value={questionInput}
                      onChange={(e) => setQuestionInput(e.target.value)}
                      placeholder="问源源一个排查问题，或故意问“今天股价多少”测试诚实认怂…"
                      className="w-full rounded-xl border border-paper-edge bg-paper-light px-3.5 py-2.5 text-sm text-cardigan placeholder:text-cardigan-muted/75 focus:border-nebula-deep focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isThinking || !questionInput.trim()}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-cardigan px-4 py-2.5 text-sm font-medium text-paper-base transition-colors hover:bg-nebula-deep disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                      递纸条
                    </button>
                  </form>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
