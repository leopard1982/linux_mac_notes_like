(() => {
const $ = s => document.querySelector(s);
const app = $('#app'), ed = $('#editor'), listEl = $('#notes'), foldersEl = $('#folders');
const DEFAULT_FOLDER = 'notes';

let restored = {};
const state = { notes: new Map(), folders: [], folder: 'all', id: null, q: '', loaded: false };
let store = null;

/* ---------- helpers ---------- */
const uid = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}

function safeHtml(n) {
  if (window.DOMPurify) {
    return DOMPurify.sanitize(n.html || '', {
      FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'iframe'],
      FORBID_ATTR: ['style', 'class', 'id']
    });
  }
  const box = document.createElement('div');
  (n.text || '').split('\n').forEach(l => { const p = document.createElement('p'); p.textContent = l; box.appendChild(p); });
  return box.innerHTML;
}

// images are allowed only when embedded (data:image); remote/file images are dropped
const IMG_OK = /^data:image\/(png|jpe?g|gif|webp);base64,/i;
if (window.DOMPurify) DOMPurify.addHook('afterSanitizeAttributes', node => {
  if (node.tagName === 'IMG' && !IMG_OK.test(node.getAttribute('src') || '')) node.remove();
});

// shrink big screenshots so notes stay light: max 1600px, PNG unless it gets heavy
async function imageToDataUrl(file) {
  if (file.type === 'image/gif' && file.size < 3e6) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  }
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  let url = c.toDataURL('image/png');
  if (url.length > 900000) {
    const j = document.createElement('canvas'); j.width = c.width; j.height = c.height;
    const x = j.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, j.width, j.height); x.drawImage(c, 0, 0);
    url = j.toDataURL('image/jpeg', 0.85);
  }
  return url;
}
async function insertImages(files) {
  for (const f of files) {
    try { document.execCommand('insertImage', false, await imageToDataUrl(f)); }
    catch (e) { toast('Gagal menempel gambar'); }
  }
  syncFromEditor();
}
const imgFiles = dt => [...(dt && dt.files || [])].filter(f => /^image\/(png|jpe?g|gif|webp)$/.test(f.type));

// after sanitizing, "class" is stripped; restore the checklist marker from data attribute
function restoreChecklists(root) {
  root.querySelectorAll('ul[data-checklist="true"]').forEach(u => u.classList.add('checklist'));
}

function lines(text) { return (text || '').split('\n').map(s => s.trim()).filter(Boolean); }

function fmtDate(ts) {
  const d = new Date(ts), now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(t('locale'), { hour: '2-digit', minute: '2-digit' });
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return t('yesterday');
  const opt = d.getFullYear() === now.getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' };
  return d.toLocaleDateString(t('locale'), opt);
}
function bucket(ts) {
  const days = (Date.now() - ts) / 86400000;
  if (new Date(ts).toDateString() === new Date().toDateString()) return t('today');
  if (days < 7) return t('days7');
  if (days < 30) return t('days30');
  return new Date(ts).toLocaleDateString(t('locale'), { month: 'long', year: 'numeric' });
}

/* ---------- tempat sampah: hapus otomatis setelah 30 hari ---------- */
const TRASH_DAYS = 30, TRASH_MS = TRASH_DAYS * 86400000;
const delTime = n => n.deletedAt || n.updated || n.created || Date.now();
const daysLeft = n => Math.max(0, Math.ceil((delTime(n) + TRASH_MS - Date.now()) / 86400000));
function purgeExpired() {
  if (!state.loaded || !store) return;
  let any = false;
  [...state.notes.values()].forEach(n => {
    if (n.deleted && Date.now() - delTime(n) >= TRASH_MS && !pending.has(n.id)) {
      if (n.id === state.id) { state.id = null; ed.innerHTML = ''; }
      state.notes.delete(n.id); store.remove('notes', n.id); any = true;
    }
  });
  if (any) renderAll();
}

/* ---------- storage: db (per person, private) with localStorage fallback ---------- */
function localStore() {
  const K = 'catatan.v1';
  let data = { notes: {}, folders: {} };
  try { data = JSON.parse(localStorage.getItem(K)) || data; } catch (e) {}
  const subs = { notes: [], folders: [] };
  const persist = () => { try { localStorage.setItem(K, JSON.stringify(data)); } catch (e) {} };
  const emit = k => subs[k].forEach(f => f(Object.values(data[k])));
  return {
    kind: 'local',
    subscribe(k, cb) { subs[k].push(cb); setTimeout(() => cb(Object.values(data[k])), 0); },
    save(k, o) { data[k][o.id] = o; persist(); },
    remove(k, id) { delete data[k][id]; persist(); }
  };
}


function fileStore(initial) {
  const data = { notes: initial.notes || {}, folders: initial.folders || {} };
  const subs = { notes: [], folders: [] };
  const emit = k => subs[k].forEach(f => f(Object.values(data[k])));
  return {
    kind: 'file',
    subscribe(k, cb) { subs[k].push(cb); setTimeout(() => cb(Object.values(data[k])), 0); },
    save(k, o) { o.mod = Date.now(); data[k][o.id] = o; window.nativeStore.put(k, o); },
    remove(k, id) { delete data[k][id]; window.nativeStore.del(k, id); }
  };
}

/* ---------- state mutations ---------- */
const pending = new Map();
function scheduleSave(n) {
  clearTimeout(pending.get(n.id));
  pending.set(n.id, setTimeout(() => { pending.delete(n.id); store && store.save('notes', n); }, 500));
}
function flushSave(n) {
  if (!n || !pending.has(n.id)) return;
  clearTimeout(pending.get(n.id)); pending.delete(n.id); store && store.save('notes', n);
}
const cur = () => state.notes.get(state.id);

function newNote() {
  leaveNote();
  const f = (state.folder === 'all' || state.folder === 'trash' || state.folder === 'archive') ? DEFAULT_FOLDER : state.folder;
  const n = { id: uid(), html: '<h1><br></h1>', text: '', title: '', preview: '', folder: f, pinned: false, deleted: false, status: 'open', archived: false, created: Date.now(), updated: Date.now() };
  n.order = Math.min(-Date.now(), ...[...state.notes.values()].map(x => ord(x)));
  state.notes.set(n.id, n);
  if (state.folder === 'trash' || state.folder === 'archive') state.folder = 'all';
  $('#search').value = ''; state.q = '';
  openNote(n.id, true);
  app.dataset.view = 'editor';
  renderAll();
  ed.focus();
}

// Mac Notes drops notes left completely empty
function leaveNote() {
  const n = cur();
  if (!n) return;
  if (!n.text.trim() && !/<img\s/i.test(n.html || '') && !(n.voices && n.voices.length) && !(n.files && n.files.length) && !(rec && rec.noteId === n.id) && !n.deleted) {
    clearTimeout(pending.get(n.id)); pending.delete(n.id);
    state.notes.delete(n.id);
    if (store) store.remove('notes', n.id);
  } else flushSave(n);
}

