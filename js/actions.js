// Everything the AI manager can do. Each kind has show(args), which says what will happen and what it costs or earns,
// and run(args, first), which changes the dashboard's sample data and returns a function that puts it back.
// Actions are saved on the account and run again when a page opens, so the changes stay. Nothing leaves this browser.
import * as D from './data.js';
import { inr } from './store.js';
import { creators as POOL } from './catalog.js';

const drop = D.drop, sum = (l, f) => l.reduce((t, x) => t + f(x), 0), pc = (n) => `${Math.round(n * 100)}%`;
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const byId = (id) => D.products.find((p) => p.id === id), order = (id) => D.orders.find((o) => o.id === id);
const NAME = { meta: 'Meta Ads', google: 'Google Ads' };
export const camps = (platform) => (platform === 'google' ? D.googleCampaigns : D.metaCampaigns);
export const findCamp = ({ platform, name }) => camps(platform).find((c) => c[0] === name);
// Spend and sales of one campaign in the last 30 days.
export function campFigures(platform, c) {
  const d = D.days.slice(-30), list = camps(platform), spend = sum(d, (x) => x[platform]) * c[1];
  return { spend, sales: (sum(d, (x) => x[`${platform}Sales`]) * c[1] * c[2]) / sum(list, (x) => x[1] * x[2]), daily: c[4] ?? spend / 30 };
}
const swap = (list, change) => { const was = list.map((x) => ({ ...x })); list.forEach(change); return () => list.forEach((x, i) => { Object.keys(x).forEach((k) => delete x[k]); Object.assign(x, was[i]); }); };
const money = (o) => o.pay === 'Cash on delivery';

// A cash order worth more than the average is refused more often, so it waits for a confirmation.
export const toShip = () => D.orders.filter((o) => o.status === 'To ship');
const usual = sum(D.orders, (o) => o.amount) / D.orders.length;
export const risky = () => toShip().filter((o) => money(o) && o.amount > usual && !o.confirmed);
export const safe = () => toShip().filter((o) => !risky().includes(o));
export const riskAt = inr(usual);

