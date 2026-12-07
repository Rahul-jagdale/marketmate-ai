import { Link } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, BarChart3, Lightbulb, Megaphone, MapPin, Package, Sparkles, Users } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Notice, PageHeader, Spinner, StatCard, priorityTone } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';
import { useCollection } from '../lib/hooks.js';
import { timeAgo } from '../lib/constants.js';

export default function Overview() {
  const { user } = useAuth();
  const { business } = useBusiness();
  const products = useCollection('products');
  const campaigns = useCollection('campaigns');
  const content = useCollection('content');
  const segments = useCollection('customer_segments');
  const analytics = useCollection('analytics');
  const recs = useCollection('recommendations');
  const loading = [products, campaigns, content, segments, analytics, recs].some((c) => c.loading);
  if (loading) return <Spinner />;

  const active = campaigns.items.filter((c) => c.status === 'Active').length;
  const daily = Object.values(analytics.items.reduce((m, r) => { const d = (m[r.date] ||= { date: r.date, clicks: 0, conversions: 0 }); d.clicks += r.clicks; d.conversions += r.conversions; return m; }, {}))
    .sort((a, b) => a.date.localeCompare(b.date)).slice(-14).map((d) => ({ ...d, label: new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) }));
  const hasSim = analytics.items.some((r) => r.source === 'simulated');
  const open = recs.items.filter((r) => !r.done).sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority])).slice(0, 3);

  const activity = [
    ...products.items.map((x) => ({ t: x.createdAt, text: `Added product “${x.name}”` })),
    ...campaigns.items.map((x) => ({ t: x.createdAt, text: `Planned campaign “${x.name}”` })),
    ...content.items.map((x) => ({ t: x.createdAt, text: `Saved ${x.platform} content for ${x.productName}` })),
    ...analytics.items.map((x) => ({ t: x.createdAt, text: `Added ${x.source === 'simulated' ? 'simulated' : ''} metrics for ${x.campaignName}` })),
  ].sort((a, b) => b.t - a.t).slice(0, 6);

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      <PageHeader title={`${greet}, ${user.displayName?.split(' ')[0] || 'there'}`} subtitle={`Here’s where ${business.name} stands today.`}
        actions={<Link to="/app/content"><Button icon={Sparkles}>Create content</Button></Link>} />

      <Card className="mb-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        {business.logoUrl ? <img src={business.logoUrl} alt="" className="h-14 w-14 rounded-lg object-cover" /> : <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-accent-soft text-xl font-semibold text-accent">{business.name[0]}</div>}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-base font-semibold">{business.name}</h2><Badge tone="green">{business.category}</Badge></div>
          <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{business.description}</p>
          <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-muted"><MapPin className="h-3.5 w-3.5" />{business.location} · {business.platforms?.join(', ')}</p>
        </div>
        <Link to="/app/business"><Button variant="secondary" size="sm">Edit profile</Button></Link>
      </Card>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Products" value={products.items.length} icon={Package} />
        <StatCard label="Active campaigns" value={active} hint={`${campaigns.items.length} total`} icon={Megaphone} />
        <StatCard label="Content generated" value={content.items.length} hint="Saved to history" icon={Sparkles} />
        <StatCard label="Customer segments" value={segments.items.length} hint="AI hypotheses" icon={Users} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Campaign performance" subtitle="Clicks and conversions, last 14 days with data" action={hasSim ? <Badge tone="amber">Includes simulated data</Badge> : null} />
          {daily.length === 0 ? <EmptyState icon={BarChart3} title="No campaign metrics yet" text="Add results from a campaign in Analytics to see performance here." action={<Link to="/app/analytics"><Button variant="secondary">Open Analytics</Button></Link>} /> : (
            <div className="h-64 p-4"><ResponsiveContainer><LineChart data={daily}><CartesianGrid stroke="#EEE5DB" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11, fill: '#81756D' }} tickLine={false} axisLine={false} /><YAxis tick={{ fontSize: 11, fill: '#81756D' }} tickLine={false} axisLine={false} width={36} /><Tooltip /><Line type="monotone" dataKey="clicks" stroke="#E76F51" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="conversions" stroke="#302923" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div>
          )}
        </Card>
        <Card>
          <CardHeader title="Customer insights" action={<Link to="/app/customers" className="text-xs font-medium text-accent">View</Link>} />
          {segments.items.length === 0 ? <EmptyState icon={Users} title="No segments yet" text="Generate AI customer segment hypotheses." /> : (
            <ul className="divide-y divide-line">{segments.items.slice(0, 4).map((s) => <li key={s.id} className="px-5 py-3 text-sm"><p className="font-medium">{s.name}</p><p className="text-xs text-ink-muted">{s.platform}</p></li>)}</ul>
          )}
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="AI recommendations" action={<Link to="/app/recommendations" className="inline-flex items-center gap-1 text-xs font-medium text-accent">All <ArrowRight className="h-3 w-3" /></Link>} />
          {open.length === 0 ? <EmptyState icon={Lightbulb} title="No open recommendations" text="Generate recommendations from your profile and campaign data." action={<Link to="/app/recommendations"><Button variant="secondary">Get recommendations</Button></Link>} /> : (
            <ul className="divide-y divide-line">{open.map((r) => <li key={r.id} className="px-5 py-3"><div className="flex items-center gap-2"><Badge tone={priorityTone[r.priority]}>{r.priority}</Badge><p className="text-sm font-medium">{r.title}</p></div><p className="mt-1 text-sm text-ink-muted line-clamp-2">{r.action}</p></li>)}</ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Recent activity" />
          {activity.length === 0 ? <EmptyState title="Nothing yet" text="Your latest actions will show up here." /> : (
            <ul className="divide-y divide-line">{activity.map((a, i) => <li key={i} className="px-5 py-2.5 text-sm"><p>{a.text}</p><p className="text-xs text-ink-muted">{timeAgo(a.t)}</p></li>)}</ul>
          )}
        </Card>
      </div>
      {products.items.length === 0 && <div className="mt-6"><Notice tone="green">Start by <Link className="font-medium underline" to="/app/products">adding your first product</Link>. Content, offers and campaigns are all built from it.</Notice></div>}
    </>
  );
}
