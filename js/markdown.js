// A small, safe Markdown renderer. All text is escaped first, so a reply can never add its own HTML.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const inline = (s) => {
  const code = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => `\u0000${code.push(c) - 1}\u0000`);
  s = esc(s)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(code[i])}</code>`);
};
const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
const LIST = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

function list(items) {
  let html = '';
  for (let i = 0; i < items.length;) {
    const { indent, ordered, start } = items[i], tag = ordered ? 'ol' : 'ul';
    html += `<${tag}${ordered && start !== 1 ? ` start="${start}"` : ''}>`;
    while (i < items.length && items[i].indent <= indent && items[i].ordered === ordered) {
      const text = items[i++].text, from = i;
      while (i < items.length && items[i].indent > indent) i++;
      html += `<li>${inline(text)}${i > from ? list(items.slice(from, i)) : ''}</li>`;
    }
    html += `</${tag}>`;
  }
  return html;
}

export function markdown(src) {
  const lines = src.replace(/\r/g, '').replaceAll('\u0000', '').split('\n');
  let html = '';
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    let m;
    if (!l.trim()) { i++; continue; }
    if ((m = l.match(/^(#{1,6})\s+(.*)$/))) { const t = m[1].length < 3 ? 'h2' : 'h3'; html += `<${t}>${inline(m[2])}</${t}>`; i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { html += '<hr>'; i++; continue; }
    if (l.includes('|') && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-*:?\s*)*$/.test(lines[i + 1] || '')) {
      const head = cells(l); i += 2; let rows = '';
      while (i < lines.length && lines[i].includes('|')) rows += `<tr>${cells(lines[i++]).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`;
      html += `<div class="wrap"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
      continue;
    }
    if (LIST.test(l)) {
      const items = [];
      while (i < lines.length) {
        const x = lines[i].match(LIST);
        if (x) items.push({ indent: x[1].length, ordered: /\d/.test(x[2]), start: parseInt(x[2]) || 1, text: x[3] });
        else if (/^\s+\S/.test(lines[i])) items.at(-1).text += ' ' + lines[i].trim();
        else if (lines[i].trim() || !LIST.test(lines[i + 1] || '')) break;
        i++;
      }
      html += list(items);
      continue;
    }
    const para = [l]; i++;
    while (i < lines.length && lines[i].trim() && !/^#{1,6}\s/.test(lines[i]) && !LIST.test(lines[i]) && !lines[i].includes('|')) para.push(lines[i++]);
    html += `<p>${para.map(inline).join('<br>')}</p>`;
  }
  return html;
}
