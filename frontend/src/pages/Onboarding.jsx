import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import BusinessForm from '../components/BusinessForm.jsx';
import { Card } from '../components/ui.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Onboarding() {
  const { saveBusiness, business } = useBusiness();
  const { user } = useAuth();
  const nav = useNavigate();
  return (
    <div className="min-h-screen bg-surface px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <Logo />
        <h1 className="mt-6 text-2xl font-semibold">Hi {user.displayName?.split(' ')[0] || 'there'}, tell us about your business</h1>
        <p className="mb-6 mt-1.5 text-sm text-ink-muted">Three quick steps. The more specific you are, the more relevant your AI content will be. You can edit this later.</p>
        <Card className="p-5 sm:p-6">
          <BusinessForm stepped initial={business || {}} onSubmit={async (d) => { await saveBusiness(d); nav('/app'); }} />
        </Card>
      </div>
    </div>
  );
}
