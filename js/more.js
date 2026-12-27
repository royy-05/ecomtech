// Client dashboard: finance, creator pool, AI growth engine, scaling and the customer's own settings.
// The growth engine is a set of simple rules over the sample data. It is not a real AI.
import * as D from './data.js';
import { me, save, watch, nextStep, STEPS, SERVICES, totals, inr, rupees } from './store.js';
import { kinds, sync, whenDone, history, takeBack } from './actions.js';
import { brandCard } from './market.js';
import { creators as POOL } from './catalog.js';

const { mine, owner, drop } = D;
const sum = (l, f) => l.reduce((t, x) => t + f(x), 0);
const last30 = () => D.days.slice(-30);
const back = (pay) => { const l = D.orders.filter((o) => o.awb && (!pay || o.pay === pay)); return l.filter((o) => ['Returning', 'Returned'].includes(o.status)).length / l.length; };
const pc = (n) => `${Math.round(n * 100)}%`;

/* ---- growth engine: each rule reads one part of the dashboard ---- */
function look() {
  const list = [], add = (id, from, title, text, facts, lift, run, creator) => list.push({ id, from, title, text, facts, lift, run, creator });
  const d = last30(), sales = sum(d, (x) => x.sales);
  const weak = (camps, key, name) => {
    const by = [...camps].sort((a, b) => a[2] - b[2]), low = by[0], top = by.at(-1), spend = sum(d, (x) => x[key]) * low[1], share = sum(camps, (c) => c[1] * c[2]);
    const earns = (c) => (sum(d, (x) => x[`${key}Sales`]) * c[2]) / share / sum(d, (x) => x[key]);
    if (low[2] < 0.8) add(`${key}-weak`, name, `Pause “${low[0]}” and move its budget to “${top[0]}”`, `“${low[0]}” brings back ₹${earns(low).toFixed(2)} for each ₹1. “${top[0]}” brings back ₹${earns(top).toFixed(2)}.`, [['Budget moved', `${inr(spend)} a month`], ['Sample effect', '+4% sales']], 0.04, () => { const was = low[3]; low[3] = 'Paused'; return () => { low[3] = was; }; });
  };
  weak(D.metaCampaigns, 'meta', 'Meta Ads'); weak(D.googleCampaigns, 'google', 'Google Ads');
  D.products.map((p) => ({ p, left: D.daysLeft(p) })).filter((x) => x.left < 7).sort((a, b) => a.left - b.left).slice(0, 2).forEach(({ p, left }) => {
    const units = Math.max(10, Math.ceil((p.sold * 1.5) / 10) * 10), up = Math.max(5, Math.round(p.cost * 0.08));
    if (drop) return add(`stock-${p.id}`, 'Supplier stock', `Switch ${p.name} to a supplier with stock`, `${p.stock ? `Your supplier has ${p.stock} left, which is about ${Math.max(1, left)} ${left > 1 ? 'days' : 'day'} of orders` : 'Your supplier has none left'}. Another supplier has ${units} ready.`, [['Extra cost', `${inr(up)} an order`], ['Sample effect', '+3% sales']], 0.03, () => { p.stock += units; p.cost += up; return () => { p.stock -= units; p.cost -= up; }; });
    add(`stock-${p.id}`, 'Inventory', `Reorder ${units} units of ${p.name}`, p.stock ? `${p.stock} left, and about ${Math.max(1, Math.round(p.sold / 30))} sell each day. Stock runs out in ${left <= 1 ? 'about a day' : `about ${left} days`}.` : `It is out of stock, and ${p.sold} sold in the last 30 days.`, [['Cost', inr(units * p.cost)], ['Sample effect', '+3% sales']], 0.03, () => { p.stock += units; return () => { p.stock -= units; }; });
  });
  const cod = back('Cash on delivery'), pre = back('Prepaid');
  if (cod > pre + 0.03) add('prepaid', 'Logistics', 'Offer 5% off for paying online', `${pc(cod)} of cash on delivery parcels come back, against ${pc(pre)} of prepaid ones.`, [['Discount code', 'PREPAID5'], ['Sample effect', '+2% sales kept']], 0.02, () => { const c = { code: 'PREPAID5', type: '5% off prepaid orders', used: 0, status: 'Active' }; D.discounts.unshift(c); return () => { D.discounts.splice(D.discounts.indexOf(c), 1); }; });
  const open = D.checkouts.filter((c) => c.status === 'Open');
  if (open.length) add('carts', 'Store', `Remind ${open.length} shoppers who left at checkout`, 'They added products and stopped before paying. A WhatsApp reminder brings some of them back.', [['Value waiting', inr(sum(open, (c) => c.amount))], ['Sample effect', '+1% sales']], 0.01, () => { open.forEach((c) => { c.status = 'Reminded'; }); return () => open.forEach((c) => { c.status = 'Open'; }); });
  const key = D.seoKeywords.find((k) => k[1] > 5 && k[1] <= 15);
  if (key) add('seo', 'SEO', `Improve the page for “${key[0]}”`, `It is number ${key[1]} on Google. Most people click the first five results.`, [['Work', 'Better title, photos and answers'], ['Sample effect', '+1% sales']], 0.01, () => () => {});
  const paid = mine().work.filter((w) => w.sales).sort((a, b) => b.sales / b.fee - a.sales / a.fee)[0];
  if (paid) add(`creator-${paid.id}`, 'Creator pool', `Book ${paid.name} again`, `Their last post brought ${inr(paid.sales)} in sample sales for a fee of ${inr(paid.fee)}.`, [['Fee', inr(paid.fee)], ['Sample effect', '+2% sales']], 0.02, () => () => {}, POOL.find((c) => c.name === paid.name)?.id);
  else { const c = [...pool()].sort((a, b) => b.react - a.react)[0]; add('creator', 'Creator pool', `Try a first post with ${c.name}`, `${c.react}% of their followers react to posts, the highest in your category.`, [['Fee', inr(c.fee)], ['Sample effect', '+2% sales']], 0.02, () => () => {}, c.id); }
  return { list, sales };
}
const same = () => POOL.filter((c) => c.category === D.group);
const pool = () => (same().length ? same() : POOL);
const { list: IDEAS } = look(), undoIdea = {};
const planLift = () => sum(PLANS.filter((p) => mine().plans[p.id]), (p) => p.lift), ideaLift = () => sum(IDEAS.filter((x) => mine().growth[x.id] === 'Approved'), (x) => x.lift);
// Puts the page's sample data in line with what was approved, dismissed or started.
function apply() {
  const u = mine();
  sync();
  IDEAS.forEach((x) => { const on = u.growth[x.id] === 'Approved'; if (on && !undoIdea[x.id]) undoIdea[x.id] = x.run(); else if (!on && undoIdea[x.id]) { undoIdea[x.id](); delete undoIdea[x.id]; } });
  D.lift(planLift() + ideaLift(), u.plans.ads ? 0.25 : 0);
}
const keep = () => { apply(); save(); };
whenDone(keep);
// Someone may have fixed the problem another way, such as in the chat. Then there is nothing left to suggest.
const solved = (x) => (x.id.endsWith('-weak') ? (x.id === 'meta-weak' ? D.metaCampaigns : D.googleCampaigns).some((c) => c[3] === 'Paused' && x.title.startsWith(`Pause “${c[0]}”`)) : x.id.startsWith('stock-') ? D.daysLeft(D.products.find((p) => `stock-${p.id}` === x.id)) >= 7 : x.id === 'carts' ? !D.checkouts.some((c) => c.status === 'Open') : false);
export const waiting = () => IDEAS.filter((x) => !mine().growth[x.id] && !solved(x));
export const openIdeas = () => waiting().length;
// The assistant can approve a suggestion or start a plan. Both are kept on the account, so there is nothing to repeat after a refresh.
kinds.idea = {
  show: ({ id }) => { const x = IDEAS.find((i) => i.id === id); return x ? { title: x.title, text: x.text, facts: x.facts, done: x.creator ? `Approved. You can invite ${POOL.find((c) => c.id === x.creator).name} next.` : 'Approved and done. The sample effect shows in your last 7 days.', to: 'growth-done', link: 'See your decisions', next: x.creator ? [`Invite ${POOL.find((c) => c.id === x.creator).name}`] : [] } : null; },
  run: ({ id }, first) => { if (first) mine().growth[id] = 'Approved'; return () => { delete mine().growth[id]; }; },
};
kinds.plan = {
  show: ({ id }) => { const p = PLANS.find((x) => x.id === id), bad = checks().filter((c) => p.needs.includes(c.id) && !c.ok); return { title: `Start the plan: ${p.name}`, text: p.text, facts: [['Setup cost', p.cost ? inr(p.cost) : 'None'], ['Takes', `${p.weeks} ${p.weeks === 1 ? 'week' : 'weeks'}`], ['Sample effect', `+${pc(p.lift)} sales`]], warn: bad.length ? `Better to fix first: ${bad.map((x) => x.name.toLowerCase()).join(' and ')}.` : '', done: `${p.name} is running. Its sample effect shows on your overview.`, to: 'scale-plans', link: 'See growth plans' }; },
  run: ({ id }, first) => { if (first) mine().plans[id] = new Date().toISOString(); return () => { delete mine().plans[id]; }; },
};

