import {
  getTodayDateKey, INITIAL_DESK_TASKS, type AmbientSoundKey, type DeskTask,
  type FocusDailyStats, type FocusLedgerEntry, type PomodoroSchemeKey, type TimeOfDay,
} from '../data/lingyuanData';
import type { LingyuanAction } from './emotionPresentation';

export const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/+$/, '') ?? '';
export const authKey = 'lingyuan_passport_v1:' + apiBase;
export const cacheKey = (id: number) => authKey + ':' + id;
export const offset = () => -new Date().getTimezoneOffset();
// 局域网 HTTP 环境也能使用 getRandomValues。
export const recordId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
  byte => byte.toString(16).padStart(2, '0')).join('');

export class CloudError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, token = '', data?: unknown, method = data ? 'POST' : 'GET'): Promise<T> {
  if (!apiBase) throw new Error('暂未配置云端');
  const controller = new AbortController();
  const timeoutMs = path === '/ai/chat' ? 62000 : path.startsWith('/ai/') ? 20000 : 10000;
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(apiBase + '/api' + path, {
      method, signal: controller.signal, credentials: 'omit', cache: 'no-store', redirect: 'error',
      headers: {
        ...(token && { Authorization: 'Bearer ' + token }),
        ...(data ? { 'Content-Type': 'application/json' } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    const text = await response.text();
    let result: unknown = {};
    if (text) {
      try {
        result = JSON.parse(text);
      } catch {
        if (response.ok) throw new CloudError(response.status, '云端返回格式异常');
      }
    }
    if (!response.ok) {
      const detail =
        typeof (result as { detail?: unknown })?.detail === 'string'
          ? (result as { detail: string }).detail
          : '暂时无法连接';
      throw new CloudError(response.status, detail);
    }
    return result as T;
  } finally { window.clearTimeout(timeout); }
}

export interface Preferences {
  theme?: TimeOfDay;
  sound?: AmbientSoundKey;
  scheme?: PomodoroSchemeKey;
  audio_linked?: boolean;
  linked_sound?: Exclude<AmbientSoundKey, 'mute'>;
}
export interface Memory { profile_summary: string; study_habits: string; recent_context: string }
export interface EmotionSnapshot {
  emotion_label?: string;
  energy_label?: string;
  energy?: number;
  mood_score?: number;
}
export type ClientCommand =
  | {
      type: 'control_pomodoro';
      action: 'start' | 'pause' | 'reset' | 'start_break' | 'switch_scheme' | 'toggle_immersive';
      scheme?: '25/5' | '50/10';
      enabled?: boolean;
    }
  | {
      type: 'set_atmosphere';
      theme?: 'afternoon' | 'dusk' | 'lamp';
      ambient?: 'mute' | 'rain' | 'wind';
    };
export interface WebChatMessage {
  id: string;
  serverId?: number;
  role: 'user' | 'assistant';
  content: string;
  metaTag?:
    | ''
    | 'breakdown'
    | 'fallback'
    | 'task_updated'
    | 'ui_synced'
    | 'proactive'
    | 'reminder'
    | 'mutter';
  action?: LingyuanAction;
  taskActions?: string[];
  uiActions?: string[];
  createdAt: string;
}
export interface CloudChatReply {
  text: string;
  action: LingyuanAction;
  emotion: EmotionSnapshot | null;
  tasksChanged: boolean;
  taskActions: string[];
  clientCommands: ClientCommand[];
  uiActions: string[];
  userMessageId?: number;
  assistantMessageId?: number;
}
export interface OwnerKernelOverview {
  ok: boolean;
  health: {
    ok: boolean;
    service?: string;
    version?: string;
    ready?: boolean;
    timezone?: string;
    online_ws?: number;
    plugins_loaded?: string[];
    plugins_failed?: Record<string, string>;
    pending_tasks?: number;
  };
  state: {
    persona?: OwnerPersona;
    emotion?: {
      energy?: number;
      mood_score?: number;
      affection?: number;
      loneliness?: number;
      annoyance?: number;
      energy_label?: string;
      emotion_label?: string;
      last_reason?: string;
      updated_at?: string;
    };
    habitat?: {
      room_name?: string;
      atmosphere?: string;
      day_period?: string;
      time_label?: string;
      sensation_line?: string;
      online_ws_devices?: number;
    };
    plugins?: {
      loaded?: string[];
      failed?: Record<string, string>;
      skipped?: string[];
    };
    background_circuit_breaker?: {
      date?: string;
      daily_limit?: number;
      used_today?: number;
      remaining?: number;
      tripped?: boolean;
    };
  };
  usage_day?: OwnerKernelUsage | null;
  usage_all?: OwnerKernelUsage | null;
}
export interface OwnerKernelUsage {
  scope?: string;
  requests?: number;
  prompt_tokens?: number;
  completion_tokens?: number;
  cached_tokens?: number;
  total_tokens?: number;
  background_requests?: number;
  cache_hit_rate?: number;
  estimated_cost?: number;
  estimated_cost_cny?: number;
  estimated_cost_usd?: number;
  currency?: string;
  monthly_budget?: number;
  budget_percent?: number;
  background_circuit_breaker?: {
    date?: string;
    daily_limit?: number;
    used_today?: number;
    remaining?: number;
    tripped?: boolean;
  };
}
export interface OwnerPersona {
  id: string;
  name: string;
  description: string;
  system_prompt: string;
  life_profile: string;
  existence_mode: 'digital_ai' | 'human_companion' | string;
}
export interface OwnerMemoryItem {
  id: number;
  content: string;
  category: 'preference' | 'event' | 'promise' | 'relationship' | 'fact' | string;
  category_label?: string;
  keywords: string;
  keywords_list?: string[];
  importance: number;
  status: 'active' | 'pinned' | 'archived' | string;
  vitality?: number;
  created_at?: string;
  updated_at?: string;
}
export interface Passport {
  access_token: string;
  user: { id: number; username: string; nickname: string; is_owner?: boolean; preferences: Preferences };
}
interface CloudTask {
  id: string; title: string; status: 'done' | 'todo'; priority: DeskTask['priority'];
  pomodoro_dots: number; substeps: string[];
}
interface Session {
  id: string; task_title: string; task_id: string | null; duration_minutes: number;
  mode: PomodoroSchemeKey; started_at: string; completed_at: string; local_date?: string;
}
interface Pending {
  tasks: CloudTask[];
  changes: Record<string, Partial<Pick<CloudTask, 'title' | 'status' | 'priority' | 'substeps'>>>;
  sessions: Session[];
  deleted_ids: string[];
  preferences: Preferences;
}
export interface Snapshot {
  user: Passport['user']; tasks: CloudTask[]; sessions: Session[];
  stats: { date: string; today_sessions: number; today_minutes: number; total_minutes: number; streak: number };
}
export interface Workspace {
  tasks: DeskTask[];
  stats: FocusDailyStats;
  pending: Pending;
  totals: { total_minutes: number; streak: number };
  preferences: Preferences;
  feedback: string[];
}
const TASKS = 'lingyuan_desk_tasks_v1';
const STATS = 'lingyuan_focus_stats_v1';
const GUEST_HISTORY = 'lingyuan_guest_history_v1';

export function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; }
  catch { return fallback; }
}
export function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch { /* 私密窗口仍可在当前页使用 */ }
}
export const emptyStats = (): FocusDailyStats => ({ date: getTodayDateKey(), sessions: 0, totalMinutes: 0, entries: [] });
export const emptyPending = (): Pending => ({ tasks: [], changes: {}, sessions: [], deleted_ids: [], preferences: {} });
export const emptySpace = (): Workspace => ({
  tasks: [], stats: emptyStats(), pending: emptyPending(), totals: { total_minutes: 0, streak: 0 },
  preferences: {}, feedback: [],
});
export function guestSpace(): Workspace {
  const tasks = read<DeskTask[]>(TASKS, INITIAL_DESK_TASKS);
  const stats = read(STATS, emptyStats());
  const history = read<Session[]>(GUEST_HISTORY, []);
  return rolloverGuest({
    ...emptySpace(),
    tasks: Array.isArray(tasks) ? tasks.filter(t => t && typeof t.text === 'string' && t.text.trim()).map((t, i) => ({
      ...t, id: t.id || 'legacy-' + i, done: !!t.done, priority: t.priority === 'focus' ? 'focus' : 'normal',
      pomodoros: t.pomodoros || 0,
    })) : INITIAL_DESK_TASKS,
    stats: Array.isArray(stats.entries) ? stats : emptyStats(),
    pending: { ...emptyPending(), sessions: Array.isArray(history) ? history : [] },
  });
}
export function saveGuest(space: Workspace) {
  write(TASKS, space.tasks);
  write(GUEST_HISTORY, space.pending.sessions.length ? space.pending.sessions : null);
  write(STATS, space.stats);
}

