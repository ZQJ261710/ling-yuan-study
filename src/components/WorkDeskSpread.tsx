import { useEffect, useState, type FormEvent } from 'react';
import {
  ARCHIVE_TEMPLATES,
  INITIAL_DESK_TASKS,
  askLingYuanDesk,
  type DeskReply,
  type DeskTask,
} from '../data/lingyuanData';
import { AhogeMoodMark, CheckHairline, CopyHairline } from './HairlineDecor';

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

export default function WorkDeskSpread() {
  const [tasks, setTasks] = useState<DeskTask[]>(loadTasks);
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskFocus, setNewTaskFocus] = useState(false);

  const [activeTemplateId, setActiveTemplateId] = useState(ARCHIVE_TEMPLATES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [chatRecords, setChatRecords] = useState<ChatRecord[]>(loadChat);
  const [questionInput, setQuestionInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);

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
      { id: `task-${Date.now()}`, text: cleaned, done: false, priority: newTaskFocus ? 'focus' : 'normal' },
      ...prev,
    ]);
    setNewTaskText('');
    setNewTaskFocus(false);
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

  const handleCopyTemplate = async (id: string, body: string) => {
    await copyText(body);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
  };

  const submitQuestion = async (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned || isThinking) return;
    setIsThinking(true);
    setQuestionInput('');
    await new Promise((r) => window.setTimeout(r, 200));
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
    <div className="flex flex-1 flex-col md:min-h-0 md:flex-row">
      {/* LEFT PAGE: Persistent To-Do List + Archive Templates */}
      <section
        aria-label="书桌待办与归档模板"
        className="flex flex-col p-4 md:h-full md:min-h-0 md:w-1/2 md:flex-none md:p-6 md:pr-8 lg:p-7 lg:pr-10"
      >
        <div className="flex shrink-0 items-baseline justify-between border-b border-ink/20 pb-2.5">
          <h2 className="font-serif text-base font-semibold tracking-[0.18em] text-ink">
            书桌待办清单
          </h2>
          <span className="text-[11px] text-ink-muted">
            已完成 {doneCount} / {tasks.length} · 自动保存
          </span>
        </div>

        {/* Add Task Form */}
        <form onSubmit={handleAddTask} className="mt-3 shrink-0 space-y-1.5">
          <div className="flex items-end gap-2">
            <input
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="写下一件需要拆解的任务…"
              className="w-full border-b border-ink/30 bg-transparent px-0.5 py-1.5 text-xs text-ink placeholder:text-ink-faint focus:border-nebula-deep focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              className="shrink-0 border border-ink/30 bg-paper-warm px-3 py-1 font-serif text-xs tracking-[0.1em] text-ink transition-colors hover:border-nebula-deep hover:text-nebula-deep"
            >
              记下
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-ink-muted">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={newTaskFocus}
                onChange={(e) => setNewTaskFocus(e.target.checked)}
                className="accent-nebula-deep"
              />
              标为优先专注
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
                示例
              </button>
            </div>
          </div>
        </form>

        {/* Scrollable Ruled To-Do List */}
        <ul className="paper-scroll ruled-sheet mt-2 min-h-[120px] flex-1 divide-y divide-dashed divide-ink/15 overflow-y-auto border-y border-ink/15 pr-1">
          {sortedTasks.length === 0 ? (
            <li className="py-6 text-center font-serif text-xs text-ink-muted">
              今天的待办已经全部勾完啦。
            </li>
          ) : (
            sortedTasks.map((t) => (
              <li key={t.id} className="group flex items-start gap-2.5 py-2.5">
                <button
                  type="button"
                  onClick={() => toggleDone(t.id)}
                  aria-label={t.done ? '标记未完成' : '标记已完成'}
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border transition-colors ${
                    t.done
                      ? 'border-nebula-deep bg-nebula-deep text-paper-base'
                      : 'border-ink/35 bg-paper-sheet hover:border-nebula-deep'
                  }`}
                >
                  {t.done && <CheckHairline className="h-3 w-3" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs leading-5 sm:text-[13px] ${
                      t.done ? 'text-ink-faint line-through' : 'text-ink'
                    }`}
                  >
                    {t.text}
                  </p>
                  {t.priority === 'focus' && !t.done && (
                    <span className="mt-0.5 inline-block border-l-2 border-nebula-deep pl-1.5 text-[10px] text-nebula-deep">
                      优先专注
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2 text-[11px] text-ink-muted opacity-75 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => toggleFocus(t.id)}
                    className={t.priority === 'focus' ? 'text-nebula-deep' : 'hover:text-ink'}
                  >
                    {t.priority === 'focus' ? '取消' : '优先'}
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

        {/* Lower Left: Archive Card Templates */}
        <div className="mt-3 shrink-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {ARCHIVE_TEMPLATES.map((tpl) => {
                const active = tpl.id === activeTemplate.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setActiveTemplateId(tpl.id)}
                    className={`pb-0.5 font-serif tracking-[0.06em] transition-colors ${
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
            <button
              type="button"
              onClick={() => void handleCopyTemplate(activeTemplate.id, activeTemplate.body)}
              className="inline-flex items-center gap-1 border border-ink/25 bg-paper-sheet px-2.5 py-0.5 text-[11px] text-ink transition-colors hover:border-nebula-deep hover:text-nebula-deep"
            >
              {copiedId === activeTemplate.id ? (
                <>
                  <CheckHairline className="h-3 w-3 text-nebula-deep" />
                  已复制
                </>
              ) : (
                <>
                  <CopyHairline className="h-3 w-3" />
                  复制模板
                </>
              )}
            </button>
          </div>
          <pre className="paper-scroll max-h-28 overflow-y-auto whitespace-pre-wrap border border-ink/15 bg-paper-sheet/80 p-2.5 font-sans text-[11px] leading-5 text-ink-soft">
            {activeTemplate.body}
          </pre>
        </div>
      </section>

      {/* RIGHT PAGE: Lightweight Honor-Student Dialogue Notebook (Pre-wired API + Honest Fallback) */}
      <section
        aria-label="小小优等生对话便签框"
        className="flex flex-col border-t border-ink/15 p-4 pb-6 md:h-full md:min-h-0 md:w-1/2 md:flex-none md:border-t-0 md:p-6 md:pl-8 lg:p-7 lg:pl-10"
      >
        <div className="flex shrink-0 items-baseline justify-between border-b border-ink/20 pb-2.5">
          <div>
            <h2 className="font-serif text-base font-semibold tracking-[0.18em] text-ink">
              优等生对话便签
            </h2>
            <p className="mt-0.5 text-[10px] text-ink-muted">
              {hasCustomApi
                ? '已连接自定义外部接口'
                : '本地严谨演示 · 预留 VITE_LINGYUAN_API_URL 接入位点'}
            </p>
          </div>
          {chatRecords.length > 0 && (
            <button
              type="button"
              onClick={() => setChatRecords([])}
              className="text-[11px] text-ink-muted hover:text-ink"
            >
              清空记录
            </button>
          )}
        </div>

        {/* Quick Test Prompt Links */}
        <div className="mt-2.5 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-dashed border-ink/15 pb-2.5 text-[11px]">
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

        {/* Scrollable Dialogue Sheet */}
        <div className="paper-scroll ruled-sheet mt-3 min-h-[180px] flex-1 space-y-4 overflow-y-auto pr-1">
          {chatRecords.length === 0 ? (
            <div className="border-l-2 border-ink/25 py-1 pl-3.5 text-xs leading-6 text-ink-soft">
              <p className="font-serif text-sm text-ink">
                （自然坐直身子，把钢笔轻轻摆在横线本旁）爸爸，需要梳理的排查步骤或逻辑分析，直接写在这里就好。
              </p>
              <p className="mt-1.5 text-ink-muted">
                正文保持清爽严谨、绝不卖萌；遇到未知的实时外部信息，源源会让呆毛耷拉下来诚实认怂，绝不编造。
              </p>
            </div>
          ) : (
            chatRecords.map((rec) => (
              <div key={rec.id} className="space-y-2.5 border-b border-dashed border-ink/15 pb-4">
                <div className="text-right">
                  <span className="text-[10px] text-ink-muted">爸爸 · {rec.reply.timestamp}</span>
                  <p className="mt-0.5 inline-block border border-ink/20 bg-paper-warm/80 px-2.5 py-1 text-left text-xs text-ink">
                    {rec.question}
                  </p>
                </div>

                <div
                  className={`border-l-2 pl-3.5 ${
                    rec.reply.honestFallback
                      ? 'border-blush bg-blush-wash/50 py-1.5 pr-2.5'
                      : 'border-nebula-deep/65 py-0.5'
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1.5">
                    <span className="font-serif text-xs font-semibold tracking-[0.12em] text-ink">
                      零源
                    </span>
                    <AhogeMoodMark mood={rec.reply.honestFallback ? 'shy' : 'focused'} />
                    {rec.reply.honestFallback && (
                      <span className="ml-1 text-[10px] text-rose-700">呆毛耷拉 · 诚实认怂</span>
                    )}
                  </div>
                  <p className="text-[11px] italic text-ink-muted">{rec.reply.opening}</p>
                  <div className="mt-1.5 whitespace-pre-line border border-ink/15 bg-paper-sheet/90 px-3 py-2 text-xs leading-6 text-ink">
                    {rec.reply.body}
                  </div>
                  <p className="mt-1.5 text-[11px] text-nebula-deep">{rec.reply.closing}</p>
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
          className="mt-3 flex shrink-0 items-stretch gap-2 border-t border-ink/20 pt-2.5"
        >
          <input
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder="提问排查思路，或问“今天股价多少”测试认怂…"
            className="w-full border border-ink/25 bg-paper-sheet/85 px-3 py-1.5 text-xs text-ink placeholder:text-ink-faint focus:border-nebula-deep focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={isThinking || !questionInput.trim()}
            className="shrink-0 border border-ink/40 bg-ink px-3.5 py-1.5 font-serif text-xs tracking-[0.14em] text-paper-base transition-colors hover:bg-nebula-deep disabled:opacity-40"
          >
            递纸条
          </button>
        </form>
      </section>
    </div>
  );
}
