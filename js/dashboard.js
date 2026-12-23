// Client dashboard: what one brand sees.
import { start, refresh } from './shell.js';
import { menus, tabs, state } from './tabs.js';

const KEY = 'ecomtech.platform', pick = document.querySelector('#platform');
try { const p = localStorage.getItem(KEY); if (['shopify', 'woo', 'custom'].includes(p)) state.platform = p; } catch { /* use the default */ }
pick.value = state.platform;
pick.addEventListener('change', () => {
  state.platform = pick.value;
  try { localStorage.setItem(KEY, state.platform); } catch { /* not remembered */ }
  refresh();
});
start({ menus, tabs, state });