function visibleNotes() {
  const q = state.q.trim().toLowerCase();
  return [...state.notes.values()].filter(n => {
    if (state.folder === 'trash') { if (!n.deleted) return false; }
    else if (state.folder === 'archive') { if (n.deleted || !n.archived) return false; }
    else {
      if (n.deleted || n.archived) return false;
      if (state.folder !== 'all' && n.folder !== state.folder) return false;
    }
    return !q || (n.text || '').toLowerCase().includes(q) || (n.title || '').toLowerCase().includes(q);
  }).sort(state.folder === 'trash' ? (a, b) => delTime(b) - delTime(a) : (a, b) => ord(a) - ord(b));
}

/* ---------- urutan manual (drag & drop) ---------- */
// Notes: smaller "order" = higher in the list. Older data has none: fall back to newest-first (-updated).
const ord = n => n.order !== undefined ? n.order : -(n.created || n.updated || 0);
const DEF_ORD_KEY = 'catatan.defFolderOrder';
const defOrd = () => { const v = parseFloat(localStorage.getItem(DEF_ORD_KEY)); return isNaN(v) ? 0 : v; };
const fOrd = f => f.builtin ? defOrd() : (f.order !== undefined ? f.order : f.created || 0);
// Order value that puts an item between its two neighbours (null = no neighbour on that side).
function between(prev, next) {
  if (prev === null && next === null) return 0;
  if (prev === null) return next - 1;
  if (next === null) return prev + 1;
  return (prev + next) / 2;
}
// Move `id` next to `targetId` (after=true: below it). `list` is the current sequence, `get` reads an item's order,
// `set` writes it. When float gaps get too small, the whole list is renumbered.
function reorder(list, id, targetId, after, get, set) {
  if (id === targetId) return false;
  const rest = list.filter(x => x.id !== id), moved = list.find(x => x.id === id);
  let at = rest.findIndex(x => x.id === targetId); if (at < 0 || !moved) return false;
  if (after) at++;
  const p = rest[at - 1], n = rest[at];
  const pv = p ? get(p) : null, nv = n ? get(n) : null;
  if (pv !== null && nv !== null && nv - pv < 0.001) {
    rest.splice(at, 0, moved);
    rest.forEach((x, i) => set(x, i));
  } else set(moved, between(pv, nv));
  return true;
}
let dragged = null; // { kind: 'note'|'folder', id }
function dropPos(e, row) { const r = row.getBoundingClientRect(); return e.clientY > r.top + r.height / 2; }
function clearDrop() { document.querySelectorAll('.drop-before,.drop-after,.drop-into').forEach(x => x.classList.remove('drop-before', 'drop-after', 'drop-into')); }
function makeHandle(row, kind, id) {
  const h = document.createElement('span'); h.className = 'handle'; h.textContent = '⋮⋮'; h.title = t('dragHandle');
  h.setAttribute('aria-label', t('dragHandle'));
  h.draggable = true; // the handle itself is dragged (buttons are unreliable drag sources); the row is its drag image
  h.addEventListener('dragstart', e => {
    e.stopPropagation();
    dragged = { kind, id }; row.classList.add('dragging'); hoverHide();
    e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id);
    const r = row.getBoundingClientRect(); e.dataTransfer.setDragImage(row, e.clientX - r.left, e.clientY - r.top);
  });
  h.addEventListener('dragend', () => { dragged = null; row.classList.remove('dragging'); clearDrop(); });
  return h;
}

/* ---------- rendering ---------- */
const DEF_NAME_KEY = 'catatan.defFolderName';
const DEF_COLOR_KEY = 'catatan.defFolderColor';
const FOLDER_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M2 6.5A2.5 2.5 0 0 1 4.5 4h4.2c.6 0 1.2.3 1.6.8L11.6 6.5H19.5A2.5 2.5 0 0 1 22 9v8.5a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5Z" fill="var(--bm)"/></svg>';
const folderColor = id => {
  const c = id === DEFAULT_FOLDER ? localStorage.getItem(DEF_COLOR_KEY) : (state.folders.find(x => x.id === id) || {}).color;
  return BM_COLORS.includes(c) ? c : 'yellow';
};
function setFolderColor(id, c) {
  if (id === DEFAULT_FOLDER) localStorage.setItem(DEF_COLOR_KEY, c);
  else { const f = state.folders.find(x => x.id === id); if (!f) return; f.color = c; store.save('folders', f); }
  renderFolders();
}
const defName = () => localStorage.getItem(DEF_NAME_KEY) || t('defFolder');
function allFolders() { return [{ id: DEFAULT_FOLDER, name: defName(), builtin: true }, ...state.folders].sort((a, b) => fOrd(a) - fOrd(b) || (a.created || 0) - (b.created || 0)); }

function renderFolders() {
  foldersEl.textContent = '';
  const fixedEl = $('#folders-fixed'); fixedEl.textContent = '';
  const topEl = $('#folders-top'); topEl.textContent = '';
  const live = [...state.notes.values()].filter(n => !n.deleted && !n.archived);
  const count = f => f === 'all' ? live.length : f === 'trash' ? [...state.notes.values()].filter(n => n.deleted).length : f === 'archive' ? [...state.notes.values()].filter(n => n.archived && !n.deleted).length : live.filter(n => n.folder === f).length;
  const add = (id, name, ico, x, sortable, host) => {
    const b = document.createElement('button');
    b.className = 'folder' + (state.folder === id ? ' on' : '');
    b.dataset.fid = id;
    b.innerHTML = '<span class="ico"></span><span class="name"></span><span class="num"></span>';
    if (ico === '📁') { b.children[0].innerHTML = FOLDER_SVG; b.children[0].className = 'ico bm-' + folderColor(id); } else b.children[0].textContent = ico;
    b.children[1].textContent = name; b.children[2].textContent = count(id);
    b.onclick = () => selectFolder(id);
    { const c = count(id); b.title = name + ' — ' + t(c === 1 ? 'count1' : 'count0', { n: c }); }
    if (sortable) b.insertBefore(makeHandle(b, 'folder', id), b.firstChild);
    if (id !== 'all' && id !== 'trash') { // drop targets: another folder (reorder) or a note (move)
      b.addEventListener('dragover', e => {
        if (!dragged) return;
        if (dragged.kind === 'folder' && dragged.id !== id) { e.preventDefault(); clearDrop(); b.classList.add(dropPos(e, b) ? 'drop-after' : 'drop-before'); }
        else if (dragged.kind === 'note') { e.preventDefault(); clearDrop(); b.classList.add('drop-into'); }
      });
      b.addEventListener('dragleave', () => b.classList.remove('drop-before', 'drop-after', 'drop-into'));
      b.addEventListener('drop', e => {
        if (!dragged) return; e.preventDefault();
        const d = dragged, after = dropPos(e, b); clearDrop(); dragged = null;
        if (d.kind === 'folder') dropFolder(d.id, id, after); else moveNoteTo(state.notes.get(d.id), id);
      });
    }
    if (x) {
      const xb = document.createElement('span'); xb.className = 'x'; xb.textContent = '⋯'; xb.title = t('moreTip');
      xb.setAttribute('role', 'button'); xb.setAttribute('aria-label', t('moreTip'));
      xb.onclick = e => { e.stopPropagation(); folderMenu(xb, id); };
      b.appendChild(xb);
    }
    (host || foldersEl).appendChild(b);
  };
  add('all', t('allNotes'), '🗒', false, false, topEl);
  allFolders().forEach(f => add(f.id, f.name, '📁', true, true));
  add('archive', t('archive'), '🗄', false, false, fixedEl);
  add('trash', t('deleted'), '🗑', false, false, fixedEl);

  const mv = $('#move'); const keep = mv.value;
  mv.textContent = '';
  allFolders().forEach(f => { const o = document.createElement('option'); o.value = f.id; o.textContent = f.name; mv.appendChild(o); });
  const n = cur(); mv.value = n ? n.folder : DEFAULT_FOLDER; if (!mv.value) mv.value = keep;
}

