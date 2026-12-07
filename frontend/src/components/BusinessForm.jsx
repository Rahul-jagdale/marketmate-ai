import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Button, ErrorBanner, ImageUpload, Input, Select, Textarea, Field, cx } from './ui.jsx';
import { CATEGORIES, LANGUAGES, PLATFORMS } from '../lib/constants.js';
import { uploadImage } from '../lib/db.js';
import { useAuth } from '../context/AuthContext.jsx';

const SECTIONS = ['Business basics', 'Audience & channels', 'Contact & logo'];
const SOCIAL = [...PLATFORMS, 'YouTube', 'Telegram', 'Google Business'];

export default function BusinessForm({ initial = {}, onSubmit, stepped, submitLabel = 'Save changes' }) {
  const { user } = useAuth();
  const [f, setF] = useState({
    name: '', category: '', description: '', location: '', phone: '', email: user?.email || '',
    targetAudience: '', language: 'English', platforms: [], logoUrl: '', customerNotes: '', ...initial,
  });
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');
  const [imgError, setImgError] = useState('');
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const validate = (which) => {
    const e = {};
    if (which.includes(0)) {
      if (!f.name.trim()) e.name = 'Business name is required.';
      if (!f.category) e.category = 'Choose a category.';
      if (f.description.trim().length < 20) e.description = 'Describe your business in at least 20 characters so the AI can be specific.';
      if (!f.location.trim()) e.location = 'Location is required.';
    }
    if (which.includes(1)) {
      if (!f.targetAudience.trim()) e.targetAudience = 'Tell us who you sell to.';
      if (!f.platforms.length) e.platforms = 'Select at least one platform.';
    }
    if (which.includes(2)) {
      if (!f.phone.trim() && !f.email.trim()) e.phone = 'Add a phone number or email.';
      if (f.phone && !/^[+\d][\d\s-]{6,}$/.test(f.phone.trim())) e.phone = 'Enter a valid phone number.';
      if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const togglePlatform = (p) => setF((s) => ({ ...s, platforms: s.platforms.includes(p) ? s.platforms.filter((x) => x !== p) : [...s.platforms, p] }));

  const onLogo = async (file) => {
    setUploading(true); setImgError('');
    try { const url = await uploadImage(file, user.uid, 'logos'); setF((p) => ({ ...p, logoUrl: url })); }
    catch (err) { setImgError(err.message); }
    setUploading(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (stepped && step < 2) { if (validate([step])) setStep(step + 1); return; }
    if (!validate([0, 1, 2])) { setFormError('Please fix the highlighted fields.'); return; }
    setSaving(true); setFormError('');
    try { await onSubmit({ ...f, name: f.name.trim() }); }
    catch (err) { setFormError('Could not save: ' + err.message); }
    setSaving(false);
  };

  const show = (i) => !stepped || step === i;

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {stepped && (
        <ol className="flex items-center gap-2 text-xs font-medium">
          {SECTIONS.map((s, i) => (
            <li key={s} className={cx('flex flex-1 items-center gap-2 rounded-lg border px-2.5 py-2', i === step ? 'border-accent bg-accent-soft text-accent-dark' : 'border-line text-ink-muted')}>
              <span className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px]', i < step ? 'bg-accent text-white' : 'bg-surface')}>{i < step ? <Check className="h-3 w-3" /> : i + 1}</span>
              <span className="hidden sm:inline">{s}</span>
            </li>
          ))}
        </ol>
      )}
      {show(0) && (
        <section className="space-y-4">
          {!stepped && <h3 className="text-sm font-semibold">Business basics</h3>}
          <Input label="Business name" required value={f.name} onChange={set('name')} error={errors.name} placeholder="e.g. Sri Lakshmi Textiles" />
          <Select label="Category" required value={f.category} onChange={set('category')} error={errors.category} options={CATEGORIES} placeholder="Select a category" />
          <Textarea label="Business description" required rows={4} value={f.description} onChange={set('description')} error={errors.description}
            hint="What you sell, what makes you different, your price range. The AI uses this in every generation." />
          <Input label="Location" required value={f.location} onChange={set('location')} error={errors.location} placeholder="Area, City" />
        </section>
      )}
      {show(1) && (
        <section className="space-y-4">
          {!stepped && <h3 className="border-t border-line pt-6 text-sm font-semibold">Audience & channels</h3>}
          <Textarea label="Target audience" required value={f.targetAudience} onChange={set('targetAudience')} error={errors.targetAudience} placeholder="e.g. College students and young families within 5 km" />
          <Select label="Preferred language" value={f.language} onChange={set('language')} options={LANGUAGES} />
          <Field label="Social media platforms" required error={errors.platforms}>
            <div className="flex flex-wrap gap-2">
              {SOCIAL.map((p) => (
                <button type="button" key={p} onClick={() => togglePlatform(p)} aria-pressed={f.platforms.includes(p)}
                  className={cx('rounded-lg border px-3 py-1.5 text-sm font-medium', f.platforms.includes(p) ? 'border-accent bg-accent-soft text-accent-dark' : 'border-line text-ink-muted hover:bg-surface')}>{p}</button>
              ))}
            </div>
          </Field>
          {!stepped && (
            <Textarea label="Known customer information (optional)" value={f.customerNotes} onChange={set('customerNotes')}
              hint="Only facts you have verified, e.g. 'Most weekend buyers are families'. Used by Customer Insights." />
          )}
        </section>
      )}
      {show(2) && (
        <section className="space-y-4">
          {!stepped && <h3 className="border-t border-line pt-6 text-sm font-semibold">Contact & logo</h3>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Phone / WhatsApp" value={f.phone} onChange={set('phone')} error={errors.phone} placeholder="+91 98xxxxxxxx" />
            <Input label="Contact email" type="email" value={f.email} onChange={set('email')} error={errors.email} />
          </div>
          <ImageUpload label="Business logo or image" value={f.logoUrl} onChange={onLogo} uploading={uploading} error={imgError} />
        </section>
      )}
      <ErrorBanner message={formError} />
      <div className="flex justify-between gap-2 border-t border-line pt-4">
        {stepped && step > 0 ? <Button type="button" variant="secondary" icon={ArrowLeft} onClick={() => setStep(step - 1)}>Back</Button> : <span />}
        <Button type="submit" loading={saving} disabled={uploading}>
          {stepped && step < 2 ? <>Next <ArrowRight className="h-4 w-4" /></> : stepped ? 'Finish setup' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
