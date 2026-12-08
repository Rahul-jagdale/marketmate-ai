import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { BarChart3, ChevronRight, Lightbulb, LayoutDashboard, LogOut, Megaphone, Menu, Package, Settings, Sparkles, Store, Tag, Users, X } from 'lucide-react';
import Logo from './Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';

const NAV = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/business', label: 'My Business', icon: Store },
  { to: '/app/products', label: 'Products', icon: Package },
  { to: '/app/content', label: 'AI Content Studio', icon: Sparkles },
  { to: '/app/campaigns', label: 'Campaign Planner', icon: Megaphone },
  { to: '/app/customers', label: 'Customer Insights', icon: Users },
  { to: '/app/offers', label: 'Smart Offers', icon: Tag },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/app/recommendations', label: 'AI Recommendations', icon: Lightbulb },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];
const PAGE_NAMES = Object.fromEntries(NAV.map(({ to, label }) => [to, label]));

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const { business } = useBusiness();
  return (
    <div className="flex h-full flex-col bg-[#2D2825] text-white">
      <div className="px-5 py-6"><Logo inverse /></div>
      <div className="mx-4 mb-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-3">
        {business?.logoUrl ? <img src={business.logoUrl} alt="" className="h-8 w-8 rounded-md object-cover" /> :
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E76F51]/15 text-sm font-bold text-[#FFD3C0]">{business?.name?.[0]?.toUpperCase() || 'B'}</div>}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{business?.name || 'Your workspace'}</p>
          <p className="truncate text-xs text-[#FFD3C0]/55">{business?.category || 'Business profile'}</p>
        </div>
      </div>
      <p className="px-6 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">Workspace</p>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Main">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate}
            className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${isActive ? 'bg-[#E76F51]/15 text-[#FFD3C0] shadow-inner' : 'text-white/60 hover:bg-white/[0.07] hover:text-white'}`}>
            <Icon className="h-[17px] w-[17px] shrink-0 opacity-80 group-hover:opacity-100" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="mx-4 mb-4 rounded-2xl border border-[#FFD3C0]/10 bg-gradient-to-br from-[#E76F51]/10 to-transparent p-3.5">
        <div className="mb-1.5 flex items-center gap-2 text-[#FFD3C0]"><Sparkles className="h-4 w-4" /><span className="text-xs font-semibold">Your next big idea</span></div>
        <p className="text-xs leading-relaxed text-white/55">Turn your business details into content and practical campaign plans.</p>
      </div>
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-2.5 px-1.5 py-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFC2A6] text-xs font-bold text-[#2D2825]">{(user.displayName || user.email)[0].toUpperCase()}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.displayName || 'Account'}</p>
            <p className="truncate text-xs text-white/45">{user.email}</p>
          </div>
          <button onClick={logout} aria-label="Log out" title="Log out" className="rounded-lg p-2 text-white/45 transition hover:bg-white/10 hover:text-white"><LogOut className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const { pathname } = useLocation();
  const currentPage = PAGE_NAMES[pathname] || 'Overview';
  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const getFocusable = () => mobileMenuRef.current?.querySelectorAll('a[href], button:not([disabled])') || [];
    getFocusable()[0]?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
      if (event.key !== 'Tab') return;
      const items = getFocusable();
      if (!items.length) return;
      if (event.shiftKey && document.activeElement === items[0]) {
        event.preventDefault();
        items[items.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === items[items.length - 1]) {
        event.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      (menuButtonRef.current || previousFocus)?.focus?.();
    };
  }, [open]);
  return (
    <div className="min-h-screen bg-surface">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] shadow-[8px_0_30px_rgba(16,40,32,0.06)] lg:block"><SidebarContent /></aside>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line/80 bg-white/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Logo size={24} />
        <button ref={menuButtonRef} onClick={() => setOpen(true)} aria-label="Open menu" aria-haspopup="dialog" aria-expanded={open} aria-controls="mobile-navigation" className="rounded-xl border border-line p-2 text-ink-muted transition hover:bg-surface"><Menu aria-hidden="true" className="h-5 w-5" /></button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-[#2D2825]/55 backdrop-blur-sm" aria-hidden="true" onClick={() => setOpen(false)} />
          <aside ref={mobileMenuRef} id="mobile-navigation" role="dialog" aria-modal="true" aria-label="Mobile navigation" className="absolute inset-y-0 left-0 w-72 shadow-pop">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-5 z-10 rounded-lg p-1.5 text-white/70 hover:bg-white/10"><X className="h-4 w-4" /></button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <main className="lg:pl-[264px]">
        <div className="hidden h-[68px] items-center justify-between border-b border-line/70 bg-white/80 px-8 backdrop-blur-xl lg:flex">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium text-ink-muted">Workspace</span><ChevronRight className="h-3.5 w-3.5 text-ink-muted/50" />
            <span className="font-semibold text-ink">{currentPage}</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-ink-muted">
            <span className="h-2 w-2 rounded-full bg-accent ring-4 ring-accent-soft" /> Your marketing workspace
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-9"><Outlet /></div>
      </main>
    </div>
  );
}
