// The AI manager in both dashboards: a chat with an avatar that shows any figure and makes changes after approval.
// It is a set of rules that look for words in the question. It is not a real AI, and nothing is sent anywhere.
import * as D from './data.js';
import { esc } from './markdown.js';
import { inr, rupees, save } from './store.js';
import { creators as POOL } from './catalog.js';
import { redraw } from './shell.js';
import { menus, tabs, state } from './tabs.js';
import { waiting, PLANS } from './more.js';
import { kinds, perform, takeBack, history, toShip, risky, safe, riskAt, camps, findCamp, campFigures } from './actions.js';
import { onAsk, moves, marketProducts, priceWatch, complaints, makeBrand, winner } from './market.js';

const NAME = 'Mira', drop = D.drop, mine = D.mine, sum = (l, f) => l.reduce((t, x) => t + f(x), 0);
const big = (n) => { const a = Math.abs(n), s = n < 0 ? '-' : ''; return a >= 1e7 ? `${s}₹${(a / 1e7).toFixed(2)} crore` : a >= 1e5 ? `${s}₹${(a / 1e5).toFixed(1)} lakh` : inr(n); };
const num = (n) => Math.round(n).toLocaleString('en-IN'), pc = (n) => `${Math.round(n * 100)}%`, s = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const names = { meta: 'Meta Ads', google: 'Google Ads' };