function renderList() {
  const items = visibleNotes();
  const name = state.folder === 'all' ? t('allNotes') : state.folder === 'trash' ? t('deleted') : state.folder === 'archive' ? t('archive') : (allFolders().find(f => f.id === state.folder) || {}).name || t('defFolder');
  $('#list-title').textContent = name;
  $('#list-count').textContent = t(items.length === 1 ? 'count1' : 'count0', { n: items.length });
  hoverHide(); listEl.textContent = '';
  if (!state.loaded) { listEl.innerHTML = '<div class="blank">' + t('loading') + '</div>'; return; }
  if (!items.length) {
    const b = document.createElement('div'); b.className = 'blank';
    b.textContent = state.q ? t('noResult') : state.folder === 'trash' ? t('noTrash') : state.folder === 'archive' ? t('noArchive') : t('noNotes');
    listEl.appendChild(b); return;
  }
  if (state.folder === 'trash' && items.length) { const hint = document.createElement('div'); hint.className = 'hint'; hint.textContent = t('trashInfo', { n: TRASH_DAYS }); listEl.appendChild(hint); }
  const groups = []; const idx = new Map();
  const g = label => { if (!idx.has(label)) { idx.set(label, []); groups.push(label); } return idx.get(label); };
  const isTrash = state.folder === 'trash';
  const pins = isTrash ? [] : items.filter(n => n.pinned);
  pins.forEach(n => g(t('pinned')).push(n));
  items.filter(n => isTrash || !n.pinned).forEach(n => g(pins.length ? t('others') : '').push(n));
  groups.forEach(label => {
    if (label) { const h = document.createElement('div'); h.className = 'group'; h.textContent = label; listEl.appendChild(h); }
    idx.get(label).forEach(n => {
      const b = document.createElement('button');
      b.className = 'note' + (n.id === state.id ? ' on' : '');
      b.dataset.nid = n.id; b.dataset.pinned = n.pinned ? '1' : '';
      b.innerHTML = '<div class="t"></div><div class="m"><span class="d"></span><span class="p"></span></div>';
      b.querySelector('.t').textContent = n.title || t('untitled');
      b.querySelector('.d').textContent = fmtDate(n.updated);
      b.querySelector('.p').textContent = n.preview || (n.voices && n.voices.length ? '🎙 ' + n.voices.length : t('noExtra'));
      if (n.files && n.files.length) {
        const at = document.createElement('span'); at.className = 'att'; at.title = t('attach') + ': ' + n.files.length;
        at.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3"/></svg>' + (n.files.length > 1 ? '<span>' + n.files.length + '</span>' : '');
        b.querySelector('.m').appendChild(at);
      }
      if (state.folder === 'trash') {
        b.classList.add('trashrow');
        const d = document.createElement('div'); d.className = 'f'; d.textContent = '🗑 ' + t('daysLeft', { n: daysLeft(n) }); b.appendChild(d);
        const x = document.createElement('span'); x.className = 'pd'; x.setAttribute('role', 'button'); x.title = t('delPerm'); x.setAttribute('aria-label', t('delPerm'));
        x.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>';
        x.onclick = async e => { e.stopPropagation(); hoverHide(); await permDelete(n); };
        x.onmouseenter = hoverHide;
        b.appendChild(x);
      }
      if (!isTrash) {
        const st = noteStatus(n);
        const bm = document.createElement('span'); bm.className = 'bookmark bm-' + noteColor(n); bm.title = t('bookmark'); b.appendChild(bm);
        const dot = document.createElement('span'); dot.className = 'sdot ' + st; dot.title = t('st_' + st); b.querySelector('.t').prepend(dot);
        const xb = document.createElement('span'); xb.className = 'nx'; xb.textContent = '⋯'; xb.title = t('noteOpts');
        xb.setAttribute('role', 'button'); xb.setAttribute('aria-label', t('noteOpts'));
        xb.onclick = e => { e.stopPropagation(); hoverHide(); noteMenu(xb, n); };
        xb.onmouseenter = hoverHide;
        b.appendChild(xb);
      }
      if (!isTrash) { b.classList.add('has-handle'); b.appendChild(makeHandle(b, 'note', n.id)); }
      b.onmouseenter = () => hoverShow(b, n);
      b.onmouseleave = hoverHide;
      if (state.folder === 'all') {
        const f = allFolders().find(x => x.id === n.folder);
        const d = document.createElement('div'); d.className = 'f'; d.textContent = '📁 ' + (f ? f.name : t('defFolder')); b.appendChild(d);
      }
      b.onclick = () => { hoverHide(); leaveNote(); openNote(n.id); app.dataset.view = 'editor'; renderAll(); };
      listEl.appendChild(b);
    });
  });
}

listEl.addEventListener('dragover', e => {
  if (!dragged || dragged.kind !== 'note') return;
  const row = e.target.closest && e.target.closest('.note[data-nid]');
  const src = state.notes.get(dragged.id);
  clearDrop();
  if (!row || row.dataset.nid === dragged.id || !src || !!row.dataset.pinned !== !!src.pinned) return; // reorder only inside the same group
  e.preventDefault(); row.classList.add(dropPos(e, row) ? 'drop-after' : 'drop-before');
});
listEl.addEventListener('drop', e => {
  if (!dragged || dragged.kind !== 'note') return;
  const row = e.target.closest && e.target.closest('.note[data-nid]');
  if (!row) return; e.preventDefault();
  const id = dragged.id, after = dropPos(e, row), target = row.dataset.nid; clearDrop(); dragged = null;
  const src = state.notes.get(id); if (!src) return;
  const list = visibleNotes().filter(n => !!n.pinned === !!src.pinned);
  const touched = [];
  if (reorder(list, id, target, after, ord, (n, v) => { n.order = v; touched.push(n); })) { touched.forEach(n => store.save('notes', n)); renderList(); }
});

function dropFolder(id, targetId, after) {
  const list = allFolders(), touched = [];
  const ok = reorder(list, id, targetId, after, fOrd, (f, v) => { if (f.builtin) localStorage.setItem(DEF_ORD_KEY, String(v)); else { f.order = v; touched.push(f); } });
  if (!ok) return;
  touched.forEach(f => store.save('folders', f));
  renderAll();
}

async function moveNoteTo(n, folderId) {
  if (!n || n.deleted || n.folder === folderId) return false;
  const f = allFolders().find(x => x.id === folderId); if (!f) return false;
  const ok = await confirmDialog(t('cMoveTitle'), t('cMoveMsg', { note: n.title || t('untitled'), folder: f.name }), t('cMoveOk'), true);
  if (!ok) return false;
  n.folder = folderId; store.save('notes', n);
  if (state.folder !== 'all' && n.id === state.id) { state.id = null; ed.innerHTML = ''; const next = visibleNotes()[0]; if (next && window.innerWidth > 860) openNote(next.id); else app.dataset.view = 'list'; }
  renderAll(); toast(t('moved'));
  return true;
}

