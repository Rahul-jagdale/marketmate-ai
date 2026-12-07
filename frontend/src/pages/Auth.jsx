import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { Button, ErrorBanner, Input, Notice } from '../components/ui.jsx';
import { friendlyAuthError, useAuth } from '../context/AuthContext.jsx';

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Link to="/" className="mb-8 inline-block"><Logo /></Link>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-1.5 text-sm text-ink-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
          <p className="mt-6 text-sm text-ink-muted">{footer}</p>
        </div>
      </div>
      <div className="hidden bg-surface lg:flex lg:flex-col lg:justify-center lg:border-l lg:border-line lg:px-16">
        <p className="text-2xl font-semibold leading-snug">Your Business.<br />Smarter Marketing.</p>
        <ul className="mt-6 space-y-3 text-sm text-ink-muted">
          <li>Captions, offers and campaign plans written for your products.</li>
          <li>In English, Hindi and Kannada.</li>
          <li>Plain-language customer and campaign insights.</li>
        </ul>
      </div>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!f.email || !f.password) return setErr('Enter your email and password.');
    setBusy(true); setErr('');
    try { await login(f.email.trim(), f.password); nav('/app'); } catch (x) { setErr(friendlyAuthError(x)); setBusy(false); }
  };
  return (
    <Shell title="Welcome back" subtitle="Log in to your MarketMate workspace." footer={<>New here? <Link className="font-medium text-accent" to="/signup">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Email" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Input label="Password" type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <div className="text-right"><Link to="/forgot-password" className="text-sm text-accent">Forgot password?</Link></div>
        <ErrorBanner message={err} />
        <Button type="submit" loading={busy} className="w-full">Log in</Button>
      </form>
    </Shell>
  );
}

export function Signup() {
  const { signup } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr('Enter your name.');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter a valid email address.');
    if (f.password.length < 6) return setErr('Password must be at least 6 characters.');
    setBusy(true); setErr('');
    try { await signup(f.name.trim(), f.email.trim(), f.password); nav('/onboarding'); } catch (x) { setErr(friendlyAuthError(x)); setBusy(false); }
  };
  return (
    <Shell title="Create your account" subtitle="Free plan included. No card required." footer={<>Already have an account? <Link className="font-medium text-accent" to="/login">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Your name" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Input label="Email" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Input label="Password" type="password" autoComplete="new-password" hint="At least 6 characters." value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <ErrorBanner message={err} />
        <Button type="submit" loading={busy} className="w-full">Create account</Button>
      </form>
    </Shell>
  );
}

export function ForgotPassword() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address.');
    setBusy(true); setErr('');
    try { await resetPassword(email.trim()); setSent(true); } catch (x) { setErr(friendlyAuthError(x)); }
    setBusy(false);
  };
  return (
    <Shell title="Reset your password" subtitle="We'll email you a reset link." footer={<Link className="font-medium text-accent" to="/login">Back to log in</Link>}>
      {sent ? <Notice tone="green">If an account exists for {email}, a reset link is on its way. Check your inbox and spam folder.</Notice> : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <ErrorBanner message={err} />
          <Button type="submit" loading={busy} className="w-full">Send reset link</Button>
        </form>
      )}
    </Shell>
  );
}
