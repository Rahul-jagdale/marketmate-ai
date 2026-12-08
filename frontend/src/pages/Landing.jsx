import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BarChart3, Check, ChevronDown, Lightbulb, Megaphone, Sparkles, Tag, Users } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { cx } from '../components/ui.jsx';

const FEATURES = [
  { icon: Sparkles, title: 'AI Content Studio', text: 'Captions, hashtags and ads for Instagram, Facebook, WhatsApp and LinkedIn, in English, Hindi or Kannada.', image: 'photo-1495474472287-4d71bcdd2085', alt: 'Coffee being prepared for a social post example', previewLabel: 'POST PREVIEW', previewText: 'Slow mornings. Better coffee.' },
  { icon: Megaphone, title: 'Campaign Planner', text: 'A full plan with strategy, budget split, timeline and success metrics for any objective and budget.', image: 'photo-1556761175-b413da4baf72', alt: 'Small team planning a campaign together', previewLabel: '7-DAY LAUNCH PLAN', previewText: 'Post · Story · Weekend offer' },
  { icon: Users, title: 'Customer Insights', text: 'Likely customer groups for your business, with the message and platform that could reach each.', image: 'photo-1534528741775-53994a69daeb', alt: 'Portrait representing an example audience segment', previewLabel: 'AUDIENCE HYPOTHESIS', previewText: 'Local shoppers · Instagram' },
  { icon: Tag, title: 'Smart Offers', text: 'Discount and bundle ideas checked against your profit margin so promotions don’t cost you money.', image: 'photo-1441986300917-64674bd600d8', alt: 'Independent retail shop for an example promotion', previewLabel: 'OFFER IDEA', previewText: 'Bundle products · protect margin' },
  { icon: BarChart3, title: 'Marketing Analytics', text: 'Track reach, clicks, conversions, sales and spend per campaign, with clear charts.', image: 'photo-1460925895917-afdab827c52f', alt: 'Laptop displaying a marketing analytics dashboard', previewLabel: 'CAMPAIGN SNAPSHOT', previewText: 'Reach · clicks · conversions' },
  { icon: Lightbulb, title: 'AI Recommendations', text: 'Your campaign numbers turned into specific next steps, not generic tips.', image: 'photo-1552664730-d307ca884978', alt: 'Team reviewing ideas and planning next steps', previewLabel: 'NEXT BEST STEP', previewText: 'Repurpose your top post' },
];
const STEPS = [
  ['Describe your business', 'Tell us what you sell, to whom, and where. Takes about two minutes.'],
  ['Add your products', 'Prices, benefits and target customers give the AI real material to work with.'],
  ['Generate and plan', 'Create content, offers and campaign plans in one place.'],
  ['Track and improve', 'Record results and get specific suggestions on what to change.'],
];
const FAQ = [
  ['Does MarketMate post to my social media?', 'No. It writes and plans; you copy the content and post it yourself. We never claim a campaign is live when it isn’t.'],
  ['Is the customer data real?', 'Customer segments are AI-generated hypotheses based on your profile. They are clearly labelled and are not verified demographics.'],
  ['Which languages are supported?', 'Content can be generated in English, Hindi and Kannada.'],
  ['Is my business data private?', 'Yes. Each account can only read and change its own data, enforced by Supabase Row Level Security.'],
  ['What does the Free plan include?', 'A limited number of AI generations every month, basic campaign planning and basic analytics.'],
];