function renderHeader() {
  const n = cur();
  app.classList.toggle('no-note', !n);
  const trash = n && n.deleted;
  $('#restore').hidden = !trash;
  $('#pin').hidden = !!trash; $('#move').hidden = !!trash;
  $('#toolbar').style.visibility = trash ? 'hidden' : '';
  $('#toolbar2').style.visibility = trash ? 'hidden' : '';
  $('#pin').style.opacity = n && n.pinned ? 1 : .5;
  $('#pin').title = n && n.pinned ? t('unpin') : t('pin');
  $('#del').title = trash ? t('delPerm') : t('del');
  ed.contentEditable = n && !trash ? 'true' : 'false';
  $('#rec').hidden = !n || !!trash; $('#rec').classList.toggle('on', !!rec);
  renderVoices(); renderAttachments();
  $('#attach').hidden = !n || !!trash;
  if (n) $('#stamp').textContent = new Date(n.updated).toLocaleString(t('locale'), { dateStyle: 'long', timeStyle: 'short' });
}

/* ---------- catatan suara (rekaman mikrofon, disimpan di dalam catatan) ---------- */
const MAX_REC = 300; // detik
const VOICE_OK = /^data:audio\/(webm|ogg|mp4)[;,]/;
let rec = null; // { mr, chunks, stream, t0, tick, noteId, cancelled }
const voicesEl = $('#voices');
const fmtDur = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function renderVoices() {
  const n = cur(), list = (n && n.voices) || [], mine = !!(rec && n && rec.noteId === n.id);
  const key = [n && n.id, n && n.deleted, mine, list.map(v => v.id).join(','), getLang()].join('|');
  if (voicesEl.dataset.key === key) return; // keep playing audio untouched
  voicesEl.dataset.key = key; voicesEl.textContent = '';
  if (mine) {
    const r = document.createElement('div'); r.className = 'voice recording';
    r.innerHTML = '<span class="rdot"></span><span class="lbl"></span><span class="time">0:00</span><span class="grow"></span><button type="button" class="vb stop"></button><button type="button" class="vb cancel"></button>';
    r.querySelector('.lbl').textContent = t('recording');
    r.querySelector('.stop').textContent = t('recStop'); r.querySelector('.cancel').textContent = t('recCancel');
    r.querySelector('.stop').onclick = () => stopRec(false); r.querySelector('.cancel').onclick = () => stopRec(true);
    rec.timeEl = r.querySelector('.time');
    voicesEl.appendChild(r);
  }
  list.forEach(v => {
    if (!VOICE_OK.test(v.data || '')) return;
    const r = document.createElement('div'); r.className = 'voice';
    r.innerHTML = '<span class="mic">🎙</span><audio controls preload="metadata"></audio><span class="meta"></span>';
    r.querySelector('audio').src = v.data;
    r.querySelector('.meta').textContent = fmtDur(v.dur) + ' · ' + fmtDate(v.created);
    if (n && !n.deleted) {
      const x = document.createElement('button'); x.type = 'button'; x.className = 'vb del'; x.textContent = '✕'; x.title = t('delVoice'); x.setAttribute('aria-label', t('delVoice'));
      x.onclick = async () => {
        if (!await confirmDialog(t('cVoiceTitle'), t('cVoiceMsg'), t('delete'))) return;
        n.voices = (n.voices || []).filter(z => z.id !== v.id); n.updated = Date.now(); store.save('notes', n); renderAll();
      };
      r.appendChild(x);
    }
    voicesEl.appendChild(r);
  });
  voicesEl.hidden = !voicesEl.children.length;
}
/* ---------- lampiran file (disimpan di dalam catatan) ---------- */
const MAX_ATT_MB = 10;
const attEl = $('#attachments');
const fmtSize = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
function renderAttachments() {
  const n = cur(), list = (n && n.files) || [];
  attEl.textContent = '';
  list.forEach(f => {
    if (!/^data:[^,]*,/.test(f.data || '')) return;
    const r = document.createElement('div'); r.className = 'attfile';
    r.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3"/></svg><a class="nm" href="#" role="button"></a><span class="meta"></span>';
    const a = r.querySelector('.nm'); a.textContent = f.name; a.title = t('attOpen');
    r.querySelector('.meta').textContent = fmtSize(f.size || 0);
    a.onclick = e => { e.preventDefault(); const d = document.createElement('a'); d.href = f.data; d.download = f.name; document.body.appendChild(d); d.click(); d.remove(); };
    if (n && !n.deleted) {
      const x = document.createElement('button'); x.type = 'button'; x.className = 'vb del'; x.textContent = '✕'; x.title = t('attDel'); x.setAttribute('aria-label', t('attDel'));
      x.onclick = async () => {
        if (!await confirmDialog(t('cAttTitle'), t('cAttMsg', { name: f.name }), t('delete'))) return;
        n.files = (n.files || []).filter(z => z.id !== f.id); n.updated = Date.now(); store.save('notes', n); renderAll();
      };
      r.appendChild(x);
    }
    attEl.appendChild(r);
  });
  attEl.hidden = !attEl.children.length;
}
$('#attach').onclick = () => $('#attach-in').click();
$('#attach-in').onchange = async e => {
  const n = cur(); const files = [...e.target.files]; e.target.value = '';
  if (!n || n.deleted) return;
  let added = 0;
  for (const f of files) {
    if (f.size > MAX_ATT_MB * 1048576) { toast(t('attBig', { n: MAX_ATT_MB, name: f.name })); continue; }
    const data = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(''); fr.readAsDataURL(f); });
    if (!data) continue;
    n.files = [...(n.files || []), { id: uid(), name: f.name, size: f.size, type: f.type || '', data, created: Date.now() }]; added++;
  }
  if (added) { n.updated = Date.now(); store.save('notes', n); toast(t('attSaved')); renderAll(); }
};
async function startRec() {
  const n = cur(); if (!n || n.deleted || rec) return;
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { toast(t('micFail')); return; }
  const mr = new MediaRecorder(stream);
  rec = { mr, stream, chunks: [], t0: Date.now(), noteId: n.id, cancelled: false };
  const r = rec;
  mr.ondataavailable = e => { if (e.data && e.data.size) r.chunks.push(e.data); };
  mr.onstop = async () => {
    clearInterval(r.tick); stream.getTracks().forEach(k => k.stop());
    if (rec === r) rec = null;
    const dur = (Date.now() - r.t0) / 1000;
    if (!r.cancelled && r.chunks.length) {
      const blob = new Blob(r.chunks, { type: mr.mimeType || 'audio/webm' });
      const data = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
      const note = state.notes.get(r.noteId);
      if (note && !note.deleted && VOICE_OK.test(data)) {
        note.voices = [...(note.voices || []), { id: uid(), data, dur, created: Date.now() }];
        note.updated = Date.now(); store.save('notes', note); toast(t('voiceSaved'));
      }
    }
    renderAll();
  };
  mr.start();
  r.tick = setInterval(() => {
    const s = (Date.now() - r.t0) / 1000;
    if (r.timeEl) r.timeEl.textContent = fmtDur(s);
    if (s >= MAX_REC) { toast(t('recMax', { n: MAX_REC / 60 })); stopRec(false); }
  }, 250);
  renderAll();
}
function stopRec(cancel) { if (!rec || rec.mr.state === 'inactive') return; rec.cancelled = !!cancel; rec.mr.stop(); }
$('#rec').onclick = () => { if (rec) stopRec(false); else startRec(); };