export const kinds = {
  ship: {
    show: ({ ids }) => { const l = ids.map(order), cash = l.filter(money); return { title: drop ? `Send ${many(l.length, 'order')} to your supplier` : `Book pickup for ${many(l.length, 'order')}`, text: drop ? 'The supplier packs them, and each buyer gets a tracking number.' : 'The courier collects them today between 2 pm and 6 pm.', facts: [['Order value', inr(sum(l, (o) => o.amount))], ['Delivery cost', inr(sum(l, (o) => o.freight))], ['Cash on delivery', String(cash.length)]], warn: l.some((o) => risky().includes(o)) ? `${many(l.filter((o) => risky().includes(o)).length, 'cash order')} here ${l.filter((o) => risky().includes(o)).length === 1 ? 'is' : 'are'} worth more than ${riskAt} and not confirmed yet.` : '', done: drop ? `Done. ${many(l.length, 'order')} went to your supplier.` : `Done. Pickup is booked for ${many(l.length, 'order')}.`, to: 'logistics-tracking', link: 'See tracking', next: risky().filter((o) => !ids.includes(o.id)).length ? ['Confirm the cash orders'] : ['Show failed deliveries'] }; },
    run: ({ ids }) => swap(ids.map(order).filter(Boolean), (o) => { o.status = 'Pickup booked'; o.awb = `EC${790000000 + o.id}`; }),
  },
  confirm: {
    show: ({ ids }) => ({ title: `Confirm ${many(ids.length, 'cash order')} on WhatsApp`, text: 'Each buyer gets a message asking them to reply YES before you ship.', facts: [['Order value', inr(sum(ids.map(order), (o) => o.amount))], ['If refused, you lose', `${inr(sum(ids.map(order), (o) => o.freight * 2))} in delivery`]], done: `In this demo every buyer said yes, so ${ids.length === 1 ? 'this order is' : 'these orders are'} ready to ship. No message was sent.`, to: 'logistics-ship', link: 'See orders to ship', next: ['Ship all orders'] }),
    run: ({ ids }) => swap(ids.map(order).filter(Boolean), (o) => { o.confirmed = true; }),
  },
  retry: {
    show: ({ ids }) => ({ title: `Try ${many(ids.length, 'failed delivery', 'failed deliveries')} again`, text: 'The courier calls each buyer first, then goes back.', facts: [['Order value', inr(sum(ids.map(order), (o) => o.amount))], ['Extra cost', 'None']], done: `Done. ${ids.length === 1 ? 'It is' : `All ${ids.length} are`} out for delivery again.`, to: 'logistics-tracking', link: 'See tracking', next: ['Which orders came back?'] }),
    run: ({ ids }) => swap(ids.map(order).filter(Boolean), (o) => { o.status = 'Out for delivery'; o.tries++; }),
  },
  refund: {
    show: ({ ids }) => { const l = D.returns.filter((r) => ids.includes(r.o.id)); return { title: `Approve ${many(l.length, 'return')}`, text: 'A pickup is booked, and the refund goes out once the parcel is back.', facts: [['Refund value', inr(sum(l, (r) => r.o.amount))]], done: `Done. ${many(l.length, 'return')} approved.`, to: 'logistics-returns', link: 'See returns' }; },
    run: ({ ids }) => swap(D.returns.filter((r) => ids.includes(r.o.id)), (r) => { r.status = 'Pickup booked'; }),
  },
  power: {
    key: (a) => `${a.platform}/${a.name}`,
    show: (a) => { const c = findCamp(a), f = campFigures(a.platform, c), fresh = !f.spend; return { title: `${a.on ? (fresh ? 'Start' : 'Resume') : 'Pause'} “${a.name}”`, text: fresh ? `It will spend up to ${inr(f.daily)} a day on ${NAME[a.platform]}.` : `It brings back ₹${(f.sales / f.spend).toFixed(2)} for each ₹1 on ${NAME[a.platform]}.`, facts: fresh ? [['Daily budget', inr(f.daily)]] : [[a.on ? 'It spends' : 'Money saved', `${inr(f.daily)} a day`], ['Sales in 30 days', inr(f.sales)]], warn: !a.on && f.spend && f.sales / f.spend > 2.5 ? 'This campaign does well. Pausing it will likely lower your sales.' : '', done: a.on ? `“${a.name}” is running.` : `“${a.name}” is paused. It stops spending from today.`, to: `${a.platform}-campaigns`, link: 'See campaigns' }; },
    run: (a) => { const c = findCamp(a); if (!c) return () => {}; const was = c[3]; c[3] = a.on ? 'Active' : 'Paused'; return () => { c[3] = was; }; },
  },
  budget: {
    key: (a) => `${a.platform}/${a.name}`,
    show: (a) => { const c = findCamp(a), f = campFigures(a.platform, c), back = f.spend ? f.sales / f.spend : 0, more = a.daily - f.daily; return { title: `Set “${a.name}” to ${inr(a.daily)} a day`, text: back ? `It brings back ₹${back.toFixed(2)} for each ₹1.` : 'It has not spent anything yet.', facts: [['Now', `${inr(f.daily)} a day`], ['Change in a month', `${more > 0 ? '+' : ''}${inr(more * 30)} spend`], ...(back ? [['Sales at the same return', `${more > 0 ? '+' : ''}${inr(more * 30 * back)}`]] : [])], warn: more > 0 && back && back < 2.2 ? 'This campaign earns too little for a bigger budget.' : more > f.daily * 0.3 ? 'A jump over 30% can upset the campaign. Smaller steps are safer.' : '', done: `“${a.name}” now has ${inr(a.daily)} a day.`, to: `${a.platform}-campaigns`, link: 'See campaigns' }; },
    run: (a) => { const c = findCamp(a); if (!c) return () => {}; const was = c[4]; c[4] = a.daily; return () => { if (was === undefined) c.length = 4; else c[4] = was; }; },
  },
  campaign: {
    key: (a) => `${a.platform}/${a.name}`,
    show: (a) => { const p = byId(a.id), before = p.price - p.cost - 71 - p.price * (drop ? 0.11 : 0.085); return { title: `Create “${a.name}” on ${NAME[a.platform]}`, text: `${a.platform === 'google' ? `Shows your listing to people searching for “${p.name.toLowerCase()}”.` : `A short video of the ${p.name.toLowerCase()} for ${D.group.toLowerCase()} buyers aged 22 to 44, all India.`} It starts paused, so nothing is spent until you start it.`, facts: [['Daily budget', inr(a.daily)], ['Seven-day cost', inr(a.daily * 7)], ['Each sale can cost up to', inr(Math.max(0, before))], ['Stop it if', before > 0 ? `${inr(before * 2)} is spent with no sale` : 'You keep this price']], warn: before <= 0 ? 'At this price the product loses money on every order, even without ads.' : p.stock < 20 ? `Only ${p.stock} left${drop ? ' at your supplier' : ''}. Sort out stock before you start it.` : '', done: `“${a.name}” is ready and paused.`, to: `${a.platform}-campaigns`, link: 'See campaigns', next: [`Start ${a.name}`, 'Show my ads'] }; },
    run: (a) => { const list = camps(a.platform), c = [a.name, 0, 1, 'Paused', a.daily]; list.push(c); return () => { list.splice(list.indexOf(c), 1); }; },
  },
  price: {
    key: (a) => a.id,
    show: ({ id, price }) => { const p = byId(id), was = D.left(p.price, p.cost), now = D.left(price, p.cost); return { title: `Change ${p.name} from ${inr(p.price)} to ${inr(price)}`, text: 'Profit is what one order leaves after buying, delivery, returns and usual ad cost.', facts: [['Profit now', `${inr(was)} an order`], ['Profit after', `${inr(now)} an order`], ['Margin after', pc(1 - p.cost / price)]], warn: now < 0 ? 'You would lose money on each order.' : '', done: `${p.name} now sells for ${inr(price)}. Each order leaves about ${inr(now)}.`, to: 'store-products', link: 'See products' }; },
    run: ({ id, price }) => { const p = byId(id); if (!p) return () => {}; const was = p.price; p.price = price; return () => { p.price = was; }; },
  },
  discount: {
    key: (a) => `code/${a.code}`,
    show: ({ code, off }) => { const top = [...D.products].sort((a, b) => b.sold - a.sold)[0], now = D.left(top.price * (1 - off / 100), top.cost); return { title: `Create the code ${code} for ${off}% off`, text: `Checked on your best seller, ${top.name}.`, facts: [['Profit without it', `${inr(D.left(top.price, top.cost))} an order`], ['Profit with it', `${inr(now)} an order`]], warn: now < 0 ? 'Orders with this code would lose money.' : '', done: `${code} is live. Buyers get ${off}% off.`, to: 'store-discounts', link: 'See discounts' }; },
    run: ({ code, off }) => { const c = { code, type: `${off}% off`, used: 0, status: 'Active' }; D.discounts.unshift(c); return () => { D.discounts.splice(D.discounts.indexOf(c), 1); }; },
  },
  endcode: {
    key: (a) => `code/${a.code}`,
    show: ({ code }) => { const c = D.discounts.find((x) => x.code === code); return { title: `End the code ${code}`, text: `Buyers used it ${c.used} times.`, facts: [['Offer', c.type]], done: `${code} has ended.`, to: 'store-discounts', link: 'See discounts' }; },
    run: ({ code }) => { const c = D.discounts.find((x) => x.code === code); if (!c) return () => {}; const was = c.status; c.status = 'Ended'; return () => { c.status = was; }; },
  },
  stock: {
    show: ({ id, units, up }) => { const p = byId(id); return drop
      ? { title: `Switch ${p.name} to a supplier with stock`, text: `The new supplier has ${units} ready and sends each order in 2 days.`, facts: [['Cost for each', `${inr(p.cost)} to ${inr(p.cost + up)}`], ['Profit after', `${inr(D.left(p.price, p.cost + up))} an order`]], done: `${p.name} now comes from a supplier with ${units} ready.`, to: 'store-inventory', link: 'See supplier stock' }
      : { title: `Reorder ${units} units of ${p.name}`, text: `You have ${p.stock} left and sell about ${Math.max(1, Math.round(p.sold / 30))} a day.`, facts: [['Cost', inr(units * p.cost)], ['Lasts about', p.sold ? `${Math.round((p.stock + units) / (p.sold / 30))} days` : 'Not known yet']], done: `${units} units of ${p.name} are on order and added to your stock.`, to: 'store-inventory', link: 'See inventory' }; },
    run: ({ id, units, up = 0 }) => { const p = byId(id); if (!p) return () => {}; p.stock += units; p.cost += up; return () => { p.stock -= units; p.cost -= up; }; },
  },
  add: {
    show: ({ name, type, price, cost }) => ({ title: `Add ${name} to your ${drop ? 'store' : 'range'}`, text: drop ? 'The listing, photos and price come from the supplier. You pay only when it sells.' : 'We ask two suppliers for a sample first, then open the listing.', facts: [['Sell for', inr(price)], [drop ? 'Supplier price' : 'Buying cost', inr(cost)], ['Profit', `${inr(D.left(price, cost))} an order`]], warn: D.left(price, cost) < 40 ? 'The profit is thin. One returned order wipes out several sales.' : '', done: `${name} is in your ${drop ? 'store' : 'range'} at ${inr(price)}.`, to: 'store-products', link: 'See products', next: [`Create a campaign for ${name}`] }),
    run: ({ name, type, price, cost }) => { const p = { id: `${D.code}-${101 + D.products.length}`, name, type, price, cost, stock: drop ? 150 : 50, sold: 0, list: price, status: 'Active' }; D.products.push(p); return () => { D.products.splice(D.products.indexOf(p), 1); }; },
  },
  remind: {
    show: ({ at }) => { const l = at.map((i) => D.checkouts[i]); return { title: `Remind ${many(l.length, 'shopper')} who left at checkout`, text: 'A WhatsApp message with a link back to their cart.', facts: [['Value waiting', inr(sum(l, (c) => c.amount))], ['Message cost', inr(l.length)]], done: 'Marked as reminded. No message was sent in this demo.', to: 'store-checkouts', link: 'See checkouts' }; },
    run: ({ at }) => swap(at.map((i) => D.checkouts[i]).filter(Boolean), (c) => { c.status = 'Reminded'; }),
  },
  creator: {
    show: ({ who, id }) => { const c = POOL.find((x) => x.id === who), p = byId(id); return { title: `Invite ${c.name} to post about ${p.name}`, text: `${c.city}. ${c.react}% of ${c.followers.toLocaleString('en-IN')} followers react to posts.`, facts: [['Fee', inr(c.fee)], ['Usual views', Math.round(c.followers * 0.35).toLocaleString('en-IN')], ['Sales to earn it back', String(Math.ceil(c.fee / Math.max(1, p.price - p.cost - 71)))]], done: `${c.name} is invited (demo). You can follow it in Creator pool.`, to: 'creators-work', link: 'See work in progress' }; },
    run: ({ who, id }, first, act) => { const c = POOL.find((x) => x.id === who), work = D.mine().work, p = byId(id); if (first) work.unshift({ id: act.id, name: c.name, followers: c.followers, react: c.react, product: p.name, kind: 'One reel', fee: c.fee, brief: '', stage: 'Invited', at: act.at }); return () => { const l = D.mine().work, i = l.findIndex((w) => w.id === act.id); if (i >= 0) l.splice(i, 1); }; },
  },
  expense: {
    show: ({ what, amount }) => ({ title: `Record ${inr(amount)} for ${what}`, text: 'It lowers the profit in Profit and loss.', facts: [['Amount', inr(amount)]], done: `${inr(amount)} for ${what} is recorded.`, to: 'finance-expenses', link: 'See expenses' }),
    run: ({ what, amount }, first, act) => { if (first) D.mine().expenses.unshift({ id: act.id, what, amount, at: act.at }); return () => { const l = D.mine().expenses, i = l.findIndex((e) => e.id === act.id); if (i >= 0) l.splice(i, 1); }; },
  },
};

