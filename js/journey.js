// The guided setup: from customer type to the finished brand. Each step reads and writes the signed-in account in store.js.
// The "AI" steps are worked out from the answers with simple sums and sample data. Nothing is sent anywhere.
import { esc } from './markdown.js';
import { me, save, watch, logout, restart, STEPS, path, nextStep, brandOf, categoryOf, inr, rupees, SERVICES, totals, TASKS, dashOf } from './store.js';
import { categories, category, PACKS, dropCost, perOrder, senders, SHIP, AD_SHARE } from './catalog.js';

if (!me()) location.replace('account.html');
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
let step = '', timer;

/* ---- small pieces ---- */
const opt = (list, v) => list.map((o) => { const [id, name] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(id)}"${id === v ? ' selected' : ''}>${esc(name)}</option>`; }).join('');
const field = (id, label, v = '', extra = '', hint = '') => `<label>${label}<input id="${id}" name="${id}" value="${esc(v)}" ${extra}>${hint ? `<small>${hint}</small>` : ''}</label>`;
const select = (id, label, list, v) => `<label>${label}<select id="${id}" name="${id}">${opt(list, v)}</select></label>`;
const radio = (name, id, on, inner, type = 'radio') => `<label class="opt"><input type="${type}" name="${name}" value="${esc(id)}"${on ? ' checked' : ''}><span>${inner}</span></label>`;
const bars = (rows) => `<div class="bars">${rows.map(([n, v, t]) => `<div><span>${esc(n)}</span><i><b style="width:${Math.max(2, Math.min(100, v))}%"></b></i><em>${esc(t)}</em></div>`).join('')}</div>`;
const facts = (rows) => `<dl class="figures">${rows.map(([k, v, s]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd>${s ? `<span>${esc(s)}</span>` : ''}</div>`).join('')}</dl>`;
const table = (heads, rows) => `<div class="scroll"><table><thead><tr>${heads.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-l="${esc(heads[i])}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const note = (t) => `<p class="note">${esc(t)}</p>`;
const go = (label, more = '') => `<p class="bad" role="alert" hidden></p><div class="go"><button class="btn">${label}</button>${more}</div>`;
const fill = '<button type="button" class="btn alt" data-fill>Fill with sample data</button>';
const forward = (label) => `<div class="go"><button class="btn" data-next>${label}</button></div>`;
const seedOf = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const chosen = () => { try { return sessionStorage.getItem('ecomtech.side'); } catch { return null; } };
const PROBLEMS = ['Not enough sales', 'Ads cost too much', 'Too many returned orders', 'Few people know the brand', 'Too much manual work'];
const catList = categories.map((c) => [c.id, c.name]);

const SAMPLE = {
  audit: { brand: 'Clay and Thread', site: 'clayandthread.example', insta: '@clayandthread', category: 'home', platform: 'Shopify', sales: '6 lakh', ads: '1.8 lakh', back: '18', problem: 'Too many returned orders', links: ['Shopify', 'Meta Ads'] },
  prefs: { brand: 'Paw & Co', budget: '2 lakh', model: 'Hold my own stock', time: '10 to 20 hours', likes: ['pets', 'home'], city: 'Pune' },
  drop: { brand: 'Trendy Tokri', budget: '50k', time: '10 to 20 hours', likes: ['fashion', 'pets'], city: 'Surat' },
};

/* ---- sums used by several steps ---- */
function audit(u) {
  const a = u.audit || {}, sales = rupees(a.sales), ads = rupees(a.ads), back = Math.min(100, parseFloat(a.back)), known = Number.isFinite(back), h = seedOf(`${a.brand}${a.site}`), roas = ads ? sales / ads : 0;
  const areas = [
    ['Website', a.site ? 55 + (h % 24) : 25, a.site ? 'Sample score. The site was not opened.' : 'No website was given.', a.site ? 'Speed up product pages and show delivery dates near the price.' : 'Build a store you own, so you don’t depend on one app.', 'store'],
    ['Social media', a.insta ? 52 + (h % 21) : 28, a.insta ? 'Sample score. The profile was not opened.' : 'No Instagram was given.', 'Post product use videos each week and work with small creators.', 'creator'],
    ['Ads', !ads ? 40 : roas < 3 ? 35 : roas < 5 ? 60 : 80, !ads ? 'You are not running ads.' : `Your total sales are ₹${roas.toFixed(1)} for each ₹1 spent on ads.`, !ads ? 'Start with a small test budget on your best seller.' : 'Pause ads that lose money and move the budget to the best ones.', 'ads'],
    ['Delivery and returns', !known ? 50 : back <= 8 ? 84 : back <= 15 ? 60 : 32, known ? `${back}% of your orders come back.` : 'You didn’t say how many orders come back.', 'Confirm cash orders on WhatsApp and reward people who pay online.', 'ship'],
    ['Google search', 38 + (h % 17), 'Sample score. Search results were not checked.', 'Write clear titles and answers for the products people search for.', 'seo'],
  ].map(([name, score, why, fix, service]) => ({ name, score, why, fix, service }));
  const bump = { 'Ads cost too much': 'Ads', 'Too many returned orders': 'Delivery and returns', 'Few people know the brand': 'Social media' }[a.problem];
  const order = [...areas].sort((x, y) => (y.name === bump) - (x.name === bump) || x.score - y.score);
  return { a, sales, ads, back, known, roas, areas, order, score: Math.round(areas.reduce((t, x) => t + x.score, 0) / areas.length) };
}
function matches(u) {
  const p = u.prefs || {}, budget = rupees(p.budget), drop = p.model === 'Dropship, no stock', likes = p.likes || [];
  return categories.map((c) => {
    const why = [], fit = c.demand * 0.55 + (likes.includes(c.id) ? 25 : 0) + (budget >= c.start ? 15 : budget >= c.start / 2 ? 6 : 0) + (drop ? (c.drop ? 5 : -20) : 5);
    if (likes.includes(c.id)) why.push('you like it');
    why.push(budget >= c.start ? 'your budget covers a first order' : `most people start with ${inr(c.start)} or more`);
    if (drop && !c.drop) why.push('hard to dropship');
    return { c, fit: Math.round(Math.max(5, Math.min(98, fit))), why: `${why[0][0].toUpperCase()}${why.join(', ').slice(1)}.` };
  }).sort((a, b) => b.fit - a.fit);
}
function order(u) {
  const c = category(categoryOf(u)), s = u.supply || {}, sup = c.suppliers.find((x) => x.name === s.supplier) || c.suppliers[1], pack = PACKS.find((x) => x.id === s.pack) || PACKS[0], drop = u.prefs?.model === 'Dropship, no stock', budget = rupees(u.prefs?.budget);
  const items = c.products.filter((p) => (u.pick?.products || []).includes(p[0])).map(([name, , price, cost]) => { const qty = s.qty?.[name] ?? (drop ? 5 : sup.min), unit = Math.round(cost * sup.rate); return { name, price, unit, qty, total: unit * qty, profit: price - unit - pack.cost - 71 - Math.round(price * 0.22) }; });
  const stock = items.reduce((t, i) => t + i.total, 0), units = items.reduce((t, i) => t + i.qty, 0), packs = units * pack.cost, per = items.length ? items.reduce((t, i) => t + i.profit, 0) / items.length : 0;
  return { c, sup, pack, drop, budget, items, stock, units, packs, spent: stock + packs, left: budget - stock - packs, per };
}
const wants = (u) => { const base = u.type === 'brand' ? audit(u).order.slice(0, 3).map((x) => x.service) : ['brand', 'store', 'supply', 'ads']; return [...new Set(base)]; };
const proposal = (u) => (u.proposal ||= { services: wants(u), off: 0, status: 'Sent', at: new Date().toISOString() });
const LOOKS = [['forest', 'Forest', '#1f4d3f', '#f4efe4', '#ffffff'], ['clay', 'Clay', '#a8502d', '#fbeee6', '#ffffff'], ['ink', 'Ink', '#22252e', '#eef0f4', '#ffffff'], ['berry', 'Berry', '#7d2748', '#fbeaf0', '#ffffff'], ['sun', 'Sun', '#f0b429', '#fff8e1', '#1b1f1d']];
const build = (u) => { u.build ||= {}; u.build.tasks ||= {}; u.build.look ||= 'forest'; u.build.brand ??= brandOf(u); u.build.line ??= 'Made well, delivered with care'; return u.build; };

/* ---- "thinking" screen, shown the first time an AI step opens ---- */
function think(u, lines, result) {
  if (u.seen?.[step]) return result();
  timer = setTimeout(() => tick(0), 500);
  const tick = (i) => { const l = $$('.think li'); if (!l.length) return; l[i].classList.add('ok'); if (i < l.length - 1) timer = setTimeout(() => tick(i + 1), 650); else timer = setTimeout(() => { (u.seen ||= {})[step] = true; save(); draw(); }, 500); };
  return `<ul class="think" role="status" aria-label="Working on it">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;
}

/* ---- the steps: about, view, and what happens when the form is sent ---- */
const views = {
  type: { title: (u) => `Hello ${u.name.split(' ')[0]}, where are you starting from?`, about: 'Your answer decides the next steps. You can change it later.', view: (u) => `<form><div class="two big">${radio('type', 'brand', (u.type || chosen()) === 'brand', '<b>I have a brand</b>Check how it is doing and find what to fix.')}${radio('type', 'new', (u.type || chosen()) === 'new', '<b>I want to start one</b>Find a product, a supplier and a plan for your budget.')}${radio('type', 'drop', (u.type || chosen()) === 'drop', '<b>I’m a dropshipper</b>Find winning products and sell without holding stock.')}</div>${go('Continue')}</form>`,
    send: (u, f) => { if (!f.type) return 'Choose one to continue.'; if (u.type && u.type !== f.type) { restart(u); } u.type = f.type; } },

  audit: { title: 'Tell us about your brand', about: 'Any details work. Leave blank what you don’t know.', view: (u) => { const a = u.audit || {}; return `<form><div class="grid">${field('brand', 'Brand name', a.brand, 'maxlength="60"')}${select('category', 'What you sell', catList, a.category)}${field('site', 'Website address', a.site, 'inputmode="url" placeholder="yourbrand.com"')}${field('insta', 'Instagram', a.insta, 'placeholder="@yourbrand"')}${field('sales', 'Sales in a month', a.sales, 'placeholder="6 lakh"', 'Write it any way: 6 lakh, 50k or 600000')}${field('ads', 'Ad spend in a month', a.ads, 'placeholder="1.8 lakh"')}${field('back', 'Orders that come back, in %', a.back, 'inputmode="decimal" placeholder="18"')}${select('platform', 'Store runs on', ['Shopify', 'WooCommerce', 'Custom website', 'Marketplaces only'], a.platform)}${select('problem', 'Biggest problem', PROBLEMS, a.problem)}</div>
      <fieldset><legend>Connect your data</legend><div class="chipset">${['Shopify', 'Meta Ads', 'Google Ads', 'Google Analytics', 'Shiprocket'].map((l) => radio('links', l, a.links?.includes(l), l, 'checkbox')).join('')}</div><small>Demo only. No account is opened.</small></fieldset>
      <label class="file">Sales report (optional)<input type="file" name="file"><small>${a.file ? `Added: ${esc(a.file)}. ` : ''}Only the file’s name is kept. It is not read or uploaded.</small></label>${go('Check my brand', fill)}</form>`; },
    send: (u, f, form) => { if (!f.brand.trim()) return ['Enter your brand name.', 'brand']; const file = form.elements.file.files[0]?.name || u.audit?.file; u.audit = { ...f, brand: f.brand.trim(), links: new FormData(form).getAll('links'), file }; if (u.build) u.build.brand = f.brand.trim(); delete u.seen?.insight; } },

  insight: { title: (u) => `How ${brandOf(u)} is doing`, about: 'Worked out from your answers and sample data. This demo doesn’t open your website or accounts.', view: (u) => think(u, ['Reading your answers', 'Scoring five parts of the business', 'Comparing with your category', 'Choosing what to fix first'], () => { const r = audit(u), c = category(u.audit?.category); return `<div class="score"><strong>${r.score}</strong><span>out of 100. ${r.score >= 65 ? 'A strong base with a few gaps.' : r.score >= 48 ? 'A fair base with clear things to fix.' : 'Several basics need work first.'}</span></div>
      <section><h2>Score by area</h2>${bars(r.areas.map((x) => [x.name, x.score, String(x.score)]))}</section>
      <section><h2>What to fix first</h2><ol class="fixes">${r.order.slice(0, 3).map((x) => `<li><b>${esc(x.name)}</b><p>${esc(x.why)}</p><p>${esc(x.fix)}</p></li>`).join('')}</ol></section>
      <section><h2>Who you compete with</h2>${table(['Type of competitor', 'How to stand out'], c.competitors.map((n, i) => [n, ['Show how it is made and who makes it', 'Answer faster and offer more personal products', 'Prove quality with reviews, photos and easy returns'][i]]))}</section>${forward('Make my report')}`; }) },

  prefs: { title: 'What are you working with?', about: 'Any details work. Your budget shapes every suggestion.', view: (u) => { const p = u.prefs || {}, drop = u.type === 'drop'; return `<form><div class="grid">${field('budget', 'Budget to start', p.budget, 'placeholder="2 lakh"', 'Write it any way: 2 lakh, 75k or 200000')}${drop ? '' : select('model', 'How you want to sell', ['Hold my own stock', 'Dropship, no stock', 'Not sure yet'], p.model)}${select('time', 'Time you can give each week', ['Under 10 hours', '10 to 20 hours', 'Full time'], p.time)}${field('city', 'Your city', p.city, 'maxlength="60"')}${field('brand', drop ? 'Store name (optional)' : 'Brand name idea (optional)', p.brand, 'maxlength="60"')}</div>
      <fieldset><legend>What interests you?</legend><div class="chipset">${categories.map((c) => radio('likes', c.id, p.likes?.includes(c.id), c.name, 'checkbox')).join('')}</div></fieldset>${go('Research the market', fill)}</form>`; },
    send: (u, f, form) => { if (!rupees(f.budget)) return ['Enter a budget, such as 2 lakh.', 'budget']; u.prefs = { ...f, ...(u.type === 'drop' ? { model: 'Dropship, no stock' } : {}), brand: f.brand.trim(), likes: new FormData(form).getAll('likes') }; if (u.build && f.brand.trim()) u.build.brand = f.brand.trim(); delete u.seen?.research; } },

  research: { title: 'Categories that suit you', about: 'Sample market figures, matched to your budget and interests.', view: (u) => think(u, ['Reading your budget and interests', 'Checking demand in six categories', 'Comparing competition and starting cost', 'Ranking what fits you'], () => { const m = matches(u); return `<section><h2>How well each one fits you</h2>${bars(m.map((x) => [x.c.name, x.fit, `${x.fit}%`]))}</section>
      <section><h2>Your top three</h2><ol class="fixes">${m.slice(0, 3).map(({ c, why }) => `<li><b>${esc(c.name)}</b><p>${esc(c.why)} ${esc(why)}</p><p>Risk: ${esc(c.risk.toLowerCase())}.${c.licence ? ` ${esc(c.licence)}.` : ''}</p></li>`).join('')}</ol></section>
      <section><h2>All categories</h2>${table(['Category', 'Demand', 'Competition', 'Usual starting budget'], m.map(({ c }) => [c.name, `${c.demand} of 100`, c.rivals, inr(c.start)]))}</section>${forward('Choose what to sell')}`; }) },

  pick: { title: (u) => (u.type === 'drop' ? 'Choose products to test' : 'Choose what to sell'), about: 'Pick one category, then up to three products to start with.', view: (u) => { const m = matches(u), now = u.pick?.category || m[0].c.id, c = category(now), on = u.pick?.products || []; return `<form><fieldset><legend>Category</legend><div class="chipset">${m.map((x) => radio('category', x.c.id, x.c.id === now, `${esc(x.c.name)}, ${x.fit}% fit`)).join('')}</div></fieldset>
      <fieldset><legend>Products</legend><div class="rows">${c.products.map(([n, type, price, cost]) => radio('products', n, on.includes(n), `<b>${esc(n)}</b><em>${esc(type)}</em><em>Buy ${inr(buy(u, cost))}</em><em>Sell ${inr(price)}</em><em>Margin ${Math.round((1 - buy(u, cost) / price) * 100)}%</em>`, 'checkbox')).join('')}</div><small>Sample prices. Margin is before ${u.type === 'drop' ? '' : 'packaging, '}delivery and ads.</small></fieldset>${go(u.type === 'drop' ? 'Check the profit' : 'Find suppliers')}</form>`; },
    change: (u, e) => { if (e.target.name === 'category') { u.pick = { category: e.target.value, products: [] }; delete u.supply; save(); draw(); $(`[value="${e.target.value}"]`)?.focus(); } else if (e.target.name === 'products') { const l = $$('[name=products]:checked'); if (l.length > 3) { e.target.checked = false; toast('Choose up to three to start with'); return; } u.pick = { category: $('[name=category]:checked').value, products: l.map((x) => x.value) }; save(); } },
    send: (u) => { if (!u.pick?.products?.length) return 'Choose at least one product.'; } },

  supply: { title: 'Choose a supplier and packaging', about: 'Sample makers and prices. Totals change as you choose.', view: (u) => { const o = order(u); return `<form><fieldset><legend>Supplier</legend><div class="rows">${o.c.suppliers.map((s) => radio('supplier', s.name, s === o.sup, `<b>${esc(s.name)}, ${esc(s.city)}</b><em>${esc(s.note)}</em><em>Smallest order ${s.min}</em><em>${s.days} days</em><em>${s.rate === 1 ? 'Lowest price' : `${Math.round((s.rate - 1) * 100)}% higher price`}</em>`)).join('')}</div></fieldset>
      <fieldset><legend>${o.drop ? 'Samples to order first' : 'How many of each'}</legend><div class="grid">${o.items.map((i) => field(`qty-${i.name}`, esc(i.name), i.qty, `inputmode="numeric" data-qty="${esc(i.name)}"`, `${inr(i.unit)} each`)).join('')}</div></fieldset>
      <fieldset><legend>Packaging</legend><div class="two">${PACKS.map((p) => radio('pack', p.id, p === o.pack, `<b>${esc(p.name)}, ${inr(p.cost)}</b>${esc(p.text)}`)).join('')}</div></fieldset>
      <div id="sum">${sumUp(o)}</div>${go('Make my report')}</form>`; },
    change: (u, e) => { const s = (u.supply ||= {}); if (e.target.name === 'supplier') { s.supplier = e.target.value; delete s.qty; save(); draw(); $(`[value="${CSS.escape(e.target.value)}"]`)?.focus(); return; } if (e.target.name === 'pack') s.pack = e.target.value; save(); $('#sum').innerHTML = sumUp(order(u)); },
    input: (u, e) => { const q = e.target.dataset.qty; if (!q) return; const s = (u.supply ||= {}); s.qty = { ...Object.fromEntries(order(u).items.map((i) => [i.name, i.qty])), [q]: Math.min(100000, Math.max(0, parseInt(e.target.value, 10) || 0)) }; save(); $('#sum').innerHTML = sumUp(order(u)); },
    send: (u) => { const o = order(u); if (!o.units) return 'Enter how many to order.'; u.supply = { ...u.supply, supplier: o.sup.name, pack: o.pack.id, qty: Object.fromEntries(o.items.map((i) => [i.name, i.qty])) }; } },

  profit: { title: 'What each order leaves you', about: 'Many products look good until delivery, ads and returns are paid.', view: (u) => { const l = tests(u), top = [...l].sort((a, b) => b.left - a.left)[0];
      return `${top.left > 0 ? note(`${top.name} leaves the most: about ${inr(top.left)} an order.`) : '<p class="bad">None of these leaves a profit. Go back and choose others.</p>'}<section><h2>From the price to your profit</h2>${table(['Product', 'Price', 'Supplier', 'Delivery', 'Ads', 'Returns', 'You keep'], l.map((x) => [x.name, inr(x.price), inr(x.cost), inr(SHIP), inr(x.price * AD_SHARE), inr(x.price * 0.11), inr(x.left)]))}<p class="mute">Sample costs. Ads are 22% of the price and returns 11%, which is usual when many buyers pay cash.</p></section>
      <section><h2>Is it worth testing?</h2><ol class="fixes">${l.map((x) => `<li><b>${esc(x.name)}: ${x.left >= 90 ? 'test it' : x.left > 0 ? 'thin profit' : 'skip it'}</b><p>${x.left >= 90 ? `Ten orders a day would leave about ${inr(x.left * 300)} a month.` : x.left > 0 ? 'One returned parcel wipes out several sales. Sell it as a set of two or raise the price.' : 'It loses money on every order at this price.'}</p></li>`).join('')}</ol></section><div class="go"><button class="btn" data-next>Choose a supplier</button><a class="btn alt" href="#pick">Change products</a></div>`; } },

  source: { title: 'Choose who sends your orders', about: 'They keep the stock, pack each order and ship it to your buyer. Sample suppliers.', view: (u) => { const l = senders(category(categoryOf(u))), now = u.source?.supplier || l[2].name; return `<form><fieldset><legend>Supplier</legend><div class="rows">${l.map((s) => radio('supplier', s.name, s.name === now, `<b>${esc(s.name)}, ${esc(s.city)}</b><em>Sends in ${s.ship} ${s.ship === 1 ? 'day' : 'days'}</em><em>No smallest order</em><em>${s.rate === 1 ? 'Lowest price' : `${Math.round((s.rate - 1) * 100)}% higher price`}</em>`)).join('')}</div><small>Order one sample to your own address first, so you know what your buyers get.</small></fieldset>${go('Set up the store')}</form>`; },
    send: (u, f) => { if (!f.supplier) return 'Choose a supplier.'; u.source = { supplier: f.supplier }; } },

  launch: { title: 'Set up the store and test ads', about: 'Your products go into the store, and a small test ad is made for each one.', view: (u) => { const l = u.launch || {}, first = tests(u)[0]; return `<form><div class="grid">${select('platform', 'Store runs on', ['Shopify', 'WooCommerce', 'Custom website'], l.platform)}${field('daily', 'Ad budget a day for each product', l.daily || '500', 'inputmode="numeric"', 'Write it any way: 500 or 1k')}${select('days', 'Test for', ['3 days', '5 days', '7 days'], l.days || '5 days')}</div>
      <div id="sum">${testSum(u)}</div>${note(`Stop a product after ${inr(Math.max(200, (first.price - first.cost - SHIP) * 2))} of ads with no order. Keep the ones that sell.`)}${go('Open my dashboard')}</form>`; },
    input: (u, e) => { if (e.target.name === 'daily') $('#sum').innerHTML = testSum(u); }, change: (u, e) => { if (e.target.name === 'days') $('#sum').innerHTML = testSum(u); },
    send: (u, f) => { if (!rupees(f.daily)) return ['Enter a daily budget, such as 500.', 'daily']; u.launch = { ...f }; } },

  report: { title: (u) => `Business report: ${brandOf(u)}`, about: 'A sample report from your answers. Check the figures before you spend money.', view: (u) => think(u, ['Collecting your answers', 'Working out the numbers', 'Planning the first 90 days', 'Writing your report'], () => (u.type === 'brand' ? brandReport(u) : newReport(u)) + `<div class="go"><button class="btn" data-next>Talk to the sales team</button><button class="btn alt" data-print>Print or save as PDF</button></div>`) },

  call: { title: 'Talk to the sales team', about: 'Pick a time to go through your report. This is a demo, so nobody will call.', view: (u) => { const c = u.call || {}, days = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d; }).filter((d) => d.getDay()).map((d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }));
      if (c.day && !c.edit) return `<div class="done"><h2>${esc(c.how)} booked</h2><p>${esc(c.day)} at ${esc(c.time)}. The team will have your report open.</p>${c.note ? `<p>Your note: ${esc(c.note)}</p>` : ''}</div>${note(c.done ? 'The team has marked this call as finished. Your proposal is ready.' : 'It also shows in the admin dashboard under Consultations. For the demo, you can go straight to the proposal.')}<div class="go"><button class="btn" data-next>${c.done ? 'See my proposal' : 'Finish the call and see my proposal'}</button><button class="btn alt" data-again>Change the time</button></div>`;
      return `<form><fieldset><legend>How should we talk?</legend><div class="chipset">${['Phone call', 'Video call', 'WhatsApp call'].map((h, i) => radio('how', h, c.how ? c.how === h : !i, h)).join('')}</div></fieldset><fieldset><legend>Day</legend><div class="chipset">${days.map((d, i) => radio('day', d, c.day && days.includes(c.day) ? c.day === d : !i, d)).join('')}</div></fieldset><fieldset><legend>Time</legend><div class="chipset">${['10:30 am', '12:00 pm', '3:00 pm', '4:30 pm', '6:00 pm'].map((t, i) => radio('time', t, c.time ? c.time === t : !i, t)).join('')}</div></fieldset><label>Anything we should know? (optional)<textarea name="note" rows="3" maxlength="500">${esc(c.note || '')}</textarea></label>${go('Book this time')}</form>`; },
    send: (u, f) => { u.call = { ...f, note: f.note.trim() }; save(); draw(); return true; }, leave: (u) => { u.call.done = true; proposal(u); } },

  proposal: { title: 'Your service proposal', about: 'Sample prices. Add or remove services and the total changes.', view: (u) => { const p = proposal(u), t = totals(p), locked = p.status === 'Accepted';
      return `${p.off ? note(`The team added a ${p.off}% discount.`) : ''}<form><div class="rows">${SERVICES.map((s) => `<label class="opt"><input type="checkbox" name="services" value="${s.id}"${p.services.includes(s.id) ? ' checked' : ''}${locked ? ' disabled' : ''}><span><b>${s.name}${!locked && wants(u).includes(s.id) ? ' <mark>Suggested</mark>' : ''}</b><em class="wide">${s.text}</em><em>${s.month ? `${inr(s.month)} a month` : `${inr(s.once)} once`}</em></span></label>`).join('')}</div>
      <div id="sum">${facts([['One-time setup', inr(t.once)], ['Every month', inr(t.month)], ['First payment', inr(t.once + t.month)]])}</div>${locked ? `<div class="done"><h2>Accepted</h2><p>Signed by ${esc(p.sign)} on ${new Date(p.on).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}. No payment is taken in this demo.</p></div><div class="go"><button type="button" class="btn" data-next>Start building</button><button type="button" class="btn alt" data-reopen>Change services</button></div>` : `<div class="grid">${field('sign', 'Type your name to accept', '', 'maxlength="80" autocomplete="off"')}<label>Ask for a change (optional)<input name="ask" maxlength="200" value="${esc(p.ask || '')}"></label></div>${go('Accept proposal', '<button type="button" class="btn alt" data-ask>Send change request</button>')}`}</form>`; },
    change: (u, e) => { if (e.target.name !== 'services') return; const p = proposal(u); p.services = $$('[name=services]:checked').map((x) => x.value); save(); const t = totals(p); $('#sum').innerHTML = facts([['One-time setup', inr(t.once)], ['Every month', inr(t.month)], ['First payment', inr(t.once + t.month)]]); },
    send: (u, f) => { const p = proposal(u); if (!p.services.length) return 'Choose at least one service.'; if (!f.sign.trim()) return ['Type your name to accept.', 'sign']; Object.assign(p, { status: 'Accepted', sign: f.sign.trim(), on: new Date().toISOString() }); } },

  build: { title: 'Build your brand', about: 'Choose how it looks, then follow the work to launch.', view: (u) => { const b = build(u), left = TASKS.filter(([id]) => !b.tasks[id]); return `<form><div class="studio"><div><div class="grid one">${field('brand', 'Brand name', b.brand, 'maxlength="40"')}${field('line', 'Short line under the name', b.line, 'maxlength="60"')}</div><fieldset><legend>Colour</legend><div class="chipset">${LOOKS.map(([id, n, c]) => radio('look', id, b.look === id, `<i style="background:${c}"></i>${n}`)).join('')}</div></fieldset></div><div id="shop">${shop(u)}</div></div>
      <fieldset><legend>Launch work: ${TASKS.length - left.length} of ${TASKS.length} done</legend><div class="rows">${TASKS.map(([id, n, who]) => radio('tasks', id, b.tasks[id], `<b>${n}</b><em>${who}</em>`, 'checkbox')).join('')}</div><small>The Ecomtech team sees the same list in the admin dashboard. Tick each one to follow the demo.</small></fieldset>
      ${go(left.length ? 'Finish and open my dashboard' : 'Launch and open my dashboard', left.length ? '<button type="button" class="btn alt" data-all>Mark all as done</button>' : '')}</form>`; },
    input: (u, e) => { if (['brand', 'line'].includes(e.target.name)) { u.build[e.target.name] = e.target.value; save(); $('#shop').innerHTML = shop(u); } },
    change: (u, e) => { const b = build(u); if (e.target.name === 'look') { b.look = e.target.value; save(); $('#shop').innerHTML = shop(u); } if (e.target.name === 'tasks') { b.tasks[e.target.value] = e.target.checked; save(); const y = scrollY, v = e.target.value; draw(); scrollTo(0, y); $(`[value="${v}"]`).focus({ preventScroll: true }); } },
    send: (u) => { if (!u.build.brand.trim()) return ['Enter a brand name.', 'brand']; TASKS.forEach(([id]) => { u.build.tasks[id] = true; }); } },
};

// A dropshipper pays the single-piece price.
const buy = (u, cost) => (u.type === 'drop' ? dropCost(cost) : cost);
const tests = (u) => category(categoryOf(u)).products.filter((p) => u.pick?.products?.includes(p[0])).map(([name, , price, cost]) => ({ name, price, cost: dropCost(cost), left: perOrder(price, dropCost(cost), true) }));
const testSum = (u) => { const daily = rupees($('[name=daily]')?.value ?? u.launch?.daily ?? '500'), days = parseInt($('[name=days]')?.value ?? u.launch?.days ?? '5', 10), n = tests(u).length, cost = daily * days * n, budget = rupees(u.prefs?.budget); return `${facts([['Products to test', String(n)], ['Test ads in total', inr(cost), `${days} days`], ['Left from your budget', inr(budget - cost), `of ${inr(budget)}`]])}${cost > budget ? '<p class="bad">This is over your budget. Test fewer days or spend less a day.</p>' : ''}`; };
const sumUp = (o) => `${facts([['Products', inr(o.stock), `${o.units} units`], ['Packaging', inr(o.packs)], ['Left from your budget', inr(o.left), `of ${inr(o.budget)}`]])}${o.left < 0 ? '<p class="bad">This is over your budget. Order fewer, or choose a supplier with a smaller first order.</p>' : ''}`;
const shop = (u) => { const b = build(u), [, , c, bg, on] = LOOKS.find((l) => l[0] === b.look), cat = category(categoryOf(u)), names = u.pick?.products?.length ? cat.products.filter((p) => u.pick.products.includes(p[0])) : cat.products.slice(0, 3); return `<div class="shop" style="--shop:${c};--paper:${bg};--on:${on}"><div class="bar"><b>${esc(b.brand || 'Your brand')}</b><span>Shop</span></div><div class="hero"><strong>${esc(b.line)}</strong><span>Shop ${esc(cat.name.toLowerCase())}</span></div><ul>${names.map(([n, , price]) => `<li><i>${esc(n[0])}</i><b>${esc(n)}</b><span>${inr(price)}</span></li>`).join('')}</ul></div>`; };

const PLAN = (first) => table(['When', 'What happens'], [['Days 1 to 30', first], ['Days 31 to 60', 'Start ads with a small budget, post each week and book two small creators'], ['Days 61 to 90', 'Stop what loses money, put more into what works and plan the next products']]);
function brandReport(u) {
  const r = audit(u), lost = r.known ? (r.sales * r.back) / 100 : 0, better = r.known && r.back > 8 ? (r.sales * (r.back - 8)) / 100 : 0, top = r.order.slice(0, 3);
  return `<section><h2>In short</h2><p>${esc(brandOf(u))} scores ${r.score} out of 100. The first thing to fix is ${esc(top[0].name.toLowerCase())}. ${esc(top[0].why)}</p></section>
    ${facts([['Sales in a month', r.sales ? inr(r.sales) : 'Not given'], ['Ad spend in a month', r.ads ? inr(r.ads) : 'None'], ['Value of orders that come back', r.known ? inr(lost) : 'Not given', r.known ? 'a month' : '']])}
    ${better ? note(`If returns fell from ${r.back}% to 8%, about ${inr(better)} more of your sales would be kept each month. This is a sum, not a promise.`) : ''}
    <section><h2>Score by area</h2>${bars(r.areas.map((x) => [x.name, x.score, String(x.score)]))}</section>
    <section><h2>What to do</h2><ol class="fixes">${top.map((x) => `<li><b>${esc(x.name)}</b><p>${esc(x.fix)}</p></li>`).join('')}</ol></section>
    <section><h2>First 90 days</h2>${PLAN(top[0].fix)}</section><section><h2>Services that match</h2><p>${wants(u).map((id) => SERVICES.find((s) => s.id === id).name).join(', ')}</p></section>`;
}
function newReport(u) {
  const o = order(u), rest = Math.max(0, o.left), even = o.per > 0 ? Math.ceil(o.spent / o.per) : 0;
  return `<section><h2>In short</h2><p>Start ${esc(brandOf(u))} in ${esc(o.c.name.toLowerCase())} with ${esc(o.items.map((i) => i.name.toLowerCase()).join(', '))}. ${esc(o.c.why)}</p></section>
    ${facts([['Your budget', inr(o.budget)], ['First order with packaging', inr(o.spent)], ['Profit from each order', inr(o.per), 'average, after ads and delivery'], ['Orders to earn back the stock', even ? even.toLocaleString('en-IN') : 'Not possible yet', even ? '' : 'costs are higher than the price']])}
    <section><h2>Your products</h2>${table(['Product', 'Order', 'Buying cost', 'Selling price', 'Profit from each'], o.items.map((i) => [i.name, String(i.qty), inr(i.unit), inr(i.price), inr(i.profit)]))}<p class="mute">Profit takes off packaging, ₹71 for delivery and 22% of the price for ads. These are sample costs.</p></section>
    <section><h2>Where the budget goes</h2>${o.budget ? bars([['Products', (o.stock / o.budget) * 100, inr(o.stock)], ['Packaging', (o.packs / o.budget) * 100, inr(o.packs)], ['Left for store and ads', (rest / o.budget) * 100, inr(rest)]]) : ''}${o.left < 0 ? '<p class="bad">The first order is over your budget. Go back and order fewer.</p>' : ''}</section>
    <section><h2>What to watch</h2><ul class="plain"><li>${esc(o.c.risk)}.</li>${o.c.licence ? `<li>${esc(o.c.licence)}.</li>` : ''}<li>${esc(o.sup.name)}, ${esc(o.sup.city)} takes about ${o.sup.days} days. Order samples first.</li></ul></section>
    <section><h2>First 90 days</h2>${PLAN(`Order samples from the ${o.sup.name.toLowerCase()}, design the packaging and build the store`)}</section>`;
}

/* ---- page ---- */
let hide;
const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => el.classList.remove('on'), 2800); };
function rail(u) {
  const steps = path(u), next = nextStep(u), at = steps.indexOf(step), count = steps.filter((s) => u.done[s]).length;
  $('#rail').innerHTML = `<a class="brand" href="index.html"><img src="icon.svg" alt="">Ecomtech</a><div class="meter"><p>Step ${at + 1}${u.type ? ` of ${steps.length}` : ''}<span>${STEPS[step]}</span></p><i><b style="width:${u.type ? (count / steps.length) * 100 : 0}%"></b></i></div>
    <nav aria-label="Setup steps"><ol>${steps.map((s) => `<li class="${u.done[s] ? 'ok' : ''}">${u.done[s] || s === next ? `<a href="#${s}"${s === step ? ' aria-current="step"' : ''}>${STEPS[s]}</a>` : `<span>${STEPS[s]}</span>`}</li>`).join('')}<li class="last${next ? '' : ' ok'}"><a href="${dashOf(u)}">${u.type === 'drop' ? 'Dropshipper dashboard' : 'Unified dashboard'}</a></li></ol></nav>
    <div class="foot"><p><b>${esc(u.name)}</b><span>${esc(u.email)}</span></p>${next ? '<button data-skip>Fill every step</button>' : ''}<button data-restart>Start again</button><button data-out>Log out</button></div>`;
  const nav = $('#rail nav'), now = $('#rail [aria-current]'); // on phones the steps scroll sideways
  if (now) nav.scrollLeft = now.parentElement.offsetLeft - 16;
}
function draw() {
  const u = me();
  if (!u) return location.replace('account.html');
  clearTimeout(timer);
  const v = views[step], t = typeof v.title === 'function' ? v.title(u) : v.title;
  rail(u);
  $('#main').innerHTML = `<div class="page"><h1>${esc(t)}</h1><p class="lead">${esc(v.about)}</p>${v.view(u)}</div>`;
  $$('#main form').forEach((f) => { f.noValidate = true; });
  document.title = `${STEPS[step]} | Ecomtech`;
}
function route() {
  const u = me();
  if (!u) return location.replace('account.html');
  const want = location.hash.slice(1), next = nextStep(u), steps = path(u);
  step = steps.includes(want) && (u.done[want] || want === next) ? want : next || steps.at(-1);
  draw(); scrollTo(0, 0);
}
function advance() {
  const u = me();
  views[step].leave?.(u);
  u.done[step] = true; save();
  const l = path(u), to = l[l.indexOf(step) + 1];
  if (!to) { location.href = dashOf(u); return; }
  if (location.hash === `#${to}`) route(); else location.hash = to;
  $('#main').focus({ preventScroll: true });
}
const problem = (p) => { const [text, id] = [p].flat(), el = $('#main .bad[role=alert]'); el.textContent = text; el.hidden = false; if (id) $(`[name="${id}"]`).focus(); };
// Fills whatever is still empty with sample answers, so the whole flow can be shown in one go.
function fillAll(u) {
  u.type ||= 'brand';
  if (u.type === 'brand') u.audit ||= { ...SAMPLE.audit };
  else { u.prefs ||= u.type === 'drop' ? { ...SAMPLE.drop, model: 'Dropship, no stock' } : { ...SAMPLE.prefs }; if (!u.pick?.products?.length) { const c = category(u.pick?.category || matches(u)[0].c.id); u.pick = { category: c.id, products: c.products.slice(0, 2).map((p) => p[0]) }; } if (u.type === 'drop') { u.source ||= { supplier: senders(category(u.pick.category))[2].name }; u.launch ||= { platform: 'Shopify', daily: '500', days: '5 days' }; u.seen = { research: true }; path(u).forEach((s) => { u.done[s] = true; }); save(); return; } const o = order(u); u.supply = { supplier: o.sup.name, pack: o.pack.id, qty: Object.fromEntries(o.items.map((i) => [i.name, i.qty])) }; }
  u.call ||= { how: 'Video call', day: 'Tomorrow', time: '3:00 pm', note: '' }; u.call.done = true;
  Object.assign(proposal(u), { status: 'Accepted', sign: proposal(u).sign || u.name, on: proposal(u).on || new Date().toISOString() });
  if (!u.proposal.services.length) u.proposal.services = wants(u);
  TASKS.forEach(([id]) => { build(u).tasks[id] = true; });
  u.seen = { insight: true, research: true, report: true };
  path(u).forEach((s) => { u.done[s] = true; }); save();
}

document.addEventListener('submit', (e) => {
  e.preventDefault();
  const said = views[step].send(me(), Object.fromEntries(new FormData(e.target)), e.target);
  if (said === true) return;
  if (said) return problem(said);
  advance();
});
const calm = () => { const el = $('#main .bad[role=alert]'); if (el) el.hidden = true; };
['change', 'input'].forEach((n) => document.addEventListener(n, (e) => { if (e.target.closest('#main')) calm(); if (e.target.closest('#main')) views[step][n]?.(me(), e); }));
document.addEventListener('click', (e) => {
  const d = e.target.closest('button')?.dataset, u = me();
  if (!d) return;
  if ('next' in d) advance();
  else if ('fill' in d) { calm(); const form = $('#main form'); Object.entries(SAMPLE[u.type === 'drop' ? 'drop' : step]).forEach(([k, v]) => { if (Array.isArray(v)) form.querySelectorAll(`[name="${k}"]`).forEach((x) => { x.checked = v.includes(x.value); }); else form.elements[k].value = v; }); }
  else if ('print' in d) print();
  else if ('again' in d) { u.call.edit = true; draw(); }
  else if ('all' in d) { TASKS.forEach(([id]) => { u.build.tasks[id] = true; }); save(); const y = scrollY; draw(); scrollTo(0, y); }
  else if ('reopen' in d) { u.proposal.status = 'Sent'; delete u.done.proposal; save(); draw(); }
  else if ('ask' in d) { const ask = $('[name=ask]').value.trim(); if (!ask) return $('[name=ask]').focus(), problem('Write the change you want first.'); Object.assign(u.proposal, { ask, status: 'Change asked' }); save(); toast('Change request saved. It shows in the admin dashboard.'); }
  else if ('skip' in d) { fillAll(u); location.href = dashOf(u); }
  else if ('restart' in d) { if (confirm('Clear every answer for this account and start again?')) { restart(u); location.hash = 'type'; route(); } }
  else if ('out' in d) { logout(); location.href = 'index.html'; }
});
addEventListener('hashchange', route);
watch(() => { if (!document.activeElement?.matches('input[type=text],input:not([type]),textarea')) draw(); });
if (me()) route();
