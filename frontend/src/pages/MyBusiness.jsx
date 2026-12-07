import { PageHeader, Card, useToast } from '../components/ui.jsx';
import BusinessForm from '../components/BusinessForm.jsx';
import { useBusiness } from '../context/BusinessContext.jsx';

export default function MyBusiness() {
  const { business, saveBusiness } = useBusiness();
  const toast = useToast();
  return (
    <>
      <PageHeader title="My Business" subtitle="This profile is the context behind every AI generation." />
      <Card className="max-w-3xl p-5 sm:p-6">
        <BusinessForm initial={business} onSubmit={async (d) => { await saveBusiness(d); toast('Business profile saved'); }} />
      </Card>
    </>
  );
}
