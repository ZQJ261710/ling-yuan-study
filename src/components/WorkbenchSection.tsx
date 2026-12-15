import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ARCHIVE_TEMPLATES,
  POMODORO_SCHEMES,
  replyLocally,
  type DeskTask,
  type FocusDailyStats,
  type PomodoroSchemeKey,
} from '../data/lingyuanData';
import { recordId, type CloudChatReply, type WebChatMessage } from '../utils/studyCloud';
import { getEmotionPresentation, normalizeLingyuanAction, type LingyuanAction } from '../utils/emotionPresentation';
import { primeStudyAudio } from '../utils/studyAudio';
import ChatMarkdown, { renderInlineMarkdown } from './ChatMarkdown';
import EditorialSectionHeader from './EditorialSectionHeader';
import { CheckHairline, CloseHairline, CopyHairline } from './HairlineDecor';
import ScrollReveal from './ScrollReveal';

interface WorkbenchSectionProps {
  userNickname?: string;
  chatStorageKey: string;
  messages?: WebChatMessage[];
  onMessagesChange?: (updater: (prev: WebChatMessage[]) => WebChatMessage[]) => void;
  incomingPushVersion?: number;
  onBreakdown?: (task: DeskTask) => Promise<string[] | undefined>;
  onChat?: (prompt: string) => Promise<CloudChatReply | undefined>;
  onLoadChatHistory?: (limit?: number) => Promise<WebChatMessage[] | null>;
  onClearChatHistory?: () => Promise<boolean>;
  onSyncLatestAction?: (action: LingyuanAction) => void;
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
const MAX_LOCAL_CHAT_MESSAGES = 30;

function readLocalChat(storageKey: string): WebChatMessage[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is WebChatMessage =>
          Boolean(m) &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .slice(-MAX_LOCAL_CHAT_MESSAGES);
  } catch {
    return [];
  }
}

function writeLocalChat(storageKey: string, list: WebChatMessage[]) {
  try {
    if (list.length === 0) {
      localStorage.removeItem(storageKey);
    } else {
      localStorage.setItem(storageKey, JSON.stringify(list.slice(-MAX_LOCAL_CHAT_MESSAGES)));
    }
  } catch {
    // ignore private browsing quota errors
  }
}

function formatMessageHHMM(isoOrText: string): string {
  if (!isoOrText) return '';
  if (/^\d{2}:\d{2}$/.test(isoOrText)) return isoOrText;
  const parsed = new Date(isoOrText);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function normalizeParagraphs(raw: string): string[] {
  const normalized = raw
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!normalized) return [];
  return normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function parseBreakdownContent(content: string): { lead: string; steps: string[] } | null {
  const lines = content
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const stepLines = lines.filter((line) => /^\d+[.、)]\s*/.test(line));
  if (stepLines.length < 2) return null;
  const firstStepIdx = lines.findIndex((line) => /^\d+[.、)]\s*/.test(line));
  const lead = lines.slice(0, firstStepIdx).join(' ');
  const steps = stepLines.map((line) => line.replace(/^\d+[.、)]\s*/, '').trim()).filter(Boolean);
  return steps.length >= 2 ? { lead, steps } : null;
}

function metaTagLabel(metaTag?: WebChatMessage['metaTag']): string {
  if (metaTag === 'breakdown') return '任务拆解';
  if (metaTag === 'task_updated') return '已同步待办';
  if (metaTag === 'ui_synced') return '已同步书房';
  if (metaTag === 'proactive') return '主动搭话';
  if (metaTag === 'reminder') return '提醒';
  if (metaTag === 'mutter') return '轻语';
  if (metaTag === 'fallback') return '本地回退';
  return '';
}

/**
 * 视图 B「小小优等生」· 01 WORKBENCH 任务清单与专注账本
 * 左栏：与番茄钟双向绑定的待办列表（每完成 1 轮自动 +1 枚深钴蓝墨点）+ 书房对谈手记风多轮窗
 * 右栏：按自然日持久化的今日专注流水账本 + 快捷归档模板
 */
