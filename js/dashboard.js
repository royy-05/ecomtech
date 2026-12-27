// Client dashboard: what one brand sees.
import { start, refresh } from './shell.js';
import { menus, tabs, state } from './tabs.js';
import { me, save, watch } from './store.js';
import { brand } from './data.js';

const KEY = 'ecomtech.platform', pick = document.querySelector('#platform');
try { const p = localStorage.getItem(KEY); if (['shopify', 'woo', 'custom'].includes(p)) state.platform = p; } catch { /* use the default */ }
pick.value = state.platform;
pick.addEventListener('change', () => {
  state.platform = pick.value;
  try { localStorage.setItem(KEY, state.platform); } catch { /* not remembered */ }
  const now = me();
  if (now?.audit) { now.audit.platform = { shopify: 'Shopify', woo: 'WooCommerce', custom: 'Custom website' }[pick.value]; save(); }
  refresh();
});
const u = me(), runs = { Shopify: 'shopify', WooCommerce: 'woo', 'Custom website': 'custom' }[u?.audit?.platform];
if (runs) { state.platform = runs; pick.value = runs; }
document.querySelector('#who').textContent = brand;
if (!u) { const a = document.querySelector('#setup'); a.href = 'account.html'; a.textContent = 'Create an account'; }
start({ menus, tabs, state });
watch(refresh);
