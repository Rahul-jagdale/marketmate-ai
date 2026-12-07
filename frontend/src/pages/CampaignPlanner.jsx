import { useState } from 'react';
import { ArrowLeft, Megaphone, Pencil, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, ConfirmModal, CopyButton, EmptyState, ErrorBanner, Input, Notice, PageHeader, Select, Spinner, Textarea, statusTone, useToast } from '../components/ui.jsx';
import ProductGate from '../components/ProductGate.jsx';
import { callAI, bizPayload, prodPayload } from '../lib/api.js';
import { addItem, removeItem, updateItem } from '../lib/db.js';
import { useCollection } from '../lib/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';
import { OBJECTIVES, PLATFORMS, STATUSES, fmtDate, inr } from '../lib/constants.js';

function PlanView({ plan }) {
  const List = ({ title, items }) => items?.length ? (
    <div><h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</h4>
      <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
  ) : null;
  return (
    <div className="space-y-5">
      <List title="Target audience recommendations" items={plan.target_audience} />
      <List title="Recommended offers" items={plan.recommended_offers} />
      {plan.promotional_content?.length > 0 && (
        <div><h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">Promotional content</h4>
          <div className="space-y-2">{plan.promotional_content.map((t, i) => (
            <div key={i} className="rounded-lg border border-line p-3 text-sm"><p className="whitespace-pre-wrap">{t}</p><div className="mt-2"><CopyButton text={t} /></div></div>))}</div></div>
      )}
      {plan.budget_allocation?.length > 0 && (
        <div><h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">Suggested budget allocation</h4>
          <div className="overflow-x-auto rounded-lg border border-line"><table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs text-ink-muted"><tr><th className="px-3 py-2">Item</th><th className="px-3 py-2">Share</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Why</th></tr></thead>
            <tbody>{plan.budget_allocation.map((b, i) => (<tr key={i} className="border-t border-line"><td className="px-3 py-2 font-medium">{b.item}</td><td className="px-3 py-2">{b.percent}%</td><td className="px-3 py-2">{inr(b.amount)}</td><td className="px-3 py-2 text-ink-muted">{b.reason}</td></tr>))}</tbody></table></div></div>
      )}
      {plan.timeline?.length > 0 && (
        <div><h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">Timeline</h4>
          <ol className="space-y-2">{plan.timeline.map((t, i) => (<li key={i} className="flex gap-3 text-sm"><Badge tone="green">{t.days}</Badge><div><p className="font-medium">{t.phase}</p><p className="text-ink-muted">{t.activities}</p></div></li>))}</ol></div>
      )}
      {plan.success_metrics?.length > 0 && <List title="Success metrics" items={plan.success_metrics.map((m) => `${m.metric}${m.how_to_measure ? ` - ${m.how_to_measure}` : ''}`)} />}
    </div>
  );
}

