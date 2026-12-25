export default async function xlsx(blob, esc) {
  const zip = await (await import('jszip')).default.loadAsync(blob);
  const xml = async p => new DOMParser().parseFromString((await zip.file(p)?.async('string')) || '<x/>', 'application/xml');
  const all = (n, t) => [...n.getElementsByTagNameNS('*', t)];
  const shared = all(await xml('xl/sharedStrings.xml'), 'si').map(s => all(s, 't').filter(x => x.parentNode.localName !== 'rPh').map(x => x.textContent).join(''));
  const names = all(await xml('xl/workbook.xml'), 'sheet'), rels = all(await xml('xl/_rels/workbook.xml.rels'), 'Relationship');
  let out = '';
  for (const s of names) {
    const id = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const target = rels.find(r => r.getAttribute('Id') === id)?.getAttribute('Target') || '';
    out += `<h3>${esc(s.getAttribute('name'))}</h3><table>`;
    for (const row of all(await xml(target.startsWith('/') ? target.slice(1) : 'xl/' + target), 'row').slice(0, 3000)) {
      let col = 0; out += '<tr>';
      for (const c of all(row, 'c')) {
        const ref = c.getAttribute('r')?.match(/[A-Z]+/)?.[0];
        const at = ref ? [...ref].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : col;
        if (at > col) out += '<td></td>'.repeat(at - col);
        const type = c.getAttribute('t'), v = all(c, 'v')[0]?.textContent ?? all(c, 't').map(x => x.textContent).join('');
        out += `<td>${esc(type === 's' ? shared[v] ?? '' : v)}</td>`;
        col = at + 1;
      }
      out += '</tr>';
    }
    out += '</table>';
  }
  return out;
}
