// Shared by the client dashboard and the admin dashboard: menu, routing, tables, side panel.
// Each dashboard passes in its own menus and tabs.
import { esc } from './markdown.js';
import { lineChart } from './charts.js';

const $ = (s) => document.querySelector(s);
let menus, tabs, state;
const ICONS = {
  leads: 'M5 5h14v11H9l-4 4z', clients: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3 2.8 3 5.5', projects: 'M4 5h16v14H4zM4 9h16M8 13h5', money: 'M7 5h10M7 9h10M7 5c6 0 8 1 8 4s-3 4-8 4l7 7', team: 'M5 6l2 2 3-3M5 13l2 2 3-3M13 7h6M13 14h6M5 20h14',
  overview: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z', store: 'M4 9l1.5-5h13L20 9M4 9h16v2a3 3 0 0 1-5.3 1.6 3.4 3.4 0 0 1-5.4 0A3 3 0 0 1 4 11zM6 14v6h12v-6',
  logistics: 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7.5 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM17.5 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z', meta: 'M4 10v4h3l8 5V5L7 10zM18.5 9a4 4 0 0 1 0 6',
  google: 'M12 3l2.6 6L21 9.6l-4.8 4.2L17.6 20 12 16.7 6.4 20l1.4-6.2L3 9.6 9.4 9z', seo: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 21 21', analytics: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  settings: 'M5 7h9M18 7h1M5 17h1M10 17h9M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
};
let route = 'overview', expanded = '', tables = {}, charts = [];

