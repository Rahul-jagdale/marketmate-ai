import { demoMode, supabase } from './supabase';

const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, code, retryable) {
    super(message);
    this.code = code;
    this.retryable = retryable;
  }
}

async function request(path, options = {}) {
  const { data: { session } } = demoMode ? { data: { session: null } } : await supabase.auth.getSession();
  const token = session?.access_token;
  let res;
  try {
    res = await fetch(BASE + path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
  } catch {
    throw new ApiError('Cannot reach the MarketMate server. Check that the backend is running.', 'network', true);
  }
  let data = {};
  try { data = await res.json(); } catch { /* ignore */ }
  if (!res.ok) throw new ApiError(data.error || 'Something went wrong. Please try again.', data.code, data.retryable !== false);
  return data;
}

export const callAI = (endpoint, body) => request(`/api/ai/${endpoint}`, { method: 'POST', body: JSON.stringify(body) });
export const getUsage = () => request('/api/usage');

// strip fields the AI doesn't need
export const bizPayload = (b) => ({
  name: b.name, category: b.category, description: b.description, location: b.location,
  targetAudience: b.targetAudience, language: b.language, platforms: b.platforms,
});
export const prodPayload = (p) => ({
  name: p.name, category: p.category, description: p.description, price: p.price,
  targetCustomer: p.targetCustomer, benefits: p.benefits,
});
