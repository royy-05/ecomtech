import { markdown, esc } from './markdown.js';
import { WHATSAPP } from './config.js';
import { demoAnswer } from './demo-chat.js';

const $ = (s) => document.querySelector(s);
const KEY = 'ecomtech.chats', LEADS = 'ecomtech.leads';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage is full or blocked; the chat still works */ } };

const START = {
  'I have a brand': [
    ['Review my brand', 'See what works and what to fix', 'I have an existing brand and I want a brand analysis.'],
    ['Find my competitors', 'See who I’m up against', 'I have a brand and want to know who my competitors are.'],
    ['Get more sales', 'More orders from the same visitors', 'I have a brand but sales are low. Help me find out why.'],
    ['Cut returned orders', 'Fewer failed cash deliveries', 'I have a brand and too many cash on delivery orders come back. What should I do?'],
  ],
  'I want to start one': [
    ['Choose what to sell', 'Match a category to my budget', 'I don’t have a brand yet. I want to start one and need help choosing what to sell.'],
    ['See product ideas', 'With rough costs and risks', 'I don’t have a brand yet. Which products are good to start selling online in India?'],
    ['Try dropshipping', 'Sell without holding stock', 'I don’t have a brand yet. I want to start with dropshipping. Is it right for me?'],
    ['Plan my budget', 'Stock, website and ads', 'I don’t have a brand yet. How should I split my budget between stock, website and ads?'],
  ],
};
let side = Object.keys(START)[0];
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const COPY = 'M9 9h10v11H9zM5 15V4h10', AGAIN = 'M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5';

let chats = read(KEY), id = null, reply = null; // reply: the answer being streamed, if any
const current = () => chats.find((c) => c.id === id);
const save = () => write(KEY, chats.slice(0, 50));

