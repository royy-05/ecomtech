// Sample data for the prototype. Every screen reads from here, so this is the file to replace
// when real accounts are connected.
import { me, brandOf, categoryOf, rupees } from './store.js';
import { category, dropCost, perOrder } from './catalog.js';
let seed = document.body.dataset.kind === 'drop' ? 29 : 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const day = (ago) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ago); return d; };

// The signed-in customer's brand, category and monthly sales shape the sample data. Without one it shows Kesar & Clay, or Trendy Tokri for dropshippers.
// The dropshipper page is a second dashboard with the same tabs. A signed-in customer sees their own data on their own page,
// and the sample business on the other one.
export const drop = document.body.dataset.kind === 'drop';
export const owner = () => { const x = me(); return x && (x.type === 'drop') === drop ? x : null; };
const guest = {}; // used when nobody is signed in, and gone after a refresh
export const mine = () => { const x = owner() || guest; x.growth ||= {}; x.work ||= []; x.plans ||= {}; x.expenses ||= []; x.acts ||= []; x.chat ||= []; return x; };
const u = owner(), kind = category(u ? categoryOf(u) : drop ? 'fashion' : 'home');
export const group = kind.name, groupId = kind.id;
export const brand = u ? brandOf(u) : drop ? 'Trendy Tokri' : 'Kesar & Clay';
const monthly = !u ? 0 : u.type !== 'brand' ? Math.max(100000, rupees(u.prefs?.budget) * 1.2) : rupees(u.audit?.sales);
export const scale = monthly ? Math.min(20, Math.max(0.04, monthly / 1780000)) : drop ? 0.36 : 1;

// stock, sold in 30 days. Products a new customer picked come first.
const COUNTS = [[184, 312], [96, 201], [12, 74], [240, 188], [8, 266], [0, 143], [63, 118], [41, 87], [310, 295], [19, 52]];
const picked = u?.pick?.products || [], list = [...kind.products.filter((p) => picked.includes(p[0])), ...kind.products.filter((p) => !picked.includes(p[0]))];
export const code = brand.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).map((w) => w[0]).join('').toUpperCase().slice(0, 3) || 'P';
export const products = list.map(([name, type, price, cost], i) => ({ id: `${code}-${101 + i}`, name, type, price, cost: drop ? dropCost(cost) : cost, stock: COUNTS[i][0] < 20 ? COUNTS[i][0] : Math.max(24, Math.round(COUNTS[i][0] * scale)), sold: Math.max(3, Math.round(COUNTS[i][1] * scale)), list: price, status: 'Active' }));
const P = products.map((p) => p.name), low = (i) => P[i].toLowerCase(), slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-'), called = brand.toLowerCase().replaceAll('&', 'and').replaceAll('’', '');

const NAMES = ['Asha Nair', 'Kabir Sethi', 'Meenal Joshi', 'Farhan Ali', 'Tenzin Dorji', 'Priya Raman', 'Nikhil Shah', 'Sana Qureshi', 'Arjun Das', 'Lata Pillai', 'Dev Malhotra', 'Ritu Bora', 'Joel Fernandes', 'Ira Kulkarni', 'Manav Gill', 'Zoya Khan'];
const CITIES = [['Pune', '411001', 'West'], ['Jaipur', '302001', 'North'], ['Kochi', '682001', 'South'], ['Indore', '452001', 'West'], ['Delhi', '110001', 'North'], ['Mumbai', '400001', 'West'], ['Surat', '395003', 'West'], ['Lucknow', '226001', 'North'], ['Bengaluru', '560001', 'South'], ['Guwahati', '781001', 'East']];
export const SERVICES = ['Surface', 'Express', 'Air'];
const NDR = ['Customer not available', 'Wrong address', 'Customer refused', 'Phone not reachable'];

