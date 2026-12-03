'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { filterUsage, importTokenBarFiles, MAX_FILE_BYTES, readTokenBarSnapshot, TOKENBAR_SCHEMA, tokenCount, usageCost } from '@/lib/tokenbar-usage';
import type { Prices, TokenBarSnapshot, UsageBucket } from '@/lib/tokenbar-usage';
import { tokenBarPath, type TokenBarLanguage } from '@/lib/tokenbar-routes';
import s from './tokenbar.module.css';

const ports = Array.from({ length: 10 }, (_, i) => 17420 + i);
const fetchBridge = (url: string, signal: AbortSignal) => fetch(url, {
  credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal,
});
const origin = (port: number) => 'http://127.0.0.1:' + port;

async function getSnapshot(port: number, signal: AbortSignal) {
  const response = await fetchBridge(origin(port) + '/v1/snapshot?days=30', signal);
  const snapshot = response.ok && readTokenBarSnapshot(await response.json());
  if (!snapshot) throw new Error('Invalid TokenBar snapshot');
  return snapshot;
}

async function connectBridge() {
  // Probe only the desktop app's documented localhost port range. Never send
  // credentials, follow redirects, or accept a service without TokenBar's schema.
  const healthSignal = AbortSignal.timeout(2200);
  const port = await Promise.any(ports.map(async (port) => {
    const response = await fetchBridge(origin(port) + '/v1/health', healthSignal);
    if (!response.ok) throw new Error('Unavailable');
    const health = await response.json();
    if (health?.schemaVersion !== TOKENBAR_SCHEMA || health.ok !== true) throw new Error('Not TokenBar v1');
    return port;
  }));
  return { port, snapshot: await getSnapshot(port, AbortSignal.timeout(4000)) };
}

type Range = 1 | 7 | 30;
type Source = 'local' | 'file' | null;
const cap = 1_000;