// The model ends some replies with [[OPTIONS: a | b]] or [[CONTACT]]. Take those out of the text.
function split(text) {
  const options = text.match(/\[\[OPTIONS:([^\]]*)\]\]/i)?.[1].split('|').map((s) => s.trim()).filter(Boolean).slice(0, 5) || [];
  return { options, contact: /\[\[CONTACT\]\]/i.test(text), body: text.replace(/\[\[(OPTIONS:[^\]]*|CONTACT)\]\]/gi, '').replace(/\[\[?[^\]]*$/, (m) => (/^\[\[?(O|C|$)/i.test(m) ? '' : m)).trim() };
}

function leadForm(m) {
  if (m.lead) {
    const text = `Hi Ecomtech, I'm ${m.lead.name}${m.lead.brand ? ` from ${m.lead.brand}` : ''}. I spoke to your AI advisor and want to go ahead. My number is ${m.lead.phone}.`;
    return `<div class="lead"><h3>Thanks, ${esc(m.lead.name)}</h3>${WHATSAPP
      ? `<p>Your details are ready. Send them to our team on WhatsApp.</p><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}">Send on WhatsApp</a>`
      : '<p>Your request is saved in this browser and shows in the admin dashboard here. This is a prototype, so it has not been sent to anyone yet.</p>'}</div>`;
  }
  return `<form class="lead" data-lead novalidate><h3>Talk to the Ecomtech team</h3><label>Name<input name="name" autocomplete="name" maxlength="80"></label><label>Phone number<input name="phone" type="tel" autocomplete="tel" maxlength="16" placeholder="10-digit mobile number"></label><label class="full">Brand name, if you have one<input name="brand" maxlength="80"></label><p class="bad" role="alert" hidden></p><button class="btn">Request a call</button><p>These details are not sent to the AI.</p></form>`;
}

function aiHtml(m, last) {
  const live = m === reply?.m, { body, options, contact } = split(m.text);
  let h = body ? `<div class="md">${markdown(body)}</div>` : '';
  if (live) return h || '<span class="dots" role="status" aria-label="Thinking"><i></i><i></i><i></i></span><span class="slow">Still working. Longer answers can take a few seconds.</span>';
  if (m.notice) h += `<p class="notice">${esc(m.notice)}</p>`;
  if (m.sources?.length) h += `<details><summary>${m.sources.length} ${m.sources.length === 1 ? 'source' : 'sources'}</summary><ul>${m.sources.filter((s) => /^https?:/.test(s.url)).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></li>`).join('')}</ul></details>`;
  // Google asks sites that use its search to show these suggestions. The frame runs no scripts.
  if (m.suggestions) h += `<iframe title="Google Search suggestions" sandbox="allow-popups allow-popups-to-escape-sandbox" srcdoc="${esc('<meta name="color-scheme" content="light"><base target="_blank">' + m.suggestions)}"></iframe>`;
  if (contact) h += leadForm(m);
  if (m.error) h += `<div class="err" role="alert"><span>${esc(m.error)}</span>${last ? '<button data-retry>Try again</button>' : ''}</div>`;
  else if (last && options.length) h += `<div class="opts">${options.map((o) => `<button data-say="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
  if (body) h += `<div class="acts"><button data-copy>${icon(COPY)}<span>Copy</span></button>${last && !m.error ? `<button data-retry>${icon(AGAIN)}<span>Try again</span></button>` : ''}</div>`;
  return h;
}

function draw() {
  const c = current(), msgs = c?.messages || [];
  $('#title').textContent = c?.title || 'New chat';
  $('#thread').innerHTML = msgs.length
    ? msgs.map((m, i) => (m.role === 'user' ? `<div class="user">${esc(m.text)}</div>` : `<div class="ai" data-i="${i}">${aiHtml(m, i === msgs.length - 1)}</div>`)).join('')
    : `<div class="hello"><h1>What are you building?</h1><div class="pickside" role="group" aria-label="Where you are">${Object.keys(START).map((s) => `<button data-side="${s}" aria-pressed="${s === side}">${s}</button>`).join('')}</div><div class="start">${START[side].map(([a, b, c2]) => `<button data-say="${esc(c2)}"><b>${a}</b><span>${b}</span></button>`).join('')}</div></div>`;
  $('#list').innerHTML = chats.length
    ? chats.map((x) => `<li class="${x.id === id ? 'on' : ''}"><button data-open="${x.id}">${esc(x.title)}</button><button class="icon" data-del="${x.id}" aria-label="Delete chat ${esc(x.title)}"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button></li>`).join('')
    : '<li class="none">Your chats will show here.</li>';
  drawSend();
}
function drawSend() {
  const b = $('#send');
  b.classList.toggle('stop', !!reply);
  b.disabled = !reply && !$('#msg').value.trim();
  b.setAttribute('aria-label', reply ? 'Stop' : 'Send message');
  b.innerHTML = `<svg viewBox="0 0 24 24">${reply ? '<rect x="7" y="7" width="10" height="10" rx="1.5"/>' : '<path d="M12 19V5M6 11l6-6 6 6"/>'}</svg>`;
  $('#thread').setAttribute('aria-busy', String(!!reply));
}
const down = () => { const s = $('#scroll'); s.scrollTop = s.scrollHeight; };

async function answer(chat) {
  const m = { role: 'assistant', text: '' }, ctl = new AbortController();
  // A reply that failed before any text is left out of what Gemini sees.
  const history = chat.messages.filter((x) => x.text.trim()).map((x) => ({ role: x.role, text: x.role === 'user' ? x.text : split(x.text).body || x.text }));
  chat.messages.push(m);
  reply = { m, ctl };
  draw(); down();
  let queued = false;
  const paint = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (reply?.m !== m) return;
      const s = $('#scroll'), stick = s.scrollHeight - s.scrollTop - s.clientHeight < 90;
      const el = $(`.ai[data-i="${chat.messages.indexOf(m)}"]`);
      if (el && id === chat.id) { el.innerHTML = aiHtml(m, true); if (stick) down(); }
    });
  };
  const take = (l) => {
    if (!l.trim()) return;
    const { text, ...rest } = JSON.parse(l);
    if (text) m.text += text;
    Object.assign(m, rest);
    paint();
  };
  try {
    const res = await fetch('api/chat', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history }) });
    // No function (404, 405, 501) or no Gemini key (503): answer from the prepared demo replies.
    if ([404, 405, 501, 503].includes(res.status)) { await new Promise((r) => setTimeout(r, 700)); ctl.signal.throwIfAborted(); take(JSON.stringify(demoAnswer(history.at(-1).text))); reply = null; save(); draw(); down(); return; }
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'The AI could not be reached. Try again in a moment.');
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      buf += value || '';
      const lines = buf.split('\n');
      buf = lines.pop();
      lines.forEach(take);
      if (done) { take(buf); break; }
    }
  } catch (e) {
    if (e.name === 'AbortError') m.notice = 'You stopped this answer.';
    else m.error = e instanceof TypeError ? 'No connection to the AI. Check your internet and try again.' : e.message;
  }
  reply = null;
  save();
  const s = $('#scroll'), stick = s.scrollHeight - s.scrollTop - s.clientHeight < 90;
  draw(); if (stick) down();
}

