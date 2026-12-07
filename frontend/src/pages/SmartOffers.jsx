import { useState } from 'react';
import { AlertTriangle, Save, Sparkles, Tag, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, ConfirmModal, EmptyState, ErrorBanner, Input, Notice, PageHeader, Select, Spinner, useToast } from '../components/ui.jsx';
import ProductGate from '../components/ProductGate.jsx';
import { callAI, bizPayload, prodPayload } from '../lib/api.js';
import { addItem, removeItem } from '../lib/db.js';
import { useCollection } from '../lib/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';
import { OBJECTIVES, fmtDate } from '../lib/constants.js';

const riskTone = { low: 'green', medium: 'amber', high: 'red' };

function OfferCard({ o, action }) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-center justify-between gap-2"><Badge tone="blue">{o.type}</Badge><Badge tone={riskTone[o.risk]}>{o.risk} risk</Badge></div>
      <h3 className="mt-2 font-semibold">{o.title}</h3>
      <p className="mt-1 text-sm">{o.details}</p>
      <p className="mt-2 text-sm text-ink-muted"><span className="font-medium text-ink">Why it works: </span>{o.whyItWorks}</p>
      <p className="mt-2 text-sm text-ink-muted"><span className="font-medium text-ink">Profitability: </span>{o.profitNote}</p>
      {o.exceedsMargin && <p className="mt-2 flex items-center gap-1.5 rounded-md bg-red-50 px-2.5 py-1.5 text-xs text-red-800"><AlertTriangle className="h-3.5 w-3.5" /> Discount is at or above your stated margin. You would lose money on each sale.</p>}
      <div className="mt-auto flex items-center justify-between pt-4">
        {o.discountPercent != null ? <span className="text-sm font-medium">{o.discountPercent}% off</span> : <span />}
        {action}
      </div>
    </Card>
  );
}

function Generator({ products }) {
  const { user } = useAuth();
  const { business } = useBusiness();
  const toast = useToast();
  const [f, setF] = useState({ productId: products[0].id, objective: OBJECTIVES[0], budget: '', margin: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [savedIdx, setSavedIdx] = useState([]);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const generate = async () => {
    const product = products.find((p) => p.id === f.productId);
    setLoading(true); setError(null); setSavedIdx([]);
    try {
      const r = await callAI('offers', { business: bizPayload(business), product: prodPayload(product), objective: f.objective, budget: f.budget, margin_percent: f.margin });
      setResult(r.offers.map((o) => ({ type: o.type, title: o.title, details: o.details, whyItWorks: o.why_it_works, profitNote: o.profit_note, discountPercent: o.discount_percent, risk: o.risk, exceedsMargin: o.exceeds_margin, productId: product.id, productName: product.name, objective: f.objective })));
    } catch (e) { setError(e); }
    setLoading(false);
  };

  const save = async (o, i) => {
    try { await addItem('offers', user.uid, business.id, o); setSavedIdx((s) => [...s, i]); toast('Offer saved'); }
    catch (e) { toast('Could not save: ' + e.message, 'error'); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <Card className="h-fit"><CardHeader title="Offer inputs" />
        <div className="space-y-4 p-5">
          <Select label="Product" value={f.productId} onChange={set('productId')} options={products.map((p) => ({ value: p.id, label: `${p.name} (₹${p.price})` }))} />
          <Select label="Campaign objective" value={f.objective} onChange={set('objective')} options={OBJECTIVES} />
          <Input label="Offer budget (₹)" type="number" min="0" value={f.budget} onChange={set('budget')} hint="Optional. Max you can spend on discounts or freebies." />
          <Input label="Profit margin on this product (%)" type="number" min="0" max="100" value={f.margin} onChange={set('margin')} hint="Strongly recommended, so offers stay profitable." />
          {!f.margin && <Notice>Without a margin, the AI will be conservative and cannot check profitability.</Notice>}
          <Button icon={Sparkles} loading={loading} onClick={generate} className="w-full">{result ? 'Regenerate offers' : 'Recommend offers'}</Button>
        </div>
      </Card>
      <div>
        <ErrorBanner message={error?.message} onRetry={error?.retryable ? generate : undefined} />
        {loading ? <Card><Spinner label="Designing offers" /></Card> : !result ? (!error && <Card><EmptyState icon={Tag} title="Offer ideas will appear here" text="Pick a product and objective. Add your margin to get profit-aware suggestions." /></Card>) : (
          <div className="grid gap-4 md:grid-cols-2">
            {result.map((o, i) => <OfferCard key={i} o={o} action={<Button size="sm" variant="secondary" icon={Save} disabled={savedIdx.includes(i)} onClick={() => save(o, i)}>{savedIdx.includes(i) ? 'Saved' : 'Save'}</Button>} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function Saved() {
  const { items, loading } = useCollection('offers');
  const toast = useToast();
  const [del, setDel] = useState(null);
  if (loading || !items.length) return null;
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-base font-semibold">Saved offers</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((o) => (
          <div key={o.id}>
            <OfferCard o={o} action={<div className="flex items-center gap-2"><span className="text-xs text-ink-muted">{o.productName} · {fmtDate(o.createdAt)}</span><Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete offer" onClick={() => setDel(o)} /></div>} />
          </div>
        ))}
      </div>
      <ConfirmModal open={!!del} onClose={() => setDel(null)} title="Delete saved offer?" text="This cannot be undone."
        onConfirm={async () => { try { await removeItem('offers', del.id); toast('Offer deleted'); } catch (e) { toast(e.message, 'error'); } setDel(null); }} />
    </section>
  );
}

export default function SmartOffers() {
  return (
    <>
      <PageHeader title="Smart Offers" subtitle="Discount and promotion ideas that consider your price, objective and profit margin." />
      <ProductGate what="Smart Offers">{(p) => <Generator products={p} />}</ProductGate>
      <Saved />
    </>
  );
}
