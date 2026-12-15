import { useCallback, useEffect, useRef, useState } from 'react';
import { getTodayDateKey, type DeskTask, type FocusLedgerEntry } from '../data/lingyuanData';
import {
  api, apiBase, authKey, cacheKey, changeTasks, CloudError, emptyPending, emptySpace, emptyStats,
  fromSnapshot, guestSpace, importGuest, offset, read, rolloverGuest, saveGuest, toSession, write,
  type ClientCommand, type CloudChatReply, type EmotionSnapshot, type Memory,
  type OwnerKernelOverview, type OwnerMemoryItem, type OwnerPersona, type Passport,
  type Preferences, type Snapshot, type WebChatMessage, type Workspace,
} from '../utils/studyCloud';
import { normalizeLingyuanAction } from '../utils/emotionPresentation';

const mergePath = () => '/sync/merge?tz_offset=' + offset();
const offline = '已保存在本机，连接恢复后会继续同步。';
const hasChanges = (space: Workspace) => Object.values(space.pending).some(value => Object.keys(value).length);

function restore(passport: Passport | null) {
  if (!passport) return guestSpace();
  const base = emptySpace();
  const raw = read<Partial<Workspace>>(cacheKey(passport.user.id), base);
  const basePending = emptyPending();
  const rawPending = raw.pending;
  const stats = raw.stats && Array.isArray(raw.stats.entries) && raw.stats.date === getTodayDateKey()
    ? raw.stats
    : emptyStats();
  return {
    tasks: Array.isArray(raw.tasks) ? raw.tasks : base.tasks,
    stats,
    pending: {
      tasks: Array.isArray(rawPending?.tasks) ? rawPending.tasks : basePending.tasks,
      changes: rawPending?.changes && typeof rawPending.changes === 'object' ? rawPending.changes : basePending.changes,
      sessions: Array.isArray(rawPending?.sessions) ? rawPending.sessions : basePending.sessions,
      deleted_ids: Array.isArray(rawPending?.deleted_ids) ? rawPending.deleted_ids : basePending.deleted_ids,
      preferences: rawPending?.preferences && typeof rawPending.preferences === 'object'
        ? rawPending.preferences
        : basePending.preferences,
    },
    totals: raw.totals && typeof raw.totals === 'object'
      ? {
          total_minutes: typeof raw.totals.total_minutes === 'number' ? raw.totals.total_minutes : 0,
          streak: typeof raw.totals.streak === 'number' ? raw.totals.streak : 0,
        }
      : base.totals,
    preferences: raw.preferences && typeof raw.preferences === 'object' ? raw.preferences : base.preferences,
    feedback: Array.isArray(raw.feedback) ? raw.feedback : base.feedback,
  };
}