export const toTask = (task: DeskTask): CloudTask => ({
  id: task.id, title: task.text, status: task.done ? 'done' : 'todo', priority: task.priority,
  pomodoro_dots: task.pomodoros, substeps: task.substeps ?? [],
});

export function toSession(entry: FocusLedgerEntry, date: string, taskId?: string): Session {
  const end = entry.completedAt ? new Date(entry.completedAt) : new Date(date + 'T' + entry.endTime + ':00');
  const start = entry.startedAt ? new Date(entry.startedAt) : new Date(date + 'T' + entry.startTime + ':00');
  if (start > end) start.setDate(start.getDate() - 1);
  return {
    id: entry.id, task_id: taskId ?? null, task_title: entry.taskTitle || '自由专注',
    duration_minutes: entry.minutes, mode: entry.scheme, started_at: start.toISOString(), completed_at: end.toISOString(),
  };
}

function guestSessions(space: Workspace) {
  return space.stats.entries.flatMap(entry => {
    try {
      return [toSession(entry, space.stats.date, entry.taskId)];
    } catch { return []; } // 旧存档的损坏时间不能阻止其他记录合并。
  });
}

// 保留旧版今日账本的存储格式，跨日后单独保存待合并的历史流水。
export function rolloverGuest(space: Workspace): Workspace {
  if (space.stats.date === getTodayDateKey()) return space;
  const sessions = [...space.pending.sessions, ...guestSessions(space)];
  return { ...space, stats: emptyStats(), pending: { ...space.pending, sessions } };
}