/* ---- scaling ---- */
export const PLANS = [
  { id: 'products', ...(drop ? { name: 'Test five new products', text: 'Run small test ads on five products and keep the winners.', weeks: 2, cost: 15000 } : { name: 'Add new products', text: 'Launch 4 products that go with your best seller.', weeks: 6, cost: 60000 }), lift: 0.08, needs: ['profit'] },
  { id: 'cities', name: 'Reach more cities', text: 'Aim ads and faster delivery at 20 smaller cities.', lift: 0.06, weeks: 3, cost: 30000, needs: ['returns'] },
  { id: 'market', name: 'Sell on Amazon and Flipkart', text: 'List your best products where more buyers search.', lift: 0.14, weeks: 5, cost: 45000, needs: ['stock', 'profit'] },
  { id: 'bulk', ...(drop ? { name: 'Buy your winner in bulk', text: 'Order your best seller in bulk, pay less for each one and deliver faster.' } : { name: 'Take bulk and gifting orders', text: 'A page and price list for offices, weddings and shops.' }), lift: 0.09, weeks: 4, cost: drop ? 40000 : 20000, needs: ['stock'] },
  { id: 'ads', name: 'Raise the ad budget by 25%', text: 'Spend more on the campaigns that already work.', lift: 0.11, weeks: 1, cost: 0, needs: ['ads', 'stock'] },
  { id: 'abroad', name: 'Sell outside India', text: 'Start with the UAE and the US, prepaid orders only.', lift: 0.05, weeks: 10, cost: 90000, needs: ['profit', 'returns'] },
];
function checks() {
  const d = last30(), s = (k) => sum(d, (x) => x[k]), margin = (s('sales') - s('returns') - s('cost') - s('freight') - s('meta') - s('google')) / s('sales'), roas = (s('metaSales') + s('googleSales')) / (s('meta') + s('google')), rto = back(), low = D.products.filter((p) => p.stock < 20).length, grow = s('sales') / sum(D.days.slice(-60, -30), (x) => x.sales) - 1;
  return [
    { id: 'profit', name: 'Profit', now: `${pc(margin)} of sales`, want: '15% or more', ok: margin >= 0.15, fix: 'finance-profit' },
    { id: 'ads', name: 'Ad returns', now: `₹${roas.toFixed(2)} for each ₹1`, want: '₹2.50 or more', ok: roas >= 2.5, fix: 'meta-campaigns' },
    { id: 'returns', name: 'Parcels that come back', now: pc(rto), want: '12% or less', ok: rto <= 0.12, fix: 'logistics-rto' },
    { id: 'stock', name: 'Stock', now: `${low} products low or out`, want: '2 or fewer', ok: low <= 2, fix: 'store-inventory' },
    { id: 'growth', name: 'Sales growth', now: `${grow >= 0 ? '+' : ''}${pc(grow)} in 30 days`, want: 'Not falling', ok: grow >= 0, fix: 'store-reports' },
  ];
}

