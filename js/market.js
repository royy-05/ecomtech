// Competitor analysis and Beat competitors. Both dashboards have the same tabs. A dropshipper looks for products to add,
// and a brand looks for ways to beat its closest rivals. All market figures are samples worked out from the product names.
import * as D from './data.js';
import { me, save, inr } from './store.js';
import { category, finds, dropCost } from './catalog.js';
import { perform, takeBack } from './actions.js';

const drop = D.drop, kind = category(D.groupId), hash = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7), near = (t, lo, hi) => lo + (hash(t) % 1000) / 1000 * (hi - lo);
const low = (t) => t[0].toLowerCase() + t.slice(1);
const month = (i, style = 'long') => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + i, 1).toLocaleDateString('en-IN', { month: style }); };

// The assistant sets this, so a button here can ask it to propose the change.
let ask = () => {};
export const onAsk = (f) => { ask = f; };

/* ---- the market ---- */
export const RIVALS = [...kind.competitors, drop ? 'Other dropshipping stores' : 'New stores like yours'];
const own = () => D.products.map((p) => ({ name: p.name, type: p.type, price: p.price, cost: p.cost, p }));
const fresh = () => finds(D.groupId).filter(([n]) => !D.products.some((p) => p.name === n)).map(([name, type, price, cost]) => ({ name, type, price, cost: drop ? dropCost(cost) : cost, p: null }));
export function marketProducts() {
  return [...own(), ...fresh()].map((x) => {
    const grow = Math.round(near(`${x.name}g`, x.p ? -14 : 8, x.p ? 38 : 64)), sellers = Math.round(near(`${x.name}s`, 6, 58)), sold = Math.round(near(`${x.name}m`, 240, 2600) / 10) * 10, left = D.left(x.price, x.cost);
    const advice = x.p ? 'Selling' : left >= 90 && sellers < 42 ? 'Test it' : 'Skip';
    return { ...x, grow, sellers, sold, left, advice, trend: grow > 8 ? 'Rising' : grow < -3 ? 'Falling' : 'Steady', crowd: sellers < 20 ? 'Few sellers' : sellers < 40 ? 'Some sellers' : 'Crowded',
      why: x.p ? 'Already in your list' : advice === 'Test it' ? `Searches are up ${grow}% and each order leaves about ${inr(left)}` : left < 90 ? `Each order leaves only ${inr(left)}` : `${sellers} sellers already offer it` };
  }).sort((a, b) => b.sold - a.sold);
}
// Lowest price a rival asks for the same kind of product, and how high each side shows up.
export function priceWatch() {
  return D.products.map((p, i) => { const theirs = Math.round((p.list * near(p.name, 0.84, 1.17)) / 10) * 10 - 1, rival = RIVALS[hash(p.name) % 3], gap = p.price / theirs - 1, mine = 3 + (hash(`${p.name}r`) % 12), them = 1 + (hash(`${p.name}t`) % 9); return { p, i, theirs, rival, gap, mine, them: them === mine ? them + 1 : them, status: gap > 0.03 ? 'You cost more' : gap < -0.03 ? 'You cost less' : 'Same price' }; });
}
export function visibility() {
  const you = Math.round(near(D.brand, drop ? 4 : 9, drop ? 9 : 17)), rest = [0.4, 0.29, 0.2, 0.11].map((s) => Math.round((100 - you) * s));
  rest[0] += 100 - you - rest.reduce((t, x) => t + x, 0);
  return [['You', you], ...RIVALS.map((r, i) => [r, rest[i]])].sort((a, b) => b[1] - a[1]);
}
export const complaints = () => {
  const first = { home: 'Arrives broken', wellness: 'No proof that it works', pets: 'Wrong size', fashion: 'Colour looks different from the photo', beauty: 'Doesn’t suit my skin', food: 'Not fresh' }[kind.id];
  const fix = { home: 'Show the packing in a short video and replace broken pieces free', wellness: 'Add test reports and a clear list of what is inside', pets: 'Add a size chart with real pets', fashion: 'Add daylight photos and one plain video', beauty: 'Add a skin-type guide and small trial packs', food: 'Print the packing date on the page and on the box' }[kind.id];
  return [[first, 31, fix], ['Late delivery', 24, 'Show the delivery date next to the price'], ['No reply from the seller', 18, 'Answer on WhatsApp within an hour'], ['Hard to return', 15, 'Write the return steps in three lines on each product page'], ['Costs more than it is worth', 12, 'Sell a set of two at a small saving']];
};
export const rivalAds = () => {
  const p = [...D.products].sort((a, b) => b.sold - a.sold);
  return RIVALS.map((r, i) => ({ r, p: p[i], ad: ['Short video, product in use', 'Festival price banner', 'Buyer review video', 'Before and after photos'][i], offer: ['Free delivery', '15% off the first order', 'Buy two, save 10%', 'Free gift above ₹999'][i], days: [46, 12, 31, 8][i] }));
};
// Months when buyers spend more, by calendar month.
const EVENTS = { 0: ['New Year and Republic Day sales', 62], 1: ['Valentine’s Day', 66], 2: ['Holi', 71], 3: ['Summer starts', 58], 4: ['Mother’s Day', 64], 5: ['Mid-year sales', 55], 6: ['Rains, slower month', 47], 7: ['Raksha Bandhan and Independence Day', 78], 8: ['Early festive season', 82], 9: ['Navratri and Diwali shopping', 97], 10: ['Wedding season', 88], 11: ['Christmas gifting', 80] };
export const timing = () => Array.from({ length: 6 }, (_, i) => { const m = (new Date().getMonth() + i) % 12, [name, demand] = EVENTS[m]; return { month: month(i), name, demand, start: i ? `Start ads in mid ${month(i - 1)}` : 'Running now' }; });

