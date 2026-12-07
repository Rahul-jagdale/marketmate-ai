import { useState } from 'react';
import { Check, Lightbulb, Save, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorBanner, PageHeader, Spinner, priorityTone, useToast } from '../components/ui.jsx';
import { callAI, bizPayload, prodPayload } from '../lib/api.js';
import { addMany, removeItem, updateItem } from '../lib/db.js';
import { useCollection } from '../lib/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';
import { sumBy } from '../lib/stats.js';

export default function Recommendations() {
  const { user } = useAuth();
  const { business } = useBusiness();
  const toast = useToast();
  const { items, loading, error: loadErr } = useCollection('recommendations');
  const { items: campaigns } = useCollection('campaigns');
  const { items: analytics } = useCollection('analytics');
  const { items: products } = useCollection('products');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  const generate = async () => {
    setBusy(true); setError(null);
    try {
      const campaigns_summary = campaigns.slice(0, 10).map((c) => {
        const rows = analytics.filter((a) => a.campaignId === c.id);
        return { name: c.name, objective: c.objective, platform: c.platform, status: c.status, budget: c.budget, metricsEntries: rows.length, simulatedMetrics: rows.some((r) => r.source === 'simulated'), totals: rows.length ? sumBy(rows) : null };
      });
      setDraft(await callAI('improvements', { business: bizPayload(business), products: products.map(prodPayload), campaigns_summary }));
    } catch (e) { setError(e); }
    setBusy(false);
  };

  const saveDraft = async () => {
    setSaving(true);
    try {
      await addMany('recommendations', user.uid, business.id, draft.recommendations.map((r) => ({ title: r.title, category: r.category, priority: r.priority, action: r.action, expectedImpact: r.expected_impact, rationale: r.rationale, done: false, simulatedData: analytics.some((a) => a.source === 'simulated') })));
      setDraft(null); toast('Recommendations saved');
    } catch (e) { toast('Could not save: ' + e.message, 'error'); }
    setSaving(false);
  };

  const order = { high: 0, medium: 1, low: 2 };
  const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done) || order[a.priority] - order[b.priority]);

  return (
    <>
      <PageHeader title="AI Recommendations" subtitle="Specific next steps based on your profile, products and campaign data."
        actions={<Button icon={Sparkles} loading={busy} onClick={generate}>Generate recommendations</Button>} />
      <ErrorBanner message={error?.message || loadErr} onRetry={error?.retryable ? generate : undefined} />
      {busy && <Card className="mb-6"><Spinner label="Reviewing your business data" /></Card>}
      {draft && !busy && (
        <Card className="mb-6 border-accent/40">
          <CardHeader title="New recommendations" subtitle="Review, then save the ones you want to track." action={<Button size="sm" icon={Save} loading={saving} onClick={saveDraft}>Save all</Button>} />
          <div className="space-y-3 p-5">
            {draft.recommendations.map((r, i) => (
              <div key={i} className="rounded-lg border border-line p-3 text-sm">
                <div className="flex items-center gap-2"><Badge tone={priorityTone[r.priority]}>{r.priority}</Badge><Badge>{r.category}</Badge><p className="font-medium">{r.title}</p></div>
                <p className="mt-1.5">{r.action}</p>
                <p className="mt-1 text-ink-muted">{r.rationale}</p>
              </div>
            ))}
            {[['Content improvements', draft.content_improvements], ['Audience changes', draft.audience_changes], ['Budget adjustments', draft.budget_adjustments], ['Future strategies', draft.future_strategies]].map(([t, l]) => l?.length ? (
              <div key={t}><h4 className="mb-1 mt-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">{t}</h4><ul className="list-disc space-y-1 pl-5 text-sm">{l.map((x, i) => <li key={i}>{x}</li>)}</ul></div>) : null)}
          </div>
        </Card>
      )}
      {loading ? <Spinner /> : sorted.length === 0 ? (!draft && <Card><EmptyState icon={Lightbulb} title="No saved recommendations" text="Generate recommendations for your business, or run an AI analysis on a campaign in Analytics." action={<Button icon={Sparkles} onClick={generate}>Generate recommendations</Button>} /></Card>) : (
        <div className="space-y-3">
          {sorted.map((r) => (
            <Card key={r.id} className={`p-4 ${r.done ? 'opacity-60' : ''}`}>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={priorityTone[r.priority]}>{r.priority}</Badge><Badge>{r.category}</Badge>
                {r.campaignName && <Badge tone="blue">{r.campaignName}</Badge>}
                {r.simulatedData && <Badge tone="amber">Based on simulated data</Badge>}
                <div className="ml-auto flex gap-1">
                  <Button variant="secondary" size="sm" icon={Check} onClick={() => updateItem('recommendations', r.id, { done: !r.done })}>{r.done ? 'Reopen' : 'Mark done'}</Button>
                  <Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete recommendation" onClick={() => removeItem('recommendations', r.id).then(() => toast('Deleted'))} />
                </div>
              </div>
              <h3 className={`mt-2 font-semibold ${r.done ? 'line-through' : ''}`}>{r.title}</h3>
              <p className="mt-1 text-sm">{r.action}</p>
              {r.expectedImpact && <p className="mt-1.5 text-sm text-ink-muted"><span className="font-medium text-ink">What to watch: </span>{r.expectedImpact}</p>}
              {r.rationale && <p className="mt-1 text-sm text-ink-muted"><span className="font-medium text-ink">Why: </span>{r.rationale}</p>}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