export default function TokenBarDashboard({ language, prices }: { language: TokenBarLanguage; prices: Prices }) {
  const zh = language === 'zh-CN';
  const t = (en: string, cn: string) => zh ? cn : en;
  const home = tokenBarPath(language);
  const [snapshot, setSnapshot] = useState<TokenBarSnapshot | null>(null);
  const [source, setSource] = useState<Source>(null);
  const [port, setPort] = useState<number | null>(null);
  const [range, setRange] = useState<Range>(30);
  const [provider, setProvider] = useState('all');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [failed, setFailed] = useState(false);
  const [planCost, setPlanCost] = useState('');
  const [chartMetric, setChartMetric] = useState<'tokens' | 'cost'>('tokens');
  const folder = useRef<HTMLInputElement>(null);

  useEffect(() => { folder.current?.setAttribute('webkitdirectory', ''); }, []);
  useEffect(() => {
    if (port === null) return;
    const controller = new AbortController();
    const timer = window.setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await getSnapshot(port, AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]));
        if (!controller.signal.aborted) { setSnapshot(next); setFailed(false); setFeedback(''); }
      } catch {
        if (!controller.signal.aborted) {
          setFailed(true);
          setFeedback(zh ? '未能刷新桌面端，保留上次读取的数据。' : 'Could not refresh the desktop connection. Showing the last successful read.');
        }
      }
    }, 45_000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [port, zh]);

  async function connect() {
    if (busy) return;
    setBusy(true); setFailed(false); setFeedback('');
    try {
      const connected = await connectBridge();
      setSnapshot(connected.snapshot); setPort(connected.port); setSource('local'); setProvider('all');
    } catch {
      setFailed(true);
      setFeedback(t('Could not connect. Open TokenBar on this computer and enable the local bridge. If your browser blocks local access, import a snapshot instead.', '无法连接。请在本机打开 TokenBar 并开启本地桥接；若浏览器拦截本机访问，可改为导入快照。'));
    } finally { setBusy(false); }
  }

  async function importFiles(files: FileList | File[]) {
    if (busy || !files.length) return;
    const selected = Array.from(files).filter(file => /\.(json|jsonl)$/i.test(file.name));
    if (!selected.length || selected.length > cap || selected.reduce((sum, file) => sum + file.size, 0) > MAX_FILE_BYTES) {
      setFailed(true); setFeedback(t('Select up to 1,000 JSON or JSONL files, with a combined size of 50 MB or less.', '请选择最多 1,000 个 JSON 或 JSONL 文件，总大小不超过 50 MB。')); return;
    }
    setBusy(true); setFailed(false); setFeedback('');
    try {
      const imported = importTokenBarFiles(await Promise.all(selected.map(file => file.text())));
      if (!imported.snapshot) throw new Error('No compatible data');
      setPort(null); setSource('file'); setSnapshot(imported.snapshot); setProvider('all');
      if (imported.skipped) setFeedback(t(`Skipped ${imported.skipped} unreadable or unsupported files.`, `跳过了 ${imported.skipped} 个无法识别的文件。`));
    } catch {
      setFailed(true); setFeedback(t('No compatible usage data found. Try a TokenBar snapshot, Claude Code log, or Codex log.', '没有读到可识别的用量。可导入 TokenBar 快照、Claude Code 日志或 Codex 日志。'));
    } finally { setBusy(false); }
  }

  const usage = useMemo(() => snapshot ? filterUsage(snapshot, range, provider) : [], [snapshot, range, provider]);
  const options = useMemo(() => snapshot ? Array.from(new Set([
    ...snapshot.providers.map(p => p.providerId), ...snapshot.usageBuckets.map(row => row.providerId),
  ])).sort() : [], [snapshot]);

  const report = useMemo(() => {
    const models = new Map<string, { row: UsageBucket; cost: number; priced: number }>();
    const time = new Map<string, number>();
    let total = 0, requests = 0, cost = 0, priced = 0;
    for (const row of usage) {
      const tokens = tokenCount(row);
      const estimate = usageCost(row, prices);
      total += tokens; requests += row.requests;
      if (estimate !== null) { cost += estimate; priced++; }
      const date = row.bucketStart.slice(0, range === 1 ? 13 : 10);
      time.set(date, (time.get(date) ?? 0) + (chartMetric === 'cost' ? estimate ?? 0 : tokens));
      const key = JSON.stringify([row.providerId, row.modelId]);
      const m = models.get(key) ?? { row: { ...row, requests: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, reasoningTokens: 0 }, cost: 0, priced: 0 };
      for (const field of ['requests','inputTokens','outputTokens','cacheReadTokens','cacheWriteTokens','reasoningTokens'] as const) m.row[field] += row[field];
      if (estimate !== null) { m.cost += estimate; m.priced++; }
      models.set(key, m);
    }
    return { total, requests, cost, priced, models: Array.from(models.values()).sort((a,b) => tokenCount(b.row) - tokenCount(a.row)),
      chart: Array.from(time.entries()).sort(([a],[b]) => a.localeCompare(b)) };
  }, [usage, range, chartMetric, prices]);

  const money = (n: number) => new Intl.NumberFormat(language, { style: 'currency', currency: 'USD' }).format(n);
  const num = (n: number) => new Intl.NumberFormat(language).format(n);
  const compact = (n: number) => new Intl.NumberFormat(language, { notation: 'compact', maximumFractionDigits: 2 }).format(n);
  const date = (v: string) => new Intl.DateTimeFormat(language, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(v));
  const displayProvider = (id: string) => snapshot?.providers.find(p => p.providerId === id)?.displayName ??
    ({ openai: 'Codex', claude: 'Claude Code' }[id] || id);
  const monthly = planCost !== '' ? Number(planCost) :
    snapshot?.providers.filter(p => provider === 'all' || p.providerId === provider).reduce((sum, p) => sum + (p.monthlyPriceUsd ?? 0), 0) ?? 0;
  const coverage = report.priced === usage.length;
  const ratio = range === 30 && coverage && report.priced && Number.isFinite(monthly) && monthly > 0 ? report.cost / monthly : null;
  const maxChart = report.chart.reduce((max, [, value]) => Math.max(max, value), 1);

  function clear() {
    setSnapshot(null); setPort(null); setSource(null); setProvider('all'); setPlanCost(''); setFeedback(''); setFailed(false);
  }

  return <div className={s.site} lang={language}>
    <header className={s.header}><div className={s.wrap}><Link className={s.brand} href={home}><span aria-hidden="true">▥</span> TokenBar</Link>
      <nav aria-label={t('Dashboard navigation', '看板导航')}><Link href={home}>{t('Product page', '产品官网')}</Link><Link href={tokenBarPath(zh ? 'en' : 'zh-CN') + 'dashboard/'}>{t('简体中文', 'English')}</Link></nav>
    </div></header>
    <section className={`${s.wrap} ${s.dashboard}`} aria-labelledby="dashboard-title">
      <p className={s.kicker}>{t('YOUR DATA STAYS ON THIS DEVICE', '你的用量数据留在本机')}</p>
      <h1 id="dashboard-title">{t('TokenBar usage dashboard', 'TokenBar 用量看板')}</h1>
      <p>{t('Connect the desktop app or import local files to see quota and usage. This dashboard never shows sample usage.', '连接本机桌面端，或导入本地文件查看真实额度和用量。这个看板不展示模拟用量。')}</p>
      <div className={s.card}>
        <div className={s.panelRow}>
          <div><h2>{t('Data source', '数据来源')}</h2>
            <p>{source === 'local' ? t(`Connected to local TokenBar · port ${port}`, `已连接本机 TokenBar · 端口 ${port}`) : source === 'file' ? t('Local file import · not a live connection', '本机文件导入 · 不是实时连接') : t('Not connected', '尚未接入')}</p>
            {snapshot && <p className={s.note}>{t('Data as of', '数据截至')} {date(snapshot.generatedAt)}</p>}
          </div>
          <div className={s.actions}>
            <button type="button" className={s.primary} onClick={connect} disabled={busy}>{busy ? t('Working…', '处理中…') : source === 'local' ? t('Refresh desktop', '刷新桌面端') : t('Connect desktop', '连接桌面端')}</button>
            {snapshot && <button type="button" className={s.secondary} onClick={clear} disabled={busy}>{t('Clear data', '清除数据')}</button>}
          </div>
        </div>
        <div className={s.drop} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void importFiles(e.dataTransfer.files); }}>
          <p>{t('Drop a TokenBar snapshot or Claude Code / Codex logs here. Files are parsed in your browser, not uploaded.', '将 TokenBar 快照或 Claude Code / Codex 日志拖到这里。文件只在浏览器内解析，不会上传。')}</p>
          <div className={s.controls}>
            <label className={s.secondary}>{t('Select files', '选择文件')}<input className="sr-only" type="file" accept=".json,.jsonl" multiple disabled={busy} onChange={e => { if (e.target.files) void importFiles(e.target.files); e.target.value = ''; }} /></label>
            <label className={s.secondary}>{t('Select folder', '选择文件夹')}<input className="sr-only" type="file" ref={folder} multiple disabled={busy} onChange={e => { if (e.target.files) void importFiles(e.target.files); e.target.value = ''; }} /></label>
          </div>
        </div>
        <p className={failed ? s.error : s.note} role="status">{feedback}</p>
      </div>
      {!snapshot ? <div className={s.empty}>{t('No personal data is loaded yet.', '还没有载入个人数据。')}</div> : <>
        {snapshot.providers.length > 0 && <div className={s.card}><h2>{t('Subscription quotas', '订阅额度')}</h2><div className={s.quotas}>
          {[...snapshot.providers].sort((a,b) => Math.min(101,...a.windows.map(w=>w.remainingPercent)) - Math.min(101,...b.windows.map(w=>w.remainingPercent))).map((p, i) =>
            <article key={p.providerId + i} className={s.card}>
              <div className={s.row}><strong>{p.displayName}</strong><button type="button" className={s.secondary} onClick={() => setProvider(current => current === p.providerId ? 'all' : p.providerId)}>{t('Filter usage', '筛选用量')}</button></div>
              <p>{p.planName}{p.status && p.status !== 'ok' && ' · ' + (p.status === 'auth_required' ? t('Needs authorization', '待授权') : t('Not current', '非最新'))}</p>
              {p.windows.length ? p.windows.map((w, j) => <div className={s.quotaMetric} key={j}>
                <div className={s.row}><span>{w.label}</span><strong>{Math.round(w.remainingPercent)}% {t('left', '剩余')}</strong></div>
                <div className={s.meter} aria-hidden="true"><span style={{ width: w.remainingPercent + '%' }} /></div>
                {w.resetsAt && <time dateTime={w.resetsAt}>{t('Reset:', '重置：')} {date(w.resetsAt)}</time>}
                {w.paceRatio !== null && <span className={s.note}>{t('Pace:', '消耗节奏：')} {w.paceRatio.toFixed(1)}×</span>}
              </div>) : <p className={s.note}>{t('No quota window available.', '暂无额度窗口。')}</p>}
            </article>)}
          </div></div>}
        <div className={s.card}>
          <h2>{t('Usage and cost estimates', '用量与成本估算')}</h2>
          <div className={s.controls}>
            <div className={s.segmented} aria-label={t('Usage range', '用量时间范围')}>
              {([1,7,30] as const).map(d => <button type="button" key={d} aria-pressed={range === d} onClick={() => setRange(d)}>{d === 1 ? '24h' : d + 'd'}</button>)}
            </div>
            <label>{t('Provider', '服务商')} <select value={provider} onChange={e => { setProvider(e.target.value); setPlanCost(''); }}><option value="all">{t('All', '全部')}</option>{options.map(id => <option key={id} value={id}>{displayProvider(id)}</option>)}</select></label>
            <label>{t('Chart metric', '图表指标')} <select value={chartMetric} onChange={e => setChartMetric(e.target.value === 'cost' ? 'cost' : 'tokens')}><option value="tokens">Tokens</option><option value="cost">{t('API estimate', 'API 等价估算')}</option></select></label>
          </div>
          <div className={s.stats}>
            <div className={s.stat}><span>{t('Total tokens', '总 Token')}</span><strong>{compact(report.total)}</strong></div>
            <div className={s.stat}><span>{t('Requests', '请求数')}</span><strong>{compact(report.requests)}</strong></div>
            <div className={s.stat}><span>{t('API equivalent', 'API 等价估算')}</span><strong>{report.priced ? money(report.cost) : '—'}</strong></div>
            <div className={s.stat}><span>{t('30-day value / plan cost', '30 天等价价值 / 月费')}</span><strong>{ratio === null ? '—' : ratio.toFixed(2) + '×'}</strong></div>
          </div>
          <label className={s.controls}>{t('Monthly plan cost override (USD)', '手动填写订阅月费（USD）')} <input type="number" min="0" step="0.01" placeholder={monthly ? String(monthly) : ''} value={planCost} onChange={e => setPlanCost(e.target.value)} /></label>
          <p className={s.note}>{t('API-equivalent value is not your actual bill. The plan ratio requires complete pricing for the displayed records and a known monthly fee.', 'API 等价估算不是实际账单。只有当前记录都能计价且已知月费时，才展示等价价值与月费的比值。')}</p>
          {usage.length > 0 && !coverage && <p className={s.note}>{t('Some records have no rate; the estimate is partial.', '部分记录缺少费率，金额只统计可计价部分。')}</p>}
          {report.chart.length ? <>
            <div className={s.chart} role="img" aria-label={t('Usage by time. Exact values are in the model table below.', '按时段展示用量，下方表格列出模型的精确合计。')}>
              {report.chart.map(([time, value]) => <i key={time} style={{ height: `${Math.max(2, value / maxChart * 100)}%` }} title={time + ' · ' + (chartMetric === 'cost' ? money(value) : num(value))} />)}
            </div>
            <div className={s.row}><span className={s.note}>{report.chart[0][0]} UTC</span><span className={s.note}>{report.chart[report.chart.length - 1][0]} UTC</span></div>
            <div className={s.tableWrap}><table className={s.table}><thead><tr>{[t('Model', '模型'),t('Provider', '服务商'),t('Req.', '请求数'),t('Input', '输入'),t('Output', '输出'),t('Cache read / write', '缓存读 / 写'),t('API equivalent', 'API 等价')].map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>
              {report.models.map(({ row, cost, priced }) => <tr key={JSON.stringify([row.providerId,row.modelId])}><td>{row.modelId}</td><td>{displayProvider(row.providerId)}</td><td>{num(row.requests)}</td><td>{num(row.inputTokens)}</td><td>{num(row.outputTokens + row.reasoningTokens)}</td><td>{num(row.cacheReadTokens)} / {num(row.cacheWriteTokens)}</td><td>{priced ? money(cost) : '—'}</td></tr>)}
            </tbody></table></div>
          </> : <p className={s.empty}>{range === 1 ? t('No hourly records are available for this selection. Try 7d or 30d.', '当前筛选没有小时级数据，可切换 7d 或 30d。') : t('No usage records in this selection.', '当前筛选没有用量记录。')}</p>}
        </div>
      </>}
    </section>
  </div>;
}