function renderAll() { renderFolders(); renderList(); renderHeader(); }

function openNote(id, fresh) {
  state.id = id;
  const n = cur();
  if (!n) { ed.innerHTML = ''; return; }
  ed.innerHTML = safeHtml(n);
  restoreChecklists(ed);
  histInit(id);
  if (fresh) document.execCommand('defaultParagraphSeparator', false, 'p');
  renderHeader();
}

const LAST_FOLDER_KEY = 'catatan.lastFolder';
function selectFolder(id) {
  leaveNote();
  state.folder = id; state.id = null; ed.innerHTML = '';
  try { localStorage.setItem(LAST_FOLDER_KEY, id); } catch (e) {}
  const first = visibleNotes()[0];
  if (first && window.innerWidth > 860) openNote(first.id);
  app.dataset.view = 'list';
  renderAll();
}

/* ---------- kartu preview saat hover ---------- */
const hc = document.createElement('div'); hc.id = 'hovercard'; hc.hidden = true;
hc.innerHTML = '<div class="hc-t"></div><div class="hc-m"></div><div class="hc-b"></div>';
document.body.appendChild(hc);
let hcTimer = null;
function hoverHide() { clearTimeout(hcTimer); hc.hidden = true; }
function hoverShow(row, n) {
  clearTimeout(hcTimer);
  if (window.innerWidth < 720) return;
  hcTimer = setTimeout(() => {
    const f = allFolders().find(x => x.id === n.folder);
    hc.querySelector('.hc-t').textContent = n.title || t('untitled');
    hc.querySelector('.hc-m').textContent = new Date(n.updated).toLocaleString(t('locale'), { dateStyle: 'long', timeStyle: 'short' }) + ' · ' + (f ? f.name : t('defFolder'));
    const body = lines(n.text || '').slice(1).join('\n');
    const bEl = hc.querySelector('.hc-b');
    bEl.textContent = body.length > 700 ? body.slice(0, 700).trimEnd() + '…' : body;
    bEl.classList.toggle('empty', !body);
    if (!body) bEl.textContent = t('noExtra');
    hc.hidden = false;
    const r = row.getBoundingClientRect(), w = hc.offsetWidth, h = hc.offsetHeight;
    const left = Math.min(r.right + 10, window.innerWidth - w - 10);
    const top = Math.max(10, Math.min(r.top, window.innerHeight - h - 10));
    hc.style.left = left + 'px'; hc.style.top = top + 'px';
  }, 450);
}
listEl.addEventListener('scroll', hoverHide);

/* ---------- editing ---------- */
function syncFromEditor() {
  const n = cur(); if (!n || n.deleted) return;
  // keep checklist marker through sanitizing
  ed.querySelectorAll('ul.checklist').forEach(u => u.dataset.checklist = 'true');
  if (n.order === undefined) n.order = ord(n);
  n.html = ed.innerHTML;
  n.text = ed.innerText;
  const ls = lines(n.text);
  n.title = (ls[0] || '').slice(0, 80);
  n.preview = (ls[1] || '').slice(0, 100);
  n.updated = Date.now();
  $('#stamp').textContent = new Date(n.updated).toLocaleString(t('locale'), { dateStyle: 'long', timeStyle: 'short' });
  scheduleSave(n);
  renderList(); renderFoldersCountOnly();
  histSchedule();
}
function renderFoldersCountOnly() { /* counts only change on create/delete/move */ }
/* ---------- undo / redo: own history, up to 1000 records per note (in memory) ---------- */
const HIST_MAX = 1000, hists = new Map();
let histTimer = 0, histBusy = false;
function caretOffset() {
  const sel = getSelection(); if (!sel.rangeCount || !ed.contains(sel.anchorNode)) return null;
  const r = document.createRange(); r.selectNodeContents(ed); r.setEnd(sel.anchorNode, sel.anchorOffset);
  return r.toString().length;
}
function setCaret(off) {
  if (off == null) return;
  const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT); let n, left = off;
  const r = document.createRange();
  while ((n = w.nextNode())) {
    if (left <= n.length) { r.setStart(n, left); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return; }
    left -= n.length;
  }
  r.selectNodeContents(ed); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}
function histState() { return state.id ? hists.get(state.id) : null; }
function histUi() {
  const h = histState();
  $('#undo').disabled = !h || h.i <= 0;
  $('#redo').disabled = !h || h.i >= h.list.length - 1;
}
function histInit(id) {
  if (!hists.has(id)) hists.set(id, { list: [{ html: ed.innerHTML, caret: null }], i: 0 });
  clearTimeout(histTimer); histUi();
}
function histCommit() {
  clearTimeout(histTimer); histTimer = 0;
  const h = histState(); if (!h || histBusy) return;
  const html = ed.innerHTML;
  if (h.list[h.i].html === html) return;
  h.list.length = h.i + 1;            // a new edit drops the redo branch
  h.list.push({ html, caret: caretOffset() });
  if (h.list.length > HIST_MAX) h.list.shift();
  h.i = h.list.length - 1; histUi();
}
function histSchedule() { if (histBusy) return; clearTimeout(histTimer); histTimer = setTimeout(histCommit, 350); histUi(); }
function histGo(d) {
  histCommit();
  const h = histState(); if (!h) return;
  const j = h.i + d; if (j < 0 || j >= h.list.length) return;
  h.i = j; histBusy = true;
  ed.innerHTML = h.list[j].html; restoreChecklists(ed);
  ed.focus(); setCaret(h.list[j].caret);
  histBusy = false;
  syncFromEditor(); clearTimeout(histTimer); updateToolbar(); histUi();
}
$('#undo').onclick = () => histGo(-1);
$('#redo').onclick = () => histGo(1);
ed.addEventListener('beforeinput', e => {
  if (e.inputType === 'historyUndo') { e.preventDefault(); histGo(-1); }
  else if (e.inputType === 'historyRedo') { e.preventDefault(); histGo(1); }
});
ed.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'z') { e.preventDefault(); histGo(e.shiftKey ? 1 : -1); }
  else if (k === 'y') { e.preventDefault(); histGo(1); }
});
ed.addEventListener('input', syncFromEditor);
ed.addEventListener('blur', () => flushSave(cur()));