function NewCampaign({ products, onDone }) {
  const { user } = useAuth();
  const { business } = useBusiness();
  const toast = useToast();
  const [f, setF] = useState({ productId: products[0].id, objective: OBJECTIVES[0], audience: business.targetAudience || '', platform: 'Instagram', budget: '', durationDays: '14', location: business.location || '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [plan, setPlan] = useState(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const generate = async () => {
    const e = {};
    if (f.budget === '' || Number(f.budget) < 0) e.budget = 'Enter a budget (0 for organic only).';
    if (!(Number(f.durationDays) >= 1 && Number(f.durationDays) <= 365)) e.durationDays = 'Enter 1 to 365 days.';
    if (!f.location.trim()) e.location = 'Location is required.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const product = products.find((p) => p.id === f.productId);
    setLoading(true); setError(null);
    try {
      const r = await callAI('campaign', { business: bizPayload(business), product: prodPayload(product), objective: f.objective, audience: f.audience, platform: f.platform, budget: Number(f.budget), duration_days: Number(f.durationDays), location: f.location });
      setPlan(r); setName(r.campaign_name);
    } catch (x) { setError(x); }
    setLoading(false);
  };

  const save = async () => {
    if (!name.trim()) return toast('Give the campaign a name', 'error');
    const product = products.find((p) => p.id === f.productId);
    setSaving(true);
    try {
      await addItem('campaigns', user.uid, business.id, { name: name.trim(), productId: product.id, productName: product.name, objective: f.objective, audience: f.audience, platform: f.platform, budget: Number(f.budget), durationDays: Number(f.durationDays), location: f.location, status: 'Draft', strategy: plan.strategy, plan });
      toast('Campaign saved as draft'); onDone();
    } catch (x) { toast('Could not save: ' + x.message, 'error'); setSaving(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <Card className="h-fit">
        <CardHeader title="Campaign brief" />
        <div className="space-y-4 p-5">
          <Select label="Product or service" value={f.productId} onChange={set('productId')} options={products.map((p) => ({ value: p.id, label: p.name }))} />
          <Select label="Objective" value={f.objective} onChange={set('objective')} options={OBJECTIVES} />
          <Textarea label="Target audience" rows={2} value={f.audience} onChange={set('audience')} hint="Leave as is, or refine for this campaign." />
          <Select label="Platform" value={f.platform} onChange={set('platform')} options={PLATFORMS} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Budget (₹)" type="number" min="0" value={f.budget} onChange={set('budget')} error={errors.budget} />
            <Input label="Duration (days)" type="number" min="1" value={f.durationDays} onChange={set('durationDays')} error={errors.durationDays} />
          </div>
          <Input label="Campaign location" value={f.location} onChange={set('location')} error={errors.location} />
          <Button icon={Sparkles} loading={loading} onClick={generate} className="w-full">{plan ? 'Regenerate plan' : 'Generate plan'}</Button>
        </div>
      </Card>
      <div>
        <ErrorBanner message={error?.message} onRetry={error?.retryable ? generate : undefined} />
        {loading ? <Card><Spinner label="Planning your campaign" /></Card> : !plan ? (!error && <Card><EmptyState icon={Megaphone} title="Your campaign plan will appear here" text="Fill in the brief and generate a strategy, content, budget split, timeline and success metrics." /></Card>) : (
          <Card>
            <CardHeader title="Generated plan" subtitle="Review and edit, then save as a draft."
              action={<Button size="sm" icon={Save} loading={saving} onClick={save}>Save campaign</Button>} />
            <div className="space-y-5 p-5">
              <Input label="Campaign name" value={name} onChange={(e) => setName(e.target.value)} />
              <Textarea label="Strategy" rows={5} value={plan.strategy} onChange={(e) => setPlan({ ...plan, strategy: e.target.value })} />
              <PlanView plan={plan} />
              <Notice>This is a plan only. MarketMate does not publish to social media, so post the content yourself on {f.platform}.</Notice>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

function Detail({ campaign, onBack }) {
  const toast = useToast();
  const [f, setF] = useState({ name: campaign.name, status: campaign.status, strategy: campaign.strategy || '', budget: campaign.budget, notes: campaign.notes || '' });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!f.name.trim()) return toast('Name cannot be empty', 'error');
    setBusy(true);
    try { await updateItem('campaigns', campaign.id, { ...f, name: f.name.trim(), budget: Number(f.budget) || 0, plan: { ...campaign.plan, strategy: f.strategy } }); toast('Campaign updated'); }
    catch (e) { toast('Could not save: ' + e.message, 'error'); }
    setBusy(false);
  };
  return (
    <div>
      <Button variant="ghost" icon={ArrowLeft} onClick={onBack} className="mb-4">All campaigns</Button>
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="h-fit"><CardHeader title="Campaign details" />
          <div className="space-y-4 p-5">
            <Input label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <Select label="Status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} options={STATUSES} />
            <Input label="Budget (₹)" type="number" min="0" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} />
            <Textarea label="Your notes" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
            <dl className="space-y-1 text-sm text-ink-muted">
              <div>Product: <span className="text-ink">{campaign.productName}</span></div><div>Objective: <span className="text-ink">{campaign.objective}</span></div>
              <div>Platform: <span className="text-ink">{campaign.platform}</span></div><div>Duration: <span className="text-ink">{campaign.durationDays} days</span></div>
              <div>Location: <span className="text-ink">{campaign.location}</span></div>
            </dl>
            <Button icon={Save} loading={busy} onClick={save} className="w-full">Save changes</Button>
          </div></Card>
        <Card><CardHeader title="Plan" /><div className="space-y-5 p-5">
          <Textarea label="Strategy" rows={5} value={f.strategy} onChange={(e) => setF({ ...f, strategy: e.target.value })} />
          {campaign.plan && <PlanView plan={campaign.plan} />}</div></Card>
      </div>
    </div>
  );
}

export default function CampaignPlanner() {
  const { items, loading, error } = useCollection('campaigns');
  const toast = useToast();
  const [view, setView] = useState('list'); // list | new | <id>
  const [del, setDel] = useState(null);
  const open = items.find((c) => c.id === view);

  return (
    <>
      <PageHeader title="Campaign Planner" subtitle="Plan campaigns with AI, then track their status."
        actions={view === 'list' ? <Button icon={Plus} onClick={() => setView('new')}>New campaign</Button> : null} />
      {view === 'new' ? (
        <><Button variant="ghost" icon={ArrowLeft} onClick={() => setView('list')} className="mb-4">All campaigns</Button>
          <ProductGate what="The Campaign Planner">{(p) => <NewCampaign products={p} onDone={() => setView('list')} />}</ProductGate></>
      ) : open ? <Detail campaign={open} onBack={() => setView('list')} /> : (
        <>
          <ErrorBanner message={error} />
          {loading ? <Spinner /> : items.length === 0 ? (
            <Card><EmptyState icon={Megaphone} title="No campaigns yet" text="Create your first AI-planned campaign." action={<Button icon={Plus} onClick={() => setView('new')}>New campaign</Button>} /></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {items.map((c) => (
                <Card key={c.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div><h3 className="font-semibold">{c.name}</h3><p className="text-xs text-ink-muted">{c.productName} · {c.platform} · {fmtDate(c.createdAt)}</p></div>
                    <Badge tone={statusTone[c.status]}>{c.status}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-ink-muted line-clamp-3">{c.strategy}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-sm font-medium">{inr(c.budget)} · {c.durationDays} days</span>
                    <div className="flex gap-1">
                      <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setView(c.id)}>Open</Button>
                      <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDel(c)} aria-label={`Delete ${c.name}`} />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
      <ConfirmModal open={!!del} onClose={() => setDel(null)} title="Delete campaign?" text={`“${del?.name}” will be removed. Its analytics entries stay in your account but will no longer be linked.`}
        onConfirm={async () => { try { await removeItem('campaigns', del.id); toast('Campaign deleted'); } catch (e) { toast(e.message, 'error'); } setDel(null); }} />
    </>
  );
}
