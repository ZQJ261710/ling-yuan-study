import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { StudyCloud } from '../hooks/useStudyCloud';
import {
  CloudError,
  type OwnerKernelOverview,
  type OwnerMemoryItem,
  type OwnerPersona,
} from '../utils/studyCloud';

type ConsoleTab = 'state' | 'persona' | 'memory' | 'usage';

const TABS: ReadonlyArray<{ key: ConsoleTab; en: string; zh: string }> = [
  { key: 'state', en: 'STATE', zh: '状态' },
  { key: 'persona', en: 'PERSONA', zh: '人设' },
  { key: 'memory', en: 'MEMORY', zh: '记忆' },
  { key: 'usage', en: 'USAGE', zh: '用量' },
];

const CATEGORY_OPTIONS = [
  { value: 'fact', label: '个人事实' },
  { value: 'preference', label: '偏好习惯' },
  { value: 'promise', label: '约定计划' },
  { value: 'event', label: '近况经历' },
  { value: 'relationship', label: '相处细节' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: '活跃' },
  { value: 'pinned', label: '核心置顶' },
  { value: 'archived', label: '已归档' },
];

function clampPct(value: number, min = 0, max = 100): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
}

export default function OwnerKernelConsole({ cloud }: { cloud: StudyCloud }) {
  const [tab, setTab] = useState<ConsoleTab>('state');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [overview, setOverview] = useState<OwnerKernelOverview | null>(null);
  const [personas, setPersonas] = useState<OwnerPersona[]>([]);
  const [selectedPersonaId, setSelectedPersonaId] = useState('');
  const [personaDraft, setPersonaDraft] = useState<{
    name: string;
    description: string;
    life_profile: string;
    system_prompt: string;
    existence_mode: string;
  } | null>(null);

  const [memories, setMemories] = useState<OwnerMemoryItem[]>([]);
  const [memQuery, setMemQuery] = useState('');
  const [newMemContent, setNewMemContent] = useState('');
  const [newMemCategory, setNewMemCategory] = useState('fact');
  const [newMemStatus, setNewMemStatus] = useState('active');
  const [editingMemId, setEditingMemId] = useState<number | null>(null);
  const [editMemDraft, setEditMemDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const syncPersonaDraft = useCallback((list: OwnerPersona[], preferId?: string) => {
    if (!list.length) {
      setSelectedPersonaId('');
      setPersonaDraft(null);
      return;
    }
    const target = list.find((p) => p.id === (preferId || selectedPersonaId)) ?? list[0];
    setSelectedPersonaId(target.id);
    setPersonaDraft({
      name: target.name || '',
      description: target.description || '',
      life_profile: target.life_profile || '',
      system_prompt: target.system_prompt || '',
      existence_mode: target.existence_mode || 'digital_ai',
    });
  }, [selectedPersonaId]);

  const loadOverview = useCallback(async () => {
    setError('');
    setBusy(true);
    try {
      const ov = await cloud.fetchKernelOverview();
      setOverview(ov);
    } catch (e) {
      setError(e instanceof CloudError ? e.message : '读取内核状态失败');
    } finally {
      setBusy(false);
    }
  }, [cloud]);

  const loadPersonas = useCallback(async () => {
    setError('');
    setBusy(true);
    try {
      const list = await cloud.fetchKernelPersonas();
      setPersonas(list);
      const activeId = overview?.state?.persona?.id || '';
      syncPersonaDraft(list, activeId);
    } catch (e) {
      setError(e instanceof CloudError ? e.message : '读取人设列表失败');
    } finally {
      setBusy(false);
    }
  }, [cloud, overview?.state?.persona?.id, syncPersonaDraft]);

  const loadMemories = useCallback(async () => {
    setError('');
    setBusy(true);
    try {
      const list = await cloud.fetchKernelMemories();
      setMemories(list);
    } catch (e) {
      setError(e instanceof CloudError ? e.message : '读取长期记忆失败');
    } finally {
      setBusy(false);
    }
  }, [cloud]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (tab === 'persona' && personas.length === 0) {
      void loadPersonas();
    } else if (tab === 'memory' && memories.length === 0) {
      void loadMemories();
    }
  }, [tab, personas.length, memories.length, loadPersonas, loadMemories]);

  const refreshActiveTab = () => {
    setNotice('');
    if (tab === 'state' || tab === 'usage') {
      void loadOverview();
    } else if (tab === 'persona') {
      void loadPersonas();
    } else {
      void loadMemories();
    }
  };

  const handleSavePersona = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPersonaId || !personaDraft || busy) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const updated = await cloud.patchKernelPersona(selectedPersonaId, {
        name: personaDraft.name.trim() || undefined,
        description: personaDraft.description.trim(),
        life_profile: personaDraft.life_profile.trim(),
        system_prompt: personaDraft.system_prompt.trim(),
        existence_mode:
          personaDraft.existence_mode === 'human_companion' ? 'human_companion' : 'digital_ai',
      });
      setPersonas((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setNotice('人设已保存并热更新至内核。');
    } catch (err) {
      setError(err instanceof CloudError ? err.message : '保存人设失败');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateMemory = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newMemContent.trim();
    if (!cleaned || busy) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await cloud.createKernelMemory({
        content: cleaned,
        category: newMemCategory,
        status: newMemStatus,
      });
      setNewMemContent('');
      setNotice('已写入一条长期记忆。');
      const list = await cloud.fetchKernelMemories();
      setMemories(list);
    } catch (err) {
      setError(err instanceof CloudError ? err.message : '新增记忆失败');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveMemoryEdit = async (memoryId: number) => {
    const cleaned = editMemDraft.trim();
    if (!cleaned || busy) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const updated = await cloud.patchKernelMemory(memoryId, { content: cleaned });
      setMemories((prev) => prev.map((m) => (m.id === memoryId ? updated : m)));
      setEditingMemId(null);
      setNotice('记忆条目已更新。');
    } catch (err) {
      setError(err instanceof CloudError ? err.message : '更新记忆失败');
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePinMemory = async (item: OwnerMemoryItem) => {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const nextStatus = item.status === 'pinned' ? 'active' : 'pinned';
      const updated = await cloud.patchKernelMemory(item.id, { status: nextStatus });
      setMemories((prev) => prev.map((m) => (m.id === item.id ? updated : m)));
    } catch (err) {
      setError(err instanceof CloudError ? err.message : '切换置顶状态失败');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDeleteMemory = async (memoryId: number) => {
    if (busy) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await cloud.deleteKernelMemory(memoryId);
      setMemories((prev) => prev.filter((m) => m.id !== memoryId));
      setConfirmDeleteId(null);
      setNotice('已移除该条记忆。');
    } catch (err) {
      setError(err instanceof CloudError ? err.message : '删除记忆失败');
    } finally {
      setBusy(false);
    }
  };

  const filteredMemories = useMemo(() => {
    const q = memQuery.trim().toLowerCase();
    if (!q) return memories;
    return memories.filter(
      (m) =>
        m.content.toLowerCase().includes(q) ||
        (m.category_label || m.category).toLowerCase().includes(q) ||
        (m.keywords || '').toLowerCase().includes(q)
    );
  }, [memories, memQuery]);

  const emotion = overview?.state?.emotion;
  const habitat = overview?.state?.habitat;
  const health = overview?.health;
  const pluginsLoaded = overview?.state?.plugins?.loaded ?? health?.plugins_loaded ?? [];
  const usageDay = overview?.usage_day;
  const usageAll = overview?.usage_all;
  const breaker = usageDay?.background_circuit_breaker ?? overview?.state?.background_circuit_breaker;

  const vitals = [
    { label: '精力', value: emotion?.energy ?? 0, pct: clampPct(emotion?.energy ?? 0, 0, 100) },
    { label: '心情', value: emotion?.mood_score ?? 0, pct: clampPct(emotion?.mood_score ?? 0, -100, 100) },
    { label: '好感', value: emotion?.affection ?? 0, pct: clampPct(emotion?.affection ?? 0, 0, 100) },
    { label: '孤单', value: emotion?.loneliness ?? 0, pct: clampPct(emotion?.loneliness ?? 0, 0, 100) },
    { label: '烦躁', value: emotion?.annoyance ?? 0, pct: clampPct(emotion?.annoyance ?? 0, 0, 100) },
  ];

  const dayCachePct = ((usageDay?.cache_hit_rate ?? 0) * 100).toFixed(1);
  const allCachePct = ((usageAll?.cache_hit_rate ?? 0) * 100).toFixed(1);
  const breakerLimit = breaker?.daily_limit ?? 0;
  const breakerUsed = breaker?.used_today ?? 0;
  const breakerPct = breakerLimit > 0 ? Math.min(100, (breakerUsed / breakerLimit) * 100) : 0;

  return (
    <div data-owner-console="true" className="mt-6 space-y-6">
      {/* 极简子页签 + 刷新 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
        <div role="tablist" aria-label="零源中控台页签" className="flex flex-wrap gap-1.5">
          {TABS.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(item.key);
                  setNotice('');
                  setError('');
                }}
                className={`border px-2.5 py-1 font-mono text-[11px] tracking-[0.12em] transition-colors ${
                  active
                    ? 'border-cobalt bg-cobalt text-canvas'
                    : 'border-hairline-strong bg-paper-inset text-ink-secondary hover:border-ink hover:text-ink'
                }`}
              >
                {item.en} · {item.zh}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={refreshActiveTab}
          className="ink-link-underline font-mono text-[11px] tracking-[0.14em] text-cobalt disabled:opacity-40"
        >
          {busy ? 'SYNCING…' : 'REFRESH ↻'}
        </button>
      </div>

      {(error || notice) && (
        <p
          role="status"
          className={`border-l-2 pl-3 text-xs leading-6 ${
            error ? 'border-blush text-blush' : 'border-cobalt text-cobalt'
          }`}
        >
          {error || notice}
        </p>
      )}

      {/* TAB 1: STATE · 状态 */}
      {tab === 'state' && (
        <div className="space-y-6">
          <div className="grid grid-cols-3 divide-x divide-hairline border border-hairline bg-paper-card py-4">
            <div className="px-4">
              <p className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">KERNEL</p>
              <p className="mt-1 font-mono text-sm text-ink">
                {health?.ok ? 'ONLINE' : 'OFFLINE'}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                {health?.version || '—'}
              </p>
            </div>
            <div className="px-4">
              <p className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">ONLINE WS</p>
              <p
                className="mt-1 font-display text-2xl font-light text-cobalt"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {String(health?.online_ws ?? 0).padStart(2, '0')}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">总线连接数</p>
            </div>
            <div className="px-4">
              <p className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">PLUGINS</p>
              <p className="mt-1 font-mono text-[11px] leading-5 text-ink-secondary">
                {pluginsLoaded.length ? pluginsLoaded.join(' · ') : 'NONE'}
              </p>
            </div>
          </div>

          <div className="border border-hairline bg-paper-card p-4">
            <div className="flex items-baseline justify-between border-b border-hairline pb-2.5">
              <h3 className="font-mincho text-xs tracking-[0.2em] text-ink">实时体征</h3>
              <span className="font-mono text-[11px] text-cobalt">
                {emotion?.emotion_label || '平静'} · {emotion?.energy_label || '正常'}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {vitals.map((v) => (
                <div key={v.label} className="space-y-1">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-mincho text-ink-secondary">{v.label}</span>
                    <span
                      className="font-mono text-[11px] text-ink-muted"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {v.value.toFixed(1)}
                    </span>
                  </div>
                  <div className="h-[3px] w-full bg-paper-inset">
                    <div
                      className="h-full bg-cobalt transition-all duration-300"
                      style={{ width: `${v.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {emotion?.last_reason && (
              <p className="mt-3 border-t border-hairline pt-2.5 text-[11.5px] leading-5 text-ink-muted">
                最近情绪波动：{emotion.last_reason}
              </p>
            )}
          </div>

          <div className="border border-hairline bg-paper-card p-4">
            <div className="flex items-baseline justify-between border-b border-hairline pb-2.5">
              <h3 className="font-mincho text-xs tracking-[0.2em] text-ink">栖息地感知</h3>
              <span className="font-mono text-[10px] text-ink-muted">
                {habitat?.day_period || ''} {habitat?.time_label || ''}
              </span>
            </div>
            <p className="mt-3 font-mincho text-sm text-ink">{habitat?.room_name || '暖阳书房'}</p>
            <p className="mt-1.5 text-xs leading-6 text-ink-secondary">
              {habitat?.sensation_line || '书房里安静透亮。'}
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: PERSONA · 人设 */}
      {tab === 'persona' && (
        <form onSubmit={handleSavePersona} className="space-y-4">
          {personas.length > 1 && (
            <label className="block text-xs text-ink-muted">
              当前编辑人设
              <select
                value={selectedPersonaId}
                onChange={(e) => syncPersonaDraft(personas, e.target.value)}
                className="mt-1.5 w-full border border-hairline-strong bg-paper-inset px-3 py-2 font-mono text-xs text-ink focus:border-cobalt focus:outline-none"
              >
                {personas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </select>
            </label>
          )}

          {personaDraft ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs text-ink-muted">
                  名称
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={personaDraft.name}
                    onChange={(e) =>
                      setPersonaDraft({ ...personaDraft, name: e.target.value })
                    }
                    className="mt-1.5 w-full border-b border-hairline-strong bg-transparent py-1.5 text-sm text-ink focus:border-cobalt focus:outline-none"
                  />
                </label>

                <label className="block text-xs text-ink-muted">
                  存在模式（existence_mode）
                  <select
                    value={personaDraft.existence_mode}
                    onChange={(e) =>
                      setPersonaDraft({ ...personaDraft, existence_mode: e.target.value })
                    }
                    className="mt-1.5 w-full border border-hairline-strong bg-paper-inset px-2.5 py-1.5 font-mono text-xs text-ink focus:border-cobalt focus:outline-none"
                  >
                    <option value="digital_ai">digital_ai · 数字伙伴</option>
                    <option value="human_companion">human_companion · 生活陪伴</option>
                  </select>
                </label>
              </div>

              <label className="block text-xs text-ink-muted">
                人设简介
                <input
                  type="text"
                  maxLength={400}
                  value={personaDraft.description}
                  onChange={(e) =>
                    setPersonaDraft({ ...personaDraft, description: e.target.value })
                  }
                  className="mt-1.5 w-full border-b border-hairline-strong bg-transparent py-1.5 text-xs text-ink focus:border-cobalt focus:outline-none"
                />
              </label>

              <label className="block text-xs text-ink-muted">
                生活设定（life_profile）
                <textarea
                  rows={3}
                  maxLength={4000}
                  value={personaDraft.life_profile}
                  onChange={(e) =>
                    setPersonaDraft({ ...personaDraft, life_profile: e.target.value })
                  }
                  className="editorial-scrollbar mt-1.5 w-full border border-hairline-strong bg-paper-inset p-3 text-xs leading-6 text-ink focus:border-cobalt focus:outline-none"
                />
              </label>

              <label className="block text-xs text-ink-muted">
                系统提示词（system_prompt）
                <textarea
                  rows={9}
                  required
                  maxLength={12000}
                  value={personaDraft.system_prompt}
                  onChange={(e) =>
                    setPersonaDraft({ ...personaDraft, system_prompt: e.target.value })
                  }
                  className="editorial-scrollbar mt-1.5 w-full border border-hairline-strong bg-paper-inset p-3 font-mono text-[11.5px] leading-6 text-ink focus:border-cobalt focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={busy}
                className="btn-primary-cobalt w-full py-2.5 font-mincho text-xs tracking-[0.2em] disabled:opacity-45"
              >
                {busy ? '正在热更新…' : '保存并热更新'}
              </button>
            </>
          ) : (
            <p className="py-6 text-xs text-ink-muted">正在加载人设配置…</p>
          )}
        </form>
      )}

      {/* TAB 3: MEMORY · 记忆 */}
      {tab === 'memory' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateMemory}
            className="space-y-3 border border-hairline bg-paper-card p-3.5"
          >
            <textarea
              rows={2}
              maxLength={1200}
              value={newMemContent}
              onChange={(e) => setNewMemContent(e.target.value)}
              placeholder="新增一条云端长期记忆……"
              className="w-full border-b border-hairline-strong bg-transparent pb-2 text-xs leading-6 text-ink placeholder:text-ink-faint focus:border-cobalt focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={newMemCategory}
                  onChange={(e) => setNewMemCategory(e.target.value)}
                  className="border border-hairline-strong bg-paper-inset px-2 py-1 font-mono text-[11px] text-ink focus:border-cobalt focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <select
                  value={newMemStatus}
                  onChange={(e) => setNewMemStatus(e.target.value)}
                  className="border border-hairline-strong bg-paper-inset px-2 py-1 font-mono text-[11px] text-ink focus:border-cobalt focus:outline-none"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={busy || !newMemContent.trim()}
                className="border border-cobalt bg-cobalt px-3.5 py-1 font-mincho text-xs tracking-[0.14em] text-canvas disabled:opacity-40"
              >
                + 写入记忆
              </button>
            </div>
          </form>

          <input
            type="search"
            value={memQuery}
            onChange={(e) => setMemQuery(e.target.value)}
            placeholder="按关键词或分类筛选记忆……"
            className="w-full border-b border-hairline-strong bg-transparent pb-1.5 text-xs text-ink placeholder:text-ink-faint focus:border-cobalt focus:outline-none"
          />

          <ul className="divide-y divide-hairline border-y border-hairline">
            {filteredMemories.length === 0 ? (
              <li className="py-8 text-center text-xs text-ink-muted">暂无匹配的长期记忆</li>
            ) : (
              filteredMemories.map((item) => {
                const isEditing = editingMemId === item.id;
                const isConfirmDel = confirmDeleteId === item.id;
                return (
                  <li key={item.id} className="space-y-2 py-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-ink-faint">
                      <span>
                        #{item.id} · {item.category_label || item.category} ·{' '}
                        {item.status === 'pinned'
                          ? '核心置顶'
                          : item.status === 'archived'
                            ? '已归档'
                            : '活跃'}
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void handleTogglePinMemory(item)}
                          className="text-cobalt hover:text-ink"
                        >
                          {item.status === 'pinned' ? '取消置顶' : '置顶'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              setEditingMemId(null);
                            } else {
                              setEditingMemId(item.id);
                              setEditMemDraft(item.content);
                            }
                          }}
                          className="text-ink-muted hover:text-ink"
                        >
                          {isEditing ? '取消' : '编辑'}
                        </button>
                        {isConfirmDel ? (
                          <span className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleConfirmDeleteMemory(item.id)}
                              className="text-blush underline"
                            >
                              确认删
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-ink-faint"
                            >
                              算了
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="text-ink-faint hover:text-blush"
                          >
                            删除
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={editMemDraft}
                          onChange={(e) => setEditMemDraft(e.target.value)}
                          className="w-full border border-hairline-strong bg-paper-inset p-2 text-xs leading-6 text-ink focus:border-cobalt focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={busy || !editMemDraft.trim()}
                          onClick={() => void handleSaveMemoryEdit(item.id)}
                          className="border border-cobalt px-3 py-1 font-mono text-[10px] tracking-[0.12em] text-cobalt hover:bg-cobalt hover:text-canvas"
                        >
                          保存条目
                        </button>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap break-words text-xs leading-6 text-ink-secondary">
                        {item.content}
                      </p>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}

      {/* TAB 4: USAGE · 用量 */}
      {tab === 'usage' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 divide-x divide-hairline border border-hairline bg-paper-card py-4">
            <div className="px-4">
              <p className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                TODAY TOKENS
              </p>
              <p
                className="mt-1 font-display text-2xl font-light text-ink"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {(usageDay?.total_tokens ?? 0).toLocaleString()}
              </p>
              <p className="mt-1 font-mono text-[10.5px] text-cobalt">
                缓存命中 {dayCachePct}% · {usageDay?.requests ?? 0} reqs
              </p>
            </div>
            <div className="px-4">
              <p className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                ALL TIME TOKENS
              </p>
              <p
                className="mt-1 font-display text-2xl font-light text-ink"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {(usageAll?.total_tokens ?? 0).toLocaleString()}
              </p>
              <p className="mt-1 font-mono text-[10.5px] text-ink-muted">
                缓存命中 {allCachePct}% · {usageAll?.requests ?? 0} reqs
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 divide-x divide-hairline border border-hairline bg-paper-card py-4">
            <div className="px-4">
              <p className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                TODAY EST. COST
              </p>
              <p
                className="mt-1 font-display text-2xl font-light text-ink"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                ¥{(usageDay?.estimated_cost_cny ?? 0).toFixed(4)}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                ${(usageDay?.estimated_cost_usd ?? 0).toFixed(4)}
              </p>
            </div>
            <div className="px-4">
              <p className="font-mono text-[10px] tracking-[0.18em] text-ink-faint">
                ALL TIME EST.
              </p>
              <p
                className="mt-1 font-display text-2xl font-light text-ink"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                ¥{(usageAll?.estimated_cost_cny ?? 0).toFixed(4)}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                月限额 ¥{(usageDay?.monthly_budget ?? 0).toFixed(0)} (
                {(usageDay?.budget_percent ?? 0).toFixed(2)}%)
              </p>
            </div>
          </div>

          <div className="border border-hairline bg-paper-card p-4">
            <div className="flex items-baseline justify-between">
              <h3 className="font-mincho text-xs tracking-[0.18em] text-ink">
                后台自主反思每日熔断配额
              </h3>
              <span
                className="font-mono text-xs text-cobalt"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                已用 {breakerUsed} / {breakerLimit}
              </span>
            </div>
            <div className="mt-3 h-[3px] w-full bg-paper-inset">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${breakerPct}%`,
                  backgroundColor: breaker?.tripped ? 'var(--accent-blush)' : 'var(--accent-blue)',
                }}
              />
            </div>
            <p className="mt-2 font-mono text-[10.5px] text-ink-muted">
              日期 {breaker?.date || '—'} · 剩余 {breaker?.remaining ?? 0} 次 ·{' '}
              {breaker?.tripped ? '已触发今日熔断' : '正常放行中'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