// checklist: click on the circle toggles, Enter makes an unchecked item
ed.addEventListener('click', e => {
  const li = e.target;
  if (li.tagName === 'LI' && li.parentElement.classList.contains('checklist') && e.offsetX < 28) {
    li.dataset.checked = li.dataset.checked === 'true' ? 'false' : 'true';
    syncFromEditor();
  }
});
ed.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    setTimeout(() => {
      const li = closest(getSelection().anchorNode, 'li');
      if (li && li.parentElement.classList.contains('checklist')) { li.dataset.checked = 'false'; syncFromEditor(); }
    }, 0);
  }
  if (e.key === 'Tab') { e.preventDefault(); document.execCommand(e.shiftKey ? 'outdent' : 'indent'); }
});
function closest(node, sel) {
  const el = node && (node.nodeType === 3 ? node.parentElement : node);
  const r = el && el.closest ? el.closest(sel) : null;
  return r && ed.contains(r) ? r : null;
}
ed.addEventListener('paste', e => { // paste as plain text to keep notes clean
  e.preventDefault();
  const cd = e.clipboardData || window.clipboardData;
  const t = cd.getData('text/plain');
  if (t) document.execCommand('insertText', false, t);
  const imgs = imgFiles(cd);
  if (imgs.length) insertImages(imgs);
});
ed.addEventListener('dragover', e => { if (imgFiles(e.dataTransfer).length) e.preventDefault(); });
ed.addEventListener('drop', e => {
  const imgs = imgFiles(e.dataTransfer);
  if (!imgs.length) return;
  e.preventDefault();
  insertImages(imgs);
});

function exec(cmd, val) { ed.focus(); document.execCommand(cmd, false, val); syncFromEditor(); updateToolbar(); }
['#toolbar', '#toolbar2'].forEach(sel => {
  $(sel).addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
  $(sel).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cmd) exec(b.dataset.cmd);
  });
});
$('#b-paste').addEventListener('click', async () => {
  ed.focus();
  let ok = false; try { ok = document.execCommand('paste'); } catch (e) {}
  if (!ok) { try { const tx = await navigator.clipboard.readText(); if (tx) { ed.focus(); document.execCommand('insertText', false, tx); } } catch (e) { toast(t('pasteFail')); } }
  syncFromEditor();
});
/* rata kiri/tengah/kanan: pakai atribut align (atribut style dibuang sanitizer) */
const ALIGN_BLK = 'p,div,h1,h2,h3,li,blockquote';
function alignBlocks() {
  const sel = getSelection(); if (!sel.rangeCount || !ed.contains(sel.anchorNode)) return [];
  const r = sel.getRangeAt(0), out = new Set();
  const up = n => { while (n && n !== ed && !(n.nodeType === 1 && n.matches(ALIGN_BLK))) n = n.parentNode; return n && n !== ed ? n : null; };
  const a = up(r.startContainer), b = up(r.endContainer);
  if (a) out.add(a); if (b) out.add(b);
  ed.querySelectorAll(ALIGN_BLK).forEach(el => { if (r.intersectsNode(el) && !el.querySelector(ALIGN_BLK)) out.add(el); });
  return [...out].filter(el => !el.querySelector(ALIGN_BLK) || el.matches('li'));
}
function setAlign(v) {
  ed.focus();
  let bl = alignBlocks();
  if (!bl.length) { document.execCommand('formatBlock', false, 'p'); bl = alignBlocks(); }
  bl.forEach(el => { if (v === 'left') el.removeAttribute('align'); else el.setAttribute('align', v); });
  syncFromEditor(); updateToolbar();
}
document.querySelectorAll('[data-align]').forEach(b => b.addEventListener('click', () => setAlign(b.dataset.align)));
$('#ffam').addEventListener('change', e => exec('fontName', e.target.value));
$('#fsize').addEventListener('change', e => exec('fontSize', e.target.value));

/* zoom (editor only), remembered across sessions */
const ZOOM_KEY = 'catatan.zoom';
let zoom = parseInt(localStorage.getItem(ZOOM_KEY), 10) || 100;
function setZoom(z) {
  zoom = Math.max(50, Math.min(300, z));
  $('#edwrap').style.zoom = zoom / 100;
  $('#z-val').textContent = zoom + '%';
  try { localStorage.setItem(ZOOM_KEY, String(zoom)); } catch (e) {}
  window.dispatchEvent(new Event('resize'));
}
$('#print').onclick = () => { if (cur()) { ed.blur(); window.print(); } };
$('#z-in').onclick = () => setZoom(zoom + 10);
$('#z-out').onclick = () => setZoom(zoom - 10);
$('#z-val').onclick = () => setZoom(100);
ed.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); setZoom(zoom + (e.deltaY < 0 ? 10 : -10)); } }, { passive: false });
setZoom(zoom);
$('#fmt').addEventListener('change', e => { exec('formatBlock', e.target.value); });
$('#b-check').addEventListener('click', () => {
  ed.focus();
  const sel = getSelection(); if (!sel.anchorNode) return;
  const ul = closest(sel.anchorNode, 'ul');
  if (ul && ul.classList.contains('checklist')) {
    ul.classList.remove('checklist'); delete ul.dataset.checklist;
    document.execCommand('insertUnorderedList');
  } else if (ul) {
    ul.classList.add('checklist'); ul.dataset.checklist = 'true';
    ul.querySelectorAll('li').forEach(li => li.dataset.checked = li.dataset.checked || 'false');
  } else {
    document.execCommand('insertUnorderedList');
    const l = closest(getSelection().anchorNode, 'ul');
    if (l) { l.classList.add('checklist'); l.dataset.checklist = 'true'; l.querySelectorAll('li').forEach(li => li.dataset.checked = 'false'); }
  }
  syncFromEditor();
});
function updateToolbar() {
  document.querySelectorAll('#toolbar [data-cmd]').forEach(b => {
    let on = false; try { on = document.queryCommandState(b.dataset.cmd); } catch (e) {}
    b.classList.toggle('on', on);
  });
  const blk = closest(getSelection().anchorNode, 'h1,h2,h3');
  $('#fmt').value = blk ? blk.tagName.toLowerCase() : 'p';
  const ab = alignBlocks()[0], av = (ab && ab.getAttribute('align')) || 'left';
  document.querySelectorAll('[data-align]').forEach(b => b.classList.toggle('on', b.dataset.align === av));
  try {
    const fs = document.queryCommandValue('fontSize'); $('#fsize').value = /^[1-7]$/.test(fs) ? fs : '3';
    const ff = (document.queryCommandValue('fontName') || '').replace(/["']/g, '');
    const o = [...$('#ffam').options].find(x => x.value.toLowerCase() === ff.toLowerCase());
    $('#ffam').value = o ? o.value : 'system-ui';
  } catch (e) {}
}
document.addEventListener('selectionchange', () => { if (document.activeElement === ed) updateToolbar(); });

/* ---------- actions ---------- */
$('#new-note').onclick = newNote;
$('#back-folders').onclick = () => { app.dataset.view = 'folders'; };
$('#back-list').onclick = () => { leaveNote(); state.id = null; app.dataset.view = 'list'; renderAll(); };
$('#search').addEventListener('input', e => { state.q = e.target.value; renderList(); });

$('#pin').onclick = () => { const n = cur(); if (!n) return; n.pinned = !n.pinned; store.save('notes', n); renderList(); renderHeader(); };
$('#move').onchange = async e => {
  const n = cur(); if (!n) return;
  const to = e.target.value;
  if (!await moveNoteTo(n, to)) e.target.value = n.folder; // cancelled: put the selector back
};
function confirmDialog(title, msg, okLabel, neutral) {
  return new Promise(res => {
    const box = $('#confirm'), ok = $('#c-ok'), cancel = $('#c-cancel');
    ok.classList.toggle('danger', !neutral); ok.classList.toggle('primary', !!neutral);
    $('#c-title').textContent = title; $('#c-msg').textContent = msg; ok.textContent = okLabel || t('delete');
    box.hidden = false; cancel.focus();
    const done = v => {
      box.hidden = true; ok.onclick = cancel.onclick = box.onmousedown = null;
      document.removeEventListener('keydown', key, true); res(v);
    };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } };
    document.addEventListener('keydown', key, true);
    ok.onclick = () => done(true); cancel.onclick = () => done(false);
    box.onmousedown = e => { if (e.target === box) done(false); };
  });
}
$('#del').onclick = async () => {
  const n = cur(); if (!n) return;
  const ok = n.deleted
    ? await confirmDialog(t('cPermTitle'), t('cPermMsg'), t('cPermOk'))
    : await confirmDialog(t('cDelTitle'), t('cDelMsg'), t('delete'));
  if (!ok) return;
  flushSave(n);
  if (n.deleted) {
    state.notes.delete(n.id); store.remove('notes', n.id); toast(t('deletedPerm'));
  } else {
    n.deleted = true; n.deletedAt = Date.now(); n.pinned = false; store.save('notes', n); toast(t('toTrash'));
  }
  state.id = null; ed.innerHTML = '';
  const next = visibleNotes()[0];
  if (next && window.innerWidth > 860) openNote(next.id); else app.dataset.view = 'list';
  renderAll();
};
async function permDelete(n) {
  if (!await confirmDialog(t('cPermTitle'), t('cPermMsg'), t('cPermOk'))) return;
  if (n.id === state.id) { state.id = null; ed.innerHTML = ''; }
  pending.delete(n.id); state.notes.delete(n.id); store.remove('notes', n.id); toast(t('deletedPerm'));
  const next = visibleNotes()[0];
  if (!state.id && next && window.innerWidth > 860) openNote(next.id); else if (!state.id) app.dataset.view = 'list';
  renderAll();
}
$('#restore').onclick = () => {
  const n = cur(); if (!n) return;
  n.deleted = false; delete n.deletedAt; if (!allFolders().some(f => f.id === n.folder)) n.folder = DEFAULT_FOLDER;
  store.save('notes', n); toast(t('restored'));
  state.id = null; ed.innerHTML = '';
  const next = visibleNotes()[0]; if (next && window.innerWidth > 860) openNote(next.id); else app.dataset.view = 'list';
  renderAll();
};

