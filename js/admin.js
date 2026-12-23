// Admin dashboard: what the Ecomtech team sees across all leads and clients.
import { start } from './shell.js';

const KEY = 'ecomtech.leads', STAGES = ['New', 'Contacted', 'Proposal sent', 'Client'];
const state = { range: 30, tables: {} };
const day = (ago) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ago); return d; };
const date = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const sum = (list, f) => list.reduce((t, x) => t + f(x), 0);

/* ---- leads: sample ones, plus real requests made in this browser's AI chat ---- */
const sample = [
  ['Rhea Kapoor', 'Mittika Studio', 'Has a brand', 'Ads cost too much', 0, 'New'], ['Imran Sheikh', '', 'New brand', 'Pet care, ₹3 lakh to start', 1, 'New'], ['Joseph Mathew', '', 'New brand', 'Herbal teas, ₹2 lakh to start', 2, 'Contacted'],
  ['Neha Bansal', 'Tara Lane', 'Has a brand', 'Not enough sales', 3, 'Contacted'], ['Vikram Rao', 'Pawline', 'Has a brand', 'Too many returned orders', 5, 'Proposal sent'], ['Sunita Patil', '', 'New brand', 'Home decor, ₹5 lakh to start', 6, 'Proposal sent'], ['Devika Menon', 'Kesar & Clay', 'Has a brand', 'Too many returned orders', 40, 'Client'],
].map(([name, brand, kind, need, ago, stage]) => ({ name, brand, kind, need, phone: 'Hidden in sample', when: day(ago), stage, from: 'Sample' }));
let own = [];
try { own = (JSON.parse(localStorage.getItem(KEY)) || []).filter((l) => l && typeof l.name === 'string'); } catch { /* none saved */ }
const saveOwn = () => { try { localStorage.setItem(KEY, JSON.stringify(own)); } catch { /* not remembered */ } };
const mine = own.map((l) => ({ name: l.name, brand: l.brand || '', kind: l.brand ? 'Has a brand' : 'New brand', need: l.about || 'Asked for a call', phone: l.phone, when: new Date(l.at), stage: STAGES.includes(l.stage) ? l.stage : 'New', from: 'AI chat', saved: l }));
const leads = [...mine, ...sample];
const move = (l, stage) => { const old = l.stage; l.stage = stage; if (l.saved) { l.saved.stage = stage; saveOwn(); } return { text: `${l.name} moved to ${stage.toLowerCase()}`, undo: () => move(l, old) }; };
const NEXT = { New: ['Mark contacted', 'Contacted'], Contacted: ['Mark proposal sent', 'Proposal sent'], 'Proposal sent': ['Make client', 'Client'] };

