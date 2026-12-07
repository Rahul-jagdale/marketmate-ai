import { useState } from 'react';
import { Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Badge, Button, Card, ConfirmModal, EmptyState, ErrorBanner, ImageUpload, Input, Modal, PageHeader, Select, Spinner, Textarea, useToast } from '../components/ui.jsx';
import { useCollection } from '../lib/hooks.js';
import { addItem, removeItem, updateItem, uploadImage } from '../lib/db.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';
import { STOCK, inr } from '../lib/constants.js';

const blank = { name: '', description: '', category: '', price: '', targetCustomer: '', benefits: '', stock: 'In stock', imageUrl: '' };

function ProductForm({ initial, onClose }) {
  const { user } = useAuth();
  const { business } = useBusiness();
  const toast = useToast();
  const [f, setF] = useState({ ...blank, ...initial });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const upload = async (file) => {
    setUploading(true); setErrors((e) => ({ ...e, image: '' }));
    try { setF((p) => ({ ...p, imageUrl: '' })); const url = await uploadImage(file, user.uid, 'products'); setF((p) => ({ ...p, imageUrl: url })); }
    catch (x) { setErrors((e) => ({ ...e, image: x.message })); }
    setUploading(false);
  };

  const save = async () => {
    const e = {};
    if (!f.name.trim()) e.name = 'Product name is required.';
    if (f.description.trim().length < 10) e.description = 'Add a short description (10+ characters).';
    if (f.price === '' || Number(f.price) < 0 || Number.isNaN(Number(f.price))) e.price = 'Enter a valid price.';
    if (!f.category.trim()) e.category = 'Category is required.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true); setErr('');
    const { id, ownerId, businessId, createdAt, ...data } = f;
    data.price = Number(data.price);
    try {
      if (id) await updateItem('products', id, data); else await addItem('products', user.uid, business.id, data);
      toast(id ? 'Product updated' : 'Product added'); onClose();
    } catch (x) { setErr('Could not save product: ' + x.message); setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} wide title={f.id ? 'Edit product' : 'Add product'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={uploading} onClick={save}>{f.id ? 'Save changes' : 'Add product'}</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" required value={f.name} onChange={set('name')} error={errors.name} />
          <Input label="Category" required value={f.category} onChange={set('category')} error={errors.category} placeholder="e.g. Cotton sarees" />
        </div>
        <Textarea label="Description" required value={f.description} onChange={set('description')} error={errors.description} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Price (₹)" required type="number" min="0" value={f.price} onChange={set('price')} error={errors.price} />
          <Select label="Stock status" value={f.stock} onChange={set('stock')} options={STOCK} />
        </div>
        <Input label="Target customer" value={f.targetCustomer} onChange={set('targetCustomer')} placeholder="e.g. Working women aged 25-40" />
        <Textarea label="Benefits" value={f.benefits} onChange={set('benefits')} rows={2} hint="Key benefits customers care about, separated by commas." />
        <ImageUpload label="Product image" value={f.imageUrl} onChange={upload} uploading={uploading} error={errors.image} />
        <ErrorBanner message={err} />
      </div>
    </Modal>
  );
}

export default function Products() {
  const { items, loading, error } = useCollection('products');
  const toast = useToast();
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const list = items.filter((p) => `${p.name} ${p.category}`.toLowerCase().includes(q.toLowerCase()));
  const stockTone = { 'In stock': 'green', 'Low stock': 'amber', 'Out of stock': 'red', 'Not applicable': 'gray' };

  const confirmDelete = async () => {
    setBusy(true);
    try { await removeItem('products', deleting.id); toast('Product deleted'); setDeleting(null); }
    catch (x) { toast('Could not delete: ' + x.message, 'error'); }
    setBusy(false);
  };

  return (
    <>
      <PageHeader title="Products" subtitle="The products and services you promote. The AI uses these details in every generation."
        actions={<Button icon={Plus} onClick={() => setEditing(blank)}>Add product</Button>} />
      <ErrorBanner message={error} />
      {loading ? <Spinner /> : items.length === 0 ? (
        <Card><EmptyState icon={Package} title="No products yet" text="Add your first product or service to start generating content, offers and campaigns." action={<Button icon={Plus} onClick={() => setEditing(blank)}>Add product</Button>} /></Card>
      ) : (
        <>
          <div className="relative mb-4 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
            <input className="input pl-9" placeholder="Search products" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {list.length === 0 ? <p className="py-8 text-center text-sm text-ink-muted">No products match “{q}”.</p> : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((p) => (
                <Card key={p.id} className="flex flex-col overflow-hidden">
                  <div className="flex h-36 items-center justify-center bg-surface">
                    {p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" /> : <Package className="h-8 w-8 text-ink-muted/50" />}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold leading-snug">{p.name}</h3>
                      <span className="font-semibold tabular-nums text-accent-dark">{inr(p.price)}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">{p.category}</p>
                    <p className="mt-2 line-clamp-2 text-sm text-ink-muted">{p.description}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <Badge tone={stockTone[p.stock] || 'gray'}>{p.stock}</Badge>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`} />
                        <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`} />
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
      {editing && <ProductForm initial={editing} onClose={() => setEditing(null)} />}
      <ConfirmModal open={!!deleting} onClose={() => setDeleting(null)} onConfirm={confirmDelete} loading={busy} title="Delete product?"
        text={`“${deleting?.name}” will be permanently removed. Saved content and campaigns that mention it are not deleted.`} />
    </>
  );
}