// status: To ship > Pickup booked > In transit > Out for delivery > Delivered, or Failed delivery / Returning / Returned
export const orders = Array.from({ length: 120 }, (_, i) => {
  const ago = Math.floor(i / 8), p = products[Math.floor(rnd() * 10)], c = CITIES[Math.floor(rnd() * 10)], who = NAMES[Math.floor(rnd() * 16)], qty = rnd() > 0.8 ? 2 : 1, cod = rnd() < (drop ? 0.6 : 0.42), r = rnd();
  let status = 'To ship';
  if (ago === 1) status = r > 0.5 ? 'Pickup booked' : 'To ship';
  else if (ago > 1 && ago < 5) status = r > 0.88 ? 'Failed delivery' : r > 0.7 ? 'Out for delivery' : 'In transit';
  else if (ago >= 5) status = r < (cod ? 0.2 : 0.05) ? (ago < 9 ? 'Returning' : 'Returned') : ago < 7 && r > 0.93 ? 'Failed delivery' : 'Delivered';
  const weight = Math.round((0.4 + rnd() * 1.4) * qty * 10) / 10, service = SERVICES[Math.floor(rnd() * 3)];
  return { id: 5480 - i, date: day(ago), ago, product: p, qty, amount: p.price * qty, name: who, city: c[0], pin: c[1], zone: c[2], pay: cod ? 'Cash on delivery' : 'Prepaid', status, weight, service,
    awb: status === 'To ship' ? '' : `EC${780120000 + i * 37}`, freight: Math.round(38 + weight * 30 + (cod ? 28 : 0)), reason: NDR[Math.floor(rnd() * 4)], tries: 1 + Math.floor(rnd() * 2) };
});
orders.forEach((o) => { if (o.status === 'To ship' || o.status === 'Pickup booked') o.tries = 0; });

export const customers = [...new Set(orders.map((o) => o.name))].map((name) => {
  const mine = orders.filter((o) => o.name === name);
  return { name, city: mine[0].city, orders: mine.length, spent: mine.reduce((t, o) => t + o.amount, 0), last: mine[0].date };
});

// 180 days of totals, so any range can be compared with the one before it
export const days = Array.from({ length: 180 }, (_, i) => {
  const g = 1 + i * 0.004, date = day(179 - i), w = [1.18, 0.92, 0.9, 0.95, 1, 1.07, 1.2][date.getDay()], n = Math.max(1, Math.round(33 * scale * g * w * (0.87 + rnd() * 0.26))), sales = n * (980 + rnd() * 170), meta = (drop ? 6000 : 5000) * scale * g * (0.9 + rnd() * 0.2), google = (drop ? 1500 : 3000) * scale * g * (0.9 + rnd() * 0.2);
  return { date, orders: n, sales, cost: sales * (drop ? 0.4 : 0.345), freight: n * 71, returns: sales * (drop ? 0.11 : 0.085), meta, google, metaSales: meta * (2.4 + rnd() * 0.6), googleSales: google * (3.3 + rnd() * 0.8),
    metaViews: meta * (4.6 + rnd()), metaClicks: meta * (0.085 + rnd() * 0.015), googleViews: google * (3.1 + rnd()), googleClicks: google * (0.1 + rnd() * 0.02), visits: Math.round(n * (42 + rnd() * 7)), searchClicks: Math.round(150 * scale * g * w * (0.9 + rnd() * 0.2)), searchViews: Math.round(5200 * scale * g * w * (0.9 + rnd() * 0.2)) };
});

// name, share of spend, how well it returns compared with the account
// A dropshipper tests products one by one, so their first campaigns are named after products.
const MAIN = drop ? `Winner: ${P[0]}` : 'Best sellers, new buyers', WEAK = drop ? `Test: ${P[2]}` : 'Festive video';
export const metaCampaigns = [[MAIN, 0.42, 1.12, 'Active'], ['Viewed but did not buy', 0.23, 1.4, 'Active'], [WEAK, 0.35, 0.59, 'Active']];
export const metaSets = [['Women 25 to 44, metro cities', MAIN, 0.26, 1.18, 'Active'], [`${group} interest`, MAIN, 0.16, 1.02, 'Active'], ['Cart visitors, 14 days', 'Viewed but did not buy', 0.13, 1.6, 'Active'], ['Product viewers, 30 days', 'Viewed but did not buy', 0.1, 1.14, 'Active'], ['Broad, all India', WEAK, 0.35, 0.59, 'Active']];
export const metaAds = [[`${P[0]}, close-up`, 'Photo', 0.22, 1.2, 'Active'], [`${P[2]} before and after`, 'Reel', 0.18, 1.1, 'Active'], [`Three ways to use: ${P[1]}`, 'Carousel', 0.15, 1.22, 'Active'], ['Come back for your cart', 'Catalogue', 0.13, 1.55, 'Active'], [drop ? `${P[2]}, supplier video` : 'Festive film, 30 seconds', 'Video', 0.32, 0.55, 'Active']];
export const googleCampaigns = [['Brand name search', 0.22, 1.5, 'Active'], ['Shopping listings', 0.5, 1.02, 'Active'], ['General product search', 0.28, 0.57, 'Active']];
export const googleGroups = [['Brand terms', 'Brand name search', 0.22, 1.5, 'Active'], [`${products[0].type} products`, 'Shopping listings', 0.29, 1.1, 'Active'], [`${products[2].type} products`, 'Shopping listings', 0.21, 0.91, 'Active'], [P[1], 'General product search', 0.15, 0.7, 'Active'], [P[5], 'General product search', 0.13, 0.42, 'Active']];
export const googleKeywords = [[called, 'Exact', 0.2, 1.52, 'Active'], [low(0), 'Phrase', 0.24, 1.14, 'Active'], [low(2), 'Phrase', 0.19, 1.0, 'Active'], [`${low(1)} online`, 'Broad', 0.19, 0.74, 'Active'], [`cheap ${low(5)}`, 'Broad', 0.18, 0.51, 'Active']];
export const searchTerms = [[`${called} ${low(0)}`, 0.18, 1.6], [`buy ${low(0)}`, 0.23, 1.2], [`best ${low(2)}`, 0.2, 1.05], [`${low(1)} price`, 0.2, 0.8], [`free ${low(5)}`, 0.19, 0.2]];
export const shopping = [[P[0], 0.31, 1.2], [P[2], 0.24, 1.08], [P[6], 0.2, 0.94], [P[9], 0.14, 0.82], [P[7], 0.11, 0.66]];

