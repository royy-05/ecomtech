// Line chart with a hover and keyboard readout.
const short = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export function lineChart(el, { series: all, dates, format }) {
  const series = all.filter((s) => !s.off);
  const W = el.clientWidth, H = 240, L = 58, B = 26, T = 12, n = dates.length;
  if (!W) return;
  const top = Math.max(...series.flatMap((s) => s.values)), p = 10 ** Math.floor(Math.log10(top));
  const max = [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((x) => x * p).find((x) => x >= top);
  const x = (i) => L + ((W - L - 8) * i) / (n - 1), y = (v) => T + (H - T - B) * (1 - v / max);
  const grid = [0, 0.5, 1].map((f) => `<line x1="${L}" x2="${W}" y1="${y(max * f)}" y2="${y(max * f)}" stroke="var(--line)"/><text x="0" y="${y(max * f) + 4}">${format(max * f)}</text>`).join('');
  const labels = [0, (n - 1) >> 1, n - 1].map((i, j) => `<text x="${x(i)}" y="${H - 4}" text-anchor="${['start', 'middle', 'end'][j]}">${short(dates[i])}</text>`).join('');
  const lines = series.map((s) => {
    const d = s.values.map((v, i) => `${x(i)} ${y(v)}`).join('L');
    return `${series.length === 1 ? `<path d="M${d}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}z" fill="${s.color}" opacity=".1"/>` : ''}<path d="M${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round"/>`;
  }).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="${series.map((s) => s.name).join(' and ')} by day. Use the left and right arrow keys to read each day.">${grid}${labels}${lines}<g></g></svg><div class="tip" hidden></div>`;
  const svg = el.firstChild, tip = el.lastChild, mark = svg.querySelector('g');
  let at = n - 1;
  const show = (i) => {
    at = Math.max(0, Math.min(n - 1, i));
    mark.innerHTML = `<line x1="${x(at)}" x2="${x(at)}" y1="${T}" y2="${H - B}" stroke="var(--mute)"/>${series.map((s) => `<circle cx="${x(at)}" cy="${y(s.values[at])}" r="4.5" fill="${s.color}" stroke="var(--bg)" stroke-width="2"/>`).join('')}`;
    tip.hidden = false;
    tip.innerHTML = short(dates[at]) + series.map((s) => `<br><b>${format(s.values[at])}</b> ${s.name}`).join('');
    tip.style.left = `${Math.max(0, Math.min(W - tip.offsetWidth, x(at) - tip.offsetWidth / 2))}px`;
  };
  const hide = () => { tip.hidden = true; mark.innerHTML = ''; };
  svg.onpointermove = (e) => show(Math.round(((e.clientX - svg.getBoundingClientRect().left - L) / (W - L - 8)) * (n - 1)));
  svg.onpointerleave = svg.onblur = hide;
  svg.onfocus = () => svg.matches(':focus-visible') && show(at);
  svg.onkeydown = (e) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (step) { e.preventDefault(); show(at + step); } };
}
