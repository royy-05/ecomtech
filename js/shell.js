// Shared by the client dashboard and the admin dashboard: menu, routing, tables, side panel.
// Each dashboard passes in its own menus and tabs.
import { esc } from './markdown.js';
import { lineChart, columnChart } from './charts.js';

const $ = (s) => document.querySelector(s);
let menus, tabs, state;
const ICONS = {
  market: 'M4 19h16M6 15l4-5 3 3 5-7M18 6h-4M18 6v4', beat: 'M8 4h8v5a4 4 0 0 1-8 0zM8 5H5c0 3 1 4.5 3 5M16 5h3c0 3-1 4.5-3 5M12 13v4M8.5 20h7',
  finance: 'M7 5h10M7 9h10M7 5c6 0 8 1 8 4s-3 4-8 4l7 7', creators: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM5 20c0-3.6 3-6 7-6s7 2.4 7 6', growth: 'M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3zM9.5 19h5M10.5 21.5h3', scale: 'M4 20l6-7 4 3 6-9M15 7h5v5',
  leads: 'M5 5h14v11H9l-4 4z', clients: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3 2.8 3 5.5', projects: 'M4 5h16v14H4zM4 9h16M8 13h5', money: 'M7 5h10M7 9h10M7 5c6 0 8 1 8 4s-3 4-8 4l7 7', team: 'M5 6l2 2 3-3M5 13l2 2 3-3M13 7h6M13 14h6M5 20h14',
  overview: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z', store: 'M4 9l1.5-5h13L20 9M4 9h16v2a3 3 0 0 1-5.3 1.6 3.4 3.4 0 0 1-5.4 0A3 3 0 0 1 4 11zM6 14v6h12v-6',
  logistics: 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7.5 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM17.5 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z', meta: 'M4 10v4h3l8 5V5L7 10zM18.5 9a4 4 0 0 1 0 6',
  google: 'M12 3l2.6 6L21 9.6l-4.8 4.2L17.6 20 12 16.7 6.4 20l1.4-6.2L3 9.6 9.4 9z', seo: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 21 21', analytics: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  settings: 'M5 7h9M18 7h1M5 17h1M10 17h9M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
};
let route = 'overview', expanded = '', tables = {}, charts = [], doing = [];