(() => {
  const dlg = $('#folder-dlg'), form = dlg.querySelector('form'), input = $('#folder-name'), ok = $('#fd-ok'), err = $('#fd-err');
  let renaming = null;
  const check = () => {
    const v = input.value.trim();
    const dup = allFolders().some(f => f.id !== (renaming && renaming.id) && f.name.toLowerCase() === v.toLowerCase());
    err.hidden = !(v && dup); err.textContent = dup ? t('dupFolder') : '';
    ok.disabled = !v || dup;
  };
  const setMode = r => {
    renaming = r;
    $('#fd-title').textContent = t(r ? 'renameTitle' : 'newFolder');
    dlg.querySelector('.muted').textContent = t(r ? 'renameDesc' : 'fdDesc');
    ok.textContent = t(r ? 'save' : 'create');
  };
  const close = () => { dlg.hidden = true; input.value = ''; renaming = null; };
  $('#add-folder').onclick = () => { setMode(null); input.value = ''; check(); dlg.hidden = false; input.focus(); };
  window.renameFolder = id => {
    const f = allFolders().find(x => x.id === id); if (!f) return;
    setMode(f); input.value = f.name; check(); dlg.hidden = false; input.focus(); input.select();
  };
  input.addEventListener('input', check);
  $('#fd-cancel').onclick = close;
  dlg.addEventListener('mousedown', e => { if (e.target === dlg) close(); });
  dlg.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  form.addEventListener('submit', e => {
    e.preventDefault(); check(); if (ok.disabled) return;
    if (renaming) {
      const name = input.value.trim(), r = renaming;
      if (r.builtin) localStorage.setItem(DEF_NAME_KEY, name);
      else { const f = state.folders.find(x => x.id === r.id); if (f) { f.name = name; store.save('folders', f); } }
      close(); renderAll(); toast(t('folderRenamed', { name })); return;
    }
    const f = { id: 'f' + uid(), name: input.value.trim(), created: Date.now() };
    state.folders.push(f); store.save('folders', f);
    close(); selectFolder(f.id); toast(t('folderCreated', { name: f.name }));
  });
})();

const BM_COLORS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];
const noteColor = n => BM_COLORS.includes(n.color) ? n.color : 'yellow';
const noteStatus = n => (n.status === 'going' || n.status === 'done') ? n.status : 'open';
function setStatus(n, st) { n.status = st; store.save('notes', n); renderList(); }
function setArchived(n, on) {
  n.archived = on; if (on) n.pinned = false;
  store.save('notes', n);
  if (n.id === state.id) { state.id = null; ed.innerHTML = ''; const next = visibleNotes()[0]; if (next && window.innerWidth > 860) openNote(next.id); else app.dataset.view = 'list'; }
  renderAll(); toast(t(on ? 'archivedMsg' : 'unarchivedMsg'));
}
function noteMenu(anchor, n) {
  document.querySelectorAll('.fmenu').forEach(m => m.remove());
  const m = document.createElement('div'); m.className = 'fmenu';
  m.classList.add('nmenu');
  const sw = document.createElement('div'); sw.className = 'swatches'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', t('bookmark'));
  BM_COLORS.forEach(c => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'swatch bm-' + c + (c === noteColor(n) ? ' on' : '');
    b.title = t('c_' + c); b.setAttribute('aria-label', t('c_' + c)); b.setAttribute('aria-pressed', String(c === noteColor(n)));
    b.onclick = e => { e.stopPropagation(); close(); n.color = c; store.save('notes', n); renderList(); };
    sw.appendChild(b);
  });
  m.appendChild(sw);
  const sep0 = document.createElement('div'); sep0.className = 'sep-line'; m.appendChild(sep0);
  const cs = noteStatus(n);
  ['open', 'going', 'done'].forEach(st => {
    const b = document.createElement('button'); b.className = 'st-item';
    b.innerHTML = '<span class="sdot ' + st + '"></span><span class="lbl"></span><span class="tick"></span>';
    b.querySelector('.lbl').textContent = t('st_' + st); b.querySelector('.tick').textContent = st === cs ? '✓' : '';
    b.onclick = e => { e.stopPropagation(); close(); setStatus(n, st); };
    m.appendChild(b);
  });
  const line = document.createElement('div'); line.className = 'sep-line'; m.appendChild(line);
  const a = document.createElement('button'); a.textContent = t(n.archived ? 'unarchive' : 'archiveAct');
  a.onclick = async e => {
    e.stopPropagation(); close();
    if (n.archived) return setArchived(n, false);
    if (await confirmDialog(t('cArchTitle'), t('cArchMsg', { note: n.title || t('untitled') }), t('cArchOk'), true)) setArchived(n, true);
  };
  m.appendChild(a);
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px';
  m.style.top = Math.min(r.bottom + 4, innerHeight - m.offsetHeight - 8) + 'px';
  const off = e => { if (!m.contains(e.target)) close(); };
  const key = e => { if (e.key === 'Escape') close(); };
  function close() { m.remove(); document.removeEventListener('mousedown', off, true); document.removeEventListener('keydown', key, true); }
  setTimeout(() => { document.addEventListener('mousedown', off, true); document.addEventListener('keydown', key, true); }, 0);
}
function folderMenu(anchor, id) {
  document.querySelectorAll('.fmenu').forEach(m => m.remove());
  const m = document.createElement('div'); m.className = 'fmenu';
  const item = (label, fn, cls) => { const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls; b.onclick = e => { e.stopPropagation(); close(); fn(); }; m.appendChild(b); };
  const sw = document.createElement('div'); sw.className = 'swatches'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', t('folderColor'));
  BM_COLORS.forEach(c => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'swatch bm-' + c + (c === folderColor(id) ? ' on' : '');
    b.title = t('c_' + c); b.setAttribute('aria-label', t('c_' + c)); b.setAttribute('aria-pressed', String(c === folderColor(id)));
    b.onclick = e => { e.stopPropagation(); close(); setFolderColor(id, c); };
    sw.appendChild(b);
  });
  m.appendChild(sw);
  const sep0 = document.createElement('div'); sep0.className = 'sep-line'; m.appendChild(sep0);
  item(t('rename'), () => window.renameFolder(id));
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect();
  m.style.left = Math.min(r.left, innerWidth - m.offsetWidth - 8) + 'px';
  m.style.top = Math.min(r.bottom + 4, innerHeight - m.offsetHeight - 8) + 'px';
  const off = e => { if (!m.contains(e.target)) close(); };
  const key = e => { if (e.key === 'Escape') close(); };
  function close() { m.remove(); document.removeEventListener('mousedown', off, true); document.removeEventListener('keydown', key, true); }
  setTimeout(() => { document.addEventListener('mousedown', off, true); document.addEventListener('keydown', key, true); }, 0);
}

