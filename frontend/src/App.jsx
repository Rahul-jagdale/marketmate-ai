import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { BusinessProvider, useBusiness } from './context/BusinessContext.jsx';
import { supabaseConfigured, demoMode } from './lib/supabase.js';
import { Spinner } from './components/ui.jsx';
import Layout from './components/Layout.jsx';
import Landing from './pages/Landing.jsx';
import { ForgotPassword, Login, Signup } from './pages/Auth.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Overview from './pages/Overview.jsx';
import MyBusiness from './pages/MyBusiness.jsx';
import Products from './pages/Products.jsx';
import ContentStudio from './pages/ContentStudio.jsx';
import CampaignPlanner from './pages/CampaignPlanner.jsx';
import CustomerInsights from './pages/CustomerInsights.jsx';
import SmartOffers from './pages/SmartOffers.jsx';
import Analytics from './pages/Analytics.jsx';
import Recommendations from './pages/Recommendations.jsx';
import Settings from './pages/Settings.jsx';
import Logo from './components/Logo.jsx';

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
      </BusinessProvider>
    </AuthProvider>
  );
}