export default function WorkbenchSection({
  userNickname,
  chatStorageKey,
  messages: controlledMessages,
  onMessagesChange,
  incomingPushVersion = 0,
  onBreakdown,
  onChat,
  onLoadChatHistory,
  onClearChatHistory,
  onSyncLatestAction,
  tasks,
  activeTaskId,
  scheme,
  stats,
  onAddTask,
  onToggleTask,
  onBindTask,
  onRemoveTask,
}: WorkbenchSectionProps) {
  const isControlled =
    Array.isArray(controlledMessages) && typeof onMessagesChange === 'function';
  const [newTaskText, setNewTaskText] = useState('');
  const [copiedTplId, setCopiedTplId] = useState<string | null>(null);
  const [expandedTplId, setExpandedTplId] = useState<string>('');

  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState<'task' | 'question' | null>(null);
  const [internalMessages, setInternalMessages] = useState<WebChatMessage[]>(() =>
    readLocalChat(chatStorageKey)
  );
  const messages = isControlled ? controlledMessages : internalMessages;
  const [confirmClear, setConfirmClear] = useState(false);
  const [hasUnseenBelow, setHasUnseenBelow] = useState(false);

  const chatListRef = useRef<HTMLDivElement>(null);
  const hasLocalInteractionRef = useRef(false);
  const clearTimerRef = useRef<number | null>(null);
  const isNearBottomRef = useRef(true);
  const prevIncomingVersionRef = useRef(incomingPushVersion);

  const setMessagesList = useCallback(
    (updater: (prev: WebChatMessage[]) => WebChatMessage[]) => {
      if (onMessagesChange) {
        onMessagesChange(updater);
      } else {
        setInternalMessages((prev) => {
          const next = updater(prev).slice(-100);
          writeLocalChat(chatStorageKey, next);
          return next;
        });
      }
    },
    [chatStorageKey, onMessagesChange]
  );

  const activeTask = tasks.find((t) => t.id === activeTaskId) ?? tasks.find((t) => !t.done) ?? null;
  const completedCount = tasks.filter((t) => t.done).length;
  const schemeCfg = POMODORO_SCHEMES[scheme];
  const displayUserLabel = userNickname?.trim() || '你';

  const scrollChatToBottom = useCallback((smooth = false) => {
    window.requestAnimationFrame(() => {
      const el = chatListRef.current;
      if (!el) return;
      el.scrollTo({
        top: el.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    });
  }, []);

  const handleChatScroll = useCallback(() => {
    const el = chatListRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 48;
    isNearBottomRef.current = nearBottom;
    if (nearBottom) {
      setHasUnseenBelow(false);
    }
  }, []);

  // 登录后拉取云端最近 40 条网页对话历史；未登录或离线则保留本机缓存（受控模式下仅挂载定位到底部）
  useEffect(() => {
    let cancelled = false;
    if (messages.length > 0) {
      scrollChatToBottom(false);
    }
    if (isControlled || !onLoadChatHistory) return;
    void onLoadChatHistory(40).then((remote) => {
      if (cancelled || hasLocalInteractionRef.current || remote === null) return;
      setMessagesList(() => remote);
      scrollChatToBottom(false);
      const lastAssistant = [...remote].reverse().find((m) => m.role === 'assistant');
      if (lastAssistant?.action && onSyncLatestAction) {
        onSyncLatestAction(lastAssistant.action);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isControlled, onLoadChatHistory, chatStorageKey]);

  // 后台主动推送到达时：接近底部则顺滑滚到底部，否则保留当前阅读位置并提示新消息
  useEffect(() => {
    if (incomingPushVersion === prevIncomingVersionRef.current) return;
    prevIncomingVersionRef.current = incomingPushVersion;
    const el = chatListRef.current;
    const nearBottom = !el || el.scrollHeight - el.scrollTop - el.clientHeight <= 48;
    if (nearBottom) {
      isNearBottomRef.current = true;
      setHasUnseenBelow(false);
      scrollChatToBottom(true);
    } else {
      isNearBottomRef.current = false;
      setHasUnseenBelow(true);
    }
  }, [incomingPushVersion, scrollChatToBottom]);

  // 清理二次确认计时器
  useEffect(() => {
    return () => {
      if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current);
    };
  }, []);

  const appendMessages = useCallback(
    (incoming: WebChatMessage[]) => {
      hasLocalInteractionRef.current = true;
      isNearBottomRef.current = true;
      setHasUnseenBelow(false);
      setMessagesList((prev) => [...prev, ...incoming].slice(-100));
      scrollChatToBottom(true);
    },
    [scrollChatToBottom, setMessagesList]
  );

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTaskText.trim();
    if (!cleaned) return;
    onAddTask(cleaned);
    setNewTaskText('');
  };

  const handleBreakdownActiveTask = async () => {
    if (loading) return;
    setConfirmClear(false);
    const target = activeTask?.text ?? '';
    let steps = activeTask?.substeps;
    if (activeTask && onBreakdown) {
      setLoading('task');
      scrollChatToBottom(true);
      try {
        steps = (await onBreakdown(activeTask)) ?? steps;
      } finally {
        setLoading(null);
      }
    }
    const fallbackSteps = target
      ? [
          '先花三分钟列出最小完成标准，不加额外需求',
          '集中二十分钟只推进核心主干，别中途切窗口',
          '最后两分钟自查结果并在工作台勾掉它',
        ]
      : ['明确完成标准', '先把最卡手的一小块做通', '留五分钟核对并收尾'];
    const finalSteps = steps?.length ? steps : fallbackSteps;
    const lead = target ? `围绕「${target}」按三步拆开：` : '先绑定一件待办，再按三步走：';
    const bodyText = `${lead}\n${finalSteps.map((step, i) => `${i + 1}. ${step}`).join('\n')}`;
    appendMessages([
      {
        id: `bd-${recordId()}`,
        role: 'assistant',
        content: bodyText,
        metaTag: 'breakdown',
        createdAt: new Date().toISOString(),
      },
    ]);
  };

  const handleAskWorkbench = async (promptText: string) => {
    const cleaned = promptText.trim();
    if (!cleaned || loading) return;
    setConfirmClear(false);
    setQuestion('');
    const optimisticUserId = `u-${recordId()}`;
    appendMessages([
      {
        id: optimisticUserId,
        role: 'user',
        content: cleaned,
        metaTag: '',
        createdAt: new Date().toISOString(),
      },
    ]);
    setLoading('question');
    try {
      const cloudReply = await onChat?.(cleaned);
      if (cloudReply) {
        if (typeof cloudReply.userMessageId === 'number') {
          const srvUserId = cloudReply.userMessageId;
          setMessagesList((prev) =>
            prev.map((m) =>
              m.id === optimisticUserId
                ? { ...m, id: `srv-${srvUserId}`, serverId: srvUserId }
                : m
            )
          );
        }
        const metaTag: WebChatMessage['metaTag'] = cloudReply.tasksChanged
          ? 'task_updated'
          : cloudReply.uiActions.length > 0
            ? 'ui_synced'
            : '';
        appendMessages([
          {
            id:
              typeof cloudReply.assistantMessageId === 'number'
                ? `srv-${cloudReply.assistantMessageId}`
                : `a-${recordId()}`,
            serverId: cloudReply.assistantMessageId,
            role: 'assistant',
            content: cloudReply.text,
            metaTag,
            action: cloudReply.action,
            taskActions: cloudReply.taskActions,
            uiActions: cloudReply.uiActions,
            createdAt: new Date().toISOString(),
          },
        ]);
      } else {
        const local = replyLocally(cleaned);
        const parts = [
          local.opening && local.opening !== '本机回复' ? local.opening : '',
          local.body,
          local.closing ? `“${local.closing}”` : '',
        ].filter(Boolean);
        appendMessages([
          {
            id: `f-${recordId()}`,
            role: 'assistant',
            content: parts.join('\n\n'),
            metaTag: 'fallback',
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } finally {
      setLoading(null);
    }
  };

  const handleRequestClear = () => {
    if (loading) return;
    setConfirmClear(true);
    if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current);
    clearTimerRef.current = window.setTimeout(() => {
      setConfirmClear(false);
      clearTimerRef.current = null;
    }, 4500);
  };

  const handleConfirmClear = async () => {
    if (clearTimerRef.current !== null) {
      window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    setConfirmClear(false);
    setHasUnseenBelow(false);
    isNearBottomRef.current = true;
    hasLocalInteractionRef.current = true;
    setMessagesList(() => []);
    writeLocalChat(chatStorageKey, []);
    if (onClearChatHistory) {
      await onClearChatHistory();
    }
  };

  const handleChatWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollHeight <= el.clientHeight) return;
    const atTop = el.scrollTop <= 0;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
    if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBottom)) {
      e.stopPropagation();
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
      className="relative mx-auto w-full max-w-[1380px] scroll-mt-20 px-6 py-16 sm:px-10 md:py-20 lg:px-14"
    >
      <EditorialSectionHeader
        index="01"
        spacedEn="WORKBENCH"
        zhTitle="任务清单与专注账本"
        subtitle="与首屏番茄钟双向绑定，完成一轮自动记一枚墨点"
      />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        {/* 左栏：待办清单（带专注墨点）+ 书房对谈手记风多轮窗 */}
        <ScrollReveal className="flex min-w-0 flex-col gap-9 lg:col-span-6 lg:border-r lg:border-hairline lg:pr-12">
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

            <ul className="mt-3 max-h-[240px] divide-y divide-hairline overflow-y-auto border-b border-hairline editorial-scrollbar pr-1" data-lenis-prevent="">
              {tasks.map((task) => {
                const isBound = task.id === activeTaskId;
                return (
                  <li key={task.id} className="group flex items-start justify-between gap-3 py-3">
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

          {/* 书房对谈手记风 · 三段式固定高度多轮对话窗 */}
          <div
            data-workbench-chat="true"
            className="flex flex-col border border-hairline bg-paper-card"
          >
            {/* 顶栏：标题 + 按当前绑定任务拆步骤 + 轻量二次确认清空记录 */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-hairline px-4 py-3">
              <h3 className="font-mincho text-sm font-medium tracking-[0.2em] text-ink">
                与零源对话 · 拆步骤
              </h3>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => void handleBreakdownActiveTask()}
                  disabled={!!loading}
                  aria-busy={loading === 'task'}
                  className="whitespace-nowrap border-b border-ink pb-0.5 font-mincho text-xs tracking-[0.12em] text-ink transition-colors hover:border-cobalt hover:text-cobalt disabled:opacity-45"
                >
                  {loading === 'task' ? (
                    <span className="motion-safe:animate-pulse">正在拆分…</span>
                  ) : (
                    '按当前绑定任务拆 1 / 2 / 3 →'
                  )}
                </button>

                {messages.length > 0 && (
                  confirmClear ? (
                    <span className="inline-flex items-center gap-2 font-mincho text-[11.5px]">
                      <button
                        type="button"
                        onClick={() => void handleConfirmClear()}
                        className="border-b border-blush pb-0.5 text-blush transition-opacity hover:opacity-80"
                      >
                        确认清空
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="text-ink-faint transition-colors hover:text-ink"
                      >
                        取消
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRequestClear}
                      disabled={!!loading}
                      title="仅清空当前网页展示记录，不影响云端长期记忆"
                      className="whitespace-nowrap font-mincho text-[11.5px] tracking-[0.1em] text-ink-faint transition-colors hover:text-ink disabled:opacity-35"
                    >
                      清空记录
                    </button>
                  )
                )}
              </div>
            </div>

            {/* 中段：严格限高可滚动多轮历史区（data-lenis-prevent 防止 Lenis 抢滚轮） */}
            <div
              ref={chatListRef}
              data-workbench-chat-list="true"
              data-lenis-prevent=""
              onWheel={handleChatWheel}
              onScroll={handleChatScroll}
              role="log"
              aria-live="polite"
              aria-label="与零源的多轮对谈记录"
              className="editorial-scrollbar h-[clamp(240px,34dvh,360px)] space-y-4 overflow-y-auto overscroll-contain px-4 py-3.5"
            >
              {messages.length === 0 && !loading && (
                activeTask?.substeps?.length === 3 ? (
                  <div className="border-l-2 border-nebula py-0.5 pl-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mincho text-xs font-medium tracking-[0.18em] text-ink">
                          零源
                        </span>
                        <span aria-hidden="true" className="text-ink-faint">
                          |
                        </span>
                        <span className="font-mono text-[10px] tracking-[0.12em] text-ink-muted">
                          已存步骤
                        </span>
                      </div>
                    </div>
                    <ol className="mt-1.5 list-inside list-decimal space-y-1 text-[13px] leading-[1.65] text-ink-secondary">
                      {activeTask.substeps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center px-4 text-center font-mincho text-xs leading-7 tracking-[0.12em] text-ink-muted">
                    有拿不准的题、要拆的步骤，或者想随口聊两句，都可以直接写在下面。
                  </div>
                )
              )}

              {messages.map((msg) => {
                const timeText = formatMessageHHMM(msg.createdAt);

                if (msg.role === 'user') {
                  const paragraphs = normalizeParagraphs(msg.content);
                  return (
                    <article
                      key={msg.id}
                      data-chat-role="user"
                      className="border-l border-hairline-strong bg-paper-inset px-3.5 py-2.5"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mincho text-[11.5px] tracking-[0.14em] text-ink-muted">
                          {displayUserLabel}
                        </span>
                        {timeText && (
                          <span
                            className="font-mono text-[10px] text-ink-faint"
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {timeText}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 space-y-1.5 text-[13px] leading-[1.65] text-ink-secondary">
                        {paragraphs.map((para, idx) => (
                          <p key={idx} className="whitespace-pre-line break-words">
                            {para}
                          </p>
                        ))}
                      </div>
                    </article>
                  );
                }

                const tagLabel = metaTagLabel(msg.metaTag);
                const parsedBreakdown =
                  msg.metaTag === 'breakdown' ? parseBreakdownContent(msg.content) : null;
                const actionKey = msg.action ? normalizeLingyuanAction(msg.action) : 'neutral';
                const emotionInfo = getEmotionPresentation(actionKey);
                const showEmotionLabel = actionKey !== 'neutral' && Boolean(emotionInfo.zhLabel);
                const borderColorStyle =
                  msg.metaTag === 'breakdown'
                    ? { borderColor: 'var(--accent-violet)' }
                    : msg.metaTag === 'fallback'
                      ? { borderColor: 'var(--line-strong)' }
                      : { borderColor: emotionInfo.accentColor };
                const syncItems = [...(msg.taskActions ?? []), ...(msg.uiActions ?? [])];

                return (
                  <article
                    key={msg.id}
                    data-chat-role="assistant"
                    data-chat-meta={msg.metaTag || ''}
                    data-chat-action={actionKey}
                    style={borderColorStyle}
                    className="border-l-2 py-0.5 pl-3.5"
                  >
                    <div
                      data-chat-header="assistant"
                      className="flex items-baseline justify-between gap-2"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mincho text-xs font-medium tracking-[0.18em] text-ink">
                          零源
                        </span>
                        {showEmotionLabel && (
                          <span className="font-mincho text-[11px] tracking-[0.08em] text-ink-muted">
                            · {emotionInfo.zhLabel}
                          </span>
                        )}
                        {tagLabel && (
                          <>
                            <span aria-hidden="true" className="text-ink-faint">
                              |
                            </span>
                            <span className="font-mono text-[10px] tracking-[0.12em] text-ink-muted">
                              {tagLabel}
                            </span>
                          </>
                        )}
                      </div>
                      {timeText && (
                        <span
                          className="font-mono text-[10px] text-ink-faint"
                          style={{ fontVariantNumeric: 'tabular-nums' }}
                        >
                          {timeText}
                        </span>
                      )}
                    </div>

                    {parsedBreakdown ? (
                      <div className="mt-1.5 space-y-1.5 text-[13px] leading-[1.65] text-ink-secondary">
                        {parsedBreakdown.lead && (
                          <p className="font-mincho text-xs text-ink">
                            {renderInlineMarkdown(parsedBreakdown.lead)}
                          </p>
                        )}
                        <ol className="list-inside list-decimal space-y-1">
                          {parsedBreakdown.steps.map((step, i) => (
                            <li key={i} className="break-words">
                              {renderInlineMarkdown(step)}
                            </li>
                          ))}
                        </ol>
                      </div>
                    ) : (
                      <ChatMarkdown content={msg.content} className="mt-1.5" />
                    )}

                    {syncItems.length > 0 && (
                      <p className="mt-2 border-t border-hairline pt-1.5 font-mono text-[10px] tracking-[0.12em] text-cobalt">
                        已同步 · {syncItems.join(' · ')}
                      </p>
                    )}
                  </article>
                );
              })}

              {loading && (
                <div
                  data-chat-waiting="true"
                  className="border-l border-hairline-strong py-1 pl-3.5 font-mincho text-xs tracking-[0.12em] text-ink-muted motion-safe:animate-pulse"
                >
                  {loading === 'task' ? '零源正在拆步骤……' : '零源正在翻笔记……'}
                </div>
              )}
            </div>

            {hasUnseenBelow && (
              <button
                type="button"
                data-chat-new-notice="true"
                onClick={() => {
                  isNearBottomRef.current = true;
                  setHasUnseenBelow(false);
                  scrollChatToBottom(true);
                }}
                className="flex w-full items-center justify-center border-t border-hairline bg-paper-inset py-1.5 font-mono text-[11px] tracking-[0.14em] text-cobalt transition-colors hover:bg-cobalt hover:text-canvas"
              >
                ↓ 零源刚发来新消息
              </button>
            )}

            {/* 底栏：锚定输入区（自上而下阅读与输入动线，发送期间防重复提交） */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                primeStudyAudio();
                void handleAskWorkbench(question);
              }}
              className="flex items-end gap-3 border-t border-hairline bg-paper-card px-4 py-3"
            >
              <input
                type="text"
                value={question}
                maxLength={2000}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="问零源一句，也可以请她拆步骤……"
                aria-label="给零源的消息"
                className="min-w-0 flex-1 border-b border-hairline-strong bg-transparent pb-1.5 text-xs text-ink placeholder:text-ink-faint focus:border-cobalt focus:outline-none"
              />
              <button
                type="submit"
                disabled={!question.trim() || !!loading}
                className="shrink-0 whitespace-nowrap border border-hairline-strong px-4 py-1.5 font-mincho text-xs tracking-[0.16em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-canvas disabled:opacity-35"
              >
                {loading === 'question' ? '整理中…' : '发送'}
              </button>
            </form>
          </div>
        </ScrollReveal>

        {/* 右栏：今日专注流水账本（按自然日记录）+ 快捷归档模板 */}
        <ScrollReveal delayMs={80} className="flex min-w-0 flex-col gap-10 lg:col-span-6">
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
