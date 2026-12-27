// Start page: pick a side and register, carry on with a setup, or send a question to the AI chat.
import { me, STEPS, path, nextStep, brandOf, dashOf } from './store.js';
const $ = (s) => document.querySelector(s);
const SIDES = {
  brand: { hint: 'Tell me about your brand', ideas: [['Review my brand', 'I have an existing brand and I want a brand analysis.'], ['Find my competitors', 'I have a brand and want to know who my competitors are.'], ['Why are my sales low?', 'I have a brand but sales are low. Help me find out why.']] },
  new: { hint: 'Tell me your budget and what you like', ideas: [['What should I sell?', 'I don’t have a brand yet. I want to start one and need help choosing what to sell.'], ['Is dropshipping right for me?', 'I don’t have a brand yet. I want to start with dropshipping. Is it right for me?'], ['How do I split my budget?', 'I don’t have a brand yet. How should I split my budget between stock, website and ads?']] },
  drop: { hint: 'Tell me what you want to dropship', ideas: [['Is dropshipping right for me?', 'I want to start with dropshipping. Is it right for me?'], ['What should I test first?', 'I am a dropshipper. Which products should I test first?'], ['How do I cut returned orders?', 'I am a dropshipper. Too many cash on delivery orders come back. What should I do?']] },
};
const u = me();
const ask = (text) => { try { sessionStorage.setItem('ecomtech.ask', text); } catch { /* the chat opens empty */ } location.href = 'chat.html'; };
function show(side) {
  document.querySelector('#way').replaceChildren(...path({ type: side }).slice(1).map((k) => { const li = document.createElement('li'); li.textContent = STEPS[k]; if (u?.done[k]) li.className = 'ok'; return li; }), Object.assign(document.createElement('li'), { textContent: side === 'drop' ? 'Dropshipper dashboard' : 'Unified dashboard' }));
  document.querySelectorAll('[data-side]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.side === side)));
  if (!u) { $('#hi').textContent = side === 'drop' ? 'Set up your store' : 'Set up your brand'; $('#sub').textContent = side === 'drop' ? 'Register, find a product, check the profit and open your dashboard.' : 'Register, get a report, agree a plan and open your dashboard.'; }
  $('#q').placeholder = SIDES[side].hint;
  $('#ideas').replaceChildren(...SIDES[side].ideas.map(([label, text]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'press'; b.textContent = label; b.onclick = () => ask(text); return b; }));
}
document.querySelectorAll('[data-side]').forEach((b) => { b.onclick = () => { show(b.dataset.side); try { sessionStorage.setItem('ecomtech.side', b.dataset.side); } catch { /* chosen again after sign-up */ } }; });
$('#ask').onsubmit = (e) => { e.preventDefault(); const text = $('#q').value.trim(); if (text) ask(text); else $('#q').focus(); };
if (u) {
  const next = nextStep(u);
  $('#hi').textContent = `Welcome back, ${u.name.split(' ')[0]}`;
  $('#sub').textContent = next ? `Next for ${brandOf(u)}: ${STEPS[next].toLowerCase().replace(/^ai /, 'AI ')}.` : `${brandOf(u)} is set up and ready.`;
  $('#begin').textContent = next ? 'Continue setup' : 'Open dashboard'; $('#begin').href = next ? 'journey.html' : dashOf(u);
  $('#other').textContent = 'Switch account'; $('#account').textContent = 'Account';
  if (u.type) $('#start .side').hidden = true;
}
show(u?.type || 'brand');
