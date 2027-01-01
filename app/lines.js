/* Nomor baris + info "Baris X dari Y" di editor.
   Baris = baris yang tampak di layar (termasuk hasil lipat otomatis).
   Nomor diberikan per baris visual: paragraf panjang yang terlipat mendapat beberapa nomor. */
(() => {
const ed = document.getElementById('editor');
const gutter = document.getElementById('gutter');
const gin = document.getElementById('gutter-in');
const bar = document.getElementById('linebar');
if (!ed || !gutter || !bar) return;

const BLOCK = /^(DIV|P|H[1-6]|BLOCKQUOTE|PRE|LI|TABLE|HR|FIGURE)$/;
const LIST = /^(UL|OL)$/;

/* Kumpulkan baris: [{ nodes: [...], el }] */
function collect() {
  const out = [];
  let run = [];
  const flush = () => { if (run.length) out.push({ nodes: run }); run = []; };
  const walk = parent => {
    for (const n of parent.childNodes) {
      if (n.nodeType === 3) { if (n.nodeValue.trim() || run.length) run.push(n); continue; }
      if (n.nodeType !== 1) continue;
      if (n.tagName === 'BR') { run.push(n); flush(); continue; }
      if (LIST.test(n.tagName)) { flush(); walk(n); continue; }
      if (BLOCK.test(n.tagName)) {
        flush();
        if (n.querySelector('ul,ol,div,p,li')) { // blok bersarang: hitung isinya
          const sub = out.length; walk(n); flush();
          if (out.length === sub) out.push({ nodes: [n] });
        } else out.push({ nodes: [n] });
        continue;
      }
      run.push(n); // elemen inline (b, i, a, img, ...)
    }
  };
  walk(ed); flush();
  // <br> penutup sebuah baris kosong di akhir bukan baris tambahan
  return out.length ? out : [{ nodes: [] }];
}

/* Pecah satu baris logis menjadi baris visual (per baris yang tampak di layar). */
// faktor zoom CSS (pane editor): ukuran tampil / ukuran layout
function zf(base) { return ed.offsetHeight ? base.height / ed.offsetHeight || 1 : 1; }
function visuals(line, base) {
  const rects = [];
  const add = rc => { if (rc.height > 0) rects.push(rc); };
  const r = document.createRange();
  for (const n of line.nodes) {
    if (n.nodeType === 3) { r.selectNodeContents(n); [...r.getClientRects()].forEach(rc => { if (rc.width > 0) add(rc); }); continue; }
    const tw = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    let any = false, t;
    while ((t = tw.nextNode())) { r.selectNodeContents(t); [...r.getClientRects()].forEach(rc => { if (rc.width > 0) { add(rc); any = true; } }); }
    n.querySelectorAll && n.querySelectorAll('img').forEach(im => { add(im.getBoundingClientRect()); any = true; });
    if (n.tagName === 'IMG') { add(n.getBoundingClientRect()); any = true; }
    if (!any) { // blok kosong / hanya <br>
      const rc = n.getBoundingClientRect();
      if (rc.height > 0) rects.push({ top: rc.top, bottom: rc.top + Math.min(rc.height, 24) });
    }
  }
  if (!rects.length) return [{ top: 0, height: 24 }];
  rects.sort((x, y) => x.top - y.top);
  const cl = [];
  for (const rc of rects) {
    const bottom = rc.bottom !== undefined ? rc.bottom : rc.top + rc.height;
    const mid = (rc.top + bottom) / 2, c = cl[cl.length - 1];
    if (c && mid < c.bottom && mid > c.top) { c.top = Math.min(c.top, rc.top); c.bottom = Math.max(c.bottom, bottom); }
    else cl.push({ top: rc.top, bottom });
  }
  const k = zf(base);
  return cl.map(c => ({ top: (c.top - base.top) / k + ed.scrollTop, height: (c.bottom - c.top) / k }));
}

function curIndex(lines) {
  const sel = getSelection();
  if (!sel.rangeCount || !ed.contains(sel.anchorNode)) return -1;
  let a = sel.anchorNode, off = sel.anchorOffset;
  if (a === ed) { // kursor di antara anak-anak editor
    const c = ed.childNodes[Math.min(off, ed.childNodes.length - 1)];
    if (!c) return 0; a = c;
  }
  for (let i = 0; i < lines.length; i++)
    if (lines[i].nodes.some(n => n === a || n.contains(a))) return i;
  // kursor di dalam blok bersarang yang bukan baris sendiri: pakai baris terdekat sebelumnya
  let best = -1;
  lines.forEach((l, i) => { const n = l.nodes[0]; if (n && (n.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING)) best = i; });
  return best;
}

let lines = [], pending = false;
function render() {
  pending = false;
  lines = collect();
  const base = ed.getBoundingClientRect();
  const ci = curIndex(lines);
  const vis = [];
  lines.forEach((l, i) => visuals(l, base).forEach(v => vis.push({ li: i, top: v.top, height: v.height })));
  // baris visual tempat kursor berada
  let cv = -1;
  if (ci >= 0) {
    const sel = getSelection(); let cy = null;
    if (sel.rangeCount) {
      const rr = sel.getRangeAt(0).cloneRange(); rr.collapse(true);
      const rc = [...rr.getClientRects()].find(x => x.height > 0);
      if (rc) cy = ((rc.top + rc.bottom) / 2 - base.top) / zf(base) + ed.scrollTop;
    }
    let bd = Infinity;
    vis.forEach((v, i) => {
      if (v.li !== ci) return;
      if (cv < 0) cv = i; // default: baris visual pertama
      if (cy !== null) { const d = Math.abs(cy - (v.top + v.height / 2)); if (d < bd) { bd = d; cv = i; } }
    });
  }
  while (gin.children.length > vis.length) gin.lastChild.remove();
  vis.forEach((v, i) => {
    let d = gin.children[i];
    if (!d) { d = document.createElement('div'); d.className = 'ln'; gin.appendChild(d); }
    d.style.top = v.top + 'px'; d.style.height = v.height + 'px';
    if (d.textContent !== String(i + 1)) d.textContent = i + 1;
    d.classList.toggle('cur', i === cv);
  });
  gin.style.height = ed.scrollHeight + 'px';
  gin.style.transform = 'translateY(' + (-ed.scrollTop) + 'px)';
  bar.textContent = cv >= 0
    ? t('lineOf', { cur: cv + 1, total: vis.length })
    : t('lineTotal', { total: vis.length });
}
const schedule = () => { if (!pending) { pending = true; requestAnimationFrame(render); } };

ed.addEventListener('scroll', () => { gin.style.transform = 'translateY(' + (-ed.scrollTop) + 'px)'; });
ed.addEventListener('input', schedule);
ed.addEventListener('focus', schedule);
ed.addEventListener('click', schedule);
ed.addEventListener('load', schedule, true); // gambar selesai dimuat
document.addEventListener('selectionchange', () => { if (document.activeElement === ed) schedule(); });
document.addEventListener('langchange', schedule);
new MutationObserver(schedule).observe(ed, { childList: true, subtree: true, characterData: true, attributes: true });
if (window.ResizeObserver) new ResizeObserver(schedule).observe(ed);
schedule();
})();