/* ---- buttons ---- */
const add = (x) => () => { const a = perform('add', { name: x.name, type: x.type, price: x.price, cost: x.cost }); return { text: `${x.name} added to your ${drop ? 'store' : 'range'} (demo)`, undo: () => takeBack(a.id) }; };
const match = (w) => ({ kind: 'price', args: { id: w.p.id, price: w.theirs } });
const adFor = (p, name = `Beat rivals: ${p.name}`) => ({ kind: 'campaign', args: { platform: 'meta', name, id: p.id, daily: drop ? 500 : 1200 } });
const canAd = (name) => !D.metaCampaigns.some((c) => c[0] === name);

// Moves a dropshipper to the start-a-brand path with the winning product already chosen.
export const winner = () => [...D.products].filter((p) => D.kindOf(p)).sort((a, b) => b.sold - a.sold)[0];
export function makeBrand(sure = true) {
  const u = D.owner(), w = winner();
  if (!u) { location.href = 'account.html'; return; }
  if (sure && !confirm(`Move to the start-a-brand path with ${w.name}? You will choose packaging next, and your dashboard becomes the brand dashboard.`)) return;
  u.type = 'new'; u.prefs = { ...u.prefs, model: 'Hold my own stock' }; u.pick = { category: D.groupId, products: [w.name] };
  // The brand dashboard has other prices and orders, so the old actions and chat don't carry over.
  ['supply', 'call', 'proposal', 'build', 'acts', 'chat', 'growth', 'plans'].forEach((k) => delete u[k]);
  u.done = { type: true, prefs: true, research: true, pick: true }; save();
  location.href = 'journey.html#supply';
}
export const brandCard = () => { const w = drop && winner(); return w ? [{ type: 'cards', title: 'Ready for your own brand?', items: [{ from: 'Next level', title: `Turn “${w.name}” into your own brand`, text: 'Your logo and packaging on a product that already sells. Buying in bulk also costs less for each piece.', facts: [['Sold in 30 days', String(w.sold)], ['Extra profit', `about ${inr(w.cost - Math.round(w.cost / 1.25))} an order`]], actions: [{ label: me() && D.owner() ? 'Start my brand' : 'Create an account', run: () => makeBrand() }] }] }] : []; };