function say(text) {
  text = text.trim();
  if (!text || reply) return;
  let c = current();
  if (!c) { c = { id: crypto.randomUUID(), title: text.length > 42 ? `${text.slice(0, 42).trim()}…` : text, messages: [] }; id = c.id; }
  chats = [c, ...chats.filter((x) => x !== c)];
  c.messages.push({ role: 'user', text });
  save();
  $('#msg').value = ''; size();
  answer(c);
}
function open(next) {
  reply?.ctl.abort();
  id = next; menu(false); draw(); down();
  if (matchMedia('(pointer:fine)').matches) $('#msg').focus();
}
const menu = (on) => { $('#side').classList.toggle('open', on); $('#veil').hidden = !on; };
const size = () => { const t = $('#msg'); t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; drawSend(); };

$('#msg').addEventListener('input', size);
$('#msg').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); say(e.target.value); } });
$('#form').addEventListener('submit', (e) => { e.preventDefault(); reply ? reply.ctl.abort() : say($('#msg').value); });
$('#new').onclick = () => open(null);
$('#down').onclick = down;
const far = () => { const s = $('#scroll'); $('#down').hidden = s.scrollHeight - s.scrollTop - s.clientHeight < 160; };
$('#scroll').addEventListener('scroll', far, { passive: true });
$('#menu').onclick = () => menu(true);
$('#hide').onclick = $('#veil').onclick = () => menu(false);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); });

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset, c = current(), m = c?.messages[b.closest('.ai')?.dataset.i];
  if (d.say) say(d.say);
  else if (d.side) { side = d.side; draw(); $(`[data-side="${side}"]`).focus(); }
  else if (d.open) open(d.open);
  else if (d.del) { if (d.del === id) { reply?.ctl.abort(); id = null; } chats = chats.filter((x) => x.id !== d.del); save(); draw(); }
  else if ('copy' in d) { try { await navigator.clipboard.writeText(split(m.text).body); b.lastChild.textContent = 'Copied'; } catch { b.lastChild.textContent = 'Could not copy'; } setTimeout(() => { b.lastChild.textContent = 'Copy'; }, 1600); }
  else if ('retry' in d && !reply) { c.messages.pop(); answer(c); }
});
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!('lead' in f.dataset)) return;
  e.preventDefault();
  const name = f.elements.name.value.trim(), phone = f.elements.phone.value.replace(/[\s-]/g, ''), bad = f.querySelector('.bad');
  const problem = !name ? 'Enter your name.' : !/^(\+?91)?[6-9]\d{9}$/.test(phone) ? 'Enter a 10-digit mobile number that starts with 6, 7, 8 or 9.' : '';
  bad.textContent = problem; bad.hidden = !problem;
  if (problem) return;
  const m = current().messages[f.closest('.ai').dataset.i];
  m.lead = { name, phone, brand: f.elements.brand.value.trim() };
  const about = current().title;
  write(LEADS, [{ ...m.lead, id: crypto.randomUUID(), about, stage: 'New', at: new Date().toISOString() }, ...read(LEADS)]);
  save(); draw();
});

draw();
// A question typed on the start page arrives here.
try { const q = sessionStorage.getItem('ecomtech.ask'); sessionStorage.removeItem('ecomtech.ask'); if (q) say(q); } catch { /* start with an empty chat */ }
if (matchMedia('(pointer:fine)').matches) $('#msg').focus();
