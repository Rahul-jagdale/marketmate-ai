import { useState } from 'react';
import { Save, Sparkles, Users } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorBanner, Notice, PageHeader, Spinner, Textarea, useToast } from '../components/ui.jsx';
import { callAI, bizPayload, prodPayload } from '../lib/api.js';
import { replaceAll } from '../lib/db.js';
import { useCollection } from '../lib/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';
import { fmtDate } from '../lib/constants.js';

const confTone = { high: 'green', medium: 'amber', low: 'gray' };

export default function CustomerInsights() {
  const { user } = useAuth();
  const { business, saveBusiness } = useBusiness();
  const toast = useToast();
  const { items: segments, loading, error: loadError } = useCollection('customer_segments');
  const { items: products } = useCollection('products');
  const [notes, setNotes] = useState(business.customerNotes || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const generate = async () => {
    setBusy(true); setError(null);
    try {
      if (notes !== (business.customerNotes || '')) await saveBusiness({ ...business, customerNotes: notes });
      const r = await callAI('segments', { business: bizPayload(business), products: products.map(prodPayload), customer_notes: notes });
      const fresh = r.segments.map((s) => ({ name: s.name, whyRelevant: s.why_relevant, interestedProducts: s.interested_products, message: s.marketing_message, platform: s.suitable_platform, confidence: s.confidence, kind: 'ai_hypothesis' }));
      await replaceAll('customer_segments', user.uid, business.id, segments, fresh);
      toast('Customer segments updated');
    } catch (e) { setError(e); }
    setBusy(false);
  };

  return (
    <>
      <PageHeader title="Customer Insights" subtitle="Potential customer groups for your business, with messaging and platform ideas."
        actions={<Button icon={Sparkles} loading={busy} onClick={generate}>{segments.length ? 'Regenerate segments' : 'Generate segments'}</Button>} />
      <div className="mb-5"><Notice>Segments below are <strong>AI-generated hypotheses</strong> based on your business profile and products. They are not verified customer demographics. Test them with small campaigns before investing.</Notice></div>
      <Card className="mb-6">
        <CardHeader title="Verified customer information" subtitle="Optional. Facts you know to be true (e.g. from billing or WhatsApp orders). Used to make hypotheses more grounded." />
        <div className="space-y-3 p-5">
          <Textarea aria-label="Verified customer information" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="e.g. Most weekday orders come from nearby offices; weekend buyers are mostly families." />
          <Button variant="secondary" size="sm" icon={Save} onClick={async () => { await saveBusiness({ ...business, customerNotes: notes }); toast('Saved'); }}>Save notes</Button>
        </div>
      </Card>
      <ErrorBanner message={error?.message || loadError} onRetry={error?.retryable ? generate : undefined} />
      {busy ? <Card><Spinner label="Analysing potential customer groups" /></Card> : loading ? <Spinner /> : segments.length === 0 ? (
        <Card><EmptyState icon={Users} title="No segments yet" text="Generate segments to see which customer groups may fit your business and how to reach them." action={<Button icon={Sparkles} onClick={generate}>Generate segments</Button>} /></Card>
      ) : (
        <>
          <p className="mb-3 text-xs text-ink-muted">Generated {fmtDate(segments[0].createdAt)}</p>
          <div className="grid gap-4 md:grid-cols-2">
            {segments.map((s) => (
              <Card key={s.id} className="p-5">
                <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{s.name}</h3><Badge tone={confTone[s.confidence]}>{s.confidence} fit</Badge></div>
                <p className="mt-2 text-sm text-ink-muted">{s.whyRelevant}</p>
                {s.interestedProducts?.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{s.interestedProducts.map((p) => <Badge key={p} tone="green">{p}</Badge>)}</div>}
                <div className="mt-3 rounded-lg bg-surface p-3 text-sm"><p className="text-xs font-medium text-ink-muted">Message that could work</p><p className="mt-1">{s.message}</p></div>
                <p className="mt-3 text-xs text-ink-muted">Suggested platform: <span className="font-medium text-ink">{s.platform}</span> · <Badge>AI hypothesis</Badge></p>
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  );
}