/* ---- advice: each card has one button that lets the assistant make the change ---- */
export function moves() {
  const watch = priceWatch(), dear = watch.filter((w) => w.gap > 0.03 && D.left(w.theirs, w.p.cost) > 0).sort((a, b) => b.p.sold - a.p.sold)[0], cheap = watch.filter((w) => w.gap < -0.06).sort((a, b) => a.gap - b.gap)[0], find = marketProducts().filter((x) => x.advice === 'Test it').sort((a, b) => b.left - a.left)[0], top = rivalAds()[0], out = [], bad = complaints()[0];
  if (find) out.push({ id: `find-${find.name}`, from: drop ? 'Top product' : 'Gap in your range', title: `${drop ? 'Test' : 'Add'} ${low(find.name)}`, text: `${find.why}. ${find.crowd}.`, facts: [['Sell for', inr(find.price)], ['Profit', `${inr(find.left)} an order`]], label: drop ? 'Add to my store' : 'Add to my range', act: { kind: 'add', args: { name: find.name, type: find.type, price: find.price, cost: find.cost } } });
  if (dear) out.push({ id: `price-${dear.p.id}`, from: 'Price', title: `Match the price of ${low(dear.p.name)}`, text: `${dear.rival} ask ${inr(dear.theirs)}. You ask ${inr(dear.p.price)}, which is ${Math.round(dear.gap * 100)}% more.`, facts: [['Profit after', `${inr(D.left(dear.theirs, dear.p.cost))} an order`], ['Sold in 30 days', String(dear.p.sold)]], label: 'Fix this', act: match(dear) });
  if (cheap) { const to = Math.round((cheap.p.price * 1.06) / 10) * 10 - 1; if (to > cheap.p.price) out.push({ id: `raise-${cheap.p.id}`, from: 'Price', title: `Ask a little more for ${low(cheap.p.name)}`, text: `The lowest rival price is ${inr(cheap.theirs)}. You ask ${inr(cheap.p.price)}, so you can earn more and still be cheaper.`, facts: [['New price', inr(to)], ['Extra profit', `${inr(D.left(to, cheap.p.cost) - D.left(cheap.p.price, cheap.p.cost))} an order`]], label: 'Fix this', act: { kind: 'price', args: { id: cheap.p.id, price: to } } }); }
  if (canAd(`Beat rivals: ${top.p.name}`)) out.push({ id: 'ad', from: 'Ads', title: `Answer their longest-running ad`, text: `${top.r} have run “${top.ad}” for ${top.days} days. An ad that runs that long usually makes money.`, facts: [['Your product', top.p.name], ['Their offer', top.offer]], label: 'Make my version', act: adFor(top.p) });
  out.push({ id: 'complaint', from: 'Buyer reviews', title: `Win on “${low(bad[0])}”`, text: `${bad[1]}% of poor reviews of rivals say this. ${bad[2]}.`, facts: [['Work', 'Product page'], ['Cost', 'None']], label: 'How do I do this?', say: `How do I fix “${bad[0]}”?` });
  return out;
}
// Asks the assistant in the chat panel, which shows the profit check and waits for approval.
const button = (m) => ({ label: m.label, run: () => { ask(m.act || m.say); } });

