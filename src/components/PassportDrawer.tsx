import { Suspense, lazy, useEffect, useRef, useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { StudyCloud } from '../hooks/useStudyCloud';
import { apiBase, CloudError, type Memory } from '../utils/studyCloud';

const OwnerKernelConsole = lazy(() => import('./OwnerKernelConsole'));

const labels: Record<keyof Memory, string> = {
  profile_summary: '近期目标', study_habits: '学习习惯', recent_context: '上次进度',
};
const field = 'w-full rounded-none border-b border-hairline-strong bg-transparent py-2 text-sm text-ink focus:border-cobalt focus:outline-none';
const primary = 'w-full border border-cobalt bg-cobalt py-3 text-sm tracking-[.18em] text-canvas disabled:opacity-50';
const link = 'ink-link-underline text-[13px] tracking-[.08em] text-cobalt disabled:opacity-50';

export default function PassportDrawer({ cloud }: { cloud: StudyCloud }) {
  const panel = useRef<HTMLDialogElement>(null);
  const reduce = useReducedMotion();
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<Memory | null>(null);
  const [panelTab, setPanelTab] = useState<'passport' | 'kernel'>('passport');
  const { account, memory, space, setDrawer } = cloud;
  const isOwner = Boolean(account?.user.is_owner);
  const activeTab = isOwner ? panelTab : 'passport';

  useEffect(() => {
    if (!isOwner && panelTab !== 'passport') {
      setPanelTab('passport');
    }
  }, [isOwner, panelTab]);

  useEffect(() => {
    const el = panel.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.showModal();
    return () => { el.close(); document.body.style.overflow = overflow; };
  }, []);

  const run = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setError('');
    setBusy(true);
    try { await action(); }
    catch (e) {
      setError(e instanceof CloudError ? e.message : '暂时连不上云端。本机记录还在，可以稍后再试。');
    } finally { setBusy(false); }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    void run(() => cloud.authenticate(register, data));
  };

  return (
    <dialog
      ref={panel}
      data-lenis-prevent=""
      aria-labelledby="passport-heading"
      onCancel={() => setDrawer(false)}
      onClick={e => { if (e.target === e.currentTarget) setDrawer(false); }}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent"
    >
      <motion.section
        initial={reduce ? false : { x: '100%' }}
        animate={{ x: 0 }}
        transition={{ duration: .32, ease: [.22, 1, .36, 1] }}
        data-lenis-prevent=""
        className={`editorial-scrollbar ml-auto h-full w-full overflow-y-auto overscroll-contain border-l border-hairline-strong bg-canvas px-7 py-8 font-mincho transition-[max-width] duration-300 sm:px-10 ${
          activeTab === 'kernel' ? 'max-w-[min(680px,94vw)]' : 'max-w-[420px]'
        }`}
      >
        <header className="flex items-center justify-between border-b border-hairline-strong pb-5">
          <h2 id="passport-heading" className="text-xl tracking-[.2em]">
            {activeTab === 'kernel' ? '零源中控台' : '书房通行证'}
          </h2>
          <button type="button" className={link} onClick={() => setDrawer(false)}>关闭</button>
        </header>
        {isOwner && (
          <nav
            role="tablist"
            aria-label="档案与内核中控台切换"
            className="mt-5 grid grid-cols-2 border border-hairline-strong bg-paper-inset"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'passport'}
              onClick={() => setPanelTab('passport')}
              className={`py-2 font-mincho text-xs tracking-[0.18em] transition-colors ${
                activeTab === 'passport'
                  ? 'bg-ink font-medium text-canvas'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              云端档案
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'kernel'}
              onClick={() => setPanelTab('kernel')}
              className={`border-l border-hairline-strong py-2 font-mincho text-xs tracking-[0.18em] transition-colors ${
                activeTab === 'kernel'
                  ? 'bg-cobalt font-medium text-canvas'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              内核中控台
            </button>
          </nav>
        )}
        <p role="status" className="mt-4 text-[13px] leading-6 text-ink-muted">{error || cloud.message}</p>
        {activeTab === 'kernel' && isOwner ? (
          <Suspense
            fallback={
              <p className="py-10 text-center font-mono text-xs tracking-[0.18em] text-ink-muted">
                LOADING KERNEL CONSOLE...
              </p>
            }
          >
            <OwnerKernelConsole cloud={cloud} />
          </Suspense>
        ) : !apiBase ? (
          <p className="mt-8 text-sm leading-7">这里暂时只使用本机档案。待办和今日专注记录会留在这个浏览器里。</p>
        ) : !account ? (
          <>
            <nav className="my-7 flex gap-7">
              {['登录', '新建档案'].map((name, i) => (
                <button key={name} type="button" disabled={busy} aria-pressed={register === !!i}
                  className="border-b border-transparent pb-1 text-sm tracking-widest text-ink-muted aria-pressed:border-cobalt aria-pressed:text-cobalt"
                  onClick={() => { setRegister(!!i); setError(''); }}>{name}</button>
              ))}
            </nav>
            <form onSubmit={submit} className="space-y-6 text-[13px] text-ink-secondary">
              <label className="block">代号
                <input className={field} name="username" required minLength={2} maxLength={40} autoComplete="username" placeholder="2–40 个字，可用字母、数字和汉字" />
              </label>
              <label className="block">密码
                <input className={field} name="password" type="password" required minLength={8} maxLength={256}
                  autoComplete={register ? 'new-password' : 'current-password'} placeholder="至少 8 位" />
              </label>
              {register && <>
                <label className="block">希望零源怎么称呼你
                  <input className={field} name="nickname" autoComplete="nickname" required maxLength={24} />
                </label>
                <label className="block">邀请码
                  <input className={field} name="invite_code" type="password" autoComplete="off" maxLength={256} placeholder="开放注册时可留空" />
                </label>
              </>}
              <p className="leading-6 text-ink-muted">登录后会合并本机待办和今日记录。启用模型时，伴学功能会将相关任务、进度及档案备注发送给配置的模型服务。</p>
              <button type="submit" className={primary} disabled={busy}>{busy ? '正在连接…' : register ? '建立并合并档案' : '登录并合并档案'}</button>
            </form>
          </>
        ) : (
          <div className="space-y-8">
            <h3 className="mt-6 break-words text-xl tracking-wider">{account.user.nickname}</h3>
            <dl className="grid grid-cols-2 border-y border-hairline py-5">
              {[['累计专注 · 分钟', space.totals.total_minutes], ['连续专注 · 天', space.totals.streak]].map(([label, count]) => (
                <div key={label} className="last:border-l last:border-hairline last:pl-5">
                  <dt className="text-xs tracking-wider text-ink-muted">{label}</dt>
                  <dd
                    className="mt-2 font-display text-4xl"
                    style={{ fontVariantNumeric: 'lining-nums tabular-nums', fontFeatureSettings: '"lnum" 1, "tnum" 1' }}
                  >
                    {count}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="space-y-5">
              <h3 className="tracking-widest">零源记住的你</h3>
              {memory ? (Object.keys(labels) as (keyof Memory)[]).map(k => (
                <div key={k}>
                  <label htmlFor={k} className="text-xs tracking-wider text-ink-muted">{labels[k]}</label>
                  {draft ? <textarea id={k} className={field} rows={3} maxLength={400} value={draft[k]}
                    onChange={e => setDraft({ ...draft, [k]: e.target.value })} /> :
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{memory[k] || '还没有记录'}</p>}
                </div>
              )) : <p className="text-sm text-ink-muted">{cloud.online ? '正在读取…' : '联网后可查看档案。'}</p>}
              {memory && <div className="flex justify-between">
                {draft ? <>
                  <button disabled={busy} className={link} onClick={() => void run(async () => {
                    if (await cloud.editMemory(draft)) setDraft(null);
                  })}>保存修改</button>
                  <button className={link} onClick={() => setDraft(null)}>取消</button>
                </> : <>
                  <button className={link} onClick={() => setDraft({ ...memory })}>微调备注</button>
                  <button className={link} disabled={busy} onClick={() => void run(() => cloud.editMemory({ clear: true }))}>清空记忆</button>
                </>}
              </div>}
            </div>
            <div className="space-y-5 border-t border-hairline pt-6">
              <button className={primary} disabled={busy} onClick={() => void run(() => cloud.sync(true))}>{busy ? '正在同步…' : '立即同步'}</button>
              <button className={link} disabled={busy} onClick={() => { setDraft(null); cloud.logout(); }}>退出登录</button>
            </div>
          </div>
        )}
      </motion.section>
    </dialog>
  );
}
