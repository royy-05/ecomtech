// Client dashboards: dashboard.html for brands and dropship.html for dropshippers. Same tabs, different data.
import { start, refresh } from './shell.js';
import { menus, tabs, state } from './tabs.js';
import { me, save, watch, dashOf } from './store.js';
import { brand, owner } from './data.js';
import { wake } from './assistant.js';

const NAMES = { shopify: 'Shopify', woo: 'WooCommerce', custom: 'Custom website' };
const KEY = 'ecomtech.platform', pick = document.querySelector('#platform');
try { const p = localStorage.getItem(KEY); if (['shopify', 'woo', 'custom'].includes(p)) state.platform = p; } catch { /* use the default */ }
pick.value = state.platform;
pick.addEventListener('change', () => {
  state.platform = pick.value;
  try { localStorage.setItem(KEY, state.platform); } catch { /* not remembered */ }
  const now = owner();
  if (now?.launch) { now.launch.platform = NAMES[pick.value]; save(); }
  if (now?.audit) { now.audit.platform = NAMES[pick.value]; save(); }
  refresh();
});
const u = owner(), runs = { Shopify: 'shopify', WooCommerce: 'woo', 'Custom website': 'custom' }[u?.audit?.platform || u?.launch?.platform];
if (runs) { state.platform = runs; pick.value = runs; }
document.querySelector('#who').textContent = brand;
if (!u) { const a = document.querySelector('#setup'), other = me(); a.href = other ? dashOf(other) : 'account.html'; a.textContent = other ? 'Open my dashboard' : 'Create an account'; }
start({ menus, tabs, state });
wake();
watch(refresh);