/* ---- sample clients and work ---- */
const base = [
  { name: 'Kesar & Clay', type: 'Home and kitchen', runs: 'Shopify', sales: 1750000, was: 1625000, spend: 400000, ads: 1240000, rto: 0.075, fee: 45000, since: 40 },
  { name: 'Roop Theory', type: 'Personal care', runs: 'Shopify', sales: 920000, was: 1010000, spend: 310000, ads: 560000, rto: 0.142, fee: 35000, since: 95 },
  { name: 'Bark Bazaar', type: 'Pet care', runs: 'WooCommerce', sales: 640000, was: 520000, spend: 140000, ads: 455000, rto: 0.061, fee: 30000, since: 70 },
  { name: 'Knot & Co', type: 'Fashion accessories', runs: 'Shopify', sales: 380000, was: 365000, spend: 120000, ads: 298000, rto: 0.118, fee: 25000, since: 52 },
];
// A lead who becomes a client joins the list with no sales yet.
const clients = () => [...base, ...leads.filter((l) => l.stage === 'Client' && !base.some((c) => c.name === l.brand)).map((l) => ({ name: l.brand || `${l.name} (new brand)`, type: 'Not set', runs: 'Not set', sales: 0, was: 0, spend: 0, ads: 0, rto: 0, fee: 0, since: 0 }))];
const health = (c) => (!c.sales ? 'Setting up' : c.sales < c.was * 0.95 || c.ads / c.spend < 2 ? 'At risk' : c.rto > 0.1 ? 'Needs a look' : 'Healthy');
const why = (c) => (!c.sales ? 'No sales yet' : [c.sales < c.was * 0.95 && 'Sales are falling', c.ads / c.spend < 2 && 'Ads return under ₹2 per ₹1', c.rto > 0.1 && 'Too many orders come back'].filter(Boolean).join('. ') || 'Nothing to fix');
const WEB = ['Design', 'Building', 'Testing', 'Live'];
const sites = [{ client: 'Kesar & Clay', on: 'Shopify', stage: 'Live', due: -12, who: 'Web team' }, { client: 'Bark Bazaar', on: 'WooCommerce', stage: 'Testing', due: 4, who: 'Web team' }, { client: 'Knot & Co', on: 'Shopify', stage: 'Building', due: 11, who: 'Web team' }, { client: 'Roop Theory', on: 'Shopify', stage: 'Design', due: 20, who: 'Design team' }];
const SUPPLY = ['Finding supplier', 'Samples ordered', 'Confirmed'];
const supply = [{ who: 'Imran Sheikh', item: 'Cooling mats', qty: 200, budget: 90000, stage: 'Finding supplier' }, { who: 'Joseph Mathew', item: 'Herbal tea tins', qty: 500, budget: 75000, stage: 'Samples ordered' }, { who: 'Sunita Patil', item: 'Brass lamps', qty: 120, budget: 95000, stage: 'Finding supplier' }, { who: 'Kesar & Clay', item: 'Stoneware mugs', qty: 800, budget: 270000, stage: 'Confirmed' }];
const bills = base.flatMap((c, i) => [{ client: c.name, item: 'Monthly fee', amount: c.fee, due: day(-7), stage: 'Due' }, { client: c.name, item: 'Monthly fee', amount: c.fee, due: day(23), stage: i === 1 ? 'Overdue' : 'Received' }]);
const tasks = [{ what: 'Call Rhea about ad costs', who: 'Sales team', due: 0, stage: 'To do' }, { what: 'Pause weak ads for Roop Theory', who: 'Marketing team', due: 0, stage: 'In progress' }, { what: 'Test checkout for Bark Bazaar', who: 'Web team', due: 1, stage: 'In progress' }, { what: 'Get quotes for cooling mats', who: 'Supply team', due: 2, stage: 'To do' }, { what: 'Send proposal to Sunita', who: 'Sales team', due: -1, stage: 'Done' }];

/* ---- building blocks ---- */
const col = (label, value, extra = {}) => ({ label, value, ...extra });
const strong = (label, f) => col(label, f, { kind: 'strong' });
const money = (label, f) => col(label, (r) => inr(f(r)), { right: true, sort: f });
const status = (f = (r) => r.stage) => col('Status', f, { kind: 'status' });
const when = (label, f) => col(label, (r) => date(f(r)), { sort: (r) => +f(r) });
const kpi = (label, value, sub = '', tone = '', to = '') => ({ label, value: String(value), sub, tone, to });
const kpis = (...items) => ({ type: 'kpis', items });
const step = (list, said) => (r) => { const next = list[list.indexOf(r.stage) + 1]; return next ? [{ label: `Move to ${next.toLowerCase()}`, run: () => { r.stage = next; return `${said(r)}: ${next.toLowerCase()} (demo)`; } }] : []; };
const openLead = (l) => ({ title: l.name, facts: [['Stage', l.stage], ['Phone', l.phone], ['Brand', l.brand || 'No brand yet'], ['Needs', l.need], ['Came from', l.from], ['Date', date(l.when)]], stepsTitle: 'Progress', steps: STAGES.map((s, i) => ({ name: s, done: i <= STAGES.indexOf(l.stage), when: i < STAGES.indexOf(l.stage) ? 'Done' : i === STAGES.indexOf(l.stage) ? 'Now' : 'Not yet' })) });
const leadTable = (rows, extra = {}) => ({ type: 'table', rows, open: openLead, cols: [strong('Name', (l) => l.name), col('Brand', (l) => l.brand || 'No brand yet'), col('Needs', (l) => l.need), col('Phone', (l) => l.phone), when('Date', (l) => l.when), col('From', (l) => l.from), status()], actions: (l) => (NEXT[l.stage] ? [{ label: NEXT[l.stage][0], run: () => move(l, NEXT[l.stage][1]) }] : []), ...extra });
const roas = (c) => (c.spend ? c.ads / c.spend : 0);

