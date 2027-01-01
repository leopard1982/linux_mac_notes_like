/* Bahasa / Language: Indonesia (id) & English (en). Pilihan disimpan di localStorage. */
(() => {
const D = {
  id: {
    locale: 'id-ID', appName: 'Catatan',
    folders: 'Folder', newFolder: 'Folder Baru', theme: 'Tema', themeAuto: 'Ikuti sistem', auto: 'Auto', light: 'Terang', dark: 'Gelap', language: 'Bahasa',
    allNotes: 'Semua Catatan', deleted: 'Baru Dihapus', defFolder: 'Catatan',
    newNote: 'Catatan baru', search: 'Cari', back: 'Kembali',
    paraStyle: 'Gaya paragraf', grpStyle: 'Gaya', grpZoom: 'Zoom', grpHist: 'Riwayat', sideHide: 'Ciutkan daftar folder', sideShow: 'Tampilkan daftar folder', attach: 'Lampirkan file', attDel: 'Hapus lampiran', attOpen: 'Simpan/buka lampiran', cAttTitle: 'Hapus lampiran?', cAttMsg: 'Lampiran "{name}" akan dihapus dari catatan ini.', attBig: 'File terlalu besar (maks. {n} MB): {name}', attSaved: 'Lampiran ditambahkan', folderColor: 'Warna folder', grpAlign: 'Rata', alignLeft: 'Rata kiri', alignCenter: 'Rata tengah', alignRight: 'Rata kanan', grpClip: 'Papan klip', pasteFail: 'Tidak bisa menempel, pakai Ctrl+V', cut: 'Potong (Ctrl+X)', copy: 'Salin (Ctrl+C)', paste: 'Tempel (Ctrl+V)', undo: 'Urungkan (Ctrl+Z)', redo: 'Ulangi (Ctrl+Y)', print: 'Cetak', fontFamily: 'Jenis font', fontSize: 'Ukuran font', fontDefault: 'Bawaan', zoomIn: 'Perbesar', zoomOut: 'Perkecil', zoomReset: 'Atur ulang zoom', grpFont: 'Font', grpPara: 'Paragraf', grpNote: 'Catatan', h1: 'Judul', h2: 'Heading', h3: 'Subheading', p: 'Isi',
    bold: 'Tebal', italic: 'Miring', underline: 'Garis bawah', strike: 'Coret', checklist: 'Daftar centang', bullets: 'Daftar poin', numbered: 'Daftar nomor',
    moveTo: 'Pindahkan ke folder', export: 'Ekspor', pin: 'Sematkan', unpin: 'Lepas sematan', restore: 'Pulihkan', del: 'Hapus', delPerm: 'Hapus permanen',
    noteBody: 'Isi catatan', noneSelected: 'Tidak ada catatan dipilih',
    cancel: 'Batal', delete: 'Hapus', create: 'Buat',
    fdDesc: 'Beri nama folder untuk mengelompokkan catatan.', fdPh: 'Nama folder', dupFolder: 'Folder dengan nama itu sudah ada.',
    txt: 'Teks biasa (.txt)', exportAll: 'Ekspor semua catatan…',
    today: 'Hari Ini', days7: '7 Hari Terakhir', days30: '30 Hari Terakhir', yesterday: 'Kemarin', pinned: 'Disematkan',
    daysLeft: '{n} hari lagi', trashInfo: 'Catatan di sini dihapus otomatis setelah {n} hari.', count0: '{n} catatan', count1: '{n} catatan',
    noResult: 'Tidak ada hasil', noTrash: 'Tidak ada catatan yang dihapus', noNotes: 'Belum ada catatan', loading: 'Memuat…',
    failLoadReload: 'Gagal memuat catatan. Muat ulang halaman.', failLoad: 'Gagal memuat catatan.',
    untitled: 'Catatan Baru', noExtra: 'Tanpa teks tambahan', delFolderTip: 'Hapus folder',
    moved: 'Dipindahkan', deletedPerm: 'Dihapus permanen', toTrash: 'Dipindahkan ke Baru Dihapus', restored: 'Dipulihkan',
    folderCreated: 'Folder "{name}" dibuat', folderDeleted: 'Folder dihapus, catatan dipindah ke Catatan',
    cPermTitle: 'Hapus permanen?', cPermMsg: 'Catatan ini akan dihapus selamanya dan tidak bisa dipulihkan.', cPermOk: 'Hapus Permanen',
    cDelTitle: 'Hapus catatan?', cDelMsg: 'Catatan akan dipindahkan ke "Baru Dihapus".',
    cFolderTitle: 'Hapus folder "{name}"?', cFolderMsg: 'Catatan di dalamnya akan dipindahkan ke folder Catatan.', cFolderOk: 'Hapus Folder',
    exported: '{n} catatan diekspor', saved: 'Tersimpan', lineOf: 'Baris {cur} dari {total}', lineTotal: '{total} baris', exportFail: 'Ekspor gagal: ',
    about: 'Tentang', rename: 'Ganti Nama', renameTitle: 'Ganti Nama Folder', renameDesc: 'Masukkan nama baru untuk folder ini.', save: 'Simpan', folderRenamed: 'Folder diganti nama menjadi "{name}"', moreTip: 'Opsi folder', others: 'Lainnya', close: 'Tutup', coffee: 'By Me A Cup of Coffee', dragHandle: 'Geser untuk mengubah urutan',
    cMoveTitle: 'Pindahkan catatan?', cMoveMsg: 'Pindahkan "{note}" ke folder "{folder}"?', cMoveOk: 'Pindahkan',
    archive: 'Arsip', archiveAct: 'Arsipkan Catatan', cArchTitle: 'Arsipkan catatan?', cArchMsg: 'Pindahkan "{note}" ke Arsip?', cArchOk: 'Arsipkan', unarchive: 'Keluarkan dari Arsip', noArchive: 'Arsip kosong', archivedMsg: 'Dipindahkan ke Arsip', unarchivedMsg: 'Dikeluarkan dari Arsip',
    noteOpts: 'Opsi catatan', releases: 'Versi Rilis', latest: 'Terbaru', bookmark: 'Warna bookmark', c_red: 'Merah', c_orange: 'Oranye', c_yellow: 'Kuning', c_green: 'Hijau', c_teal: 'Tosca', c_blue: 'Biru', c_purple: 'Ungu', c_pink: 'Merah muda', rec: 'Rekam suara', recording: 'Merekam…', recStop: 'Berhenti & simpan', recCancel: 'Batal', voiceNote: 'Catatan suara', micFail: 'Mikrofon tidak bisa diakses', voiceSaved: 'Rekaman suara tersimpan', recMax: 'Batas rekaman {n} menit tercapai', delVoice: 'Hapus rekaman', cVoiceTitle: 'Hapus rekaman?', cVoiceMsg: 'Rekaman suara ini akan dihapus dan tidak bisa dipulihkan.', st_open: 'Open', st_going: 'On going', st_done: 'Done'
  },
  en: {
    locale: 'en-US', appName: 'Notes',
    folders: 'Folders', newFolder: 'New Folder', theme: 'Theme', themeAuto: 'Follow system', auto: 'Auto', light: 'Light', dark: 'Dark', language: 'Language',
    allNotes: 'All Notes', deleted: 'Recently Deleted', defFolder: 'Notes',
    newNote: 'New note', search: 'Search', back: 'Back',
    grpStyle: 'Style', grpZoom: 'Zoom', grpHist: 'History', sideHide: 'Collapse folder list', sideShow: 'Show folder list', attach: 'Attach file', attDel: 'Remove attachment', attOpen: 'Save/open attachment', cAttTitle: 'Remove attachment?', cAttMsg: 'The attachment "{name}" will be removed from this note.', attBig: 'File too large (max {n} MB): {name}', attSaved: 'Attachment added', folderColor: 'Folder color', grpAlign: 'Align', alignLeft: 'Align left', alignCenter: 'Center', alignRight: 'Align right', grpClip: 'Clipboard', pasteFail: 'Cannot paste, use Ctrl+V', cut: 'Cut (Ctrl+X)', copy: 'Copy (Ctrl+C)', paste: 'Paste (Ctrl+V)', undo: 'Undo (Ctrl+Z)', redo: 'Redo (Ctrl+Y)', print: 'Print', fontFamily: 'Font', fontSize: 'Font size', fontDefault: 'Default', zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomReset: 'Reset zoom', grpFont: 'Font', grpPara: 'Paragraph', grpNote: 'Note', paraStyle: 'Paragraph style', h1: 'Title', h2: 'Heading', h3: 'Subheading', p: 'Body',
    bold: 'Bold', italic: 'Italic', underline: 'Underline', strike: 'Strikethrough', checklist: 'Checklist', bullets: 'Bulleted list', numbered: 'Numbered list',
    moveTo: 'Move to folder', export: 'Export', pin: 'Pin', unpin: 'Unpin', restore: 'Restore', del: 'Delete', delPerm: 'Delete permanently',
    noteBody: 'Note content', noneSelected: 'No note selected',
    cancel: 'Cancel', delete: 'Delete', create: 'Create',
    fdDesc: 'Name the folder to group your notes.', fdPh: 'Folder name', dupFolder: 'A folder with that name already exists.',
    txt: 'Plain text (.txt)', exportAll: 'Export all notes…',
    today: 'Today', days7: 'Previous 7 Days', days30: 'Previous 30 Days', yesterday: 'Yesterday', pinned: 'Pinned',
    daysLeft: '{n} days left', trashInfo: 'Notes here are deleted automatically after {n} days.', count0: '{n} notes', count1: '{n} note',
    noResult: 'No results', noTrash: 'No deleted notes', noNotes: 'No notes yet', loading: 'Loading…',
    failLoadReload: 'Failed to load notes. Reload the page.', failLoad: 'Failed to load notes.',
    untitled: 'New Note', noExtra: 'No additional text', delFolderTip: 'Delete folder',
    moved: 'Moved', deletedPerm: 'Deleted permanently', toTrash: 'Moved to Recently Deleted', restored: 'Restored',
    folderCreated: 'Folder "{name}" created', folderDeleted: 'Folder deleted, notes moved to Notes',
    cPermTitle: 'Delete permanently?', cPermMsg: 'This note will be deleted forever and cannot be recovered.', cPermOk: 'Delete Permanently',
    cDelTitle: 'Delete note?', cDelMsg: 'The note will be moved to "Recently Deleted".',
    cFolderTitle: 'Delete folder "{name}"?', cFolderMsg: 'Notes inside will be moved to the Notes folder.', cFolderOk: 'Delete Folder',
    exported: '{n} notes exported', saved: 'Saved', lineOf: 'Line {cur} of {total}', lineTotal: '{total} lines', exportFail: 'Export failed: ',
    about: 'About', rename: 'Rename', renameTitle: 'Rename Folder', renameDesc: 'Enter a new name for this folder.', save: 'Save', folderRenamed: 'Folder renamed to "{name}"', moreTip: 'Folder options', others: 'Others', close: 'Close', coffee: 'By Me A Cup of Coffee', dragHandle: 'Drag to reorder',
    cMoveTitle: 'Move note?', cMoveMsg: 'Move "{note}" to the folder "{folder}"?', cMoveOk: 'Move',
    archive: 'Archive', archiveAct: 'Archive Note', cArchTitle: 'Archive note?', cArchMsg: 'Move "{note}" to the Archive?', cArchOk: 'Archive', unarchive: 'Remove from Archive', noArchive: 'Archive is empty', archivedMsg: 'Moved to Archive', unarchivedMsg: 'Removed from Archive',
    noteOpts: 'Note options', releases: 'Release version', latest: 'Latest', bookmark: 'Bookmark color', c_red: 'Red', c_orange: 'Orange', c_yellow: 'Yellow', c_green: 'Green', c_teal: 'Teal', c_blue: 'Blue', c_purple: 'Purple', c_pink: 'Pink', rec: 'Record voice note', recording: 'Recording…', recStop: 'Stop & save', recCancel: 'Cancel', voiceNote: 'Voice note', micFail: 'Cannot access the microphone', voiceSaved: 'Voice note saved', recMax: 'Recording limit of {n} minutes reached', delVoice: 'Delete recording', cVoiceTitle: 'Delete recording?', cVoiceMsg: 'This voice recording will be deleted and cannot be recovered.', st_open: 'Open', st_going: 'On going', st_done: 'Done'
  }
};
let lang = 'id';
try { const s = localStorage.getItem('catatan.lang'); if (s === 'en' || s === 'id') lang = s; } catch (e) {}
window.t = (k, v) => {
  let s = D[lang][k]; if (s === undefined) s = D.id[k]; if (s === undefined) s = k;
  if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]);
  return s;
};
window.getLang = () => lang;
const qa = s => document.querySelectorAll(s);
function apply() {
  document.documentElement.lang = lang;
  document.title = t('appName') + (window.appVersion ? ' v' + window.appVersion : '');
  qa('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  qa('[data-i18n-title]').forEach(e => { const v = t(e.dataset.i18nTitle); e.title = v; if (e.hasAttribute('aria-label')) e.setAttribute('aria-label', v); });
  qa('[data-i18n-ph]').forEach(e => { e.placeholder = t(e.dataset.i18nPh); });
  qa('[data-i18n-aria]').forEach(e => e.setAttribute('aria-label', t(e.dataset.i18nAria)));
  qa('#lang button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.lang === lang)));
  if (window.nativeStore && window.nativeStore.setLang) window.nativeStore.setLang(lang);
  document.dispatchEvent(new Event('langchange'));
}
window.addEventListener('DOMContentLoaded', () => {
  const box = document.getElementById('lang');
  if (box) box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.lang === lang) return;
    lang = b.dataset.lang;
    try { localStorage.setItem('catatan.lang', lang); } catch (x) {}
    apply();
  });
});
document.addEventListener('DOMContentLoaded', apply);
})();
