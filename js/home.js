// Start page: pick a side, then send a question to the AI chat.
const $ = (s) => document.querySelector(s);
const SIDES = {
  has: { hint: 'Tell me about your brand', ideas: [['Review my brand', 'I have an existing brand and I want a brand analysis.'], ['Find my competitors', 'I have a brand and want to know who my competitors are.'], ['Why are my sales low?', 'I have a brand but sales are low. Help me find out why.']] },
  new: { hint: 'Tell me your budget and what you like', ideas: [['What should I sell?', 'I don’t have a brand yet. I want to start one and need help choosing what to sell.'], ['Is dropshipping right for me?', 'I don’t have a brand yet. I want to start with dropshipping. Is it right for me?'], ['How do I split my budget?', 'I don’t have a brand yet. How should I split my budget between stock, website and ads?']] },
};
const ask = (text) => { try { sessionStorage.setItem('ecomtech.ask', text); } catch { /* the chat opens empty */ } location.href = '/chat.html'; };
function show(side) {
  document.querySelectorAll('[data-side]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.side === side)));
  $('#q').placeholder = SIDES[side].hint;
  $('#ideas').replaceChildren(...SIDES[side].ideas.map(([label, text]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'press'; b.textContent = label; b.onclick = () => ask(text); return b; }));
}
document.querySelectorAll('[data-side]').forEach((b) => { b.onclick = () => show(b.dataset.side); });
$('#ask').onsubmit = (e) => { e.preventDefault(); const text = $('#q').value.trim(); if (text) ask(text); else $('#q').focus(); };
show('has');