/* ---- building blocks the tabs return ---- */
const toneOf = { Delivered: 'good', Active: 'good', Refunded: 'good', Recovered: 'good', Accepted: 'good', Paid: 'good', Indexed: 'good', 'In stock': 'good', Working: 'good', 'Failed delivery': 'bad', Returned: 'bad', 'Out of stock': 'bad', 'Not indexed': 'bad', 'In transit': 'info', 'Out for delivery': 'info', 'Pickup booked': 'info', Upcoming: 'info', 'To ship': 'warn', Returning: 'warn', Open: 'warn', Requested: 'warn', 'Low stock': 'warn', Disputed: 'warn', New: 'warn', Client: 'good', Live: 'good', Done: 'good', Healthy: 'good', Received: 'good', Overdue: 'bad', 'At risk': 'bad', Blocked: 'bad', Contacted: 'info', 'Proposal sent': 'info', Building: 'info', Design: 'info', Testing: 'info', Due: 'warn', 'Needs a look': 'warn', 'To do': 'warn', 'In progress': 'info', 'Finding supplier': 'warn', 'Samples ordered': 'info', Confirmed: 'good', 'Not connected': 'warn' };
const cell = (c, r) => {
  const v = c.value(r);
  if (c.kind === 'status') return `<span class="st ${toneOf[v] || ''}">${esc(v)}</span>`;
  return c.kind === 'strong' ? `<b>${esc(v)}</b>` : esc(v);
};
const block = {
  note: (b) => `<p class="note">${esc(b.text)}</p>`,
  kpis: (b) => `<dl class="kpis">${b.items.map((k) => `<div><dt>${esc(k.label)}</dt><dd class="num">${esc(k.value)}</dd><span class="${k.tone || ''}">${esc(k.sub || '')}</span></div>`).join('')}</dl>`,
  chart: (b) => { charts.push(b); return `<section><h2>${esc(b.title)}</h2>${b.series.length > 1 ? `<div class="key">${b.series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` : ''}<div class="chart" data-chart="${charts.length - 1}"></div></section>`; },
  bars: (b) => { const max = b.max || Math.max(...b.items.map((x) => x[1])); return `<section><h2>${esc(b.title)}</h2>${b.items.map(([l, v, t]) => `<div class="bar"><span>${esc(l)}</span><div><i style="width:${Math.max(0, (v / max) * 100)}%"></i></div><span class="num">${esc(t)}</span></div>`).join('')}</section>`; },
  todo: (b) => `<section><h2>${esc(b.title)}</h2><ul class="todo">${b.items.map((t) => `<li><div><b>${esc(t.title)}</b><p>${esc(t.text)}</p></div>${t.to ? `<a href="#${t.to}">${esc(t.link)}</a>` : ''}</li>`).join('')}</ul></section>`,
  two: (b) => `<div class="two">${b.items.map(html).join('')}</div>`,
  form: (b) => `<form class="form" data-form>${b.fields.map((f) => `<label>${esc(f.label)}${f.options ? `<select id="f-${f.id}" name="${f.id}">${f.options.map((o) => `<option${o === f.value ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>` : `<input id="f-${f.id}" name="${f.id}" value="${esc(f.value)}" inputmode="${f.mode || 'text'}" size="12">`}</label>`).join('')}<button class="btn">${esc(b.button)}</button></form>`,
  table: (b) => {
    const id = Object.keys(tables).length, old = state.tables[`${route}/${id}`];
    tables[id] = { ...b, q: '', f: 'All', sort: null, page: 0, ...old, key: `${route}/${id}` };
    const t = tables[id], opts = b.filter && ['All', ...new Set(b.rows.map(b.filter.value))];
    return `<section>${b.title ? `<h2>${esc(b.title)}</h2>` : ''}${b.search || opts || b.download ? `<div class="tools">${b.search ? `<input type="search" id="q-${id}" data-q="${id}" value="${esc(t.q)}" placeholder="${esc(b.search)}" aria-label="${esc(b.search)}">` : ''}${opts ? `<select id="fl-${id}" data-f="${id}" aria-label="${esc(b.filter.label)}">${opts.map((o) => `<option${o === t.f ? ' selected' : ''} value="${esc(o)}">${o === 'All' ? esc(b.filter.label) : esc(o)}</option>`).join('')}</select>` : ''}${b.download ? `<button class="btn alt" data-csv="${id}">Download CSV</button>` : ''}</div>` : ''}<div data-table="${id}"></div></section>`;
  },
};
const html = (b) => block[b.type](b);

function visible(t) {
  const q = t.q.toLowerCase();
  let rows = t.rows.map((r, i) => [r, i]).filter(([r]) => (t.f === 'All' || !t.filter || t.filter.value(r) === t.f) && (!q || t.cols.some((c) => String(c.value(r)).toLowerCase().includes(q))));
  if (t.sort) { const c = t.cols[t.sort.col], key = c.sort || c.value; rows = rows.sort(([a], [b]) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * t.sort.dir; }); }
  return rows;
}
const SIZE = 12;
function drawTable(id) {
  const t = tables[id], all = visible(t), pages = Math.max(1, Math.ceil(all.length / SIZE));
  t.page = Math.min(t.page, pages - 1);
  state.tables[t.key] = { q: t.q, f: t.f, sort: t.sort, page: t.page };
  const el = $(`[data-table="${id}"]`), rows = all.slice(t.page * SIZE, t.page * SIZE + SIZE);
  el.innerHTML = !all.length ? `<p class="empty">${t.rows.length ? 'Nothing matches. Change the search or filter.' : esc(t.empty || 'Nothing here right now.')}</p>` : `<div class="scroll"><table><thead><tr>${t.cols.map((c, i) => `<th class="${c.right ? 'r' : ''}" aria-sort="${t.sort?.col === i ? (t.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button data-sort="${id}:${i}">${esc(c.label)}${t.sort?.col === i ? (t.sort.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}${t.actions ? '<th><span class="mute">Action</span></th>' : ''}</tr></thead><tbody>${rows.map(([r, i]) => `<tr${t.open ? ` data-row="${id}:${i}" tabindex="0"` : ''}>${t.cols.map((c) => `<td class="${c.right ? 'r' : ''}">${cell(c, r)}</td>`).join('')}${t.actions ? `<td><div class="act">${t.actions(r).map((a, j) => `<button class="link" data-act="${id}:${i}:${j}">${esc(a.label)}</button>`).join('')}</div></td>` : ''}</tr>`).join('')}</tbody></table></div>${pages > 1 ? `<div class="pages"><span>${t.page * SIZE + 1} to ${Math.min(all.length, (t.page + 1) * SIZE)} of ${all.length}</span><div><button class="btn alt" data-page="${id}:-1"${t.page ? '' : ' disabled'}>Previous</button><button class="btn alt" data-page="${id}:1"${t.page < pages - 1 ? '' : ' disabled'}>Next</button></div></div>` : ''}`;
}
function csv(t) {
  const q = (v) => { const s = String(v); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`; };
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
}
const sizes = new ResizeObserver((list) => list.forEach(({ target, contentRect }) => { if (+target.dataset.w !== Math.round(contentRect.width)) { target.dataset.w = Math.round(contentRect.width); lineChart(target, charts[target.dataset.chart]); } }));
function draw() {
  const t = tabs[route];
  tables = {}; charts = []; sizes.disconnect();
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
const menu = (on) => { $('#side').classList.toggle('open', on); $('#veil').hidden = !on; };
let hideToast;
const toast = (s) => { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(hideToast); hideToast = setTimeout(() => t.classList.remove('on'), 2600); };
function openDrawer(d) {
  $('#drawer').innerHTML = `<header><h2 id="dtitle">${esc(d.title)}</h2><button class="btn alt" data-close>Close</button></header><dl class="facts">${d.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${d.steps ? `<h3>${esc(d.stepsTitle || 'Tracking')}</h3><ol class="steps">${d.steps.map((s) => `<li class="${s.done ? 'done' : ''}"><b>${esc(s.name)}</b><p class="mute">${esc(s.when)}</p></li>`).join('')}</ol>` : ''}`;
  $('#drawer').showModal();
}

document.addEventListener('click', (e) => {
  if (e.target === $('#drawer')) return $('#drawer').close();
  const b = e.target.closest('button'), row = e.target.closest('tr[data-row]');
  if (!b) { if (row) { const [t, i] = row.dataset.row.split(':'); openDrawer(tables[t].open(tables[t].rows[i])); } return; }
  const d = b.dataset;
  if (d.menu) { expanded = expanded === d.menu ? '' : d.menu; drawNav(); $(`[data-menu="${d.menu}"]`).focus(); }
  else if (d.range) { state.range = +d.range; draw(); $(`[data-range="${d.range}"]`).focus(); }
  else if (d.sort) { const [t, c] = d.sort.split(':').map(Number), s = tables[t].sort; tables[t].sort = { col: c, dir: s?.col === c ? -s.dir : 1 }; drawTable(t); $(`[data-sort="${d.sort}"]`).focus(); }
  else if (d.page) { const [t, n] = d.page.split(':').map(Number); tables[t].page += n; drawTable(t); }
  else if (d.csv) csv(tables[d.csv]);
  else if (d.act) { const [t, i, j] = d.act.split(':').map(Number), r = tables[t].rows[i]; const said = tables[t].actions(r)[j].run(); draw(); if (said) toast(said); }
  else if ('close' in d) $('#drawer').close();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('tr[data-row]')) e.target.click();
  if (e.key === 'Escape') menu(false);
});
document.addEventListener('input', (e) => { const id = e.target.dataset.q; if (id) { Object.assign(tables[id], { q: e.target.value, page: 0 }); drawTable(id); } });
document.addEventListener('change', (e) => {
  const id = e.target.dataset.f;
  if (id) { Object.assign(tables[id], { f: e.target.value, page: 0 }); drawTable(id); }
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
