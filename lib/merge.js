// Merge two data sets {notes, folders, deleted}. Newest edit (mod) wins per item;
// a tombstone beats an item that is not newer than the deletion.
const ts = o => (o && (o.mod || o.updated || o.created)) || 0;
const KEEP_TOMBSTONE_MS = 60 * 86400000;

function merge(a, b) {
  a = norm(a); b = norm(b);
  const out = { notes: {}, folders: {}, deleted: {} };
  for (const key of new Set([...Object.keys(a.deleted), ...Object.keys(b.deleted)])) {
    const t = Math.max(a.deleted[key] || 0, b.deleted[key] || 0);
    if (Date.now() - t < KEEP_TOMBSTONE_MS) out.deleted[key] = t;
  }
  for (const k of ['notes', 'folders']) {
    for (const id of new Set([...Object.keys(a[k]), ...Object.keys(b[k])])) {
      const x = a[k][id], y = b[k][id];
      const win = !y || (x && ts(x) >= ts(y)) ? x : y;
      const tomb = (a.deleted[k + ':' + id] || 0) > (b.deleted[k + ':' + id] || 0) ? a.deleted[k + ':' + id] : b.deleted[k + ':' + id];
      if (tomb && tomb >= ts(win)) { out.deleted[k + ':' + id] = Math.max(tomb, out.deleted[k + ':' + id] || 0); continue; }
      out[k][id] = win;
    }
  }
  return out;
}
function norm(d) { d = d || {}; return { notes: d.notes || {}, folders: d.folders || {}, deleted: d.deleted || {} }; }
module.exports = { merge, norm };
