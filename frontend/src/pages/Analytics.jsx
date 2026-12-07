import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, FlaskConical, Lightbulb, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, ConfirmModal, DataTag, EmptyState, ErrorBanner, Input, Modal, Notice, PageHeader, Select, Spinner, StatCard, priorityTone, useToast } from '../components/ui.jsx';
import { callAI, bizPayload } from '../lib/api.js';
import { addItem, addMany, removeItem } from '../lib/db.js';
import { useCollection } from '../lib/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';
import { fmtDate, inr, num, todayISO } from '../lib/constants.js';

const FIELDS = ['reach', 'impressions', 'engagement', 'clicks', 'conversions', 'sales', 'expenses'];
const sum = (rows, k) => rows.reduce((a, r) => a + (Number(r[k]) || 0), 0);
const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) + '%' : '—');

function AddMetrics({ campaigns, onClose }) {
  const { user } = useAuth();
  const { business } = useBusiness();
  const toast = useToast();
  const [f, setF] = useState({ campaignId: campaigns[0]?.id || '', date: todayISO(), reach: '', impressions: '', engagement: '', clicks: '', conversions: '', sales: '', expenses: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    for (const k of FIELDS) if (f[k] === '' || Number(f[k]) < 0 || Number.isNaN(Number(f[k]))) return setErr('Fill every metric with a number (use 0 if none).');
    if (Number(f.clicks) > Number(f.impressions) && Number(f.impressions) > 0) return setErr('Clicks cannot exceed impressions.');
    if (Number(f.conversions) > Number(f.clicks) && Number(f.clicks) > 0) return setErr('Conversions cannot exceed clicks.');
    const c = campaigns.find((x) => x.id === f.campaignId);
    setBusy(true);
    try {
      const data = { campaignId: c.id, campaignName: c.name, date: f.date, source: 'manual' };
      FIELDS.forEach((k) => { data[k] = Number(f[k]); });
      await addItem('analytics', user.uid, business.id, data); toast('Metrics added'); onClose();
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} wide title="Add campaign metrics" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={save}>Save metrics</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Campaign" value={f.campaignId} onChange={(e) => setF({ ...f, campaignId: e.target.value })} options={campaigns.map((c) => ({ value: c.id, label: c.name }))} />
          <Input label="Date" type="date" max={todayISO()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {FIELDS.map((k) => <Input key={k} label={k[0].toUpperCase() + k.slice(1) + (k === 'sales' || k === 'expenses' ? ' (₹)' : '')} type="number" min="0" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}
        </div>
        {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
      </div>
    </Modal>
  );
}

function AIPanel({ campaigns, rows, products }) {
  const { user } = useAuth();
  const { business } = useBusiness();
  const toast = useToast();
  const [cid, setCid] = useState(campaigns[0]?.id || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [res, setRes] = useState(null);
  const [saved, setSaved] = useState(false);
  const camp = campaigns.find((c) => c.id === cid);
  const campRows = rows.filter((r) => r.campaignId === cid);

  const run = async () => {
    setLoading(true); setError(null); setSaved(false);
    try {
      const metrics = campRows.map(({ reach, impressions, engagement, clicks, conversions, sales, expenses, source, date }) => ({ reach, impressions, engagement, clicks, conversions, sales, expenses, source, date }));
      const campaign = { name: camp.name, objective: camp.objective, platform: camp.platform, budget: camp.budget, audience: camp.audience, strategy: camp.strategy, status: camp.status };
      const analysis = await callAI('analyze-campaign', { business: bizPayload(business), campaign, metrics });
      const improvements = await callAI('improvements', { business: bizPayload(business), campaign, analysis, products });
      setRes({ analysis, improvements });
    } catch (e) { setError(e); }
    setLoading(false);
  };

  const saveRecs = async () => {
    try {
      await addMany('recommendations', user.uid, business.id, res.improvements.recommendations.map((r) => ({ title: r.title, category: r.category, priority: r.priority, action: r.action, expectedImpact: r.expected_impact, rationale: r.rationale, campaignId: camp.id, campaignName: camp.name, done: false, simulatedData: res.analysis.data_sources.includes('simulated') })));
      setSaved(true); toast('Saved to AI Recommendations');
    } catch (e) { toast('Could not save: ' + e.message, 'error'); }
  };

  const List = ({ title, items }) => items?.length ? <div><h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</h4><ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x, i) => <li key={i}>{x}</li>)}</ul></div> : null;

  return (
    <Card>
      <CardHeader title="AI campaign analysis" subtitle="Gemini reads your real campaign numbers, finds weak spots and suggests what to change." />
      <div className="space-y-4 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Select className="sm:w-72" label="Campaign" value={cid} onChange={(e) => { setCid(e.target.value); setRes(null); }} options={campaigns.map((c) => ({ value: c.id, label: c.name }))} />
          <Button icon={Sparkles} loading={loading} disabled={!campRows.length} onClick={run}>Analyse and improve</Button>
        </div>
        {!campRows.length && <p className="text-sm text-ink-muted">This campaign has no metrics yet. Add metrics first so the analysis uses real data.</p>}
        <ErrorBanner message={error?.message} onRetry={error?.retryable ? run : undefined} />
        {loading && <Spinner label="Analysing campaign" />}
        {res && !loading && (
          <div className="space-y-5 border-t border-line pt-4">
            {res.analysis.data_sources.includes('simulated') && <Notice>This analysis includes <strong>simulated</strong> metrics, so treat conclusions as illustrative.</Notice>}
            <div><h4 className="mb-1 text-sm font-semibold">Summary</h4><p className="text-sm text-ink-muted">{res.analysis.summary}</p></div>
            <List title="Strengths" items={res.analysis.strengths} />
            {res.analysis.weak_areas.length > 0 && <div><h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">Weak areas</h4>
              <div className="space-y-2">{res.analysis.weak_areas.map((w, i) => <div key={i} className="rounded-lg border border-line p-3 text-sm"><p className="font-medium">{w.area}</p><p className="text-ink-muted">Evidence: {w.evidence}</p><p className="text-ink-muted">Possible cause: {w.possible_cause}</p></div>)}</div></div>}
            <div><div className="mb-2 flex items-center justify-between"><h4 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Recommended actions</h4>
              <Button size="sm" variant="secondary" icon={Save} disabled={saved} onClick={saveRecs}>{saved ? 'Saved' : 'Save to Recommendations'}</Button></div>
              <div className="space-y-2">{res.improvements.recommendations.map((r, i) => <div key={i} className="rounded-lg border border-line p-3 text-sm"><div className="flex items-center gap-2"><Badge tone={priorityTone[r.priority]}>{r.priority}</Badge><p className="font-medium">{r.title}</p></div><p className="mt-1">{r.action}</p><p className="mt-1 text-ink-muted">{r.rationale}</p></div>)}</div></div>
            <List title="Content improvements" items={res.improvements.content_improvements} />
            <List title="Audience changes" items={res.improvements.audience_changes} />
            <List title="Budget adjustments" items={res.improvements.budget_adjustments} />
            <List title="Future strategies" items={res.improvements.future_strategies} />
          </div>
        )}
      </div>
    </Card>
  );
}

export default function Analytics() {
  const { user } = useAuth();
  const { business } = useBusiness();
  const toast = useToast();
  const { items: campaigns, loading: cl } = useCollection('campaigns');
  const { items: all, loading: al, error } = useCollection('analytics');
  const { items: products } = useCollection('products');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [range, setRange] = useState('30');
  const [adding, setAdding] = useState(false);
  const [del, setDel] = useState(null);
  const [simFor, setSimFor] = useState('');

  const rows = useMemo(() => {
    const cutoff = range === 'all' ? '0000' : new Date(Date.now() - Number(range) * 864e5).toISOString().slice(0, 10);
    return all.filter((r) => r.date >= cutoff && (campaignFilter === 'all' || r.campaignId === campaignFilter)).sort((a, b) => a.date.localeCompare(b.date));
  }, [all, range, campaignFilter]);

  const daily = useMemo(() => {
    const m = {};
    rows.forEach((r) => { const d = (m[r.date] ||= { date: r.date, impressions: 0, clicks: 0, conversions: 0 }); d.impressions += r.impressions; d.clicks += r.clicks; d.conversions += r.conversions; });
    return Object.values(m).map((d) => ({ ...d, label: new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) }));
  }, [rows]);

  const byCampaign = useMemo(() => {
    const m = {};
    rows.forEach((r) => { const d = (m[r.campaignId] ||= { name: r.campaignName, sales: 0, expenses: 0 }); d.sales += r.sales; d.expenses += r.expenses; });
    return Object.values(m);
  }, [rows]);

  const hasSim = rows.some((r) => r.source === 'simulated');
  const sales = sum(rows, 'sales'), exp = sum(rows, 'expenses');

  const simulate = async () => {
    const c = campaigns.find((x) => x.id === simFor);
    const base = 400 + Math.round(Math.random() * 600);
    const data = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.now() - (6 - i) * 864e5).toISOString().slice(0, 10);
      const impressions = Math.round(base * (0.8 + Math.random() * 0.6));
      const reach = Math.round(impressions * 0.7);
      const clicks = Math.round(impressions * (0.015 + Math.random() * 0.03));
      const conversions = Math.round(clicks * (0.03 + Math.random() * 0.1));
      return { campaignId: c.id, campaignName: c.name, date: d, source: 'simulated', reach, impressions, engagement: Math.round(reach * (0.03 + Math.random() * 0.05)), clicks, conversions, sales: conversions * Math.round(Number(products.find((p) => p.id === c.productId)?.price) || 300), expenses: Math.round((Number(c.budget) || 700) / 14) };
    });
    try { await addMany('analytics', user.uid, business.id, data); toast('7 days of simulated data added'); setSimFor(''); }
    catch (e) { toast('Could not add: ' + e.message, 'error'); }
  };

  const loading = cl || al;
  const tick = { fontSize: 11, fill: '#737B75' };

  return (
    <>
      <PageHeader title="Analytics" subtitle="Track campaign results. Metrics are entered manually or simulated for demos; nothing is pulled from social platforms."
        actions={campaigns.length > 0 && <><Button variant="secondary" icon={FlaskConical} onClick={() => setSimFor(campaigns[0].id)}>Add simulated data</Button><Button icon={Plus} onClick={() => setAdding(true)}>Add metrics</Button></>} />
      <ErrorBanner message={error} />
      {loading ? <Spinner /> : campaigns.length === 0 ? (
        <Card><EmptyState icon={BarChart3} title="Create a campaign first" text="Analytics are tracked per campaign. Plan one in the Campaign Planner, then add its results here." /></Card>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            <Select aria-label="Campaign filter" className="w-56" value={campaignFilter} onChange={(e) => setCampaignFilter(e.target.value)} options={[{ value: 'all', label: 'All campaigns' }, ...campaigns.map((c) => ({ value: c.id, label: c.name }))]} />
            <Select aria-label="Date range" className="w-40" value={range} onChange={(e) => setRange(e.target.value)} options={[{ value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }, { value: 'all', label: 'All time' }]} />
          </div>
          {hasSim && <Notice>Some figures below are <strong>simulated sample data</strong> for demonstration, not real business performance. They are tagged “Simulated” in the history table.</Notice>}
          {rows.length === 0 ? (
            <Card><EmptyState icon={BarChart3} title="No metrics in this range" text="Add the results of a campaign (reach, clicks, sales…) to see charts and run AI analysis." action={<Button icon={Plus} onClick={() => setAdding(true)}>Add metrics</Button>} /></Card>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard label="Reach" value={num(sum(rows, 'reach'))} />
                <StatCard label="Impressions" value={num(sum(rows, 'impressions'))} />
                <StatCard label="Engagement" value={num(sum(rows, 'engagement'))} hint={`${pct(sum(rows, 'engagement'), sum(rows, 'reach'))} of reach`} />
                <StatCard label="Clicks" value={num(sum(rows, 'clicks'))} hint={`CTR ${pct(sum(rows, 'clicks'), sum(rows, 'impressions'))}`} />
                <StatCard label="Conversions" value={num(sum(rows, 'conversions'))} hint={`${pct(sum(rows, 'conversions'), sum(rows, 'clicks'))} of clicks`} />
                <StatCard label="Sales" value={inr(sales)} />
                <StatCard label="Expenses" value={inr(exp)} />
                <StatCard label="ROI" value={exp ? `${(((sales - exp) / exp) * 100).toFixed(0)}%` : '—'} hint="(Sales − Expenses) ÷ Expenses" />
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <Card><CardHeader title="Performance over time" /><div className="h-64 p-4"><ResponsiveContainer><LineChart data={daily}><CartesianGrid stroke="#EEE5DB" vertical={false} /><XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} /><YAxis tick={tick} tickLine={false} axisLine={false} width={40} /><Tooltip /><Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} /><Line type="monotone" dataKey="impressions" stroke="#E8B5A1" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="clicks" stroke="#E76F51" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="conversions" stroke="#302923" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></Card>
                <Card><CardHeader title="Campaign comparison" subtitle="Sales vs expenses (₹)" /><div className="h-64 p-4"><ResponsiveContainer><BarChart data={byCampaign}><CartesianGrid stroke="#EEE5DB" vertical={false} /><XAxis dataKey="name" tick={tick} tickLine={false} axisLine={false} /><YAxis tick={tick} tickLine={false} axisLine={false} width={50} /><Tooltip formatter={(v) => inr(v)} /><Legend wrapperStyle={{ fontSize: 12 }} /><Bar dataKey="sales" fill="#E76F51" radius={[3, 3, 0, 0]} /><Bar dataKey="expenses" fill="#E8D9CC" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
              </div>
              <Card><CardHeader title="Campaign history" />
                <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
                  <thead className="bg-surface text-left text-xs text-ink-muted"><tr>{['Date', 'Campaign', 'Reach', 'Impr.', 'Clicks', 'Conv.', 'Sales', 'Spend', 'Source', ''].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr></thead>
                  <tbody>{[...rows].reverse().map((r) => (<tr key={r.id} className="border-t border-line"><td className="px-4 py-2">{fmtDate(r.date)}</td><td className="px-4 py-2">{r.campaignName}</td><td className="px-4 py-2 tabular-nums">{num(r.reach)}</td><td className="px-4 py-2 tabular-nums">{num(r.impressions)}</td><td className="px-4 py-2 tabular-nums">{num(r.clicks)}</td><td className="px-4 py-2 tabular-nums">{num(r.conversions)}</td><td className="px-4 py-2 tabular-nums">{inr(r.sales)}</td><td className="px-4 py-2 tabular-nums">{inr(r.expenses)}</td><td className="px-4 py-2"><DataTag source={r.source} /></td><td className="px-4 py-2"><Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete entry" onClick={() => setDel(r)} /></td></tr>))}</tbody></table></div></Card>
            </>
          )}
          <AIPanel campaigns={campaigns} rows={all} products={products} />
        </div>
      )}
      {adding && <AddMetrics campaigns={campaigns} onClose={() => setAdding(false)} />}
      <Modal open={!!simFor} onClose={() => setSimFor('')} title="Add simulated sample data" footer={<><Button variant="secondary" onClick={() => setSimFor('')}>Cancel</Button><Button icon={FlaskConical} onClick={simulate}>Add 7 days</Button></>}>
        <p className="mb-4 text-sm text-ink-muted">Generates 7 days of random, <strong>fake</strong> metrics so you can demo charts and AI analysis. Entries are labelled “Simulated” everywhere and are not real performance.</p>
        <Select label="Campaign" value={simFor} onChange={(e) => setSimFor(e.target.value)} options={campaigns.map((c) => ({ value: c.id, label: c.name }))} />
      </Modal>
      <ConfirmModal open={!!del} onClose={() => setDel(null)} title="Delete this entry?" text="The metric row will be removed from your analytics."
        onConfirm={async () => { try { await removeItem('analytics', del.id); toast('Entry deleted'); } catch (e) { toast(e.message, 'error'); } setDel(null); }} />
    </>
  );
}
