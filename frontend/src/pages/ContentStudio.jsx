import { useEffect, useState } from 'react';
import { History, RefreshCw, Save, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, ConfirmModal, CopyButton, EmptyState, ErrorBanner, Field, PageHeader, Select, Textarea, useToast, Spinner } from '../components/ui.jsx';
import ProductGate from '../components/ProductGate.jsx';
import { callAI, bizPayload, prodPayload } from '../lib/api.js';
import { addItem, removeItem } from '../lib/db.js';
import { useCollection } from '../lib/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';
import { CONTENT_TYPES, LANGUAGES, PLATFORMS, TONES, fmtDate } from '../lib/constants.js';

function EditableList({ title, items, onChange }) {
  if (!items?.length) return null;
  return (
    <div>
      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</h4>
      <div className="space-y-2">
        {items.map((t, i) => (
          <div key={i} className="rounded-lg border border-line p-2.5">
            <textarea className="input min-h-[60px] border-0 p-1 focus:ring-0" aria-label={`${title} ${i + 1}`} rows={Math.min(8, Math.max(2, Math.ceil(t.length / 60)))}
              value={t} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
            <div className="flex justify-end"><CopyButton text={t} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Studio({ products }) {
  const { user } = useAuth();
  const { business } = useBusiness();
  const toast = useToast();
  const [f, setF] = useState({ productId: products[0].id, platform: 'Instagram', contentType: CONTENT_TYPES[0], tone: 'Friendly', language: business.language && LANGUAGES.includes(business.language) ? business.language : 'English', instructions: '' });
  const [out, setOut] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const generate = async () => {
    const product = products.find((p) => p.id === f.productId);
    setLoading(true); setError(null); setSaved(false);
    try {
      const r = await callAI('content', { business: bizPayload(business), product: prodPayload(product), platform: f.platform, content_type: f.contentType, tone: f.tone, language: f.language, instructions: f.instructions });
      setOut({ captions: r.captions, headlines: r.headlines, ctas: r.ctas, hashtags: r.hashtags.join(' '), promoMessage: r.promo_message });
    } catch (e) { setError(e); }
    setLoading(false);
  };

  const save = async () => {
    const product = products.find((p) => p.id === f.productId);
    setSaving(true);
    try {
      await addItem('content', user.uid, business.id, { productId: product.id, productName: product.name, platform: f.platform, contentType: f.contentType, tone: f.tone, language: f.language, ...out });
      setSaved(true); toast('Saved to content history');
    } catch (e) { toast('Could not save: ' + e.message, 'error'); }
    setSaving(false);
  };

  const allText = out ? [...out.captions, out.promoMessage, out.hashtags].filter(Boolean).join('\n\n') : '';

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <Card className="h-fit">
        <CardHeader title="Create content" subtitle="Generated from your business and product details." />
        <div className="space-y-4 p-5">
          <Select label="Product" value={f.productId} onChange={set('productId')} options={products.map((p) => ({ value: p.id, label: p.name }))} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Platform" value={f.platform} onChange={set('platform')} options={PLATFORMS} />
            <Select label="Language" value={f.language} onChange={set('language')} options={LANGUAGES} />
          </div>
          <Select label="Content type" value={f.contentType} onChange={set('contentType')} options={CONTENT_TYPES} />
          <Select label="Tone" value={f.tone} onChange={set('tone')} options={TONES} />
          <Textarea label="Additional instructions" value={f.instructions} onChange={set('instructions')} placeholder="e.g. Mention free delivery above ₹500, Diwali theme" hint="Optional" />
          <Button icon={Sparkles} loading={loading} onClick={generate} className="w-full">{out ? 'Generate again' : 'Generate content'}</Button>
        </div>
      </Card>

      <div>
        <ErrorBanner message={error?.message} onRetry={error?.retryable ? generate : undefined} />
        {loading ? <Card><Spinner label="Writing content for your product" /></Card> : !out ? (
          !error && <Card><EmptyState icon={Sparkles} title="Your content will appear here" text="Choose a product, platform and tone, then generate. You can edit everything before saving." /></Card>
        ) : (
          <Card>
            <CardHeader title="Generated content" subtitle="Edit any text below before copying or saving."
              action={<div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" size="sm" icon={RefreshCw} onClick={generate}>Regenerate</Button>
                <CopyButton text={allText} label="Copy all" />
                <Button size="sm" icon={Save} loading={saving} disabled={saved} onClick={save}>{saved ? 'Saved' : 'Save'}</Button>
              </div>} />
            <div className="space-y-6 p-5">
              <EditableList title="Captions" items={out.captions} onChange={(v) => setOut({ ...out, captions: v })} />
              <EditableList title="Headlines" items={out.headlines} onChange={(v) => setOut({ ...out, headlines: v })} />
              <EditableList title="Call-to-action suggestions" items={out.ctas} onChange={(v) => setOut({ ...out, ctas: v })} />
              {out.promoMessage && <EditableList title="Promotional message" items={[out.promoMessage]} onChange={(v) => setOut({ ...out, promoMessage: v[0] })} />}
              <Field label="Hashtags">
                <textarea className="input" rows={2} value={out.hashtags} onChange={(e) => setOut({ ...out, hashtags: e.target.value })} />
                <div className="mt-2"><CopyButton text={out.hashtags} /></div>
              </Field>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

function HistoryTab() {
  const { items, loading, error } = useCollection('content');
  const toast = useToast();
  const [filter, setFilter] = useState('All');
  const [del, setDel] = useState(null);
  const list = items.filter((i) => filter === 'All' || i.platform === filter);
  if (loading) return <Spinner />;
  return (
    <div>
      <ErrorBanner message={error} />
      {items.length === 0 ? <Card><EmptyState icon={History} title="No saved content yet" text="Generate content and press Save to keep it here." /></Card> : (
        <>
          <div className="mb-4 max-w-[200px]"><Select aria-label="Filter by platform" value={filter} onChange={(e) => setFilter(e.target.value)} options={['All', ...PLATFORMS]} /></div>
          <div className="grid gap-4 md:grid-cols-2">
            {list.map((c) => (
              <Card key={c.id} className="p-4">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <Badge tone="green">{c.platform}</Badge><Badge>{c.tone}</Badge><Badge>{c.language}</Badge>
                  <span className="ml-auto text-xs text-ink-muted">{fmtDate(c.createdAt)}</span>
                </div>
                <p className="text-sm font-medium">{c.productName} · <span className="font-normal text-ink-muted">{c.contentType}</span></p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-ink-muted line-clamp-5">{c.captions?.[0]}</p>
                {c.hashtags && <p className="mt-2 text-xs text-accent-dark line-clamp-2">{c.hashtags}</p>}
                <div className="mt-3 flex gap-2">
                  <CopyButton text={[c.captions?.[0], c.hashtags].filter(Boolean).join('\n\n')} />
                  <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDel(c)} aria-label="Delete saved content" />
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
      <ConfirmModal open={!!del} onClose={() => setDel(null)} title="Delete saved content?" text="This cannot be undone."
        onConfirm={async () => { try { await removeItem('content', del.id); toast('Deleted'); } catch (e) { toast(e.message, 'error'); } setDel(null); }} />
    </div>
  );
}

export default function ContentStudio() {
  const [tab, setTab] = useState('create');
  useEffect(() => { document.title = 'AI Content Studio · MarketMate AI'; }, []);
  return (
    <>
      <PageHeader title="AI Content Studio" subtitle="Captions, hashtags and promotional copy written for your products."
        actions={<div className="inline-flex rounded-lg border border-line bg-white p-0.5" role="tablist">
          {[['create', 'Create'], ['history', 'History']].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-md px-3 py-1.5 text-sm font-medium ${tab === k ? 'bg-accent-soft text-accent-dark' : 'text-ink-muted'}`}>{l}</button>
          ))}</div>} />
      {tab === 'create' ? <ProductGate what="The Content Studio">{(products) => <Studio products={products} />}</ProductGate> : <HistoryTab />}
    </>
  );
}