/* ---- building blocks the tabs return ---- */
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const toneOf = { Delivered: 'good', Active: 'good', Refunded: 'good', Recovered: 'good', Accepted: 'good', Paid: 'good', Indexed: 'good', 'In stock': 'good', Working: 'good', 'Failed delivery': 'bad', Returned: 'bad', 'Out of stock': 'bad', 'Not indexed': 'bad', 'In transit': 'info', 'Out for delivery': 'info', 'Pickup booked': 'info', Upcoming: 'info', 'To ship': 'warn', Returning: 'warn', Open: 'warn', Requested: 'warn', 'Low stock': 'warn', Disputed: 'warn', New: 'warn', Client: 'good', Live: 'good', Done: 'good', Healthy: 'good', Received: 'good', Overdue: 'bad', 'At risk': 'bad', Blocked: 'bad', Contacted: 'info', 'Proposal sent': 'info', Building: 'info', Design: 'info', Testing: 'info', Due: 'warn', 'Needs a look': 'warn', 'To do': 'warn', 'In progress': 'info', 'Finding supplier': 'warn', 'Samples ordered': 'info', Confirmed: 'good', 'Not connected': 'warn', Connected: 'good', Invited: 'warn', 'Content ready': 'info', Posted: 'info', Approved: 'good', Dismissed: '', Running: 'good', Ready: 'good', 'Fix first': 'bad', Booked: 'info', Sent: 'info', 'Change asked': 'warn', 'On track': 'good', Rising: 'good', Steady: 'info', Falling: 'bad', 'Test it': 'good', Selling: 'info', Skip: '', 'You cost more': 'warn', 'You cost less': 'good', 'Same price': 'info', 'You rank higher': 'good', 'They rank higher': 'warn', 'Taken back': '' };
const cell = (c, r) => {
  const v = c.value(r);
  if (c.kind === 'status') return `<span class="st ${toneOf[v] || ''}">${esc(v)}</span>`;
  return c.kind === 'strong' ? `<b>${esc(v)}</b>` : esc(v);
};
const block = {
  note: (b) => `<div class="note">${esc(b.text)}${b.to ? ` <a href="${esc(b.to)}">${esc(b.link)}</a>` : ''}</div>`,
  // Suggestions and plans: a heading, the facts behind it and buttons.
  cards: (b) => `<section>${b.title ? `<h2>${esc(b.title)}</h2>` : ''}${b.items.length ? `<ul class="cards">${b.items.map((x) => `<li><div><p class="from">${esc(x.from)}${x.status ? ` <span class="st ${toneOf[x.status] || ''}">${esc(x.status)}</span>` : ''}</p><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div><dl>${x.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><div class="do">${x.actions.map((a, i) => `<button class="btn${i || a.quiet ? ' alt' : ''}" data-do="${doing.push(a.run) - 1}">${esc(a.label)}</button>`).join('')}</div></li>`).join('')}</ul>` : `<p class="empty">${esc(b.empty)}</p>`}</section>`,
  kpis: (b) => `<dl class="kpis">${b.items.map((k) => `<div><dt>${k.to ? `<a href="#${k.to}">${esc(k.label)}</a>` : esc(k.label)}</dt><dd class="num">${esc(k.value)}</dd><span class="${k.tone || ''}">${esc(k.sub || '')}</span></div>`).join('')}</dl>`,
  chart: (b) => { charts.push(b); return `<section><h2>${esc(b.title)}</h2>${b.series.length > 1 ? `<div class="key">${b.series.map((s, i) => `<button data-series="${charts.length - 1}:${i}" aria-pressed="true"><i style="background:${s.color}"></i>${esc(s.name)}</button>`).join('')}</div>` : ''}<div class="chart" data-chart="${charts.length - 1}"></div></section>`; },
  columns: (b) => { charts.push(b); return `<section><h2>${esc(b.title)}</h2><div class="chart" data-chart="${charts.length - 1}"></div></section>`; },
  choice: (b) => `<div class="chips show" role="group" aria-label="${esc(b.label)}">${b.items.map(([id, name]) => `<button data-pick="${b.id}:${id}" aria-pressed="${id === b.value}">${esc(name)}</button>`).join('')}</div>`,
  explore: (b) => `<div class="kpis pick" role="group" aria-label="Figure shown in the chart">${b.items.map((k) => `<button data-pick="${b.id}:${k.id}" aria-pressed="${k.id === b.value}"><em>${esc(k.label)}</em><strong class="num">${esc(k.value)}</strong><span class="${k.tone || ''}">${esc(k.sub || '')}</span></button>`).join('')}</div>${html(b.chart)}`,
  area: (b) => `<div class="area" id="area-${b.id}"><header>${svg(ICONS[b.id])}<div><h2>${esc(b.name)}</h2>${b.about ? `<p>${esc(b.about)}</p>` : ''}</div><a class="btn alt" href="#${b.to}">Open ${esc(b.name)}</a></header>${b.body.map(html).join('')}</div>`,
  // Each slice has a row beside it with the same name and number, so colour is never the only clue.
  ring: (b) => {
    const all = b.items.reduce((t, x) => t + x.value, 0), R = 70, C = 2 * Math.PI * R; let from = 0;
    const slices = b.items.map((x, i) => { const len = (x.value / all) * C, s = `<circle data-slice="${i}" cx="90" cy="90" r="${R}" stroke="${x.color}" stroke-dasharray="${Math.max(0, len - 2)} ${C}" stroke-dashoffset="${-from}"/>`; from += len; return s; }).join('');
    return `<section><h2>${esc(b.title)}</h2><div class="ring" data-total="${all}" data-unit="${esc(b.unit)}"><div><svg viewBox="0 0 180 180" aria-hidden="true">${slices}</svg><p><b class="num">${all}</b><span>${esc(b.unit)}</span></p></div><ul>${b.items.map((x, i) => `<li><a href="#${x.to}" data-slice="${i}" data-n="${x.value}"><i style="background:${x.color}"></i>${esc(x.name)}<b class="num">${x.value}</b></a></li>`).join('')}</ul></div></section>`;
  },
  pairs: (b) => { const max = Math.max(...b.items.flatMap((x) => [x.a, x.b])); return `<section><h2>${esc(b.title)}</h2><div class="key flat"><span><i style="background:var(--c2)"></i>${esc(b.keys[0])}</span><span><i style="background:var(--c1)"></i>${esc(b.keys[1])}</span></div><div class="pairs">${b.items.map((x) => `<a class="pair" href="#${b.to}"><div><b>${esc(x.name)}</b><span class="st ${toneOf[x.status] || ''}">${esc(x.status)}</span><span class="mute">${esc(x.note)}</span></div>${[[x.a, x.at, 'var(--c2)', b.keys[0]], [x.b, x.bt, 'var(--c1)', b.keys[1]]].map(([v, t, c, k]) => `<div class="track"><i style="width:calc((100% - 84px) * ${v / max});background:${c}"></i><span class="num"><span class="sr">${esc(k)} </span>${esc(t)}</span></div>`).join('')}</a>`).join('')}</div></section>`; },
  bars: (b) => { const max = b.max || Math.max(...b.items.map((x) => x[1])); return `<section><h2>${esc(b.title)}</h2>${b.items.map(([l, v, t, to]) => { const tag = to ? 'a' : 'div'; return `<${tag} class="bar"${to ? ` href="#${to}"` : ''}><span>${esc(l)}</span><div><i style="width:${Math.max(0, (v / max) * 100)}%"></i></div><span class="num">${esc(t)}</span></${tag}>`; }).join('')}</section>`; },
  todo: (b) => `<section><h2>${esc(b.title)}</h2><ul class="todo">${b.items.map((t) => `<li><div><b>${esc(t.title)}</b><p>${esc(t.text)}</p></div>${t.to ? `<a href="#${t.to}">${esc(t.link)}</a>` : ''}</li>`).join('')}</ul></section>`,
  two: (b) => `<div class="two">${b.items.map(html).join('')}</div>`,
  form: (b) => `<form class="form" data-form${b.live ? ' data-live' : ''}>${b.fields.map((f) => `<label>${esc(f.label)}${f.options ? `<select id="f-${f.id}" name="${f.id}">${f.options.map((o) => `<option${o === f.value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>` : `<input id="f-${f.id}" name="${f.id}" value="${esc(f.value)}" inputmode="${f.mode || 'text'}" size="${f.size || 12}">`}</label>`).join('')}${b.live ? '' : `<button class="btn">${esc(b.button)}</button>`}</form>`,
  table: (b) => {
    const id = Object.keys(tables).length, old = state.tables[`${route}/${id}`];
    tables[id] = { ...b, q: '', f: 'All', sort: null, page: 0, ...old, key: `${route}/${id}` };
    const t = tables[id], opts = b.filter && ['All', ...new Set(b.rows.map(b.filter.value))];
    if (opts && !opts.includes(t.f)) t.f = 'All';
    const many = (o) => (o === 'All' ? b.rows.length : b.rows.filter((r) => b.filter.value(r) === o).length);
    return `<section>${b.title ? `<h2>${esc(b.title)}</h2>` : ''}${b.search || opts || b.download ? `<div class="tools">${b.search ? `<input type="search" id="q-${id}" data-q="${id}" value="${esc(t.q)}" placeholder="${esc(b.search)}" aria-label="${esc(b.search)}">` : ''}${b.download ? `<button class="btn alt" data-csv="${id}">${svg('M12 4v11M7 11l5 5 5-5M5 20h14')}Download CSV</button>` : ''}</div>` : ''}${opts && b.rows.length ? `<div class="chips" role="group" aria-label="Filter">${opts.map((o) => `<button data-f="${id}" data-v="${esc(o)}" aria-pressed="${o === t.f}">${esc(o)}<span class="num">${many(o)}</span></button>`).join('')}</div>` : ''}<div data-table="${id}"></div></section>`;
  },
};
const html = (b) => block[b.type](b);

function visible(t) {
  const q = t.q.toLowerCase();
  let rows = t.rows.map((r, i) => [r, i]).filter(([r]) => (t.f === 'All' || !t.filter || t.filter.value(r) === t.f) && (!q || t.cols.some((c) => String(c.value(r)).toLowerCase().includes(q))));
  if (t.sort && t.cols[t.sort.col]) { const c = t.cols[t.sort.col], key = c.sort || c.value; rows = rows.sort(([a], [b]) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * t.sort.dir; }); }
  return rows;
}
const SIZE = 12;
function drawTable(id) {
  const t = tables[id], all = visible(t), pages = Math.max(1, Math.ceil(all.length / SIZE));
  t.page = Math.min(t.page, pages - 1);
  state.tables[t.key] = { q: t.q, f: t.f, sort: t.sort, page: t.page };
  const el = $(`[data-table="${id}"]`), rows = all.slice(t.page * SIZE, t.page * SIZE + SIZE);
  el.innerHTML = !all.length ? `<div class="empty">${t.rows.length ? `<p>Nothing matches your search.</p><button class="btn alt" data-clear="${id}">Clear search and filters</button>` : `<p>${esc(t.empty || 'Nothing here right now.')}</p>`}</div>` : `<label class="sortby">Sort by <select data-sortby="${id}"><option value="">Default</option>${t.cols.map((c, i) => `<option value="${i}"${t.sort?.col === i ? ' selected' : ''}>${esc(c.label)}</option>`).join('')}</select></label><div class="scroll"><table><thead><tr>${t.cols.map((c, i) => `<th class="${c.right ? 'r' : ''}" aria-sort="${t.sort?.col === i ? (t.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button data-sort="${id}:${i}">${esc(c.label)}${t.sort?.col === i ? svg(t.sort.dir > 0 ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6') : ''}</button></th>`).join('')}${t.actions ? '<th><span class="mute">Action</span></th>' : ''}</tr></thead><tbody>${rows.map(([r, i]) => `<tr${t.open ? ` data-row="${id}:${i}" tabindex="0"` : ''}>${t.cols.map((c) => `<td data-l="${esc(c.label)}" class="${c.right ? 'r' : ''}">${cell(c, r)}</td>`).join('')}${t.actions ? `<td class="acts"><div class="act">${t.actions(r).map((a, j) => `<button class="link" data-act="${id}:${i}:${j}">${esc(a.label)}</button>`).join('')}</div></td>` : ''}</tr>`).join('')}</tbody></table></div>${pages > 1 ? `<div class="pages"><span>${t.page * SIZE + 1} to ${Math.min(all.length, (t.page + 1) * SIZE)} of ${all.length}</span><div><button class="btn alt" data-page="${id}:-1"${t.page ? '' : ' disabled'}>${svg('M15 6l-6 6 6 6')}Previous</button><button class="btn alt" data-page="${id}:1"${t.page < pages - 1 ? '' : ' disabled'}>Next${svg('M9 6l6 6-6 6')}</button></div></div>` : ''}`;
}
function csv(t) {
  const q = (v) => { const s = String(v).replaceAll('\u00a0', ' '); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`; };
  const text = [t.cols.map((c) => q(c.label)), ...visible(t).map(([r]) => t.cols.map((c) => q(c.value(r))))].map((r) => r.join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv' }));
  a.download = `${route}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---- menu and page ---- */
function drawNav() {
  $('#nav').innerHTML = menus().map((m) => {
    const icon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[m.id]}"/></svg>`;
    if (!m.tabs) return `<a href="#${m.id}"${route === m.id ? ' aria-current="page"' : ''}>${icon}${esc(m.name)}</a>`;
    const on = expanded === m.id;
    return `<button data-menu="${m.id}" aria-expanded="${on}">${icon}${esc(m.name)}<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>${on ? `<ul>${m.tabs.map((t) => `<li><a href="#${t}"${t === route ? ' aria-current="page"' : ''}>${esc(tabs[t].name)}</a></li>`).join('')}</ul>` : ''}`;
  }).join('');
  // Phones and tablets: main sections along the bottom, the section's own tabs across the top.
  const list = menus(), here = list.find((m) => m.tabs?.includes(route)), main = list.slice(0, 4);
  $('#dock').innerHTML = `${main.map((m) => `<a href="#${m.tabs ? m.tabs[0] : m.id}"${m.id === route || m === here ? ' aria-current="page"' : ''}>${svg(ICONS[m.id])}${esc(m.short || m.name)}</a>`).join('')}<button data-more${main.includes(here) || route === 'overview' ? '' : ' aria-current="page"'}>${svg('M4 7h16M4 12h16M4 17h16')}Menu</button>`;
  $('#subtabs').innerHTML = here ? here.tabs.map((t) => `<a href="#${t}"${t === route ? ' aria-current="page"' : ''}>${esc(tabs[t].name)}</a>`).join('') : '';
  $('#subtabs').hidden = !here;
  const now = $('#subtabs [aria-current]');
  if (now) $('#subtabs').scrollLeft = now.offsetLeft - 16;
}
const sizes = new ResizeObserver((list) => list.forEach(({ target, contentRect }) => { if (+target.dataset.w !== Math.round(contentRect.width)) { target.dataset.w = Math.round(contentRect.width); const c = charts[target.dataset.chart]; (c.type === 'columns' ? columnChart : lineChart)(target, c); } }));
function draw() {
  const t = tabs[route];
  tables = {}; charts = []; doing = []; sizes.disconnect();
  const body = t.view().map(html).join('');
  $('#main').innerHTML = `<div class="head"><div><h1>${esc(t.title || t.name)}</h1>${t.about ? `<p>${esc(typeof t.about === 'function' ? t.about() : t.about)}</p>` : ''}</div><div class="right">${t.range ? `<div class="seg" role="group" aria-label="Date range">${[7, 30, 90].map((r) => `<button data-range="${r}" aria-pressed="${state.range === r}">${r} days</button>`).join('')}</div>` : ''}</div></div>${body}`;
  Object.keys(tables).forEach(drawTable);
  document.querySelectorAll('.chart').forEach((el) => sizes.observe(el));
  document.title = `${t.name} | Ecomtech`;
}
function go() {
  const want = location.hash.slice(1), allowed = menus().flatMap((m) => m.tabs || [m.id]);
  route = allowed.includes(want) ? want : 'overview';
  expanded = menus().find((m) => m.tabs?.includes(route))?.id || expanded;
  menu(false); drawNav(); draw(); scrollTo(0, 0);
}
const menu = (on) => { if (on) $('#hide').focus?.(); $('#side').classList.toggle('open', on); $('#veil').hidden = !on; };
let hideToast;
let undo = null;
const toast = (s, back = null) => { const t = $('#toast'); undo = back; t.innerHTML = `<span>${esc(s)}</span>${back ? '<button data-undo>Undo</button>' : ''}`; t.classList.add('on'); clearTimeout(hideToast); hideToast = setTimeout(() => t.classList.remove('on'), back ? 6000 : 2800); };
// Remembers a row as it is now and returns a function that puts it back.
function snapshot(row) {
  const copies = [row, row.src].filter(Boolean).map((x) => [x, Array.isArray(x) ? [...x] : { ...x }]);
  return () => copies.forEach(([x, old]) => { if (Array.isArray(x)) x.splice(0, x.length, ...old); else { Object.keys(x).forEach((k) => delete x[k]); Object.assign(x, old); } });
}