/* ---- reading the question ---- */
const clean = (t) => t.toLowerCase().replace(/(\d),(?=\d)/g, '$1').replace(/[“”"'’?!,:]|\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
const SMALL = new Set(['the', 'my', 'a', 'an', 'to', 'for', 'of', 'on', 'in', 'and', 'set', 'pack', 'test', 'beat', 'rivals', 'winner', 'search', 'box', 'product', 'new', 'buyers', 'did', 'not', 'buy', 'but']);
const words = (t) => clean(t).split(' ').filter((w) => w.length > 2 && !SMALL.has(w));
// Finds the item whose name shares most words with the question. A name with two or more words needs at least half of them.
function find(list, name, q) {
  const said = new Set(clean(q).split(' ').flatMap((w) => [w, w.replace(/s$/, '')])); let best = null, top = 0;
  list.forEach((x) => { const w = words(name(x)), hit = w.filter((k) => said.has(k) || said.has(k.replace(/s$/, ''))).length, score = w.length ? hit / w.length : 0; const whole = clean(q).includes(clean(name(x))) ? 1 : 0; if (score + whole > top && score >= 0.5) { best = x; top = score + whole; } });
  return best;
}
const product = (q) => find(D.products, (p) => p.name, q);
const allCamps = () => ['meta', 'google'].flatMap((platform) => camps(platform).map((c) => ({ platform, c, ...campFigures(platform, c) })));
const campaign = (q) => find(allCamps(), (x) => x.c[0], q);
const back = (x) => (x.spend ? x.sales / x.spend : 0);
const percent = (q) => { const m = q.match(/(\d+(?:\.\d+)?)\s*(%|percent|per cent)/i); return m ? Number(m[1]) : 0; };
// The amount in a sentence, without order numbers, percentages or counts of days.
const amount = (q) => rupees(q.replace(/#\d+/g, ' ').replace(/\d+(?:\.\d+)?\s*(%|percent|per cent|days?|weeks?|units?|pieces?)/gi, ' ').replace(/₹\s*/g, ' '));
const span = (q) => (/today|right now/.test(q) ? 1 : /week|7 days/.test(q) ? 7 : /90|quarter|three months|3 months/.test(q) ? 90 : 30);
const spanName = (n) => (n === 1 ? 'today' : `the last ${n} days`);

/* ---- answers. An answer is plain data, so the chat can be saved: text, facts, bars, rows, cards, link and next questions ---- */
const profit = (l) => sum(l, (d) => d.sales - d.returns - d.cost - d.freight - d.meta - d.google);
const change = (now, was) => { const p = Math.round((now / was - 1) * 100); return p ? [`${p > 0 ? 'Up' : 'Down'} ${Math.abs(p)}%`, p > 0 ? 'up' : 'down'] : ['No change', '']; };
const card = (kind, args) => { const v = kinds[kind].show(args); return { kind, args, title: v.title, text: v.text, facts: v.facts, warn: v.warn || '', state: 'waiting' }; };
const offer = (text, kind, args, more = {}) => ({ text, cards: [card(kind, args)], ...more });
const idea = (id) => waiting().find((x) => x.id === id);

// Any tab of the dashboard as a short chat answer.
function fromTab(id, days = 30) {
  const t = tabs[id], was = state.range; let blocks;
  state.range = days; try { blocks = t.view(); } finally { state.range = was; }
  const flat = blocks.flatMap((b) => (b.type === 'two' ? b.items : b.type === 'area' ? b.body : [b])), out = { to: id, link: `Open ${t.name}` };
  const k = flat.find((b) => b.type === 'kpis' || b.type === 'explore'), l = flat.find((b) => b.type === 'table' && b.rows.length), b = flat.find((x) => x.type === 'bars'), c = flat.find((x) => x.type === 'cards' && x.items.length);
  if (k) out.facts = k.items.slice(0, 4).map((x) => [x.label, x.value, x.sub || '', x.tone || '']);
  if (l) {
    const [first, ...rest] = l.cols, end = rest.find((x) => x.kind === 'status') || rest.find((x) => x.right) || rest.at(-1), others = rest.filter((x) => x !== end).slice(0, 3);
    out.rows = l.rows.slice(0, 5).map((r) => [String(first.value(r)), others.map((x) => `${x.label}: ${x.value(r)}`).join(', '), end ? String(end.value(r)) : '']);
    out.more = Math.max(0, l.rows.length - 5);
  } else if (b) out.bars = b.items.slice(0, 6).map((x) => [x[0], x[1] / (b.max || Math.max(...b.items.map((y) => y[1]))), x[2]]);
  else if (c) out.rows = c.items.slice(0, 5).map((x) => [x.title, x.text, x.status || '']);
  if (!k && !l && !b && !c) out.text = blocks.find((x) => x.type === 'note')?.text || blocks.flatMap((x) => (x.type === 'cards' ? [x.empty] : x.type === 'table' ? [x.empty] : [])).filter(Boolean)[0] || 'This page has nothing in it yet.';
  return out;
}
const show = (id, text, more = {}, days = 30) => { const a = fromTab(id, days); return { ...a, ...more, text: [text, a.text].filter(Boolean).join(' ') }; };

function overview(days) {
  const a = D.days.slice(-days), b = D.days.slice(-2 * days, -days), sales = (l) => sum(l, (d) => d.sales), ads = (l) => sum(l, (d) => d.meta + d.google), p = profit(a);
  return { text: `${big(sales(a))} in sales ${days === 1 ? 'today' : `in ${spanName(days)}`}, and ${big(p)} is left as profit after costs.`, facts: [['Sales', big(sales(a)), ...change(sales(a), sales(b))], ['Orders', num(sum(a, (d) => d.orders)), ...change(sum(a, (d) => d.orders), sum(b, (d) => d.orders))], ['Ad spend', big(ads(a)), change(ads(a), ads(b))[0], ''], ['Profit', big(p), ...change(p, profit(b))]],
    bars: [['Product cost', 'cost'], ['Ads', (d) => d.meta + d.google], ['Returns', 'returns'], ['Delivery', 'freight']].map(([n, k]) => { const v = sum(a, typeof k === 'string' ? (d) => d[k] : k) / sales(a); return [n, v, pc(v)]; }).concat([['Profit', Math.max(0, p / sales(a)), pc(p / sales(a))]]), to: 'finance-profit', link: 'Open Profit and loss', say: ['Why did my profit change?', 'What should I do today?'] };
}
function reasons(q) {
  const a = D.days.slice(-7), b = D.days.slice(-14, -7), diff = (f) => sum(a, f) - sum(b, f), list = [['Sales', diff((d) => d.sales)], ['Product cost', -diff((d) => d.cost)], ['Ads', -diff((d) => d.meta + d.google)], ['Returns', -diff((d) => d.returns)], ['Delivery', -diff((d) => d.freight)]].sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])), total = sum(list, (x) => x[1]), weak = allCamps().filter((x) => x.spend && x.c[3] === 'Active').sort((x, y) => back(x) - back(y))[0];
  const costs = list.filter((x) => (total < 0 ? x[1] < 0 : x[1] > 0)), top = costs[0];
  return { text: `${/drop|down|fall|low|less/.test(q) && total > 0 ? 'It didn’t fall this week. ' : ''}Profit is ${total < 0 ? 'down' : 'up'} ${inr(Math.abs(total))} against the week before. ${top ? `The biggest reason is ${top[0].toLowerCase()}, which ${top[1] < 0 ? 'took away' : 'added'} ${inr(Math.abs(top[1]))}.` : ''}`, rows: list.map(([n, v]) => [n, v < 0 ? 'Lowered profit' : 'Raised profit', `${v > 0 ? '+' : ''}${inr(v)}`]), to: 'finance-profit', link: 'Open Profit and loss', ...(weak ? { cards: [card('power', { platform: weak.platform, name: weak.c[0], on: false })] } : {}), say: ['What should I do today?'] };
}
const failed = () => D.orders.filter((o) => o.status === 'Failed delivery');
// The most useful things to do now, each one ready to approve.
function today() {
  const list = [];
  if (safe().length) list.push(card('ship', { ids: safe().map((o) => o.id) }));
  if (failed().length) list.push(card('retry', { ids: failed().map((o) => o.id) }));
  waiting().filter((x) => !x.creator).slice(0, 2).forEach((x) => list.push(card('idea', { id: x.id })));
  if (!list.length) return { text: 'Nothing urgent. Orders, stock and ads look fine.', say: ['How do I beat my competitors?', 'What is trending?'] };
  return { text: `${s(list.length, 'thing')} to do first. I’ll make each change after you approve it.`, cards: list, say: list.length > 1 ? ['Approve all', 'How do I beat my competitors?'] : ['How do I beat my competitors?'] };
}

function productInfo(p) {
  const w = priceWatch().find((x) => x.p === p), stock = D.daysLeft(p);
  return { text: `${p.name} sells for ${inr(p.price)}. Each order leaves about ${inr(D.left(p.price, p.cost))} after buying, delivery, returns and ads.`, facts: [['Sold in 30 days', num(p.sold)], [drop ? 'At supplier' : 'In stock', num(p.stock), stock === Infinity ? 'no sales yet' : `about ${s(stock, 'day')}`, stock < 7 ? 'down' : ''], [drop ? 'Supplier price' : 'Cost', inr(p.cost)], ['Lowest rival price', inr(w.theirs), w.status]], to: 'store-products', link: 'Open Products', say: [w.gap > 0.03 ? `Match the price of ${p.name}` : `Create a campaign for ${p.name}`, drop ? `Switch supplier for ${p.name}` : `Reorder ${p.name}`] };
}
function orderInfo(o) {
  return { text: `Order #${o.id} is ${o.status === 'To ship' ? 'waiting to ship' : o.status.toLowerCase()}.`, rows: [['Customer', o.name, `${o.city} ${o.pin}`], ['Product', o.product.name, o.qty > 1 ? `${o.qty} units` : '1 unit'], ['Payment', o.pay, inr(o.amount)], ['Tracking number', '', o.awb || 'Not shipped yet']], to: 'store-orders', link: 'Open Orders', ...(o.status === 'To ship' ? { cards: [card('ship', { ids: [o.id] })] } : o.status === 'Failed delivery' ? { cards: [card('retry', { ids: [o.id] })] } : {}) };
}
function adsInfo(platform) {
  const l = allCamps().filter((x) => !platform || x.platform === platform).sort((a, b) => back(b) - back(a)), on = l.filter((x) => x.spend), best = on[0], worst = on.at(-1);
  return { text: `“${best.c[0]}” earns the most, ₹${back(best).toFixed(2)} for each ₹1. “${worst.c[0]}” earns the least, ₹${back(worst).toFixed(2)}.`, rows: l.map((x) => [x.c[0], `${names[x.platform]}, ${inr(x.daily)} a day, ${x.spend ? `₹${back(x).toFixed(2)} back for each ₹1` : 'no spend yet'}`, x.c[3]]), to: `${platform || 'meta'}-campaigns`, link: 'Open campaigns', say: [`Pause ${worst.c[0]}`, `Raise the budget of ${best.c[0]} by 20%`, 'Give me a campaign strategy'] };
}
const bestFor = () => [...D.products].filter((p) => p.stock >= 20).sort((a, b) => b.sold * D.left(b.price, b.cost) - a.sold * D.left(a.price, a.cost))[0] || D.products[0];
const daily = () => (drop ? 500 : Math.max(500, Math.round((sum(D.days.slice(-30), (d) => d.meta) / 30) * 0.15 / 100) * 100));
function newCampaign(q, p = product(q) || bestFor()) {
  const platform = /google|shopping|search/.test(q) ? 'google' : 'meta', base = `${drop ? 'Test' : 'New buyers'}: ${p.name}`; let name = base, i = 2;
  while (findCamp({ platform, name })) name = `${base} ${i++}`;
  const said = amount(q);
  return card('campaign', { platform, name, id: p.id, daily: said >= 100 ? Math.min(said, 200000) : daily() });
}
function strategy(q) {
  const p = product(q) || bestFor(), room = Math.max(0, p.price - p.cost - 71 - p.price * (drop ? 0.11 : 0.085)), d = amount(q) >= 100 ? amount(q) : daily();
  return { text: `Lead with ${p.name}. ${product(q) ? 'Here is the plan for it.' : 'It has stock and leaves the most profit.'} One sale can cost up to ${inr(room)} in ads before you lose money.`, rows: [['Days 1 to 3', `Two short videos, ${inr(d)} a day, new buyers aged 22 to 44`, inr(d * 3)], ['Days 4 to 7', 'Keep the better video and stop the other', inr(d * 4)], ['Days 8 to 14', 'Add people who viewed but did not buy, and raise the budget by 20%', inr(d * 1.2 * 7)], ['Stop if', `${inr(room * 2)} is spent with no sale`, '']], cards: [newCampaign(q, p)] };
}
const HELP = () => ({ text: `I can show any number in this dashboard and make changes for you. Try one of these.`, say: ['How is my business doing?', drop ? 'Send my orders to the supplier' : 'Ship all orders', 'What should I do today?', 'Give me a campaign strategy', drop ? 'Find me a winning product' : 'How do I beat my competitors?', 'What is running out of stock?'] });

/* ---- things to do ---- */
const last = () => mine().chat.at(-1);
const open = () => (last()?.who === 'mira' ? (last().cards || []).filter((c) => c.state === 'waiting') : []);
function doing(q, raw) {
  const order = raw.match(/#?\b(5[34]\d\d)\b/), o = order && D.orders.find((x) => x.id === +order[1]), pct = percent(raw), p = product(q), c = campaign(q);
  if (/stop (all|every)|stop making changes|turn (yourself|ai) off/.test(q)) { mine().stopped = true; save(); return { text: 'All changes are stopped. I’ll still answer questions. You can switch me back on at the top of this chat.' }; }
  if (/start making changes|turn (yourself|ai) on|resume changes/.test(q)) { mine().stopped = false; save(); return { text: 'I can make changes again, after you approve each one.' }; }
  if (/turn .*(into|to) .*brand|(start|make|create|build) (my|a|an|our)( own)? brand/.test(q)) return drop ? { text: `${winner().name} is your best seller, so it is the safest one to put your name on. You choose packaging next, and your dashboard becomes the brand dashboard.`, go: 'brand', say: ['Which products sell best?'] } : { text: 'You are on the brand dashboard already. Your setup has the logo, colours and packaging.', href: 'journey.html', link: 'Open your setup' };

  if (/\b(confirm|verify)\b/.test(q) && /order|cash|cod/.test(q)) { const l = o ? [o] : risky(); return l.length && l[0].status === 'To ship' ? offer(`Cash orders above ${riskAt} are refused more often, so it is worth asking first.`, 'confirm', { ids: l.map((x) => x.id) }) : { text: 'No cash order needs a confirmation right now.', say: ['Ship all orders'] }; }
  if (/\b(retry|reattempt|re-attempt|try)\b.*(deliver|again|failed)|redeliver/.test(q)) { const l = o ? [o].filter((x) => x.status === 'Failed delivery') : failed(); return l.length ? offer('The courier could not deliver these the first time.', 'retry', { ids: l.map((x) => x.id) }) : { text: 'No failed deliveries are waiting.' }; }
  if (/^(please |can you |could you |will you )*(ship|dispatch|send|book)\b.*(order|supplier|pickup|parcel|all|everything|#?\d{4})|\b(ship|dispatch) (all|my|the|today|these|them|every)/.test(q) && !/reminder|creator|message|invite/.test(q)) {
    if (o) return o.status === 'To ship' ? offer(`Order #${o.id} is ready.`, 'ship', { ids: [o.id] }) : { text: `Order #${o.id} is already ${o.status.toLowerCase()}.` };
    if (!toShip().length) return { text: 'Every order is already shipped.', say: ['Show failed deliveries'] };
    const hold = risky().length;
    if (/anyway|every single|including/.test(q) || !hold) return offer(`${s(toShip().length, 'order')} ready to go.`, 'ship', { ids: toShip().map((x) => x.id) });
    if (!safe().length) return offer(`The ${s(hold, 'order')} left ${hold === 1 ? 'is a cash order' : 'are cash orders'} above ${riskAt}. Confirm first, because these are refused more often.`, 'confirm', { ids: risky().map((x) => x.id) }, { say: ['Ship them anyway'] });
    return offer(`${s(safe().length, 'order')} can go now. I’d hold back ${s(hold, 'cash order')} above ${riskAt} until the buyer confirms.`, 'ship', { ids: safe().map((x) => x.id) }, { say: ['Confirm the cash orders', 'Ship them anyway'] });
  }
  if (/\b(approve|accept)\b.*(return|refund)/.test(q)) { const l = D.returns.filter((r) => r.status === 'Requested'); return l.length ? offer(`${s(l.length, 'return')} waiting for you.`, 'refund', { ids: l.map((r) => r.o.id) }) : { text: 'No returns are waiting for approval.' }; }
  if (/\b(remind|recover|follow up|nudge)\b/.test(q)) { if (idea('carts')) return offer('These shoppers added products and stopped before paying.', 'idea', { id: 'carts' }); const at = D.checkouts.map((x, i) => [x, i]).filter(([x]) => x.status === 'Open').map(([, i]) => i); return at.length ? offer('These shoppers stopped before paying.', 'remind', { at }) : { text: 'Everyone who left at checkout has been reminded.' }; }

  const missing = !p && find(marketProducts().filter((x) => !x.p), (x) => x.name, q);
  if (missing && /campaign|\bads?\b|strategy/.test(q)) return offer(`${missing.name} is not in your ${drop ? 'store' : 'range'} yet. Add it first, then I can make the campaign.`, 'add', { name: missing.name, type: missing.type, price: missing.price, cost: missing.cost });
  if (/strategy|strategies|campaign plan|ad plan|plan .*(campaign|ads)/.test(q)) return strategy(q);
  if (/budget|spend/.test(q) && /(increase|raise|reduce|cut|lower|set|change|double|move|more|less|put)/.test(q) && !/expense/.test(q)) {
    const less = /reduce|cut|lower|less|decrease/.test(q), l = allCamps().filter((x) => x.spend && x.c[3] === 'Active' && (!/google/.test(q) || x.platform === 'google') && (!/meta|facebook/.test(q) || x.platform === 'meta')).sort((a, b) => back(b) - back(a)), t = c || (less ? l.at(-1) : l[0]), said = pct ? 0 : amount(q);
    if (!t) return { text: 'No campaign is running, so there is no budget to change.', say: ['Create a campaign'] };
    const to = said >= 50 ? Math.min(said, 1e6) : Math.max(100, Math.round(t.daily * (/double/.test(q) ? 2 : 1 + (less ? -1 : 1) * Math.min(90, pct || 20) / 100) / 10) * 10);
    return offer(c ? 'Here is what that does.' : `I picked “${t.c[0]}” because it earns ${less ? 'the least' : 'the most'} for each ₹1.`, 'budget', { platform: t.platform, name: t.c[0], daily: to });
  }
  if (/^(please |can you )*(pause|stop|resume|restart|start|turn off|turn on)\b/.test(q) && (c || /campaign|ads?\b/.test(q)) && !/^start (a|an|new)\b/.test(q)) {
    const on = /resume|restart|start|turn on/.test(q), l = allCamps().filter((x) => (x.c[3] === 'Active') !== on), t = c || (!on && l.filter((x) => x.spend).sort((a, b) => back(a) - back(b))[0]) || (on && l.length === 1 && l[0]);
    if (!t) return { text: l.length ? 'Which one?' : on ? 'No campaign is paused.' : 'No campaign is running.', say: l.slice(0, 5).map((x) => `${on ? 'Start' : 'Pause'} ${x.c[0]}`) };
    if ((t.c[3] === 'Active') === on) return { text: `“${t.c[0]}” is already ${on ? 'running' : 'paused'}.` };
    return offer(c ? 'Here is what that does.' : `“${t.c[0]}” earns the least for each ₹1, so I’d pause that one.`, 'power', { platform: t.platform, name: t.c[0], on });
  }
  if (/\b(create|make|launch|start|set ?up|setup|run|new|build)\b/.test(q) && /campaign|\bads?\b|advert/.test(q)) return { text: `${p ? '' : `I picked ${bestFor().name} because it has stock and leaves the most profit. `}It starts paused, so you can check it first.`, cards: [newCampaign(q)], say: ['Give me a campaign strategy'] };
  if (/(set|change|raise|increase|lower|reduce|drop|match|cut|make|update)\b/.test(q) && /price|cheaper/.test(q)) {
    if (!p) { const dear = priceWatch().filter((w) => w.gap > 0.03).slice(0, 4); return { text: 'Which product? These cost more than the lowest rival price.', say: (dear.length ? dear : priceWatch().slice(0, 4)).map((w) => `Match the price of ${w.p.name}`) }; }
    const w = priceWatch().find((x) => x.p === p), up = /raise|increase/.test(q), said = pct ? 0 : amount(q), to = /match/.test(q) ? w.theirs : said || Math.round(p.price * (1 + (up ? 1 : -1) * Math.min(80, pct || 10) / 100));
    if (to === p.price) return { text: `${p.name} already sells for ${inr(to)}.` };
    if (to <= p.cost) return { text: `${inr(to)} is below the ${inr(p.cost)} it costs you, so I won’t set that. ${inr(Math.ceil((p.cost + 71) / (drop ? 0.67 : 0.695) / 10) * 10 - 1)} is the lowest price that still earns something.`, say: [`Set the price of ${p.name} to ${Math.ceil((p.cost + 71) / (drop ? 0.67 : 0.695) / 10) * 10 + 9}`] };
    if (to > p.price * 5) return { text: `${inr(to)} is far above the ${inr(p.price)} it sells for now. Check the number and ask me again.` };
    return offer(`The lowest rival price is ${inr(w.theirs)}.`, 'price', { id: p.id, price: to });
  }
  if (/\b(end|stop|remove|cancel)\b.*(discount|code|coupon|offer)/.test(q)) { const l = D.discounts.filter((x) => x.status === 'Active'), t = l.find((x) => q.includes(x.code.toLowerCase())); return t ? offer('Buyers can’t use it after this.', 'endcode', { code: t.code }) : { text: l.length ? 'Which code?' : 'No discount is running.', say: l.map((x) => `End the code ${x.code}`) }; }
  if (/\b(create|make|add|give|start|run|launch|offer)\b.*(discount|coupon|code|sale)|\d+\s*% off|(discount|offer).*(prepaid|paying online)/.test(q)) {
    if (/prepaid|online|cash/.test(q) && idea('prepaid')) return offer('Paying online means fewer refused parcels.', 'idea', { id: 'prepaid' });
    const off = Math.round(pct) || 10; if (off > 90) return { text: 'Choose a discount of 90% or less.' };
    const own = raw.match(/\b(?=[A-Z0-9]*[A-Z])[A-Z0-9]{4,15}\b/)?.[0]; let code = own || `SAVE${off}`, i = 2; if (own && D.discounts.some((d) => d.code === own)) return { text: `${own} already exists.`, say: ['Show my discounts'] }; while (D.discounts.some((d) => d.code === code)) code = `SAVE${off}X${i++}`;
    return offer('Here is what it does to your profit.', 'discount', { code, off });
  }
  if (/\b(reorder|restock|order more|refill|buy more)\b|\border \d+|switch .*supplier|(change|new|another) supplier/.test(q)) {
    const t = p || [...D.products].sort((a, b) => D.daysLeft(a) - D.daysLeft(b))[0], n = raw.match(/\b(\d{1,5})\s*(?:units?|pieces?|more|of)\b/i), i = idea(`stock-${t.id}`);
    if (i && !n) return offer(p ? 'Here is what I suggest.' : `${t.name} is the most urgent.`, 'idea', { id: i.id });
    return offer(p ? 'Here is what that does.' : `${t.name} is the most urgent.`, 'stock', { id: t.id, units: n ? Math.min(20000, Math.max(1, +n[1])) : Math.max(20, Math.ceil((t.sold * 1.5) / 10) * 10), up: drop ? Math.max(5, Math.round(t.cost * 0.08)) : 0 });
  }
  const fresh = marketProducts().filter((x) => !x.p), f = find(fresh, (x) => x.name, q);
  if (/\badd\b/.test(q) && f) return offer(`${f.why}.`, 'add', { name: f.name, type: f.type, price: f.price, cost: f.cost });
  if (/\badd\b.*product|(find|give|show|suggest).*(winning|winner|new product|trending product|product to (sell|test))|what should i (sell|test)|winning product/.test(q)) { const l = fresh.sort((a, b) => (b.advice === 'Test it') - (a.advice === 'Test it') || b.left - a.left).slice(0, 3); return l.length ? { text: `${l[0].name} looks best. ${l[0].why}.`, rows: l.map((x) => [x.name, `${x.crowd}, searches ${x.grow > 0 ? 'up' : 'down'} ${Math.abs(x.grow)}%, ${inr(x.left)} profit an order`, x.advice]), cards: [card('add', { name: l[0].name, type: l[0].type, price: l[0].price, cost: l[0].cost })], say: l.slice(1).map((x) => `Add ${x.name}`), to: 'beat-products', link: 'Open Top products' } : { text: 'You already sell every product I would suggest.', to: 'beat-products', link: 'Open Top products' }; }
  if (/\b(invite|book|hire|contact)\b.*/.test(q) && (/creator|influencer|post/.test(q) || find(POOL, (x) => x.name, q))) { const near = POOL.filter((x) => x.category === D.group), t = find(POOL, (x) => x.name, q) || [...(near.length ? near : POOL)].sort((a, b) => b.react - a.react)[0]; return offer(`${t.react}% of their followers react to posts.`, 'creator', { who: t.id, id: (p || D.products[0]).id }); }
  if (/\b(add|record|log|note)\b.*(expense|rent|salary|salaries|shoot|cost|bill)|expense of/.test(q)) { const n = amount(q), what = clean(raw).replace(/\b(add|record|log|note|an?|the|my|expense|of|for|rs|rupees?|as|lakhs?|thousand|please)\b/g, ' ').replace(/₹?\s*\d+(\.\d+)?(\s*(k|l|cr))?\b/g, ' ').replace(/₹/g, '').replace(/\s+/g, ' ').trim(); return n ? offer('Here is what I’ll record.', 'expense', { what: (what || 'other').slice(0, 60), amount: n }) : { text: 'Tell me what it was for and how much, such as “Add expense rent 20,000”.' }; }
  if (/\b(start|begin|run)\b/.test(q)) { const t = find(PLANS, (x) => x.name, q); if (t) return mine().plans[t.id] ? { text: `“${t.name}” is already running.`, to: 'scale-plans', link: 'See growth plans' } : offer('Here is the plan.', 'plan', { id: t.id }); }
  return null;
}

/* ---- things to show: words to look for, the tab, and a first sentence ---- */
const INFO = [
  [/what (have|did) you (do|done|change)|action log|your actions|history/, 'growth-log', () => (history().length ? 'Everything I did after you approved it.' : '')],
  [/abandon|left (at|before)|checkouts?\b|carts?\b/, 'store-checkouts', () => 'People who stopped before paying.', ['Remind them on WhatsApp']],
  [/cod\b|cash on delivery|cash payment/, 'logistics-cod', () => 'Cash the courier collected for you.'],
  [/fail|ndr|could ?n.?t deliver|undelivered/, 'logistics-ndr', () => (failed().length ? `${s(failed().length, 'delivery', 'deliveries')} failed.` : ''), ['Try the failed deliveries again']],
  [/rto|came back|come back|coming back|returned to/, 'logistics-rto', () => 'Parcels that came back to you.', ['Offer a discount for paying online']],
  [/return|refund/, 'logistics-returns', () => 'Returns buyers asked for.', ['Approve the returns']],
  [/weight/, 'logistics-weight', () => 'Parcels where the courier charged extra for weight.'],
  [/(shipping|delivery|courier) (cost|charge|price|rate|fee)/, 'logistics-charges', () => 'What delivery costs you.'],
  [/pickup/, 'logistics-pickups', () => 'Your courier pickups.'],
  [/to ship|to send|not shipped|pending order|waiting order|unshipped/, 'logistics-ship', () => `${s(toShip().length, 'order')} waiting. ${risky().length ? `${s(risky().length, 'cash order')} should be confirmed first.` : ''}`, [drop ? 'Send my orders to the supplier' : 'Ship all orders']],
  [/track|on the way|in transit|out for delivery|where (is|are)/, 'logistics-tracking', () => 'Parcels on the way now.'],
  [/logistic|delivery|deliveries|shipping/, 'logistics-summary', () => 'How your deliveries are going.', ['Show failed deliveries']],
  [/rival.*(ad|offer)|(ad|offer)s?.*(rival|competitor)|competitor.*(ad|offer)/, 'beat-ads', () => 'Ads and offers your rivals run now.'],
  [/cheaper|(rival|competitor).*(price|cheap|cost)|(price|cheap).*(rival|competitor|other|market)|costs? more|price gap/, 'beat-prices', () => { const n = priceWatch().filter((w) => w.gap > 0.03).length; return `${s(n, 'product')} of yours cost${n === 1 ? 's' : ''} more than the lowest rival price.`; }],
  [/visib|share of|how often.*seen|market position|ranking against/, 'beat-visibility', () => 'How often buyers see you against your rivals.'],
  [/top (products?|sellers?) in|best products? in|products? in (the|my) (market|category)|market.*products?/, 'beat-products', () => 'What sells most in your category now.', ['Find me a winning product']],
  [/trend|demand/, 'market-trends', () => `Demand in ${D.group.toLowerCase()} and the products people look for.`, ['Find me a winning product', 'When should I sell more?']],
  [/edge|gap|opportunit/, 'market-edge', () => 'Openings your rivals leave.'],
  [/review|complain|buyers? (say|think|hate)/, 'market-reviews', () => `“${complaints()[0][0]}” is the most common complaint about rivals.`],
  [/festival|season|diwali|when should i|best time|best month/, 'market-timing', () => 'Busy months ahead.'],
  [/seo|keyword|google (rank|position|search)|rank on/, 'seo-keywords', () => 'Where you show up on Google.'],
  [/right now|live visitor|realtime|on (my|the) site/, 'analytics-live', () => 'A sample of the last 30 minutes.'],
  [/visit|traffic|where.*(come|coming) from/, 'analytics-traffic', () => 'Where your visitors come from.'],
  [/audience|age|cities|city|phone or/, 'analytics-audience', () => 'Who visits you.'],
  [/funnel|drop off|conversion/, 'analytics-journey', () => 'Where visitors stop on the way to buying.'],
  [/payout|bank|settle/, 'finance-payouts', () => 'Money on its way to your bank.'],
  [/expense/, 'finance-expenses', () => ''],
  [/profit|loss|margin|money left|costs?\b/, 'finance-profit', () => 'Where the money goes.', ['Why did my profit change?']],
  [/(stock|inventory|running (out|low)|run out|supplier)/, 'store-inventory', () => { const l = D.products.filter((p) => p.stock < 20); return l.length ? `${l.map((p) => p.name).join(', ')} ${l.length === 1 ? 'is' : 'are'} low or out${drop ? ' at your supplier' : ''}.` : 'Nothing is running low.'; }, [drop ? 'Switch supplier for the most urgent' : 'Reorder the most urgent']],
  [/best sell|sells? (best|most)|top products?|product sales|which products?/, 'analytics-products', () => { const p = [...D.products].sort((a, b) => b.sold * b.price - a.sold * a.price)[0]; return `${p.name} brings in the most.`; }],
  [/customers?|buyers?/, 'store-customers', () => 'Your best customers.'],
  [/discount|coupon|codes?\b/, 'store-discounts', () => 'Your discount codes.', ['Create a 10% discount']],
  [/orders?\b/, 'store-orders', () => `${s(toShip().length, 'order')} waiting to ship.`, [drop ? 'Send my orders to the supplier' : 'Ship all orders']],
  [/products?\b|catalog/, 'store-products', () => 'Your products.'],
  [/creator.*(result|sales|perform)/, 'creators-results', () => ''],
  [/creator|influencer/, 'creators-find', () => 'Creators for your category come first.', ['Invite the best creator']],
  [/forecast|six months|future/, 'scale-forecast', () => 'A simple estimate, not a promise.'],
  [/scale|grow faster|growth plan|expand/, 'scale-ready', () => 'Five checks before you grow.'],
  [/connect|shopify|integration/, 'settings-connections', () => 'No real account is linked in this demo.'],
  [/bill|subscription|my plan/, 'settings-billing', () => ''], [/team|staff access/, 'settings-team', () => 'Who can see this dashboard.'], [/alert|notif/, 'settings-alerts', () => 'Your alerts.'],
];
function answer(raw) {
  const q = clean(raw), pending = open();
  if (/^(approve|do|yes to|accept) (them |it )?(all|everything|both)\b|^all of them$/.test(q)) return pending.length ? { approve: pending } : { text: 'Nothing is waiting for your approval.' };
  if (/^(yes|yep|yeah|ok|okay|sure|approve|do it|go ahead|haan|confirm it|please do)( please| it| that)?$/.test(q)) return pending.length === 1 ? { approve: pending } : { text: pending.length ? 'More than one change is waiting. Approve them one by one, or say “Approve all”.' : 'Nothing is waiting for your approval.', keepCards: true };
  if (/^(no|nope|dismiss|cancel|not now|leave it|don t)( it| that| thanks| do it)?$/.test(q)) { pending.forEach((c) => { c.state = 'dismissed'; }); return { text: pending.length ? 'Left as it was.' : 'Okay.' }; }
  if (/^(undo|take (it|that) back|reverse)/.test(q)) { const a = history().find((x) => !x.undone); if (!a) return { text: 'There is nothing to undo.' }; return { undo: a.id }; }
  if (/^(hi|hello|hey|namaste|good (morning|evening|afternoon))\b/.test(q) && q.split(' ').length < 4) return { ...HELP(), text: 'Hello. What would you like to see or change?' };
  if (/^(thanks|thank you|great|nice|good|perfect)\b/.test(q) && q.split(' ').length < 4) return { text: 'Glad to help.', say: ['What should I do today?'] };
  if (/^help$|what can you do|who are you|how do you work|are you (real|human|a bot|ai)/.test(q)) return { ...HELP(), text: `I’m ${NAME}, the AI manager for ${D.brand}. In this demo I follow set rules on sample data. I can show any number here, and I make a change only after you approve it.` };
  const fix = q.match(/how do i fix (.+)/), bad = fix && complaints().find((x) => clean(x[0]) === fix[1].trim());
  if (bad) return { text: `${bad[1]}% of poor reviews of rivals say this. ${bad[2]}.`, rows: [['1', bad[2], ''], ['2', `Say it in the first line of your ${bestFor().name} page`, ''], ['3', 'Use it as the first three seconds of your next ad', '']], cards: [newCampaign(q, bestFor())], to: 'market-reviews', link: 'Open What buyers say' };
  if (/^(open|go to|take me to|show me the page)\b/.test(q)) { const t = tabFor(q); if (t) return { text: `Opening ${tabs[t].name}.`, open: t }; }
  if (/why/.test(q) && /profit|sales|down|drop|fall|low|up|change/.test(q)) return reasons(q);
  if (/what (should|do|can) i (do|fix|work)|to ?do\b|priorit|needs? attention|suggest|what next|next step|improve/.test(q) && !/sell|test|product|beat|competitor|rival/.test(q)) return today();
  const did = doing(q, raw); if (did) return did;
  const num4 = raw.match(/#?\b(5[34]\d\d)\b/), o = num4 && D.orders.find((x) => x.id === +num4[1]);
  if (o) return orderInfo(o);
  if (/beat|compet|rival/.test(q) && !/price|cheap|\bads?\b|offer|visib|review/.test(q)) { const l = moves().filter((m) => m.act).slice(0, 3); return { text: 'These would help most against your rivals.', cards: l.map((m) => card(m.act.kind, m.act.args)), to: 'beat-plan', link: 'Open What to do', say: ['Who is cheaper than me?', 'What do buyers complain about?'] }; }
  if (!/\bads?\b|campaign|orders?\b|stock|deliver|product|creator|customer|seo|supplier/.test(q) && /how (is|are|am|s|was|did) .*(business|store|brand|doing|going|things|we|day|week|month)|summary|overview|report\b|^(show )?(my |me )?(everything|numbers|dashboard)|^(show |what (is|are|s) )?(my |me |the |today s? )*(total )?sales\b|sales (today|this|in the)|how much (did|have) (i|we)/.test(q)) return overview(span(q));
  const p = product(q), c = campaign(q);
  if (c && !(p && !/campaign|ad\b/.test(q))) return { text: `“${c.c[0]}” is ${c.c[3] === 'Active' ? 'running' : 'paused'} on ${names[c.platform]}.`, facts: [['Daily budget', inr(c.daily)], ['Spend, 30 days', big(c.spend)], ['Sales, 30 days', big(c.sales)], ['Back for each ₹1', c.spend ? `₹${back(c).toFixed(2)}` : 'No spend yet']], to: `${c.platform}-campaigns`, link: 'Open campaigns', say: [`${c.c[3] === 'Active' ? 'Pause' : 'Start'} ${c.c[0]}`, `Raise the budget of ${c.c[0]} by 20%`] };
  if (p) return productInfo(p);
  if (/\bmeta\b|facebook|instagram ad/.test(q)) return adsInfo('meta');
  if (/google ads?/.test(q)) return adsInfo('google');
  const rule = INFO.find(([r]) => r.test(q));
  const adsFirst = /\bads?\b|campaigns?|roas/.test(q) && !/rival|competitor/.test(q);
  if (adsFirst) return adsInfo();
  if (rule) return show(rule[1], rule[2](), { say: rule[3] }, span(q));
  const t = tabFor(q); if (t) return show(t, `Here is ${tabs[t].name.toLowerCase()}.`, {}, span(q));
  return { ...HELP(), text: 'I didn’t understand that. I can help with orders, stock, ads, prices, profit, delivery and competitors.' };
}
const tabFor = (q) => { const m = find(menus(), (x) => x.name, q), list = menus().flatMap((m) => (m.tabs || [m.id]).map((id) => ({ id, name: `${tabs[id].name}`, full: `${m.name} ${tabs[id].name}` }))); return find(list, (x) => x.name, q)?.id || (m && (m.tabs ? m.tabs[0] : m.id)) || find(list, (x) => x.full, q)?.id; };

/* ---- the avatar ---- */
const face = (size) => `<svg class="face" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="var(--sage)"/><path d="M11 62c1-12 9-17 21-17s20 5 21 17a32 32 0 0 1-42 0z" fill="var(--terracotta)"/><path d="M26 41h12v7c0 4-12 4-12 0z" fill="#c98f6a"/><path d="M14 33C12 15 21 8 32 8s20 7 18 25c0 9-3 14-5 16l-4-9H23l-4 9c-2-2-5-7-5-16z" fill="#2b211d"/><path d="M20 28c0-9 5-12 12-12s12 3 12 12c0 10-5 17-12 17S20 38 20 28z" fill="#e2ab84"/><path d="M19 27c3-1 8-4 10-9 3 5 9 8 16 8-1-8-5-13-13-13s-13 5-13 14z" fill="#2b211d"/><g class="eyes" fill="#1b1f1d"><ellipse cx="27" cy="30" rx="1.9" ry="2.3"/><ellipse cx="37" cy="30" rx="1.9" ry="2.3"/></g><path class="smile" d="M27.5 37.2c2.4 2.4 6.6 2.4 9 0" fill="none" stroke="#8a3f22" stroke-width="1.8" stroke-linecap="round"/><path d="M15 31a17 18 0 0 1 34 0" fill="none" stroke="var(--forest)" stroke-width="2.6"/><rect x="12" y="28" width="6" height="10" rx="3" fill="var(--forest)"/><rect x="46" y="28" width="6" height="10" rx="3" fill="var(--forest)"/><path d="M49 37c0 5-4 7-9 7" fill="none" stroke="var(--forest)" stroke-width="2"/><circle cx="39.5" cy="44" r="1.9" fill="var(--forest)"/></svg>`;

/* ---- the panel ---- */
const root = document.createElement('div');
root.innerHTML = `<button id="mira" aria-expanded="false" aria-controls="chat">${face(48)}<span>Ask ${NAME}</span></button>
<aside id="chat" aria-label="${NAME}, your AI manager" hidden><header>${face(52)}<div><h2>${NAME}</h2><p id="mood">AI manager for ${esc(D.brand)}</p></div><button class="icon" data-m-close aria-label="Close chat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
<label class="stopper"><input type="checkbox" id="allow"> Can make changes after I approve</label><button class="clear" data-m-clear>Clear chat</button></header>
<div id="log" role="log" aria-live="polite" tabindex="0" aria-label="Conversation"></div>
<form id="talk"><input id="say" maxlength="300" autocomplete="off" enterkeyhint="send" aria-label="Message to ${NAME}" placeholder="Ask, or tell me what to do"><button aria-label="Send"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form><p class="fine">Demo on sample data. No real order, ad or message changes.</p></aside>`;
document.body.append(...root.children);
const $ = (x) => document.querySelector(x), panel = $('#chat'), log = $('#log'), launch = $('#mira');
let busy = 0;

const cardHtml = (c, m, i) => { const off = mine().stopped, act = c.act && mine().acts.find((a) => a.id === c.act), st = c.state === 'done' && act?.undone ? 'undone' : c.state;
  return `<div class="job ${st}"><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p>${c.facts?.length ? `<dl>${c.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}${c.warn ? `<p class="warn">${esc(c.warn)}</p>` : ''}<div class="do">${st === 'waiting' ? `<button class="btn" data-m-yes="${m}:${i}"${off ? ' disabled' : ''}>Approve</button><button class="btn alt" data-m-no="${m}:${i}">Dismiss</button>${off ? '<span>Changes are switched off</span>' : ''}` : st === 'done' ? `<b>Done</b><button class="btn alt" data-m-undo="${c.act}">Undo</button>` : `<b>${{ dismissed: 'Dismissed', undone: 'Undone', old: 'No longer needed' }[st]}</b>`}</div></div>`; };
const msg = (x, m) => (x.who === 'me' ? `<div class="me"><p>${esc(x.text)}</p></div>` : `<div class="her">${x.text ? `<p>${esc(x.text)}</p>` : ''}${x.facts ? `<dl class="nums">${x.facts.map(([k, v, sub, tone]) => `<div><dt>${esc(k)}</dt><dd class="num">${esc(v)}</dd>${sub ? `<span class="${tone || ''}">${esc(sub)}</span>` : ''}</div>`).join('')}</dl>` : ''}${x.bars ? `<div class="mini">${x.bars.map(([n, w, t]) => `<div><span>${esc(n)}</span><i><b style="width:${Math.max(1, Math.min(100, w * 100))}%"></b></i><em class="num">${esc(t)}</em></div>`).join('')}</div>` : ''}${x.rows ? `<ul class="list">${x.rows.map(([a, b, c]) => `<li><div><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ''}</div>${c ? `<em class="num">${esc(c)}</em>` : ''}</li>`).join('')}${x.more ? `<li class="rest">${x.more} more on the page</li>` : ''}</ul>` : ''}${(x.cards || []).map((c, i) => cardHtml(c, m, i)).join('')}${x.go === 'brand' ? '<button class="btn" data-m-brand>Start my brand</button>' : ''}${x.to ? `<a class="more" href="#${x.to}">${esc(x.link)}</a>` : ''}${x.href ? `<a class="more" href="${x.href}">${esc(x.link)}</a>` : ''}</div>`);
function draw(stick = true) {
  const l = mine().chat, end = l.at(-1);
  log.innerHTML = `${l.map(msg).join('')}${busy ? '<div class="her wait" aria-label="Thinking"><i></i><i></i><i></i></div>' : end?.who === 'mira' && end.say?.length ? `<div class="says">${end.say.map((t) => `<button data-m-say="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}`;
  $('#allow').checked = !mine().stopped;
  panel.classList.toggle('busy', !!busy);
  $('#mood').textContent = busy ? 'Checking your data' : mine().stopped ? 'Answers only. Changes are off' : `AI manager for ${D.brand}`;
  if (stick) { const me = [...log.children].reverse().find((x) => x.classList.contains('me')); log.scrollTop = !me ? 0 : log.scrollHeight - me.offsetTop > log.clientHeight ? me.offsetTop - 12 : log.scrollHeight; }
}
const put = (m) => { const l = mine().chat; l.push(m); if (l.length > 60) l.splice(0, l.length - 60); save(); };
// Waiting cards in earlier messages may no longer fit the data, so only the newest message stays open.
const settle = () => mine().chat.forEach((m) => (m.cards || []).forEach((c) => { if (c.state === 'waiting') c.state = 'old'; }));
const reply = (m) => { put({ who: 'mira', ...m }); draw(); };

function approve(list) {
  if (mine().stopped) return reply({ text: 'Changes are switched off. Turn them on at the top of this chat first.' });
  const said = [], titles = [];
  let end;
  list.filter((c) => c.state === 'waiting').forEach((c) => { const v = kinds[c.kind].show(c.args); if (!v) { c.state = 'old'; return; } end = v; c.act = perform(c.kind, c.args).id; c.state = 'done'; said.push(v.done); titles.push([c.title, '', 'Done']); });
  redraw(); count();
  const rest = (mine().chat.flatMap((m) => m.cards || [])).filter((c) => c.state === 'waiting');
  if (rest.length) { put({ who: 'mira', text: said.join(' '), cards: rest.map((c) => ({ ...c })), say: rest.length > 1 ? ['Approve all'] : [] }); rest.forEach((c) => { c.state = 'moved'; }); mine().chat.forEach((m) => { if (m.cards) m.cards = m.cards.filter((c) => c.state !== 'moved'); }); save(); return draw(); }
  reply({ text: said.length === 1 ? said[0] : `All ${said.length} are done.`, ...(said.length === 1 ? { to: end.to, link: end.link, say: end.next || ['What should I do today?'] } : { rows: titles, to: 'growth-log', link: 'See the action log', say: ['How is my business doing?', 'Undo'] }) });
}
function back1(id) { const bad = takeBack(id); redraw(); count(); reply({ text: bad || `Undone: ${mine().acts.find((a) => a.id === id).title}.` }); }

function send(text) {
  text = text.trim(); if (!text || busy) return;
  const before = open(); put({ who: 'me', text }); busy = 1; draw();
  setTimeout(() => {
    busy = 0;
    // The question itself is now the last message, so the cards that were waiting are passed on.
    const l = mine().chat, asked = l.pop(), a = answer(text); l.push(asked);
    if (a.approve) return approve(before);
    if (a.undo) return back1(a.undo);
    if (!a.keepCards) settle();
    if (a.open) { location.hash = a.open; if (matchMedia('(max-width:1000px)').matches) toggle(false); }
    delete a.keepCards; reply(a);
  }, 550);
}
function toggle(on) {
  panel.hidden = !on; launch.hidden = on; launch.setAttribute('aria-expanded', String(on)); document.body.classList.toggle('chatting', on);
  try { sessionStorage.setItem('ecomtech.mira', on ? '1' : ''); } catch { /* opens closed next time */ }
  if (!on) return launch.focus({ preventScroll: true });
  if (!mine().chat.length) { const jobs = today(); put({ who: 'mira', text: `Hello, I’m ${NAME}. I look after ${D.brand}. Ask me for any number, or tell me what to change.` }); put({ who: 'mira', ...jobs, say: [...(jobs.cards?.length > 1 ? ['Approve all'] : []), 'How is my business doing?', drop ? 'Find me a winning product' : 'How do I beat my competitors?', 'What can you do?'] }); }
  draw(); if (matchMedia('(pointer:fine)').matches) $('#say').focus({ preventScroll: true });
}
const count = () => { const n = (safe().length ? 1 : 0) + (failed().length ? 1 : 0) + Math.min(2, waiting().filter((x) => !x.creator).length); launch.querySelector('b')?.remove(); if (n) launch.insertAdjacentHTML('beforeend', `<b class="num" aria-label="${s(n, 'thing')} to do">${n}</b>`); };

launch.onclick = () => toggle(true);
$('#talk').onsubmit = (e) => { e.preventDefault(); const box = $('#say'); send(box.value); if (busy) box.value = ''; };
$('#allow').onchange = (e) => { mine().stopped = !e.target.checked; save(); draw(false); };
panel.addEventListener('click', (e) => {
  const d = e.target.closest('button')?.dataset;
  if (e.target.closest('a.more') && matchMedia('(max-width:1000px)').matches) return toggle(false);
  if (!d) return;
  const pick = (v) => { const [m, i] = v.split(':').map(Number); return mine().chat[m].cards[i]; };
  if ('mClose' in d) toggle(false);
  else if ('mClear' in d) { mine().chat.length = 0; save(); toggle(true); }
  else if (d.mSay) send(d.mSay);
  else if (d.mYes) approve([pick(d.mYes)]);
  else if (d.mNo) { pick(d.mNo).state = 'dismissed'; save(); draw(false); }
  else if (d.mUndo) back1(d.mUndo);
  else if ('mBrand' in d) makeBrand(false);
});
panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); toggle(false); } });
// A button on a dashboard page asks for a change: open the chat with the proposal ready.
onAsk((what) => { if (panel.hidden) toggle(true); if (typeof what === 'string') return send(what); settle(); const c = card(what.kind, what.args); put({ who: 'me', text: c.title }); reply({ text: 'Here is what that does. I’ll do it when you approve.', cards: [c] }); });
export function wake() { count(); let on = ''; try { on = sessionStorage.getItem('ecomtech.mira'); } catch { /* closed */ } if (on && matchMedia('(min-width:1200px)').matches) toggle(true); }
