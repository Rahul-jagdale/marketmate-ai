export const CATEGORIES = ['Clothing', 'Food and Restaurants', 'Cafe', 'Grocery', 'Electronics', 'Beauty and Salon', 'Education', 'Home Business', 'Other'];
export const PLATFORMS = ['Instagram', 'Facebook', 'WhatsApp', 'LinkedIn'];
export const CONTENT_TYPES = ['Promotional captions', 'Product descriptions', 'Advertisement copy', 'Festival promotions', 'Offers', 'Product launch announcements', 'Short promotional messages'];
export const TONES = ['Professional', 'Friendly', 'Creative', 'Persuasive', 'Casual', 'Premium'];
export const LANGUAGES = ['English', 'Hindi', 'Kannada'];
export const OBJECTIVES = ['Increase sales', 'Increase brand awareness', 'Promote new products', 'Attract new customers', 'Retain existing customers'];
export const STATUSES = ['Draft', 'Planned', 'Active', 'Completed'];
export const STOCK = ['In stock', 'Low stock', 'Out of stock', 'Not applicable'];

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
export const num = (n) => Number(n || 0).toLocaleString('en-IN');
export const fmtDate = (ts) => (ts ? new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const timeAgo = (ts) => {
  if (!ts) return '';
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  return d < 30 ? `${d} day${d > 1 ? 's' : ''} ago` : fmtDate(ts);
};
export const todayISO = () => new Date().toISOString().slice(0, 10);