/* ---- doing, undoing and remembering ---- */
const undo = new Map();
let keep = () => {};
export const whenDone = (f) => { keep = f; };
// Brings the page's data in line with the saved actions. Runs on opening, after each action and when another tab changes something.
export function sync() {
  D.mine().acts.forEach((a) => {
    if (!a.undone && !undo.has(a.id)) { undo.set(a.id, kinds[a.kind].run(a.args, !a.ran, a) || (() => {})); a.ran = true; } else if (a.undone && undo.has(a.id)) { undo.get(a.id)(); undo.delete(a.id); }
  });
}
export function perform(kind, args) {
  const { title } = kinds[kind].show(args), a = { id: Math.random().toString(36).slice(2, 10), kind, args, title, at: new Date().toISOString() };
  D.mine().acts.push(a); keep();
  return a;
}
export const history = () => [...D.mine().acts].reverse();
// Returns a sentence when it can't be undone yet, or nothing when it worked.
export function takeBack(id) {
  const list = D.mine().acts, i = list.findIndex((a) => a.id === id), a = list[i], key = kinds[a?.kind]?.key;
  if (!a || a.undone) return 'That is already undone.';
  const later = key && list.slice(i + 1).find((x) => !x.undone && kinds[x.kind].key?.(x.args) === key(a.args));
  if (later) return `Undo the later change first: ${later.title}.`;
  a.undone = true; keep();
  return '';
}