async function deleteFolder(id) {
  const f = state.folders.find(x => x.id === id); if (!f) return;
  if (!await confirmDialog(t('cFolderTitle', { name: f.name }), t('cFolderMsg'), t('cFolderOk'))) return;
  state.notes.forEach(n => { if (n.folder === id) { n.folder = DEFAULT_FOLDER; store.save('notes', n); } });
  state.folders = state.folders.filter(x => x.id !== id); store.remove('folders', id);
  if (state.folder === id) state.folder = 'all';
  toast(t('folderDeleted'));
  renderAll();
}

document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n' && !e.shiftKey) { e.preventDefault(); newNote(); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); $('#search').focus(); }
});
addEventListener('beforeunload', () => flushSave(cur()));
setInterval(purgeExpired, 3600000);

/* ---------- data in ---------- */
function onNotes(rows) {
  const seen = new Set();
  rows.forEach(r => {
    if (!r || !r.id) return;
    seen.add(r.id);
    const old = state.notes.get(r.id);
    if (pending.has(r.id)) return;                  // local edits in flight win
    if (old && r.id === state.id && document.activeElement === ed) { old.pinned = r.pinned; return; }
    state.notes.set(r.id, r);
  });
  state.notes.forEach((n, id) => { if (!seen.has(id) && !pending.has(id) && id !== state.id) state.notes.delete(id); });
  if (!state.loaded) {
    state.loaded = true;
    clearTimeout(onNotes.timer);
    purgeExpired();
    const first = visibleNotes()[0];
    const keep = restored.id && state.notes.get(restored.id) ? restored.id : null;
    if (keep) { state.id = keep; openNote(keep); }
    else if (first && window.innerWidth > 860) openNote(first.id);
  } else if (state.id && cur() && document.activeElement !== ed) openNote(state.id);
  renderAll();
}
function onFolders(rows) {
  state.folders = rows.filter(r => r && r.id);
  // folder terakhir yang dipilih sudah dihapus -> kembali ke Semua Catatan
  if (!['all', 'trash', 'archive'].includes(state.folder) && !allFolders().some(f => f.id === state.folder)) state.folder = 'all';
  renderAll();
}

async function start(saved) {
  restored = saved || {};
  const last = localStorage.getItem(LAST_FOLDER_KEY);
  if (restored.folder) state.folder = restored.folder;
  else if (last && last !== 'trash') state.folder = last;
  renderAll();
  if (window.nativeStore) { try { store = fileStore(await window.nativeStore.load()); } catch (e) { store = null; } }
  if (!store) { store = localStore(); $('#list-count').textContent = '';  }
  onNotes.timer = setTimeout(() => { if (!state.loaded) { listEl.innerHTML = '<div class="blank">' + t('failLoadReload') + '</div>'; } }, 10000);
  const err = () => { listEl.innerHTML = '<div class="blank">' + t('failLoad') + '</div>'; };
  store.subscribe('folders', onFolders, err);
  store.subscribe('notes', onNotes, err);
}

document.addEventListener('langchange', () => { if (state.loaded) renderAll(); const n = cur(); if (n) $('#stamp').textContent = new Date(n.updated).toLocaleString(t('locale'), { dateStyle: 'long', timeStyle: 'short' }); });
window.catatanAPI = { current: () => cur(), all: () => [...state.notes.values()], folders: () => allFolders() };
/* ---------- lebar panel: ciutkan folder, geser folder & daftar catatan ---------- */
(() => {
  const SIDE = [160, 420, 220], LIST_MIN = 300, EDITOR_MIN = 380;
  const get = (k, d) => { const v = parseInt(localStorage.getItem(k), 10); return isNaN(v) ? d : v; };
  let side = get('catatan.wSide', SIDE[2]), list = get('catatan.wList', LIST_MIN), off = localStorage.getItem('catatan.sideOff') === '1';
  const sideW = () => off ? 0 : side;
  function clamp() {
    side = Math.max(SIDE[0], Math.min(SIDE[1], side));
    const maxList = Math.max(LIST_MIN, innerWidth - sideW() - EDITOR_MIN);
    list = Math.max(LIST_MIN, Math.min(maxList, list));
  }
  function apply() {
    clamp();
    app.style.setProperty('--w-side', sideW() + 'px'); app.style.setProperty('--w-list', list + 'px');
    app.classList.toggle('side-off', off);
    try { localStorage.setItem('catatan.wSide', side); localStorage.setItem('catatan.wList', list); localStorage.setItem('catatan.sideOff', off ? '1' : '0'); } catch (e) {}
    window.dispatchEvent(new Event('resize'));
  }
  function drag(el, onMove) {
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} el.classList.add('drag'); document.body.classList.add('resizing');
      const mv = ev => { onMove(ev.clientX); apply(); };
      const up = () => { el.classList.remove('drag'); document.body.classList.remove('resizing'); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
    });
  }
  drag($('#sp1'), x => { side = x; });
  drag($('#sp2'), x => { list = x - sideW(); });
  $('#sp1').addEventListener('dblclick', () => { side = SIDE[2]; apply(); });
  $('#sp2').addEventListener('dblclick', () => { list = LIST_MIN; apply(); });
  $('#side-toggle').onclick = () => { off = true; apply(); };
  $('#side-open').onclick = () => { off = false; apply(); };
  window.addEventListener('resize', () => { if (!apply.busy) { apply.busy = true; requestAnimationFrame(() => { apply.busy = false; clamp(); app.style.setProperty('--w-list', list + 'px'); }); } });
  apply();
})();
start({});
})();
