import { cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Copy, Loader2, X } from 'lucide-react';

export const cx = (...a) => a.filter(Boolean).join(' ');

export function Button({ variant = 'primary', size, loading, icon: Icon, children, className, ...props }) {
  return (
    <button {...props} className={cx(`btn-${variant}`, size === 'sm' && 'btn-sm', className)} disabled={loading || props.disabled} aria-busy={loading || undefined}>
      {loading ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : Icon ? <Icon aria-hidden="true" className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

export function Field({ label, error, hint, required, children, className }) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const nativeControl = isValidElement(children) && ['input', 'textarea', 'select'].includes(children.type);
  const describedBy = [children?.props?.['aria-describedby'], hint && !error && hintId, error && errorId].filter(Boolean).join(' ') || undefined;
  const control = isValidElement(children)
    ? cloneElement(children, nativeControl
      ? { id: children.props.id || id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : children.props['aria-invalid'] }
      : { 'aria-labelledby': children.props['aria-labelledby'] || (label ? labelId : undefined), role: children.props.role || 'group' })
    : children;
  return (
    <div className={className}>
      {label && <label id={labelId} htmlFor={nativeControl ? (children.props.id || id) : undefined} className="label">{label}{required && <span className="text-accent"> *</span>}</label>}
      {control}
      {hint && !error && <p id={hintId} className="mt-1 text-xs text-ink-muted">{hint}</p>}
      {error && <p id={errorId} className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export function Input({ label, error, hint, required, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      <input className={cx('input', error && 'border-red-300')} aria-invalid={!!error} required={required} {...props} />
    </Field>
  );
}

export function Textarea({ label, error, hint, required, className, rows = 3, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      <textarea rows={rows} className={cx('input resize-y', error && 'border-red-300')} aria-invalid={!!error} required={required} {...props} />
    </Field>
  );
}

export function Select({ label, error, hint, required, options, placeholder, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      <select className={cx('input', error && 'border-red-300')} aria-invalid={!!error} required={required} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const v = typeof o === 'string' ? o : o.value;
          const l = typeof o === 'string' ? o : o.label;
          return <option key={v} value={v}>{l}</option>;
        })}
      </select>
    </Field>
  );
}

export const Card = ({ className, children }) => <div className={cx('card', className)}>{children}</div>;

export function CardHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

const tones = {
  green: 'bg-accent-soft text-accent-dark', gray: 'bg-surface text-ink-muted border border-line',
  amber: 'bg-amber-50 text-amber-800', red: 'bg-red-50 text-red-700', blue: 'bg-blue-50 text-blue-700',
};
export const Badge = ({ tone = 'gray', children }) => <span className={cx('badge', tones[tone])}>{children}</span>;

export const statusTone = { Draft: 'gray', Planned: 'blue', Active: 'green', Completed: 'amber' };
export const priorityTone = { high: 'red', medium: 'amber', low: 'gray' };

export const Spinner = ({ label = 'Loading' }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted" role="status">
    <Loader2 className="h-4 w-4 animate-spin" /> {label}…
  </div>
);

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {Icon && <div className="mb-3 rounded-lg bg-accent-soft p-2.5 text-accent"><Icon className="h-5 w-5" /></div>}
      <h4 className="text-sm font-semibold">{title}</h4>
      {text && <p className="mt-1 max-w-sm text-sm text-ink-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800" role="alert">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="flex-1">{message}</p>
      {onRetry && <button type="button" onClick={onRetry} className="font-medium underline">Retry</button>}
    </div>
  );
}

export const Notice = ({ children, tone = 'amber' }) => (
  <div className={cx('rounded-lg border px-3.5 py-2.5 text-sm', tone === 'amber' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-line bg-accent-soft text-accent-dark')}>{children}</div>
);

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-ink-muted">{label}</p>
        {Icon && <Icon className="h-4 w-4 text-accent" />}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </Card>
  );
}

export function Modal({ open, onClose, title, children, wide, footer }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement;
    const focusable = () => dialogRef.current?.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') || [];
    focusable()[0]?.focus();
    const h = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) return;
      if (e.shiftKey && document.activeElement === items[0]) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === items[items.length - 1]) {
        e.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener('keydown', h);
    return () => {
      document.removeEventListener('keydown', h);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={title} className={cx('flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-pop sm:rounded-xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-ink-muted hover:bg-surface"><X className="h-4 w-4" /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, text, confirmLabel = 'Delete', loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button></>}>
      <p className="text-sm text-ink-muted">{text}</p>
    </Modal>
  );
}

export function CopyButton({ text, label = 'Copy', size = 'sm' }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
    }
    setDone(true); setTimeout(() => setDone(false), 1500);
  };
  return <Button variant="secondary" size={size} icon={done ? Check : Copy} onClick={copy}>{done ? 'Copied' : label}</Button>;
}

export function DataTag({ source }) {
  if (source === 'simulated') return <Badge tone="amber">Simulated</Badge>;
  return <Badge tone="gray">Manual entry</Badge>;
}

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role={t.type === 'error' ? 'alert' : 'status'} aria-atomic="true" className="flex items-center gap-2 rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm shadow-pop">
            {t.type === 'error' ? <AlertCircle className="h-4 w-4 text-red-600" /> : <CheckCircle2 className="h-4 w-4 text-accent" />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function ImageUpload({ value, onChange, uploading, error, label = 'Image' }) {
  return (
    <Field label={label} error={error} hint="PNG or JPG, up to 2 MB.">
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface text-xs text-ink-muted">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : 'None'}
        </div>
        <label className="btn-secondary cursor-pointer">
          {uploading ? 'Uploading…' : value ? 'Replace' : 'Upload'}
          <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => e.target.files[0] && onChange(e.target.files[0])} />
        </label>
      </div>
    </Field>
  );
}