export const welcome = () => {
  const u = owner(), step = u && nextStep(u), out = [];
  if (!u && me()) out.push({ type: 'note', text: `This is a sample ${drop ? 'dropshipping store' : 'brand'}. Your own dashboard is on the other page.`, to: drop ? 'dashboard.html' : 'dropship.html', link: 'Open my dashboard' });
  if (step) out.push({ type: 'note', text: `Your setup isn’t finished. Next: ${STEPS[step]}. This dashboard shows how it will look.`, to: 'journey.html', link: 'Continue setup' });
  const n = planLift() + ideaLift();
  if (n) out.push({ type: 'note', text: `Sample effect: approved suggestions and growth plans add ${pc(n)} to sales in the last 7 days.`, to: '#scale-plans', link: 'See plans' });
  return out;
};
export const creatorArea = () => {
  const w = mine().work, live = w.filter((x) => x.sales), k = (label, value) => ({ label, value: String(value), to: 'creators-work' });
  return { type: 'area', id: 'creators', name: 'Creator pool', about: w.length ? '' : 'Nobody is invited yet.', to: 'creators-find', body: [{ type: 'kpis', items: [k('Invites', w.length), k('In progress', w.filter((x) => x.stage !== 'Paid').length), k('Live posts', live.length), k('Sample sales from posts', inr(sum(live, (x) => x.sales)))] }] };
};
export const billing = () => {
  const p = owner()?.proposal;
  if (drop) return [{ type: 'note', text: 'Dropshippers don’t need a service proposal, so there is nothing to pay here in this demo.' }];
  if (p?.status !== 'Accepted') return [{ type: 'note', text: 'Your plan shows here once a proposal is accepted.', to: 'journey.html', link: 'Open your setup' }];
  const t = totals(p), s = (label, f) => ({ label, value: f });
  return [{ type: 'kpis', items: [{ label: 'Monthly fee', value: inr(t.month) }, { label: 'One-time setup', value: inr(t.once) }, { label: 'Discount', value: `${p.off || 0}%` }] },
    { type: 'table', title: 'Services in your plan', rows: SERVICES.filter((x) => p.services.includes(x.id)), cols: [{ ...s('Service', (x) => x.name), kind: 'strong' }, s('Includes', (x) => x.text), s('Price before discount', (x) => (x.month ? `${inr(x.month)} a month` : `${inr(x.once)} once`))] }];
};

