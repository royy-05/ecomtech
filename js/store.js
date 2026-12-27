// The prototype's stand-in for a backend. Everything a visitor enters stays in this browser's localStorage.
const KEY = 'ecomtech.demo';
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && Array.isArray(d.users) ? d : { users: [], me: null }; } catch { return { users: [], me: null }; } };
let db = load();
const watchers = [];

export const me = () => db.users.find((u) => u.id === db.me) || null;
export const users = () => db.users;
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage is full or blocked: the page still works until it is closed */ } };
// Another tab, such as the admin dashboard, changed something.
export const watch = (f) => watchers.push(f);
addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { db = load(); watchers.forEach((f) => f()); } });
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

// There is no real login. The password is never passed in here, so it can't be saved.
export function register({ name, email, phone = '' }) {
  const u = { id: Math.random().toString(36).slice(2, 10), name, email, phone, at: new Date().toISOString(), done: {} };
  db.users.unshift(u); db.me = u.id; save();
  return u;
}
export function login(email) {
  const u = db.users.find((x) => x.email.toLowerCase() === email.toLowerCase());
  if (!u) return register({ name: email.split('@')[0] || 'Guest', email });
  db.me = u.id; save();
  return u;
}
export const enter = (id) => { db.me = id; save(); };
export const logout = () => { db.me = null; save(); };
export function restart(u) {
  ['type', 'stage', 'audit', 'prefs', 'pick', 'supply', 'call', 'proposal', 'build', 'growth', 'work', 'plans', 'expenses', 'seen', 'source', 'launch', 'acts', 'chat', 'stopped'].forEach((k) => delete u[k]);
  u.done = {}; save();
}

/* ---- the journey ---- */
export const STEPS = {
  type: 'Customer type', audit: 'Brand and data audit', insight: 'AI brand intelligence', prefs: 'Budget and preferences', research: 'AI market research', pick: 'Category and products', supply: 'Supplier and packaging', profit: 'Profit check', source: 'Supplier', launch: 'Store and test ads',
  report: 'AI business report', call: 'Sales team consultation', proposal: 'Service proposal', build: 'Brand building and marketing',
};
const END = ['report', 'call', 'proposal', 'build'];
export const path = (u) => (u?.type === 'brand' ? ['type', 'audit', 'insight', ...END] : u?.type === 'new' ? ['type', 'prefs', 'research', 'pick', 'supply', ...END] : u?.type === 'drop' ? ['type', 'prefs', 'research', 'pick', 'profit', 'source', 'launch'] : ['type']);
// Dropshippers have their own dashboard page.
export const dashOf = (u) => (u?.type === 'drop' ? 'dropship.html' : 'dashboard.html');
export const nextStep = (u) => path(u).find((s) => !u.done[s]) || null;
export const brandOf = (u) => u.build?.brand || u.audit?.brand || u.prefs?.brand || `${u.name.split(' ')[0]}’s ${u.type === 'drop' ? 'store' : 'brand'}`;
export const categoryOf = (u) => u.pick?.category || u.audit?.category || 'home';

/* ---- money ---- */
export const inr = (n) => `${n < 0 ? '-' : ''}₹${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;
// Reads "2 lakh", "1.5 cr", "50k" or "₹2,00,000". Returns 0 when there is no number.
export function rupees(text) {
  const m = String(text ?? '').replaceAll(',', '').toLowerCase().match(/(\d+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|l|k|thousand)?\b/);
  if (!m) return 0;
  const by = !m[2] ? 1 : m[2].startsWith('c') ? 1e7 : m[2].startsWith('l') ? 1e5 : 1000;
  return Math.min(Number(m[1]) * by, 1e10);
}

/* ---- proposal: sample prices ---- */
export const SERVICES = [
  { id: 'brand', name: 'Brand identity', text: 'Name, logo, colours and packaging design', once: 25000 },
  { id: 'store', name: 'Online store', text: 'Shopify store with payments and delivery', once: 40000 },
  { id: 'supply', name: 'Product supply', text: 'Supplier checks, samples and first order', once: 15000 },
  { id: 'ads', name: 'Meta and Google Ads', text: 'Campaigns, creatives and weekly changes', month: 20000 },
  { id: 'seo', name: 'SEO', text: 'Search keywords, pages and site fixes', month: 12000 },
  { id: 'ship', name: 'Delivery and returns', text: 'Courier setup and fewer failed deliveries', month: 8000 },
  { id: 'creator', name: 'Creator marketing', text: 'Finding, briefing and paying creators', month: 10000 },
];
export function totals(p) {
  const on = SERVICES.filter((s) => p.services.includes(s.id)), cut = 1 - (p.off || 0) / 100;
  return { once: on.reduce((t, s) => t + (s.once || 0), 0) * cut, month: on.reduce((t, s) => t + (s.month || 0), 0) * cut };
}
export const TASKS = [
  ['logo', 'Logo and colours', 'Design team'], ['pack', 'Packaging design', 'Design team'], ['store', 'Store built', 'Web team'], ['items', 'Products and photos added', 'Web team'],
  ['pay', 'Payments and courier tested', 'Web team'], ['pixel', 'Visitor tracking added', 'Marketing team'], ['ads', 'First ads ready', 'Marketing team'],
];
