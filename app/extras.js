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
    'h1{font-size:28px}h2{font-size:22px}h3{font-size:18px}ul[data-checklist=true]{list-style:none;padding-left:0}' +
    'ul[data-checklist=true] li::before{content:"☐ "}ul[data-checklist=true] li[data-checked=true]::before{content:"☑ "}' +
    'ul[data-checklist=true] li[data-checked=true]{color:#888;text-decoration:line-through}</style></head><body>' + clean(n) + '</body></html>';
  const content = (n, f) => f === 'md' ? toMd(clean(n)) : f === 'txt' ? (n.text || '') : htmlDoc(n);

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
        const r = await ns.exportFile({ name: safe(n.title), format: f, content: f === 'pdf' ? htmlDoc(n) : content(n, f) });
        if (r && r.ok) toastMsg(t('saved'));
      }
    } catch (err) { toastMsg(t('exportFail') + (err.message || err)); }
  });
}
})();