/* ---- jump to any page ---- */
let hits = [], pick = 0;
function drawFind() {
  const q = $('#fq').value.trim().toLowerCase();
  hits = menus().flatMap((m) => (m.tabs || [m.id]).map((t) => ({ id: t, name: tabs[t].name, group: m.tabs ? m.name : '' }))).filter((h) => `${h.group} ${h.name}`.toLowerCase().includes(q));
  pick = Math.max(0, Math.min(pick, hits.length - 1));
  $('#fl').innerHTML = hits.length ? hits.map((h, i) => `<li role="option" id="hit-${i}" data-hit="${i}" aria-selected="${i === pick}">${esc(h.name)}<span>${esc(h.group)}</span></li>`).join('') : '<li class="none">No page has that name.</li>';
  $('#fq').setAttribute('aria-activedescendant', hits.length ? `hit-${pick}` : '');
  $(`#hit-${pick}`)?.scrollIntoView({ block: 'nearest' });
}
function openFind() { if ($('dialog[open]')) return; pick = 0; $('#find').showModal(); $('#fq').value = ''; drawFind(); }
const goHit = (i) => { if (hits[i]) { $('#find').close(); location.hash = hits[i].id; } };
function openDrawer(d) {
  $('#drawer').innerHTML = `<header><h2 id="dtitle">${esc(d.title)}</h2><button class="btn alt" data-close>Close</button></header><dl class="facts">${d.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${d.steps ? `<h3>${esc(d.stepsTitle || 'Tracking')}</h3><ol class="steps">${d.steps.map((s) => `<li class="${s.done ? 'done' : ''}"><b>${esc(s.name)}</b><p class="mute">${esc(s.when)}</p></li>`).join('')}</ol>` : ''}`;
  $('#drawer').showModal();
}