export function market({ kpis, kpi, col, money, count, status, num, pct }) {
  const strong = (l, f) => col(l, f, { kind: 'strong' }), note = { type: 'note', text: 'Sample figures. Rivals are shown by type, because no real shop is checked in this demo.' };
  const per = (n) => `${n > 0 ? '+' : ''}${n}%`;
  return {
    'market-trends': { name: 'Market trends', about: `What people are buying in ${D.group.toLowerCase()}. All sales outside your store are estimates.`, view: () => {
      const l = marketProducts(), up = l.filter((x) => x.trend === 'Rising').length, now = new Date(), dates = Array.from({ length: 12 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 11 + i, 1)), year = (d, s) => Math.round(EVENTS[d.getMonth()][1] * s * (kind.demand / 80));
      return [kpis(kpi('Demand', `${kind.demand} of 100`), kpi('Searches', per(Math.round(near(`${kind.id}y`, 9, 27))), 'against last year', 'up'), kpi('Competition', kind.rivals), kpi('Products rising', `${up} of ${l.length}`)),
        { type: 'chart', title: 'How much people search, month by month', by: 'month', format: (v) => String(Math.round(v)), dates, series: [{ name: 'This year', color: 'var(--c1)', values: dates.map((d, i) => year(d, 0.93 + i * 0.012)) }, { name: 'Last year', color: 'var(--c2)', dash: true, values: dates.map((d) => year(d, 0.84)) }] },
        { type: 'table', title: 'Products in this market', rows: l, search: 'Search products', filter: { label: 'All', value: (x) => x.trend }, download: true, cols: [strong('Product', (x) => x.name), col('Type', (x) => x.type), count('Searches', (x) => x.grow, per), count('Sold in a month', (x) => x.sold), col('Sellers', (x) => x.crowd, { sort: (x) => x.sellers }), status((x) => x.trend)] }];
    } },
    'market-edge': { name: 'Market edge', about: drop ? 'Gaps you can use: few sellers, good profit and growing searches.' : 'What rivals leave open, and what you can do about it.', view: () => {
      const gaps = marketProducts().filter((x) => !x.p).sort((a, b) => b.left - a.left).slice(0, 3), c = complaints();
      return [{ type: 'cards', title: 'Products with room', empty: 'You already sell every product with room.', items: gaps.map((x) => ({ from: x.crowd, title: x.name, text: `${x.why}.`, status: x.advice, facts: [['Searches', per(x.grow)], ['Profit', `${inr(x.left)} an order`]], actions: [{ label: drop ? 'Add to my store' : 'Add to my range', run: add(x) }] })) },
        { type: 'cards', title: 'Things rivals do badly', items: c.slice(0, 3).map((x) => ({ from: `${x[1]}% of poor reviews`, title: x[0], text: `${x[2]}.`, facts: [], actions: [{ label: 'How do I do this?', quiet: true, run: () => { ask(`How do I fix “${x[0]}”?`); } }] })) }, note];
    } },
    'market-reviews': { name: 'What buyers say', about: 'Why people leave poor reviews for rivals. Sample of 400 reviews.', view: () => [{ type: 'bars', title: 'Reasons in poor reviews', items: complaints().map((x) => [x[0], x[1], `${x[1]}%`]) }, { type: 'table', title: 'What to do about each one', rows: complaints(), cols: [strong('Complaint', (x) => x[0]), count('Share', (x) => x[1], (n) => `${n}%`), col('Your answer', (x) => x[2])] }] },
    'market-timing': { name: 'Best time to sell', about: 'Demand in the next six months, from 0 to 100.', view: () => { const t = timing(), best = [...t].sort((a, b) => b.demand - a.demand)[0]; return [kpis(kpi('Busiest month ahead', best.month, best.name), kpi('Demand then', `${best.demand} of 100`), kpi(drop ? 'Test products' : 'Order stock', best.start === 'Running now' ? 'Now' : 'Six weeks before')), { type: 'bars', title: 'Demand by month', items: t.map((x) => [x.month, x.demand, String(x.demand)]) }, { type: 'table', rows: t, cols: [strong('Month', (x) => x.month), col('What is on', (x) => x.name), count('Demand', (x) => x.demand), col('Ads', (x) => x.start)] }]; } },

    'beat-products': { name: 'Top products', about: drop ? 'What sells most in your category now. Add one and it goes live in your store.' : 'What sells most in your category, and what is missing from your range.', view: () => {
      const l = marketProducts();
      return [kpis(kpi('Products checked', String(l.length)), kpi(drop ? 'Worth testing' : 'Worth adding', String(l.filter((x) => x.advice === 'Test it').length)), kpi('Best profit', inr(Math.max(...l.filter((x) => !x.p).map((x) => x.left), 0)), 'an order, not in your list yet')),
        { type: 'table', rows: l, search: 'Search products', filter: { label: 'All', value: (x) => x.advice }, download: true, open: (x) => ({ title: x.name, facts: [['Advice', x.advice], ['Reason', x.why], ['Sold in a month', `${num(x.sold)} (estimate)`], ['Sellers', String(x.sellers)], ['Searches', per(x.grow)], ['Selling price', inr(x.price)], [drop ? 'Supplier price' : 'Buying cost', inr(x.cost)], ['Profit after delivery, returns and ads', inr(x.left)]] }),
          cols: [strong('Product', (x) => x.name), count('Sold in a month', (x) => x.sold), count('Sellers', (x) => x.sellers), money('Price', (x) => x.price), money(drop ? 'Supplier price' : 'Buying cost', (x) => x.cost), money('Profit', (x) => x.left), status((x) => x.advice)], actions: (x) => (x.p ? [] : [{ label: drop ? 'Add to my store' : 'Add to my range', run: add(x) }]) }, ...brandCard()];
    } },
    'beat-visibility': { name: 'Market visibility', about: 'Out of 100 times buyers see a shop in your category, how often it is yours.', view: () => { const v = visibility(), w = priceWatch(); return [kpis(kpi('You are seen', `${v.find((x) => x[0] === 'You')[1]}%`, 'of the time'), kpi('Your place', `${v.findIndex((x) => x[0] === 'You') + 1} of ${v.length}`), kpi('You rank higher for', `${w.filter((x) => x.mine < x.them).length} of ${w.length}`, 'products')), { type: 'bars', title: 'Share of views', items: v.map(([n, s]) => [n, s, `${s}%`]) },
      { type: 'table', title: 'Place in search results', rows: w, filter: { label: 'All', value: (x) => (x.mine < x.them ? 'You rank higher' : 'They rank higher') }, cols: [strong('Product', (x) => x.p.name), count('You', (x) => x.mine), count('Closest rival', (x) => x.them), col('Rival', (x) => x.rival), status((x) => (x.mine < x.them ? 'You rank higher' : 'They rank higher'))], actions: (x) => (x.mine < x.them || !canAd(`Beat rivals: ${x.p.name}`) ? [] : [{ label: 'Fix this', run: () => { ask(adFor(x.p)); } }]) }, note]; } },
    'beat-prices': { name: 'Prices', title: 'Your prices against rivals', view: () => { const w = priceWatch(), dear = w.filter((x) => x.gap > 0.03).length; return [kpis(kpi('You cost more', String(dear), 'products'), kpi('You cost less', String(w.filter((x) => x.gap < -0.03).length), 'products'), kpi('Average gap', per(Math.round(w.reduce((t, x) => t + x.gap, 0) / w.length * 100)), 'against the lowest price')),
      { type: 'table', rows: w, search: 'Search products', filter: { label: 'All', value: (x) => x.status }, download: true, cols: [strong('Product', (x) => x.p.name), money('Your price', (x) => x.p.price), money('Lowest rival price', (x) => x.theirs), col('Rival', (x) => x.rival), money('Profit if you match', (x) => D.left(x.theirs, x.p.cost)), status()], actions: (x) => (x.gap > 0.03 ? [{ label: 'Match price', run: () => { ask(match(x)); } }] : []) }, note]; } },
    'beat-ads': { name: 'Ads and offers', title: 'Rival ads and offers', about: 'An ad that runs for a month or more is usually making money.', view: () => [{ type: 'table', rows: rivalAds(), cols: [strong('Rival', (x) => x.r), col('Ad', (x) => x.ad), col('Product like yours', (x) => x.p.name), col('Offer', (x) => x.offer), count('Running for', (x) => x.days, (n) => `${n} days`)], actions: (x) => (canAd(`Beat rivals: ${x.p.name}`) ? [{ label: 'Make my version', run: () => { ask(adFor(x.p)); } }] : []) }, note] },
    'beat-plan': { name: 'What to do', title: 'How to beat them', about: 'Each button opens your AI manager. It shows the profit first and waits for your approval.', view: () => [{ type: 'cards', empty: 'Nothing to fix right now.', items: moves().map((m) => ({ ...m, actions: [button(m)] })) }, note] },
  };
}
