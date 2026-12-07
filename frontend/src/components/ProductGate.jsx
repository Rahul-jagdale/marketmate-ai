import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { Button, Card, EmptyState, Spinner } from './ui.jsx';
import { useCollection } from '../lib/hooks.js';

/** Renders children(products) once the user has at least one product. */
export default function ProductGate({ children, what = 'this feature' }) {
  const { items, loading } = useCollection('products');
  if (loading) return <Spinner />;
  if (!items.length) {
    return (
      <Card><EmptyState icon={Package} title="Add a product first" text={`${what} works from your product details, so add at least one product or service.`}
        action={<Link to="/app/products"><Button>Go to Products</Button></Link>} /></Card>
    );
  }
  return children(items);
}
