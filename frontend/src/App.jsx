import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { BusinessProvider, useBusiness } from './context/BusinessContext.jsx';
import { supabaseConfigured, demoMode } from './lib/supabase.js';
import { Spinner } from './components/ui.jsx';
import Layout from './components/Layout.jsx';
import Logo from './components/Logo.jsx';

const Landing = lazy(() => import('./pages/Landing.jsx'));
const Login = lazy(() => import('./pages/Auth.jsx').then((module) => ({ default: module.Login })));
const Signup = lazy(() => import('./pages/Auth.jsx').then((module) => ({ default: module.Signup })));
const ForgotPassword = lazy(() => import('./pages/Auth.jsx').then((module) => ({ default: module.ForgotPassword })));
const Onboarding = lazy(() => import('./pages/Onboarding.jsx'));
const Overview = lazy(() => import('./pages/Overview.jsx'));
const MyBusiness = lazy(() => import('./pages/MyBusiness.jsx'));
const Products = lazy(() => import('./pages/Products.jsx'));
const ContentStudio = lazy(() => import('./pages/ContentStudio.jsx'));
const CampaignPlanner = lazy(() => import('./pages/CampaignPlanner.jsx'));
const CustomerInsights = lazy(() => import('./pages/CustomerInsights.jsx'));
const SmartOffers = lazy(() => import('./pages/SmartOffers.jsx'));
const Analytics = lazy(() => import('./pages/Analytics.jsx'));
const Recommendations = lazy(() => import('./pages/Recommendations.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));

function SetupNeeded() {
  return (
    <div className="mx-auto max-w-lg px-6 py-20">
      <Logo />
      <h1 className="mt-6 text-xl font-semibold">Supabase is not configured yet</h1>
      <p className="mt-2 text-sm text-ink-muted">Copy <code className="rounded bg-surface px-1">frontend/.env.example</code> to <code className="rounded bg-surface px-1">frontend/.env</code>, fill in your Supabase project URL and anon key, then restart <code className="rounded bg-surface px-1">npm run dev</code>. See the README for step-by-step setup.</p>
    </div>
  );
}

function Protected({ children, needBusiness = true }) {
  const { user, loading } = useAuth();
  const { business, loading: bl } = useBusiness();
  if (loading || (user && bl)) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (needBusiness && !business) return <Navigate to="/onboarding" replace />;
  return children;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? <Navigate to="/app" replace /> : children;
}

export default function App() {
  if (!supabaseConfigured && !demoMode) return <SetupNeeded />;
  return (
    <AuthProvider>
      <BusinessProvider>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-ink focus:shadow-pop">Skip to main content</a>
        <div id="main-content" tabIndex={-1}>
        <Suspense fallback={<Spinner label="Loading page" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />
          <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />
          <Route path="/onboarding" element={<Protected needBusiness={false}><Onboarding /></Protected>} />
          <Route path="/app" element={<Protected><Layout /></Protected>}>
            <Route index element={<Overview />} />
            <Route path="business" element={<MyBusiness />} />
            <Route path="products" element={<Products />} />
            <Route path="content" element={<ContentStudio />} />
            <Route path="campaigns" element={<CampaignPlanner />} />
            <Route path="customers" element={<CustomerInsights />} />
            <Route path="offers" element={<SmartOffers />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="recommendations" element={<Recommendations />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
        </div>
      </BusinessProvider>
    </AuthProvider>
  );
}