export function importGuest(space: Workspace) {
  return {
    guest: true, tasks: space.tasks.map(toTask),
    sessions: [...space.pending.sessions, ...guestSessions(space)].map(entry => ({
      ...entry, task_id: space.tasks.find(t => entry.task_id
        ? t.id === entry.task_id : t.text === entry.task_title)?.id ?? null,
    })),
  };
}

export function fromSnapshot(s: Snapshot): Workspace {
  const entries = s.sessions.filter(e => e.local_date === s.stats.date).map(e => ({
    id: e.id, taskTitle: e.task_title, minutes: e.duration_minutes, scheme: e.mode,
    startTime: e.started_at.slice(11, 16), endTime: e.completed_at.slice(11, 16),
    startedAt: e.started_at, completedAt: e.completed_at, taskId: e.task_id ?? undefined,
  }));
  return {
    ...emptySpace(),
    preferences: s.user.preferences,
    tasks: s.tasks.map(t => ({
      id: t.id, text: t.title, done: t.status === 'done', priority: t.priority,
      pomodoros: t.pomodoro_dots, substeps: t.substeps,
    })),
    stats: { date: s.stats.date, sessions: s.stats.today_sessions, totalMinutes: s.stats.today_minutes, entries },
    totals: { total_minutes: s.stats.total_minutes, streak: s.stats.streak },
  };
}

export function changeTasks(space: Workspace, tasks: DeskTask[]): Workspace {
  const pending = { ...space.pending, tasks: [...space.pending.tasks], changes: { ...space.pending.changes } };
  const old = new Map(space.tasks.map(t => [t.id, t]));
  for (const task of tasks) {
    const previous = old.get(task.id);
    old.delete(task.id);
    if (!previous) pending.tasks.push(toTask(task));
    else if (previous !== task) {
      const patch = { ...pending.changes[task.id] };
      if (previous.done !== task.done) patch.status = task.done ? 'done' : 'todo';
      if (previous.priority !== task.priority) patch.priority = task.priority;
      if (previous.text !== task.text) patch.title = task.text;
      if (previous.substeps !== task.substeps) patch.substeps = task.substeps;
      if (Object.keys(patch).length) pending.changes[task.id] = patch;
    }
  }
  pending.deleted_ids = [...pending.deleted_ids, ...old.keys()];
  return { ...space, tasks, pending };
}