function Faq({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-line">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between py-4 text-left text-sm font-medium">{q}<ChevronDown className={cx('h-4 w-4 text-ink-muted transition-transform', open && 'rotate-180')} /></button>
      {open && <p className="pb-4 text-sm text-ink-muted">{a}</p>}
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const cta = user ? '/app' : '/signup';

  useEffect(() => {
    const elements = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });

    elements.forEach((element) => {
      element.classList.add('will-reveal');
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="overflow-hidden bg-[#FBF7F1]">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-[#FBF7F1]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 text-[13px] font-medium text-ink-muted md:flex" aria-label="Sections">
            {[['features', 'Features'], ['how', 'How it works'], ['pricing', 'Pricing'], ['faq', 'FAQ']].map(([id, l]) => <a key={id} href={`#${id}`} className="transition hover:text-accent">{l}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            {!user && <Link to="/login" className="btn-ghost">Log in</Link>}
            <Link to={cta} className="btn-primary">{user ? 'Open dashboard' : 'Get started'}<ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-24">
        <div className="animate-rise-in">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent/15 bg-white px-3.5 py-2 text-xs font-semibold tracking-wide text-accent shadow-card"><Sparkles className="h-3.5 w-3.5" /> YOUR BUSINESS, IN ITS GROWTH ERA</p>
          <h1 className="max-w-2xl text-[2.75rem] font-semibold leading-[1.07] sm:text-6xl lg:text-[4.25rem]">Marketing that moves your <span className="text-accent">business forward.</span></h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-ink-muted sm:text-lg">Your all-in-one AI marketing partner. Create standout content, plan smarter campaigns, and grow with confidence.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link to={cta} className="btn-primary px-5 py-3">{user ? 'Open your workspace' : 'Start for free'}<ArrowRight className="h-4 w-4" /></Link><a href="#features" className="btn-secondary px-5 py-3">Explore the platform</a></div>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-ink-muted"><span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-accent" /> Free plan available</span><span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-accent" /> No card required</span><span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-accent" /> Built for small business</span></div>
        </div>
        <div className="relative animate-rise-in [animation-delay:120ms]" aria-hidden="true">
          <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#FFC2A6]/30 blur-3xl" />
          <div className="absolute -bottom-12 -left-12 h-52 w-52 rounded-full bg-amber-200/50 blur-3xl" />
          <div className="relative overflow-hidden rounded-[2rem] bg-[#2D2825] p-4 shadow-pop sm:p-6">
            <div className="mb-5 flex items-center justify-between px-1 text-white">
              <div><p className="text-xs font-medium text-[#FFD3C0]/60">YOUR MARKETING OVERVIEW</p><p className="mt-1 text-lg font-semibold">A clearer path to growth</p></div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10"><Sparkles className="h-4 w-4 text-[#FFC2A6]" /></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_0.85fr]">
              <div className="rounded-2xl bg-white p-4 text-ink">
                <div className="flex items-center justify-between"><div><p className="text-xs font-medium text-ink-muted">Campaign performance</p><p className="mt-1 text-2xl font-semibold">Your next win</p></div><span className="rounded-full bg-accent-soft p-2 text-accent"><BarChart3 className="h-4 w-4" /></span></div>
                <div className="mt-6 flex h-28 items-end gap-2 rounded-xl bg-[#FBF7F1] px-3 pt-3">
                  {[34, 52, 43, 68, 51, 82, 64, 95, 73, 100, 79, 91].map((h, i) => <span key={i} className={`flex-1 rounded-t-md ${i === 9 ? 'bg-accent' : 'bg-[#F4C4B2]'}`} style={{ height: `${h}%` }} />)}
                </div>
                <div className="mt-3 flex justify-between text-[10px] text-ink-muted"><span>Plan campaigns</span><span>Track progress</span></div>
              </div>
              <div className="flex flex-col gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 text-white">
                  <div className="flex items-center justify-between"><span className="text-xs text-white/60">AI Content Studio</span><ArrowUpRight className="h-4 w-4 text-[#FFC2A6]" /></div>
                  <p className="mt-4 text-sm font-semibold leading-5">Your next post, ready in minutes.</p>
                  <div className="mt-3 flex gap-1.5"><span className="rounded-full bg-white/10 px-2 py-1 text-[9px] text-[#FFD3C0]">Instagram</span><span className="rounded-full bg-white/10 px-2 py-1 text-[9px] text-white/65">On brand</span></div>
                </div>
                <div className="rounded-2xl bg-[#FCE9E1] p-4 text-[#4C3028]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A95C45]">A smarter next step</p>
                  <p className="mt-2 text-sm font-semibold leading-5">Turn your best-selling product into a week of content.</p>
                  <div className="mt-3 flex items-center gap-1 text-xs font-semibold">Create a plan <ArrowRight className="h-3 w-3" /></div>
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-[10px] text-white/35">Illustrative product preview · Results depend on your business data</p>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-16 sm:px-8 sm:py-20" data-reveal>
        <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">See what you can create</p><h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Your marketing toolkit, with examples</h2>
        <p className="mt-4 leading-7 text-ink-muted">A visual preview of how each tool can help. Examples are illustrative—your results depend on your business details.</p></div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text, image, alt, previewLabel, previewText }, i) => (
            <article key={title} data-reveal style={{ '--reveal-delay': `${(i % 3) * 120}ms` }} className="group overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-300 hover:-translate-y-1.5 hover:border-accent/25 hover:shadow-soft">
              <div className="relative aspect-[16/10] overflow-hidden bg-[#F4E9DE]">
                <img src={`https://images.unsplash.com/${image}?auto=format&fit=crop&w=900&q=80`} alt={alt} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#241b16]/75 via-transparent to-transparent" />
                <span className="absolute left-4 top-4 rounded-full border border-white/30 bg-[#241b16]/45 px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] text-white backdrop-blur">{previewLabel}</span>
                <p className="absolute bottom-4 left-4 right-4 text-sm font-semibold text-white sm:text-base">{previewText}</p>
              </div>
              <div className="p-5">
                <div className="mb-3 inline-flex rounded-xl bg-accent-soft p-2.5 text-accent"><Icon className="h-4 w-4" /></div>
                <h3 className="text-base font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="how" className="scroll-mt-16 border-y border-line/70 bg-white" data-reveal>
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Simple by design</p><h2 className="mt-3 text-3xl font-semibold sm:text-4xl">From first idea to better results</h2></div><p className="max-w-md text-sm leading-6 text-ink-muted">A few simple steps to get your marketing moving—without a complicated setup.</p></div>
          <ol className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(([t, d], i) => (<li key={t} data-reveal style={{ '--reveal-delay': `${i * 80}ms` }} className="relative rounded-2xl border border-line bg-[#FFFCF8] p-6"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2D2825] text-sm font-bold text-[#FFD3C0]">{String(i + 1).padStart(2, '0')}</span><h3 className="mt-5 text-base font-semibold">{t}</h3><p className="mt-2 text-sm leading-6 text-ink-muted">{d}</p>{i < STEPS.length - 1 && <ArrowRight className="absolute right-5 top-8 hidden h-4 w-4 text-accent/50 lg:block" />}</li>))}
          </ol>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-5xl scroll-mt-16 px-5 py-16 sm:px-8 sm:py-20" data-reveal>
        <div className="mx-auto max-w-xl text-center"><p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Pricing that grows with you</p><h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Start small. Grow confidently.</h2><p className="mt-4 leading-7 text-ink-muted">Try the essentials for free and move up when your business is ready.</p></div>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {[{ n: 'Free', p: '₹0', s: 'forever', items: ['Limited AI generations each month', 'Basic campaign planning', 'Basic analytics', 'Content history'], cta: 'Get started free', hi: false },
            { n: 'Pro', p: '₹499', s: 'per month', items: ['Many more AI generations', 'Advanced campaign recommendations', 'Detailed analytics', 'Additional business tools'], cta: 'Start with Free', hi: true }].map((t) => (
            <div key={t.n} className={cx('relative overflow-hidden rounded-3xl border p-7 sm:p-8', t.hi ? 'border-[#2D2825] bg-[#2D2825] text-white shadow-pop' : 'border-line bg-white shadow-card')}>
              {t.hi && <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#E76F51]/20 blur-2xl" />}
              <div className="relative flex items-center justify-between"><h3 className="text-lg font-semibold">{t.n}</h3>{t.hi && <span className="rounded-full bg-[#E76F51]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FFD3C0]">For growing teams</span>}</div>
              <p className="relative mt-3"><span className="text-4xl font-semibold">{t.p}</span> <span className={cx('text-sm', t.hi ? 'text-white/55' : 'text-ink-muted')}>{t.s}</span></p>
              <ul className={cx('relative mt-7 space-y-3 border-t pt-6 text-sm', t.hi ? 'border-white/10 text-white/80' : 'border-line text-ink-muted')}>{t.items.map((i) => <li key={i} className="flex gap-2.5"><Check className={cx('mt-0.5 h-4 w-4 shrink-0', t.hi ? 'text-[#FFC2A6]' : 'text-accent')} />{i}</li>)}</ul>
              <Link to={cta} className={cx('relative mt-8 w-full', t.hi ? 'btn bg-white text-[#2D2825] hover:bg-[#FFF2EC]' : 'btn-secondary')}>{t.cta}<ArrowRight className="h-4 w-4" /></Link>
            </div>))}
        </div>
        <p className="mt-4 text-center text-xs text-ink-muted">Prototype pricing for illustration. Payments are not enabled yet.</p>
      </section>

      <section id="faq" className="mx-auto max-w-3xl scroll-mt-16 px-5 pb-16 sm:px-8 sm:pb-20" data-reveal>
        <div className="mb-7 text-center"><p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Good to know</p><h2 className="mt-3 text-3xl font-semibold">Frequently asked questions</h2></div>
        {FAQ.map(([q, a]) => <Faq key={q} q={q} a={a} />)}
      </section>

      <section className="px-5 pb-8 sm:px-8" data-reveal>
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 overflow-hidden rounded-[2rem] bg-[#2D2825] px-7 py-9 text-white sm:px-10 sm:py-12 md:flex-row md:items-center">
          <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FFC2A6]">Your next chapter starts here</p><h2 className="mt-3 max-w-xl text-2xl font-semibold sm:text-3xl">Ready to make marketing work harder for you?</h2></div>
          <Link to={cta} className="btn bg-white text-[#2D2825] hover:-translate-y-0.5 hover:bg-[#FFF2EC]">{user ? 'Open dashboard' : 'Get started for free'}<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
      <footer className="border-t border-line/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-7 text-sm text-ink-muted sm:flex-row sm:px-8">
          <Logo size={22} /><p>Your Business. Smarter Marketing.</p><p>© {new Date().getFullYear()} MarketMate AI</p>
        </div>
      </footer>
    </div>
  );
}
