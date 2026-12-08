import { useEffect, useState } from 'react';
import { Button, Card, CardHeader, Input, Notice, PageHeader, useToast, Badge } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { demoMode } from '../lib/supabase.js';
import { getProfile } from '../lib/db.js';
import { getUsage } from '../lib/api.js';

export default function Settings() {
  const { user, renameUser, resetPassword, logout } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.displayName || '');
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState('free');
  const [used, setUsed] = useState(0);
  const [limit, setLimit] = useState(30);
  const month = new Date().toISOString().slice(0, 7);

  useEffect(() => {
    if (demoMode) return undefined;
    let active = true;
    Promise.all([getProfile(user.uid), getUsage()])
      .then(([profile, usage]) => {
        if (!active) return;
        setPlan(profile.plan || 'free');
        setLimit(usage.limit || ((profile.plan || 'free') === 'pro' ? 500 : 30));
        setUsed(usage.used || 0);
      })
      .catch((error) => toast(error.message, 'error'));
    return () => { active = false; };
  }, [user.uid, month]);

  return (
    <>
      <PageHeader title="Settings" subtitle="Account, plan and security." />
      <div className="grid max-w-3xl gap-6">
        <Card><CardHeader title="Account" />
          <div className="space-y-4 p-5">
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Email" value={user.email} disabled />
            <Button loading={busy} onClick={async () => { if (!name.trim()) return toast('Name cannot be empty', 'error'); setBusy(true); try { await renameUser(name.trim()); toast('Name updated'); } catch (e) { toast(e.message, 'error'); } setBusy(false); }}>Save</Button>
          </div></Card>
        <Card><CardHeader title="Plan and AI usage" action={<Badge tone={plan === 'pro' ? 'green' : 'gray'}>{plan === 'pro' ? 'Pro' : 'Free'}</Badge>} />
          <div className="space-y-3 p-5">
            <div className="flex justify-between text-sm"><span>AI generations this month</span><span className="font-medium tabular-nums">{used} / {limit}</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} /></div>
            <Notice tone="green">Paid plans are not live in this prototype and no payment is processed. The Pro limit is applied by the server when a user’s plan is set to Pro.</Notice>
          </div></Card>
        <Card><CardHeader title="Security" />
          <div className="flex flex-wrap gap-2 p-5">
            <Button variant="secondary" onClick={async () => { try { await resetPassword(user.email); toast('Password reset email sent'); } catch (e) { toast('Could not send email', 'error'); } }}>Email me a password reset link</Button>
            <Button variant="danger" onClick={logout}>Log out</Button>
          </div></Card>
      </div>
    </>
  );
}
