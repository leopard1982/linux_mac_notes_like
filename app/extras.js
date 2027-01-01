(() => {
const $ = s => document.querySelector(s);
const root = document.documentElement;

/* ---- tema: Auto (ikut sistem) / Terang / Gelap ---- */
let mode = 'auto';
try { mode = localStorage.getItem('catatan.theme') || 'auto'; } catch (e) {}
function applyTheme() {
  if (mode === 'auto') delete root.dataset.theme; else root.dataset.theme = mode;
  document.querySelectorAll('#theme button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.mode === mode)));
}
$('#theme').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  mode = b.dataset.mode;
  try { localStorage.setItem('catatan.theme', mode); } catch (e) {}
  applyTheme();
});
applyTheme();

/* ---- ekspor (aplikasi desktop) ---- */
const ns = window.nativeStore;
if (!ns) return;
setupExport();

function setupExport() {
  if (!ns.exportFile) return;
  const eb = $('#export'), menu = $('#exp-menu');
  eb.hidden = false;
  const api = () => window.catatanAPI;

  function toMd(html) {
    const box = document.createElement('div'); box.innerHTML = html;
    const inline = n => [...n.childNodes].map(c => {
      if (c.nodeType === 3) return c.textContent;
      if (c.nodeType !== 1) return '';
      const t = c.tagName, x = inline(c);
      if (t === 'B' || t === 'STRONG') return x.trim() ? '**' + x + '**' : x;
      if (t === 'I' || t === 'EM') return x.trim() ? '*' + x + '*' : x;
      if (t === 'U') return '<u>' + x + '</u>';
      if (t === 'S' || t === 'STRIKE' || t === 'DEL') return '~~' + x + '~~';
      if (t === 'BR') return '\n';
      if (t === 'IMG') return '![](' + (c.getAttribute('src') || '') + ')';
      if (t === 'A') return '[' + x + '](' + (c.getAttribute('href') || '') + ')';
      if (t === 'UL' || t === 'OL') return '\n' + block(c, '');
      return x;
    }).join('');
    const list = (l, ind) => [...l.children].filter(li => li.tagName === 'LI').map((li, i) => {
      const nested = [...li.children].filter(k => k.tagName === 'UL' || k.tagName === 'OL');
      const clone = li.cloneNode(true); clone.querySelectorAll('ul,ol').forEach(k => k.remove());
      const check = l.classList.contains('checklist') ? (li.dataset.checked === 'true' ? '[x] ' : '[ ] ') : '';
      const mark = l.tagName === 'OL' ? (i + 1) + '. ' : '- ';
      return ind + mark + check + inline(clone).trim() + '\n' + nested.map(k => list(k, ind + '  ')).join('');
    }).join('');
    function block(n, ind) {
      if (n.tagName === 'UL' || n.tagName === 'OL') return list(n, ind) + '\n';
      return '';
    }
    return [...box.childNodes].map(n => {
      if (n.nodeType === 3) return n.textContent.trim() ? n.textContent.trim() + '\n\n' : '';
      const t = n.tagName;
      if (t === 'IMG') return '![](' + (n.getAttribute('src') || '') + ')\n\n';
      if (/^H[1-3]$/.test(t)) return '#'.repeat(+t[1]) + ' ' + inline(n).trim() + '\n\n';
      if (t === 'UL' || t === 'OL') return list(n, '') + '\n';
      return inline(n).trim() ? inline(n).trim() + '\n\n' : '';
    }).join('').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const safe = s => (s || 'Catatan').replace(/[\\/:*?"<>|\n\r]+/g, ' ').trim().slice(0, 60) || 'Catatan';
  const clean = n => window.DOMPurify ? DOMPurify.sanitize(n.html || '', { FORBID_ATTR: ['style'] }) : esc(n.text || '');
  const htmlDoc = n => '<!DOCTYPE html><html lang="' + getLang() + '"><head><meta charset="utf-8"><title>' + esc(n.title || 'Catatan') + '</title><style>' +
    'body{font:16px/1.6 -apple-system,"Segoe UI",Roboto,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;color:#1d1d1f}' +
    '[align=center]{text-align:center}[align=right]{text-align:right}h1{font-size:28px}h2{font-size:22px}h3{font-size:18px}ul[data-checklist=true]{list-style:none;padding-left:0}' +
    'ul[data-checklist=true] li::before{content:"☐ "}ul[data-checklist=true] li[data-checked=true]::before{content:"☑ "}' +
    'ul[data-checklist=true] li[data-checked=true]{color:#888;text-decoration:line-through}audio{display:block;margin:12px 0;width:100%}</style></head><body>' + clean(n) +
    (n.voices || []).filter(v => /^data:audio\/(webm|ogg|mp4)[;,]/.test(v.data || '')).map(v => '<audio controls src="' + v.data + '"></audio>').join('') + '</body></html>';
  const content = (n, f) => f === 'md' ? toMd(clean(n)) : f === 'txt' ? (n.text || '') : htmlDoc(n);


  /* ---- DOCX: HTML catatan -> WordprocessingML (paragraf, heading, daftar, centang, gambar) ---- */
  async function toDocx(n) {
    const box = document.createElement('div'); box.innerHTML = clean(n);
    const images = []; let body = '';
    const X = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const run = (text, f) => '<w:r><w:rPr>' + (f.b ? '<w:b/>' : '') + (f.i ? '<w:i/>' : '') + (f.s ? '<w:strike/>' : '') +
      (f.link ? '<w:color w:val="0A64D8"/>' : '') + (f.u || f.link ? '<w:u w:val="single"/>' : '') + (f.sz ? '<w:sz w:val="' + f.sz + '"/>' : '') +
      '</w:rPr><w:t xml:space="preserve">' + X(text) + '</w:t></w:r>';
    const imgRun = async el => {
      const m = /^data:image\/(png|jpe?g|gif);base64,(.+)$/i.exec(el.getAttribute('src') || ''); if (!m) return '';
      const ext = m[1].toLowerCase().replace('jpg', 'jpeg');
      const im = new Image(); im.src = el.getAttribute('src');
      try { await im.decode(); } catch (e) { return ''; }
      let w = im.naturalWidth || 400, h = im.naturalHeight || 300; const max = 600;
      if (w > max) { h = h * max / w; w = max; }
      const id = 'rIdImg' + (images.length + 1), name = 'image' + (images.length + 1) + '.' + ext;
      images.push({ id, name, ext, data: m[2] });
      const cx = Math.round(w * 9525), cy = Math.round(h * 9525), k = images.length;
      return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + k + '" name="Gambar ' + k + '"/>' +
        '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + k + '" name="' + name + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
        '<pic:blipFill><a:blip r:embed="' + id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm>' +
        '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
    };
    const BLOCK = /^(DIV|P|H[1-6]|UL|OL|LI|BLOCKQUOTE|PRE)$/;
    // inline content of a node -> runs
    async function inl(node, f) {
      let out = '';
      for (const c of node.childNodes) {
        if (c.nodeType === 3) { if (c.textContent) out += run(c.textContent, f); continue; }
        if (c.nodeType !== 1) continue;
        const t = c.tagName;
        if (t === 'BR') { out += '<w:r><w:br/></w:r>'; continue; }
        if (t === 'IMG') { out += await imgRun(c); continue; }
        if (BLOCK.test(t)) continue;
        const g = { ...f };
        if (t === 'B' || t === 'STRONG') g.b = true;
        if (t === 'I' || t === 'EM') g.i = true;
        if (t === 'U') g.u = true;
        if (t === 'S' || t === 'STRIKE' || t === 'DEL') g.s = true;
        if (t === 'A') g.link = true;
        out += await inl(c, g);
      }
      return out;
    }
    const para = (runs, o = {}) => '<w:p><w:pPr>' + (o.keep ? '<w:keepNext/>' : '') +
      (o.ind ? '<w:ind w:left="' + o.ind + '" w:hanging="' + (o.hang || 0) + '"/>' : '') + '</w:pPr>' + runs + '</w:p>';
    async function blocks(node, level) {
      let loose = '';
      const flush = async () => { if (loose) { body += para(loose); loose = ''; } };
      for (const c of node.childNodes) {
        if (c.nodeType === 3) { if (c.textContent.trim()) loose += run(c.textContent, {}); continue; }
        if (c.nodeType !== 1) continue;
        const t = c.tagName;
        if (!BLOCK.test(t)) { loose += await inl({ childNodes: [c] }, {}); continue; }
        await flush();
        if (/^H[1-6]$/.test(t)) { body += para(await inl(c, { b: true, sz: { H1: 40, H2: 32, H3: 28 }[t] || 26 }), { keep: true }); continue; }
        if (t === 'UL' || t === 'OL') { await list(c, level); continue; }
        const hasBlock = [...c.children].some(k => BLOCK.test(k.tagName));
        if (hasBlock) { await blocks(c, level); continue; }
        body += para(await inl(c, {}), { ind: level ? 360 * level : 0 });
      }
      await flush();
    }
    async function list(l, level) {
      const check = l.classList.contains('checklist') || l.dataset.checklist === 'true';
      let i = 0;
      for (const li of [...l.children].filter(k => k.tagName === 'LI')) {
        i++;
        const mark = check ? (li.dataset.checked === 'true' ? '☑ ' : '☐ ') : l.tagName === 'OL' ? i + '. ' : '• ';
        const clone = li.cloneNode(true); clone.querySelectorAll('ul,ol').forEach(k => k.remove());
        body += para(run(mark, {}) + await inl(clone, { s: check && li.dataset.checked === 'true' }), { ind: 360 * (level + 1), hang: 280 });
        for (const k of [...li.children].filter(k => k.tagName === 'UL' || k.tagName === 'OL')) await list(k, level + 1);
      }
    }
    await blocks(box, 0);
    if (!body) body = para(run(n.text || '', {}));
    return { body, images, title: n.title || '' };
  }

  const toastMsg = t => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2600); };

  eb.onclick = e => {
    e.stopPropagation();
    const r = eb.getBoundingClientRect();
    menu.hidden = !menu.hidden;
    menu.style.top = r.bottom + 6 + 'px';
    menu.style.left = Math.max(8, Math.min(r.right - 210, innerWidth - 220)) + 'px';
    menu.querySelectorAll('[data-f]:not([data-f=all])').forEach(b => b.disabled = !api().current());
  };
  document.addEventListener('click', () => { menu.hidden = true; });
  menu.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    menu.hidden = true;
    const f = b.dataset.f;
    try {
      if (f === 'all') {
        const folders = Object.fromEntries(api().folders().map(x => [x.id, safe(x.name)]));
        const used = new Set(), files = [];
        api().all().forEach(n => {
          if ((n.text || '').trim() === '') return;
          const dir = n.deleted ? safe(t('deleted')) : (folders[n.folder] || safe(t('defFolder')));
          let base = dir + '/' + safe(n.title), p = base, i = 2;
          while (used.has(p.toLowerCase())) p = base + ' ' + i++;
          used.add(p.toLowerCase()); files.push({ path: p + '.md', content: toMd(clean(n)) });
        });
        files.push({ path: 'cadangan-catatan.json', content: JSON.stringify(await ns.load(), null, 2) });
        const r = await ns.exportAll(files);
        if (r && r.ok) toastMsg(t('exported', { n: files.length - 1 }));
      } else {
        const n = api().current(); if (!n) return;
        const r = await ns.exportFile({ name: safe(n.title), format: f, content: f === 'pdf' ? htmlDoc(n) : f === 'docx' ? await toDocx(n) : content(n, f) });
        if (r && r.ok) toastMsg(t('saved'));
      }
    } catch (err) { toastMsg(t('exportFail') + (err.message || err)); }
  });
}
})();