const CONTENT = ['Invited', 'Accepted', 'Content ready', 'Posted', 'Paid'];
const filter = { city: 'Any city', size: 'Any size', fee: 'Any fee' };
let invited = '';

export function more(h) {
  const { col, money, count, status, kpis, kpi, trend, range, date, pct, num, axis, state } = h;
  const strong = (l, f) => col(l, f, { kind: 'strong' });
  const openCreator = (c) => ({ title: c.name, facts: [['Category', c.category], ['City', c.city], ['Followers', num(c.followers)], ['React to posts', `${c.react}%`], ['Makes', c.format], ['Fee for one post', inr(c.fee)], ['Usual views', num(c.followers * 0.35)]] });
  const sized = { 'Under 50,000': (n) => n < 50000, '50,000 to 1.5 lakh': (n) => n >= 50000 && n <= 150000, 'Over 1.5 lakh': (n) => n > 150000 }, priced = { 'Up to ₹10,000': (n) => n <= 10000, 'Up to ₹25,000': (n) => n <= 25000 };
  const extra = () => sum(mine().expenses, (e) => e.amount), fees = () => sum(mine().work.filter((w) => w.stage === 'Paid'), (w) => w.fee);
  const act = (x, to) => () => { const u = mine(), was = u.growth[x.id]; if (to) u.growth[x.id] = to; else delete u.growth[x.id]; keep(); if (to === 'Approved' && x.creator) { invited = x.creator; location.hash = 'creators-invite'; } return { text: to ? `${to}: ${x.title}` : 'Moved back to suggestions', undo: () => { if (was) u.growth[x.id] = was; else delete u.growth[x.id]; keep(); } }; };
  apply();
  watch(apply);

  return {
    'finance-profit': { name: 'Profit and loss', range: true, view: () => {
      const [a] = range(), s = (k) => sum(a, (d) => d[k]), sales = s('sales'), rows = [['Sales', sales], ['Returns', -s('returns')], ['Product cost', -s('cost')], ['Shipping', -s('freight')], ['Meta Ads', -s('meta')], ['Google Ads', -s('google')], ['Creator fees paid', -fees()], ['Other expenses', -extra()]], left = sum(rows, (r) => r[1]);
      return [kpis(trend('Sales', h.total('sales'), h.big), kpi('Total costs', h.big(sales - left)), kpi('Profit left', h.big(left), `${pct(left / sales, 0)} of sales`)),
        { type: 'table', download: true, rows: [...rows, ['Profit left', left]], cols: [strong('Item', (r) => r[0]), money('Amount', (r) => r[1]), count('Share of sales', (r) => r[1] / sales, (n) => pct(n, 0))] }];
    } },
    'finance-payouts': { name: 'Payouts', about: 'Money on its way to your bank. Sample dates.', view: () => {
      const rows = Array.from({ length: 6 }, (_, i) => { const d = D.days.slice(-(i + 1) * 5 - 1, -i * 5 - 1), total = sum(d, (x) => x.sales); return [{ from: 'Online payments', date: D.day(i * 5 - 1), amount: total * 0.58 * 0.98, fee: total * 0.58 * 0.02, status: i ? 'Paid' : 'Upcoming' }, { from: 'Cash on delivery', date: D.day(i * 5 - 5), amount: total * 0.36, fee: 0, status: i > 1 ? 'Paid' : 'Upcoming' }]; }).flat(), t = (s) => inr(sum(rows.filter((r) => r.status === s), (r) => r.amount));
      return [kpis(kpi('Upcoming', t('Upcoming')), kpi('Paid in the last month', t('Paid')), kpi('Payment fees', inr(sum(rows, (r) => r.fee)))), { type: 'table', rows, download: true, filter: { label: 'All', value: (r) => r.from }, cols: [strong('From', (r) => r.from), h.when('Date', (r) => r.date), money('Fee taken', (r) => r.fee), money('Amount', (r) => r.amount), status()] }];
    } },
    'finance-expenses': { name: 'Other expenses', about: 'Rent, salaries, photo shoots and anything else. They reduce the profit in Profit and loss.', view: () => [{ type: 'form', button: 'Add expense', fields: [{ id: 'what', label: 'What for', value: '', size: 24 }, { id: 'amount', label: 'Amount', value: '' }] },
      { type: 'table', rows: mine().expenses, empty: 'No other expenses yet.', cols: [strong('What for', (e) => e.what), h.when('Added', (e) => new Date(e.at)), money('Amount', (e) => e.amount)], actions: (e) => [{ label: 'Remove', run: () => { const u = mine(), i = u.expenses.indexOf(e); u.expenses.splice(i, 1); keep(); return { text: `${e.what} removed`, undo: () => { u.expenses.splice(i, 0, e); keep(); } }; } }] }],
    submit: ({ what, amount }) => { const n = rupees(amount); if (!what.trim() || !n) return 'Enter what it was for and an amount'; mine().expenses.unshift({ what: what.trim().slice(0, 80), amount: n, at: new Date().toISOString() }); keep(); return 'Expense added'; } },

    'creators-find': { name: 'Find creators', about: 'Sample creators. Open one to see details, or invite them to make a post.', view: () => {
      const rows = POOL.filter((c) => (filter.city === 'Any city' || c.city === filter.city) && (filter.size === 'Any size' || sized[filter.size](c.followers)) && (filter.fee === 'Any fee' || priced[filter.fee](c.fee))).sort((a, b) => (b.category === D.group) - (a.category === D.group));
      return [{ type: 'form', live: true, fields: [{ id: 'city', label: 'City', value: filter.city, options: ['Any city', ...new Set(POOL.map((c) => c.city))] }, { id: 'size', label: 'Followers', value: filter.size, options: ['Any size', ...Object.keys(sized)] }, { id: 'fee', label: 'Fee', value: filter.fee, options: ['Any fee', ...Object.keys(priced)] }] },
        { type: 'table', rows, open: openCreator, search: 'Search creators', empty: 'No creator matches those filters.', filter: { label: 'All categories', value: (c) => c.category }, cols: [strong('Creator', (c) => c.name), col('Category', (c) => c.category), col('City', (c) => c.city), count('Followers', (c) => c.followers), count('React to posts', (c) => c.react, (n) => `${n}%`), col('Makes', (c) => c.format), money('Fee', (c) => c.fee)],
          actions: (c) => [{ label: 'Invite', run: () => { invited = c.id; location.hash = 'creators-invite'; } }] }];
    }, submit: (f) => { Object.assign(filter, f); } },
    'creators-invite': { name: 'Send an invite', view: () => { const c = POOL.find((x) => x.id === invited) || pool()[0]; return [{ type: 'form', button: 'Send invite', fields: [{ id: 'who', label: 'Creator', value: c.name, options: POOL.map((x) => x.name) }, { id: 'product', label: 'Product to show', value: D.products[0].name, options: D.products.map((p) => p.name) }, { id: 'kind', label: 'Content', value: 'One reel', options: ['One reel', 'Three stories', 'YouTube video', 'Unboxing'] }, { id: 'fee', label: 'Fee you offer', value: String(c.fee) }, { id: 'brief', label: 'What should they show?', value: '', size: 40 }] }, { type: 'note', text: 'This is a demo. No message goes to anyone.' }]; },
      submit: (f) => { const c = POOL.find((x) => x.name === f.who), fee = rupees(f.fee); if (!fee) return 'Enter the fee you offer'; mine().work.unshift({ id: Math.random().toString(36).slice(2, 8), name: c.name, followers: c.followers, react: c.react, product: f.product, kind: f.kind, fee, brief: f.brief.trim(), stage: 'Invited', at: new Date().toISOString() }); keep(); location.hash = 'creators-work'; return `${c.name} invited (demo)`; } },
    'creators-work': { name: 'Work in progress', about: 'Move each one forward to see what happens next.', view: () => [{ type: 'table', rows: mine().work, empty: 'No one invited yet. Choose a creator in Find creators.', filter: { label: 'All', value: (w) => w.stage }, open: (w) => ({ title: `${w.name}: ${w.product}`, facts: [['Content', w.kind], ['Fee', inr(w.fee)], ['Brief', w.brief || 'None'], ['Invited', date(new Date(w.at))], ...(w.sales ? [['Views', num(w.views)], ['Sales', inr(w.sales)]] : [])], stepsTitle: 'Progress', steps: CONTENT.map((s, i) => ({ name: s, done: i <= CONTENT.indexOf(w.stage), when: i === CONTENT.indexOf(w.stage) ? 'Now' : i < CONTENT.indexOf(w.stage) ? 'Done' : 'Not yet' })) }),
      cols: [strong('Creator', (w) => w.name), col('Product', (w) => w.product), col('Content', (w) => w.kind), money('Fee', (w) => w.fee), status((w) => w.stage)],
      actions: (w) => { const next = CONTENT[CONTENT.indexOf(w.stage) + 1]; return next ? [{ label: { Accepted: 'Mark accepted', 'Content ready': 'Content received', Posted: 'Mark posted', Paid: 'Pay creator' }[next], run: () => { const was = { ...w }; w.stage = next; if (next === 'Posted') { w.views = Math.round(w.followers * (0.25 + w.react / 40)); w.sales = Math.round(w.views * 0.0012 * D.products.find((p) => p.name === w.product)?.price || w.fee * 2); } keep(); return { text: `${w.name}: ${next.toLowerCase()} (demo)`, undo: () => { Object.keys(w).forEach((k) => delete w[k]); Object.assign(w, was); keep(); } }; } }] : []; } }] },
    'creators-results': { name: 'Results', about: 'Sample views and sales from posts that are live.', view: () => { const l = mine().work.filter((w) => w.sales); return l.length ? [kpis(kpi('Posts', String(l.length)), kpi('Views', num(sum(l, (w) => w.views))), kpi('Sales', inr(sum(l, (w) => w.sales))), kpi('Sales per ₹1 of fees', `₹${(sum(l, (w) => w.sales) / sum(l, (w) => w.fee)).toFixed(2)}`)), { type: 'pairs', title: 'Fee and sales by creator', keys: ['Fee', 'Sales'], to: 'creators-work', items: l.map((w) => ({ name: w.name, status: w.stage, a: w.fee, b: w.sales, at: inr(w.fee), bt: inr(w.sales), note: w.product })) }] : [{ type: 'note', text: 'Results show here after a post goes live.', to: '#creators-work', link: 'Open work in progress' }]; } },

    'growth-next': { name: 'Suggestions', title: 'What to do next', about: 'Found by simple rules that read your sample store, ads, delivery, search and creator numbers.', view: () => { const u = mine(), l = waiting(); return [kpis(kpi('Waiting for you', String(l.length)), kpi('Approved', String(IDEAS.filter((x) => u.growth[x.id] === 'Approved').length)), kpi('Sample effect so far', ideaLift() ? `+${pc(ideaLift())} sales` : 'None yet')),
      { type: 'cards', empty: 'You have answered every suggestion.', items: l.map((x) => ({ ...x, actions: [{ label: 'Approve', run: act(x, 'Approved') }, { label: 'Dismiss', run: act(x, 'Dismissed') }] })) }]; } },
    'growth-log': { name: 'AI action log', about: 'Everything your AI manager did after you approved it.', view: () => [{ type: 'table', rows: history(), empty: 'Nothing yet. Ask your AI manager to do something, such as shipping today’s orders.', cols: [col('When', (a) => new Date(a.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }), { sort: (a) => a.at }), strong('Action', (a) => a.title), status((a) => (a.undone ? 'Taken back' : 'Done'))], actions: (a) => (a.undone ? [] : [{ label: 'Undo', run: () => { const bad = takeBack(a.id); return { text: bad || `Undone: ${a.title}`, undo: null }; } }]) }] },
    'growth-done': { name: 'Your decisions', view: () => { const u = mine(); return [{ type: 'cards', empty: 'Nothing approved or dismissed yet.', items: IDEAS.filter((x) => u.growth[x.id]).map((x) => ({ ...x, status: u.growth[x.id], actions: [{ label: 'Take back', quiet: true, run: act(x, '') }] })) }]; } },

    'scale-ready': { name: 'Are you ready?', about: 'Growing a business that has problems makes the problems bigger. These five should be right first.', view: () => { const c = checks(), ok = c.filter((x) => x.ok).length; return [{ type: 'note', text: ok === c.length ? 'All five checks are right. You can start any plan.' : `${ok} of ${c.length} checks are right. Fix the others, or choose a plan that doesn’t depend on them.`, to: '#scale-plans', link: 'See growth plans' }, { type: 'table', rows: c, cols: [strong('Check', (x) => x.name), col('Now', (x) => x.now), col('Aim for', (x) => x.want), status((x) => (x.ok ? 'Ready' : 'Fix first'))], actions: (x) => (x.ok ? [] : [{ label: 'Open', run: () => { location.hash = x.fix; } }]) }]; } },
    'scale-plans': { name: 'Growth plans', about: 'Start a plan and its sample effect shows on your overview.', view: () => { const c = checks(), u = mine(); return [...brandCard(), { type: 'cards', items: PLANS.map((p) => { const bad = c.filter((x) => p.needs.includes(x.id) && !x.ok), on = u.plans[p.id]; return { from: `Takes about ${p.weeks} ${p.weeks === 1 ? 'week' : 'weeks'}`, title: p.name, text: bad.length && !on ? `${p.text} Fix first: ${bad.map((x) => x.name.toLowerCase()).join(' and ')}.` : p.text, status: on ? 'Running' : bad.length ? 'Fix first' : 'Ready', facts: [['Setup cost', p.cost ? inr(p.cost) : 'None'], ['Sample effect', `+${pc(p.lift)} sales`]],
      actions: [{ label: on ? 'Stop plan' : bad.length ? 'Start anyway' : 'Start plan', quiet: on || bad.length > 0, run: () => { const flip = () => { if (u.plans[p.id]) delete u.plans[p.id]; else u.plans[p.id] = new Date().toISOString(); keep(); }; flip(); return { text: `${p.name}: ${u.plans[p.id] ? 'started' : 'stopped'} (demo)`, undo: flip }; } }] }; }) }]; } },
    'scale-forecast': { name: 'Forecast', about: 'A simple estimate from sample data, not a promise.', view: () => {
      const speed = { Careful: 0.5, Expected: 1, Ambitious: 1.5 }, pace = state.pick.pace || 'Expected', base = sum(D.days.slice(-37, -7), (d) => d.sales), now = new Date(), months = Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth() + i, 1)), on = (planLift() + ideaLift()) * speed[pace];
      const plain = months.map((_, i) => base * 1.02 ** i), withIt = months.map((_, i) => base * 1.02 ** i * (1 + on * Math.min(1, i / 3)));
      return [{ type: 'form', live: true, fields: [{ id: 'pace', label: 'How well the plans work', value: pace, options: Object.keys(speed) }] }, kpis(kpi('Sales now', h.big(base), 'a month'), kpi('In six months, no plans', h.big(plain[6]), 'a month'), kpi('In six months, with plans', h.big(withIt[6]), `Plans running: ${Object.keys(mine().plans).length}`)),
        ...(on ? [] : [{ type: 'note', text: 'Both lines match because no plan is running yet.', to: '#scale-plans', link: 'Start a plan' }]),
        { type: 'chart', title: 'Monthly sales', by: 'month', format: axis, dates: months, series: [{ name: 'With plans', color: 'var(--c1)', values: withIt }, { name: 'No plans', color: 'var(--c2)', values: plain, dash: true }] }];
    }, submit: (f) => { state.pick.pace = f.pace; } },

    'settings-profile': { name: 'Your account', view: () => { const u = owner(); return u ? [{ type: 'form', button: 'Save', fields: [{ id: 'name', label: 'Name', value: u.name, size: 24 }, { id: 'email', label: 'Email', value: u.email, size: 28 }, { id: 'phone', label: 'Phone', value: u.phone || '' }] }, { type: 'note', text: 'To change your brand, budget or products, go back to your setup.', to: 'journey.html#type', link: 'Open your setup' }] : [{ type: 'note', text: `This is the sample ${drop ? 'store' : 'brand'}.`, to: me() ? 'journey.html' : 'account.html', link: me() ? 'Open your setup' : 'Create an account' }]; },
      submit: (f) => { const u = owner(); if (!f.name.trim() || !f.email.trim()) return 'Enter a name and an email'; Object.assign(u, { name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim() }); save(); return 'Saved in this browser'; } },
  };
}