export const seoKeywords = [[called, 1, 0, 0.34, 0.09], [low(0), 4, 3, 0.2, 0.18], [low(1), 6, 5, 0.17, 0.17], [`${low(2)} online`, 9, 2, 0.13, 0.21], [low(9), 13, 4, 0.1, 0.17], [`${low(5)} price`, 21, -4, 0.06, 0.18]];
export const seoPages = [[`/products/${slug(P[0])}`, 0.29, 0.2], ['/', 0.27, 0.15], [`/collections/${slug(products[1].type)}`, 0.18, 0.22], [`/products/${slug(P[2])}`, 0.15, 0.24], [`/blog/how-to-choose-${slug(P[0])}`, 0.11, 0.19]];

export const discounts = [{ code: 'FIRST10', type: '10% off first order', used: 214, status: 'Active' }, { code: 'DIWALI20', type: '20% off orders above ₹1,999', used: 486, status: 'Ended' }, { code: 'FREESHIP', type: 'Free delivery above ₹799', used: 731, status: 'Active' }];
export const checkouts = Array.from({ length: 9 }, (_, i) => { const p = products[(i * 3) % 10]; return { name: NAMES[(i * 5 + 2) % 16], product: p.name, amount: p.price, date: day(Math.floor(i / 3)), step: ['Address', 'Payment', 'Delivery option'][i % 3], status: i % 4 === 1 ? 'Recovered' : 'Open' }; });
export const returns = orders.filter((o) => o.status === 'Delivered').filter((_, i) => i % 9 === 0).map((o, i) => ({ o, why: ['Damaged in transit', 'Different from photo', 'Changed mind'][i % 3], status: ['Requested', 'Pickup booked', 'Refunded'][i % 3] }));
export const disputes = orders.filter((o) => o.awb).filter((_, i) => i % 12 === 0).map((o) => ({ o, charged: Math.round((o.weight + 0.5) * 10) / 10, extra: 34, status: 'Open' }));
export const team = [{ name: drop ? 'Store owner' : 'Brand owner', role: 'Owner', sees: 'Everything' }, { name: 'Ecomtech account manager', role: 'Manager', sees: 'Everything except billing' }, { name: drop ? 'Supplier' : 'Packing team', role: 'Staff', sees: 'Orders and logistics' }];

// Approved suggestions and started growth plans lift the last seven days, so their sample effect shows on the dashboard.
const before = days.slice(-7).map((d) => ({ ...d }));
export function lift(sales, ads) {
  before.forEach((d, i) => { const to = days[days.length - 7 + i]; Object.keys(d).forEach((k) => { if (k !== 'date') to[k] = d[k] * (/^(meta|google)/.test(k) ? 1 + ads : 1 + sales); }); });
}

// What one order leaves after buying, delivery, returns and usual ad cost.
export const left = (price, cost) => perOrder(price, cost, drop);
export const daysLeft = (p) => (p.sold ? Math.floor(p.stock / (p.sold / 30)) : Infinity);
// Products that came from the catalogue, so they can carry on into the start-a-brand path.
export const kindOf = (p) => kind.products.find((x) => x[0] === p.name);