export function useStudyCloud(scholar: boolean) {
  const [account, setAccount] = useState<Passport | null>(() => apiBase ? read(authKey, null) : null);
  const [space, setSpace] = useState(() => restore(account));
  const [message, setMessage] = useState('');
  const [online, setOnline] = useState(false);
  const [line, setLine] = useState<{ kind: 'greeting' | 'feedback'; text: string } | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [memory, setMemory] = useState<Memory | null>(null);
  const current = useRef(space);
  const owner = useRef(account);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const speaking = useRef(false);
  const sequence = useRef(0);

  const save = useCallback((value: Workspace) => {
    current.current = value;
    setSpace(value);
    if (owner.current) write(cacheKey(owner.current.user.id), value);
    else saveGuest(value);
  }, []);

  const switchAccount = useCallback((next: Passport | null, value: Workspace, fromOtherTab = false) => {
    sequence.current++;
    inFlight.current = null;
    speaking.current = false;
    owner.current = next;
    setAccount(next);
    setLine(null);
    setMemory(null);
    setOnline(!!next);
    if (fromOtherTab) {
      current.current = value;
      setSpace(value);
    } else {
      save(value);
      write(authKey, next);
    }
  }, [save]);

  const fail = useCallback((auth: Passport, err: unknown) => {
    if (owner.current !== auth) return;
    if (err instanceof CloudError && err.status === 401) {
      switchAccount(null, guestSpace());
      setMessage('登录已过期，请重新登录原账号同步本机记录。');
    } else {
      setOnline(false);
      setMessage(offline);
    }
  }, [switchAccount]);

  // 所有网络响应均校验账号；网络等待期间的本地编辑由下一批重放，不用旧快照覆盖。
  const flush = useCallback((): Promise<boolean> => {
    const auth = owner.current;
    if (!auth) return Promise.resolve(false);
    if (inFlight.current) return inFlight.current;
    const run = async () => {
      try {
        while (owner.current === auth) {
          const before = current.current;
          const result = await api<Snapshot>(mergePath(), auth.access_token,
            { ...before.pending, guest: false, today_only: true });
          if (owner.current !== auth) return false;
          if (before.pending !== current.current.pending) continue;
          const nextAuth: Passport = { ...auth, user: result.user };
          if (
            auth.user.is_owner !== result.user.is_owner ||
            auth.user.nickname !== result.user.nickname
          ) {
            owner.current = nextAuth;
            setAccount(nextAuth);
            write(authKey, nextAuth);
          }
          save({ ...fromSnapshot(result), feedback: current.current.feedback });
          setOnline(true);
          setMessage(old => old === offline ? '已同步。' : old);
          return true;
        }
      } catch (err) { fail(auth, err); }
      return false;
    };
    inFlight.current = run().finally(() => {
      if (owner.current === auth) inFlight.current = null;
    });
    return inFlight.current;
  }, [fail, save]);

  const refreshMemory = useCallback(async () => {
    const auth = owner.current;
    if (!auth) return;
    try {
      const result = await api<Memory>('/memory', auth.access_token);
      if (auth === owner.current) setMemory(result);
    } catch (err) { fail(auth, err); }
  }, [fail]);

  const sync = useCallback(async (manual = false) => {
    const auth = owner.current;
    if (!auth || !(await flush()) || auth !== owner.current) return;
    if (manual) {
      setMessage('已同步任务和专注记录。');
      await refreshMemory();
    }
    if (speaking.current) return;
    speaking.current = true;
    try {
      while (auth === owner.current && current.current.feedback.length) {
        const id = current.current.feedback[0];
        const turn = ++sequence.current;
        const result = await api<{ text: string }>('/ai/session-feedback', auth.access_token, { session_id: id });
        if (auth !== owner.current) return;
        if (turn === sequence.current) setLine({ kind: 'feedback', text: result.text });
        save({ ...current.current, feedback: current.current.feedback.filter(key => key !== id) });
      }
    } catch (err) { fail(auth, err); }
    finally { if (owner.current === auth) speaking.current = false; }
  }, [fail, flush, refreshMemory, save]);

  const authenticate = async (register: boolean, data: Record<string, string>) => {
    const auth = await api<Passport>(register ? '/auth/register' : '/auth/login', '', data);
    // 合并成功后才交接游客空间。请求失败时原始本地数据仍在。
    let before: Workspace;
    let snapshot: Snapshot;
    do {
      before = current.current;
      snapshot = await api<Snapshot>(mergePath(), auth.access_token, importGuest(before));
    } while (before !== current.current && !owner.current);
    if (owner.current) return;
    const saved = restore(auth);
    saveGuest(emptySpace());
    switchAccount(auth, hasChanges(saved) || saved.feedback.length ? saved : fromSnapshot(snapshot));
    setMessage('档案已连接，本机待办与专注记录已合并。');
  };

  const logout = () => {
    const pending = hasChanges(current.current);
    switchAccount(null, guestSpace());
    setMessage(pending ? '已退出。未同步的改动将在原账号下次登录后继续上传。' : '已退出，当前使用本机档案。');
  };

  useEffect(() => {
    if (!apiBase) return;
    const changed = (event: StorageEvent) => {
      if (event.key !== authKey && event.key !== null) return;
      const next = read<Passport | null>(authKey, null);
      if (next?.access_token === owner.current?.access_token) return;
      setDrawer(false);
      setMessage('');
      switchAccount(next, restore(next), true);
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, [switchAccount]);

  useEffect(() => {
    if (!drawer) setMessage(old => old === offline ? old : '');
  }, [drawer]);

  useEffect(() => {
    const clock = window.setInterval(() => {
      if (current.current.stats.date !== getTodayDateKey()) {
        save(owner.current ? { ...current.current, stats: emptyStats() } : rolloverGuest(current.current));
        void sync();
      }
    }, 30000);
    return () => window.clearInterval(clock);
  }, [sync, save]);

  useEffect(() => {
    if (!account || !hasChanges(space)) return;
    const timer = window.setTimeout(() => void sync(), 280);
    return () => window.clearTimeout(timer);
  }, [account, space.pending, sync]);

  useEffect(() => {
    if (!account) return;
    const resume = () => { if (!document.hidden) void sync(); };
    window.addEventListener('online', resume);
    document.addEventListener('visibilitychange', resume);
    const timer = window.setInterval(resume, 90000);
    return () => {
      window.removeEventListener('online', resume);
      document.removeEventListener('visibilitychange', resume);
      window.clearInterval(timer);
    };
  }, [account, sync]);

  useEffect(() => {
    if (!scholar || !account) return;
    const turn = ++sequence.current;
    let cancelled = false;
    void (async () => {
      if (!(await flush()) || cancelled || account !== owner.current) return;
      if (current.current.feedback.length) { void sync(); return; }
      try {
        const result = await api<{ text: string }>('/ai/greeting?local_hour=' + new Date().getHours() +
          '&tz_offset=' + offset(), account.access_token);
        if (!cancelled && turn === sequence.current) setLine({ kind: 'greeting', text: result.text });
      } catch { /* 继续显示本地短句 */ }
    })();
    return () => { cancelled = true; };
  }, [account, scholar, flush, sync]);

  useEffect(() => { if (drawer && account) void refreshMemory(); }, [account, drawer, refreshMemory]);

  const setTasks = useCallback((update: (tasks: DeskTask[]) => DeskTask[]) => {
    const value = current.current;
    const tasks = update(value.tasks);
    save(owner.current ? changeTasks(value, tasks) : { ...value, tasks });
  }, [save]);

  const finish = useCallback((entry: FocusLedgerEntry) => {
    const value = owner.current ? current.current : rolloverGuest(current.current);
    const base = value.stats.date === getTodayDateKey() ? value.stats : emptyStats();
    if (base.entries.some(e => e.id === entry.id)) return;
    const stats = { ...base, entries: [entry, ...base.entries], sessions: base.sessions + 1,
      totalMinutes: base.totalMinutes + entry.minutes };
    const tasks = value.tasks.map(t => t.id === entry.taskId ? { ...t, pomodoros: t.pomodoros + 1 } : t);
    setLine(null);
    sequence.current++;
    if (!owner.current) { save({ ...value, tasks, stats }); return; }
    save({ ...value, tasks, stats, feedback: [...value.feedback, entry.id],
      pending: { ...value.pending, sessions: [...value.pending.sessions, toSession(entry, stats.date, entry.taskId)] } });
    void sync();
  }, [save, sync]);

  const prefer = useCallback((patch: Preferences) => {
    if (!owner.current) return;
    const value = current.current;
    save({ ...value, preferences: { ...value.preferences, ...patch },
      pending: { ...value.pending, preferences: { ...value.pending.preferences, ...patch } } });
  }, [save]);

  const breakdown = async (task: DeskTask) => {
    const auth = owner.current;
    if (!auth || !(await flush()) || owner.current !== auth) return;
    try {
      const result = await api<{ substeps: string[] }>('/ai/breakdown', auth.access_token,
        { task_id: task.id, title: task.text });
      if (owner.current !== auth) return;
      setTasks(list => list.map(t => t.id === task.id ? { ...t, substeps: result.substeps } : t));
      return result.substeps;
    } catch (error) {
      if (error instanceof CloudError && error.status === 401) fail(auth, error);
      return;
    }
  };

  const chat = useCallback(async (prompt: string): Promise<CloudChatReply | undefined> => {
    const auth = owner.current;
    if (!auth) return;
    try {
      const reply = await api<{
        text: string;
        source: 'llm' | 'fallback';
        action?: string;
        emotion?: EmotionSnapshot | null;
        tasks_changed?: boolean;
        task_actions?: string[];
        client_commands?: ClientCommand[];
        ui_actions?: string[];
        user_message_id?: number | null;
        assistant_message_id?: number | null;
      }>('/ai/chat', auth.access_token, { prompt });
      if (owner.current === auth && reply.source === 'llm' && typeof reply.text === 'string') {
        const tasksChanged = !!reply.tasks_changed;
        const taskActions = Array.isArray(reply.task_actions)
          ? reply.task_actions.filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
          : [];
        const clientCommands = Array.isArray(reply.client_commands) ? reply.client_commands : [];
        const uiActions = Array.isArray(reply.ui_actions)
          ? reply.ui_actions.filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
          : [];
        if (tasksChanged) {
          await flush();
        }
        return {
          text: reply.text.trim(),
          action: normalizeLingyuanAction(reply.action),
          emotion: reply.emotion && typeof reply.emotion === 'object' ? reply.emotion : null,
          tasksChanged,
          taskActions,
          clientCommands,
          uiActions,
          userMessageId:
            typeof reply.user_message_id === 'number' ? reply.user_message_id : undefined,
          assistantMessageId:
            typeof reply.assistant_message_id === 'number' ? reply.assistant_message_id : undefined,
        };
      }
    } catch (error) {
      if (error instanceof CloudError && error.status === 401) fail(auth, error);
    }
  }, [fail, flush]);

  const loadChatHistory = useCallback(
    async (limit = 40, afterId?: number): Promise<WebChatMessage[] | null> => {
      const auth = owner.current;
      if (!auth) return null;
      try {
        const query =
          typeof afterId === 'number' && Number.isFinite(afterId)
            ? `/ai/chat/history?limit=${limit}&after_id=${Math.max(0, Math.floor(afterId))}`
            : `/ai/chat/history?limit=${limit}`;
        const data = await api<{
          messages: Array<{
            id: number;
            role: 'user' | 'assistant';
            content: string;
            meta_tag?: string;
            action?: string;
            created_at: string;
          }>;
        }>(query, auth.access_token);
        if (owner.current !== auth || !Array.isArray(data.messages)) return null;
        return data.messages.map((m) => ({
          id: `srv-${m.id}`,
          serverId: m.id,
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.content,
          metaTag:
            m.meta_tag === 'breakdown' ||
            m.meta_tag === 'fallback' ||
            m.meta_tag === 'task_updated' ||
            m.meta_tag === 'ui_synced' ||
            m.meta_tag === 'proactive' ||
            m.meta_tag === 'reminder' ||
            m.meta_tag === 'mutter'
              ? m.meta_tag
              : '',
          action: m.role === 'assistant' ? normalizeLingyuanAction(m.action) : undefined,
          createdAt: m.created_at,
        }));
      } catch (error) {
        if (error instanceof CloudError && error.status === 401) fail(auth, error);
        return null;
      }
    },
    [fail]
  );

  const clearChatHistory = useCallback(async (): Promise<boolean> => {
    const auth = owner.current;
    if (!auth) return false;
    try {
      await api<{ deleted: number }>('/ai/chat/history', auth.access_token, undefined, 'DELETE');
      return owner.current === auth;
    } catch (error) {
      if (error instanceof CloudError && error.status === 401) fail(auth, error);
      return false;
    }
  }, [fail]);

  const fetchKernelOverview = useCallback(async (): Promise<OwnerKernelOverview> => {
    const auth = owner.current;
    if (!auth) throw new CloudError(401, '未登录');
    return api<OwnerKernelOverview>('/owner/kernel/overview', auth.access_token);
  }, []);

  const fetchKernelPersonas = useCallback(async (): Promise<OwnerPersona[]> => {
    const auth = owner.current;
    if (!auth) throw new CloudError(401, '未登录');
    const data = await api<{ personas?: OwnerPersona[] }>('/owner/kernel/personas', auth.access_token);
    return Array.isArray(data.personas) ? data.personas : [];
  }, []);

  const patchKernelPersona = useCallback(
    async (
      personaId: string,
      patch: Partial<Pick<OwnerPersona, 'name' | 'description' | 'system_prompt' | 'life_profile' | 'existence_mode'>>
    ): Promise<OwnerPersona> => {
      const auth = owner.current;
      if (!auth) throw new CloudError(401, '未登录');
      const data = await api<{ persona: OwnerPersona }>(
        `/owner/kernel/personas/${encodeURIComponent(personaId)}`,
        auth.access_token,
        patch,
        'PATCH'
      );
      return data.persona;
    },
    []
  );

  const fetchKernelMemories = useCallback(async (): Promise<OwnerMemoryItem[]> => {
    const auth = owner.current;
    if (!auth) throw new CloudError(401, '未登录');
    const data = await api<{ memories?: OwnerMemoryItem[] }>('/owner/kernel/memory', auth.access_token);
    return Array.isArray(data.memories) ? data.memories : [];
  }, []);

  const createKernelMemory = useCallback(
    async (body: {
      content: string;
      category?: string;
      keywords?: string;
      importance?: number;
      status?: string;
    }): Promise<OwnerMemoryItem> => {
      const auth = owner.current;
      if (!auth) throw new CloudError(401, '未登录');
      const data = await api<{ memory: OwnerMemoryItem }>('/owner/kernel/memory', auth.access_token, body, 'POST');
      return data.memory;
    },
    []
  );

  const patchKernelMemory = useCallback(
    async (
      memoryId: number,
      patch: Partial<Pick<OwnerMemoryItem, 'content' | 'category' | 'keywords' | 'importance' | 'status'>>
    ): Promise<OwnerMemoryItem> => {
      const auth = owner.current;
      if (!auth) throw new CloudError(401, '未登录');
      const data = await api<{ memory: OwnerMemoryItem }>(
        `/owner/kernel/memory/${memoryId}`,
        auth.access_token,
        patch,
        'PATCH'
      );
      return data.memory;
    },
    []
  );

  const deleteKernelMemory = useCallback(async (memoryId: number): Promise<void> => {
    const auth = owner.current;
    if (!auth) throw new CloudError(401, '未登录');
    await api<{ deleted: boolean }>(`/owner/kernel/memory/${memoryId}`, auth.access_token, undefined, 'DELETE');
  }, []);

  const editMemory = async (patch: Memory | { clear: true }) => {
    const auth = owner.current;
    if (!auth) return false;
    try {
      const data = await api<Memory>('/memory', auth.access_token, patch, 'PATCH');
      if (owner.current !== auth) return false;
      setMemory(data);
      setLine(null);
      sequence.current++;
      setMessage('clear' in patch ? '记忆已清空。' : '已更新档案备注。');
      return true;
    } catch {
      if (owner.current === auth) setMessage('档案未更新，请连接网络后再试。');
      return false;
    }
  };

  return {
    account, space, message, online, drawer, setDrawer, memory, editMemory, line,
    setTasks, finish, prefer, breakdown, chat, loadChatHistory, clearChatHistory,
    fetchKernelOverview, fetchKernelPersonas, patchKernelPersona,
    fetchKernelMemories, createKernelMemory, patchKernelMemory, deleteKernelMemory,
    authenticate, logout, sync,
  };
}

export type StudyCloud = ReturnType<typeof useStudyCloud>;