document.addEventListener('click', (e) => {
  if (e.target === $('#drawer') || e.target === $('#find')) return e.target.close();
  const hit = e.target.closest('[data-hit]');
  if (hit) return goHit(+hit.dataset.hit);
  const b = e.target.closest('button'), row = e.target.closest('tr[data-row]');
  if (!b) { if (row) { const [t, i] = row.dataset.row.split(':'); openDrawer(tables[t].open(tables[t].rows[i])); } return; }
  const d = b.dataset;
  if (d.menu) { expanded = expanded === d.menu ? '' : d.menu; drawNav(); $(`[data-menu="${d.menu}"]`).focus(); }
  else if (d.range) { state.range = +d.range; draw(); $(`[data-range="${d.range}"]`).focus({ preventScroll: true }); }
  else if (d.pick) { const [k, v] = d.pick.split(':'), y = scrollY; state.pick[k] = v; draw(); $(`[data-pick="${d.pick}"]`).focus({ preventScroll: true }); scrollTo(0, y); }
  else if (d.sort) { const [t, c] = d.sort.split(':').map(Number), s = tables[t].sort; tables[t].sort = { col: c, dir: s?.col === c ? -s.dir : 1 }; drawTable(t); $(`[data-sort="${d.sort}"]`).focus(); }
  else if (d.page) { const [t, n] = d.page.split(':').map(Number); tables[t].page += n; drawTable(t); }
  else if (d.csv) csv(tables[d.csv]);
  else if (d.act) {
    const [t, i, j] = d.act.split(':').map(Number), r = tables[t].rows[i], back = snapshot(r), done = tables[t].actions(r)[j].run();
    if (!done) return;
    const { text, undo: own } = typeof done === 'string' ? { text: done } : done;
    draw(); toast(text, own === undefined ? back : own); // null means there is nothing to undo
  }
  else if (d.do) {
    const y = scrollY, done = doing[d.do]();
    draw(); scrollTo(0, y);
    if (done) typeof done === 'string' ? toast(done) : toast(done.text, done.undo);
  }
  else if (d.f) { Object.assign(tables[d.f], { f: d.v, page: 0 }); drawTable(d.f); b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }
  else if (d.clear) { Object.assign(state.tables[tables[d.clear].key], { q: '', f: 'All', page: 0 }); draw(); }
  else if (d.series) {
    const [c, i] = d.series.split(':').map(Number), s = charts[c].series, on = s.filter((x) => !x.off);
    if (on.length === 1 && !s[i].off) return toast('Keep at least one line showing');
    s[i].off = !s[i].off; b.setAttribute('aria-pressed', String(!s[i].off));
    lineChart($(`[data-chart="${c}"]`), charts[c]);
  }
  else if ('undo' in d) { undo?.(); undo = null; draw(); toast('Undone'); }
  else if ('more' in d) menu(true);
  else if ('find' in d) openFind();
  else if ('close' in d) $('#drawer').close();
});
// Pointing at a slice or its row shows that number in the middle of the ring.
function readRing(e) {
  const ring = e.target.closest?.('.ring') || e.relatedTarget?.closest?.('.ring');
  if (!ring) return;
  const on = ['pointerout', 'focusout'].includes(e.type) ? null : e.target.closest('[data-slice]')?.dataset.slice, row = on != null && ring.querySelector(`a[data-slice="${on}"]`);
  ring.classList.toggle('on', !!row);
  ring.querySelectorAll('[data-slice]').forEach((x) => x.classList.toggle('at', x.dataset.slice === on));
  ring.querySelector('p b').textContent = row ? `${Math.round((row.dataset.n / ring.dataset.total) * 100)}%` : ring.dataset.total;
  ring.querySelector('p span').textContent = row ? `${row.dataset.n} ${ring.dataset.unit}` : ring.dataset.unit;
}
['pointerover', 'pointerout', 'focusin', 'focusout'].forEach((n) => document.addEventListener(n, readRing));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('tr[data-row]')) e.target.click();
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openFind(); }
  if (e.target.id === 'fq') {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick += e.key === 'ArrowDown' ? 1 : -1; drawFind(); }
    if (e.key === 'Enter') { e.preventDefault(); goHit(pick); }
  }
  if (e.key === 'Escape') menu(false);
});
document.addEventListener('input', (e) => { if (e.target.id === 'fq') { pick = 0; drawFind(); } const id = e.target.dataset.q; if (id) { Object.assign(tables[id], { q: e.target.value, page: 0 }); drawTable(id); } });
document.addEventListener('change', (e) => {
  const live = e.target.closest('[data-live]');
  if (live) { const at = e.target.id; tabs[route].submit(Object.fromEntries(new FormData(live))); draw(); document.getElementById(at)?.focus({ preventScroll: true }); return; }
  const id = e.target.dataset.sortby;
  if (id) { tables[id].sort = e.target.value === '' ? null : { col: +e.target.value, dir: 1 }; drawTable(id); }
});
document.addEventListener('submit', (e) => {
  if (!('form' in e.target.dataset)) return;
  e.preventDefault();
  const said = tabs[route].submit(Object.fromEntries(new FormData(e.target)));
  draw(); if (said) toast(said);
});
$('#menu').onclick = () => menu(true);
$('#hide').onclick = $('#veil').onclick = () => menu(false);
addEventListener('hashchange', go);

export function start(config) {
  ({ menus, tabs, state } = config);
  go();
}
export const refresh = go;
// Draws the open page again in the same place, after the assistant changed something.
export const redraw = () => { const y = scrollY; drawNav(); draw(); scrollTo(0, y); };
