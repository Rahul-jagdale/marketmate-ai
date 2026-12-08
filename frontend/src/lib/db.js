import { demoMode, supabase } from './supabase';

const TABLES = new Set([
  'businesses', 'products', 'content', 'campaigns', 'customer_segments',
  'offers', 'analytics', 'recommendations',
]);

function table(name) {
  if (!TABLES.has(name)) throw new Error(`Unsupported data collection: ${name}`);
  return supabase.from(name);
}

function demoKey(col) { return `marketmate_demo_${col}`; }
function demoRead(col) {
  try { return JSON.parse(localStorage.getItem(demoKey(col)) || '[]'); }
  catch { return []; }
}
function demoWrite(col, items) {
  localStorage.setItem(demoKey(col), JSON.stringify(items));
  notifyDataChange(col);
}
function notifyDataChange(col) {
  window.dispatchEvent(new CustomEvent('marketmate-data-change', { detail: { col } }));
}

const MEDIA_FIELDS = [['logoUrl', 'logoPath'], ['imageUrl', 'imagePath']];

function mediaPathFromUrl(value) {
  if (typeof value !== 'string' || !value) return null;
  try {
    const pathname = new URL(value, import.meta.env.VITE_SUPABASE_URL).pathname;
    const match = pathname.match(/\/storage\/v1\/object\/(?:public|sign)\/marketmate-media\/(.+)$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

function storedMediaData(data) {
  const stored = { ...data };
  for (const [urlKey, pathKey] of MEDIA_FIELDS) {
    const path = stored[pathKey] || mediaPathFromUrl(stored[urlKey]);
    if (path) {
      stored[pathKey] = path;
      delete stored[urlKey];
    }
  }
  return stored;
}

async function withSignedMedia(data) {
  const result = { ...data };
  for (const [urlKey, pathKey] of MEDIA_FIELDS) {
    const path = result[pathKey] || mediaPathFromUrl(result[urlKey]);
    if (!path) continue;
    result[pathKey] = path;
    const { data: signed, error } = await supabase.storage.from('marketmate-media').createSignedUrl(path, 3600);
    result[urlKey] = error ? '' : signed.signedUrl;
  }
  return result;
}

async function fromRow(row) {
  return {
    ...await withSignedMedia(row.data || {}),
    id: row.id,
    ownerId: row.owner_id,
    businessId: row.business_id,
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

function toRow(col, data, ownerId, businessId) {
  const row = { data: storedMediaData(data), owner_id: ownerId };
  if (col !== 'businesses') row.business_id = businessId;
  return row;
}

export async function listItems(col, ownerId) {
  if (demoMode) return demoRead(col).filter((item) => item.ownerId === ownerId);
  const { data, error } = await table(col).select('*').eq('owner_id', ownerId).order('created_at', { ascending: true });
  if (error) throw error;
  return Promise.all(data.map(fromRow));
}

export async function getProfile(uid) {
  if (demoMode) return { plan: 'free' };
  const { data, error } = await supabase.from('profiles').select('plan').eq('id', uid).single();
  if (error) throw error;
  return data;
}

export const addItem = async (col, ownerId, businessId, data) => {
  if (demoMode) {
    const item = { id: `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`, ...data, ownerId, businessId, createdAt: Date.now(), updatedAt: Date.now() };
    demoWrite(col, [...demoRead(col), item]);
    return { id: item.id };
  }
  const { data: row, error } = await table(col).insert(toRow(col, data, ownerId, businessId)).select('id').single();
  if (error) throw error;
  notifyDataChange(col);
  return { id: row.id };
};

export const updateItem = async (col, id, data) => {
  if (demoMode) {
    demoWrite(col, demoRead(col).map((item) => item.id === id ? { ...item, ...data, updatedAt: Date.now() } : item));
    return;
  }
  const { data: current, error: readError } = await table(col).select('data').eq('id', id).single();
  if (readError) throw readError;
  const { error } = await table(col).update({ data: storedMediaData({ ...current.data, ...data }), updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
  notifyDataChange(col);
};

export const removeItem = async (col, id) => {
  if (demoMode) { demoWrite(col, demoRead(col).filter((item) => item.id !== id)); return; }
  const { error } = await table(col).delete().eq('id', id);
  if (error) throw error;
  notifyDataChange(col);
};

export const setUser = async (uid, data) => {
  if (demoMode) {
    localStorage.setItem('marketmate_demo_user', JSON.stringify({ uid, ...data }));
    return;
  }
  const { error } = await supabase.from('profiles').update({ name: data.name }).eq('id', uid);
  if (error) throw error;
};

export async function replaceAll(col, ownerId, businessId, oldItems, newItems) {
  if (demoMode) {
    const oldIds = new Set(oldItems.map((item) => item.id));
    const remaining = demoRead(col).filter((item) => !oldIds.has(item.id));
    const items = newItems.map((n) => ({ id: `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`, ...n, ownerId, businessId, createdAt: Date.now(), updatedAt: Date.now() }));
    demoWrite(col, [...remaining, ...items]);
    return;
  }
  if (oldItems.length) {
    const { error } = await table(col).delete().in('id', oldItems.map((item) => item.id));
    if (error) throw error;
  }
  if (newItems.length) {
    const { error } = await table(col).insert(newItems.map((item) => toRow(col, item, ownerId, businessId)));
    if (error) throw error;
  }
  notifyDataChange(col);
}

export async function addMany(col, ownerId, businessId, items) {
  if (demoMode) {
    const records = items.map((n) => ({ id: `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`, ...n, ownerId, businessId, createdAt: Date.now(), updatedAt: Date.now() }));
    demoWrite(col, [...demoRead(col), ...records]);
    return;
  }
  if (!items.length) return;
  const { error } = await table(col).insert(items.map((item) => toRow(col, item, ownerId, businessId)));
  if (error) throw error;
  notifyDataChange(col);
}

export async function uploadImage(file, uid, folder) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size > 2 * 1024 * 1024) throw new Error('Image must be smaller than 2 MB.');
  if (demoMode) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read the image.'));
      reader.readAsDataURL(file);
    });
  }
  const safeName = file.name.replace(/[^\w.-]/g, '_');
  const path = `users/${uid}/${folder}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from('marketmate-media').upload(path, file, { contentType: file.type });
  if (error) throw error;
  const { data, error: signingError } = await supabase.storage.from('marketmate-media').createSignedUrl(path, 3600);
  if (signingError) throw signingError;
  return data.signedUrl;
}