const tabs = {
  overview: { name: 'Overview', title: 'Admin overview', view: () => {
    const c = clients(), open = leads.filter((l) => l.stage !== 'Client'), fresh = leads.filter((l) => l.stage === 'New'), late = bills.filter((b) => b.stage === 'Overdue'), risk = c.filter((x) => health(x) === 'At risk'), building = sites.filter((s) => s.stage !== 'Live');
    return [kpis(kpi('New leads', fresh.length, '', '', 'leads-all'), kpi('Open leads', open.length, '', '', 'leads-all'), kpi('Clients', c.length, '', '', 'clients-all'), kpi('Monthly fees', inr(sum(c, (x) => x.fee)), '', '', 'money-revenue'), kpi('Client sales, 30 days', inr(sum(c, (x) => x.sales)), '', '', 'clients-all')),
      { type: 'two', items: [{ type: 'todo', title: 'Needs attention', items: [fresh.length && { title: `${fresh.length} new ${fresh.length === 1 ? 'lead' : 'leads'} to call`, text: 'They asked for a call through the AI chat.', to: 'leads-all', link: 'Open leads' }, risk.length && { title: `${risk.length} ${risk.length === 1 ? 'client' : 'clients'} at risk`, text: risk.map((x) => x.name).join(', '), to: 'clients-health', link: 'See why' }, late.length && { title: `${inr(sum(late, (b) => b.amount))} overdue`, text: late.map((b) => b.client).join(', '), to: 'money-payments', link: 'Open payments' }, building.length && { title: `${building.length} ${building.length === 1 ? 'website' : 'websites'} in progress`, text: 'Check the ones due this week.', to: 'projects-sites', link: 'Open websites' }].filter(Boolean) },
        { type: 'bars', title: 'Leads by stage', items: STAGES.map((s) => { const n = leads.filter((l) => l.stage === s).length; return [s, n, String(n)]; }) }] },
      leadTable(leads.slice(0, 5), { title: 'Latest leads' })];
  } },
  'leads-all': { name: 'All leads', about: 'Requests from the AI chat in this browser appear at the top.', view: () => [leadTable(leads, { search: 'Search leads', filter: { label: 'All stages', value: (l) => l.stage }, download: true })] },
  'leads-new': { name: 'New brand starters', about: 'People with a budget who need a product and a brand.', view: () => [leadTable(leads.filter((l) => l.kind === 'New brand'), { empty: 'No one yet.' })] },
  'leads-brands': { name: 'Existing brands', about: 'Brands that want help growing.', view: () => [leadTable(leads.filter((l) => l.kind === 'Has a brand'), { empty: 'No one yet.' })] },
  'clients-all': { name: 'All clients', about: 'Sales are for the last 30 days.', view: () => [{ type: 'table', rows: clients(), search: 'Search clients', download: true, cols: [strong('Client', (c) => c.name), col('Category', (c) => c.type), col('Store', (c) => c.runs), money('Sales', (c) => c.sales), money('Ad spend', (c) => c.spend), money('Monthly fee', (c) => c.fee), when('Since', (c) => day(c.since)), status(health)], actions: () => [{ label: 'Open dashboard', run: () => { location.href = '/dashboard.html'; } }] }] },
  'clients-health': { name: 'Client health', about: 'Who needs help first, and why.', view: () => { const order = ['At risk', 'Needs a look', 'Setting up', 'Healthy'], c = clients().sort((a, b) => order.indexOf(health(a)) - order.indexOf(health(b))); return [{ type: 'table', rows: c, cols: [strong('Client', (x) => x.name), status(health), col('Reason', why), col('Sales change', (x) => (x.was ? `${x.sales >= x.was ? 'Up' : 'Down'} ${Math.abs((x.sales / x.was - 1) * 100).toFixed(1)}%` : 'None yet'), { right: true, sort: (x) => (x.was ? x.sales / x.was : 0) }), col('Orders returned', (x) => (x.sales ? `${(x.rto * 100).toFixed(1)}%` : 'None yet'), { right: true, sort: (x) => x.rto })] }]; } },
  'clients-ads': { name: 'Ads across clients', about: 'Meta and Google together, last 30 days.', view: () => { const c = clients().filter((x) => x.spend); return [kpis(kpi('Ad spend', inr(sum(c, (x) => x.spend))), kpi('Sales from ads', inr(sum(c, (x) => x.ads))), kpi('Sales per ₹1 of ads', `₹${(sum(c, (x) => x.ads) / sum(c, (x) => x.spend)).toFixed(2)}`)), { type: 'bars', title: 'Sales per ₹1 of ads, by client', items: [...c].sort((a, b) => roas(b) - roas(a)).map((x) => [x.name, roas(x), `₹${roas(x).toFixed(2)}`]) }]; } },
  'projects-sites': { name: 'Websites', view: () => [{ type: 'table', rows: sites, cols: [strong('Client', (s) => s.client), col('Built on', (s) => s.on), col('Team', (s) => s.who), when('Due', (s) => day(-s.due)), status()], actions: step(WEB, (s) => s.client) }] },
  'projects-supply': { name: 'Supply requests', about: 'Products we are sourcing for clients and new brands.', view: () => [{ type: 'table', rows: supply, cols: [strong('For', (s) => s.who), col('Product', (s) => s.item), col('Quantity', (s) => s.qty.toLocaleString('en-IN'), { right: true, sort: (s) => s.qty }), money('Budget', (s) => s.budget), status()], actions: step(SUPPLY, (s) => s.item) }] },
  'money-payments': { name: 'Payments', view: () => { const t = (s) => inr(sum(bills.filter((b) => b.stage === s), (b) => b.amount)); return [kpis(kpi('Received', t('Received')), kpi('Due', t('Due')), kpi('Overdue', t('Overdue'))), { type: 'table', rows: bills, filter: { label: 'All payments', value: (b) => b.stage }, download: true, cols: [strong('Client', (b) => b.client), col('For', (b) => b.item), money('Amount', (b) => b.amount), when('Due date', (b) => b.due), status()], actions: (b) => (b.stage === 'Received' ? [] : [{ label: 'Mark received', run: () => { b.stage = 'Received'; return `${b.client} payment marked received (demo)`; } }]) }]; } },
  'money-revenue': { name: 'Revenue by client', view: () => { const c = clients().filter((x) => x.fee); return [kpis(kpi('Monthly fees', inr(sum(c, (x) => x.fee))), kpi('Average per client', inr(sum(c, (x) => x.fee) / c.length))), { type: 'bars', title: 'Monthly fee by client', items: c.map((x) => [x.name, x.fee, inr(x.fee)]) }]; } },
  'team-tasks': { name: 'Tasks', view: () => [{ type: 'form', button: 'Add task', fields: [{ id: 'what', label: 'Task', value: '' }, { id: 'who', label: 'Team', value: 'Sales team', options: ['Sales team', 'Web team', 'Design team', 'Marketing team', 'Supply team'] }] }, { type: 'table', rows: tasks, filter: { label: 'All teams', value: (t) => t.who }, cols: [strong('Task', (t) => t.what), col('Team', (t) => t.who), when('Due', (t) => day(-t.due)), status()], actions: (t) => (t.stage === 'Done' ? [] : [{ label: 'Mark done', run: () => { t.stage = 'Done'; return 'Task done (demo)'; } }]) }],
    submit: ({ what, who }) => { if (!what.trim()) return 'Enter the task first'; tasks.unshift({ what: what.trim().slice(0, 120), who, due: 0, stage: 'To do' }); return 'Task added (demo)'; } },
  'team-access': { name: 'Who sees what', view: () => [{ type: 'note', text: 'There is no login yet, so anyone with the site link can open this page. Add a login before real leads are kept here.' }, { type: 'table', cols: [strong('Role', (r) => r[0]), col('Can see', (r) => r[1])], rows: [['Admin', 'Everything'], ['Sales team', 'Leads and tasks'], ['Web and design teams', 'Clients, websites and tasks'], ['Marketing team', 'Clients, ads and tasks'], ['Supply team', 'Supply requests and tasks'], ['Client', 'Only their own client dashboard']] }] },
};
const group = (p) => Object.keys(tabs).filter((k) => k.startsWith(`${p}-`));
const menus = () => [{ id: 'overview', name: 'Overview' }, ...[['leads', 'Leads'], ['clients', 'Clients'], ['projects', 'Projects'], ['money', 'Money'], ['team', 'Team']].map(([id, name]) => ({ id, name, tabs: group(id) }))];
start({ menus, tabs, state });
export { tabs };
