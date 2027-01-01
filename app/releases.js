/* Daftar rilis (terbaru di atas). Tambahkan entri baru di paling atas tiap rilis, bersama RELEASE_NOTES.md. */
(() => {
const R = [
  { v: '1.5.1', date: '2027-01-01',
    id: ['**Lampiran file** di catatan (maks. 10 MB), dengan ikon penjepit di daftar catatan.', '**Warna folder** lewat menu titik tiga; panel folder bisa diciutkan dan lebar panel bisa digeser.', 'Semua Catatan di atas, Arsip dan Baru Dihapus di atas Folder Baru; menu Hapus Folder dihilangkan; tema terang lebih redup.'],
    en: ['**File attachments** on notes (up to 10 MB) with a paperclip icon in the note list.', '**Folder colors** from the three-dot menu; the folder panel can be collapsed and panel widths can be dragged.', 'All Notes on top, Archive and Recently Deleted above New Folder; Delete Folder menu removed; softer light theme.'] },
  { v: '1.5.0', date: '2027-01-01',
    id: ['**Ribbon** dua baris gaya Office: jenis/ukuran font, rata kiri/tengah/kanan, zoom, potong/salin/tempel, undo/redo (1000 langkah), dan cetak.', 'Dropdown tema gelap terbaca, folder terakhir dibuka kembali, judul jendela menampilkan versi.'],
    en: ['Two-row Office-style **ribbon**: font family/size, left/center/right alignment, zoom, cut/copy/paste, undo/redo (1000 steps) and print.', 'Readable dropdowns in dark theme, last folder reopens on launch, window title shows the version.'] },
  { v: '1.4.0', date: '2026-12-31',
    id: ['Tombol **Versi Rilis** di samping Tentang: daftar tanggal dan fitur tiap versi, terbaru di atas.'],
    en: ['**Release version** button next to About: a scrollable list of dates and features per version, newest first.'] },
  { v: '1.3.1', date: '2026-12-31',
    id: ['**Warna bookmark** catatan: 8 warna lewat menu titik tiga, bawaannya kuning.'],
    en: ['Note **bookmark colors**: 8 colors from the three-dot menu, yellow by default.'] },
  { v: '1.3.0', date: '2026-12-31',
    id: ['**Catatan suara**: rekam suara (maks. 5 menit) langsung di dalam catatan, putar, dan hapus.', 'Ekspor HTML menyertakan rekaman suara.'],
    en: ['**Voice notes**: record audio (up to 5 minutes) inside a note, play it back, and delete it.', 'HTML export includes the recordings.'] },
  { v: '1.2.1', date: '2026-12-31',
    id: ['**Arsipkan Catatan** kini meminta konfirmasi sebelum memindahkan catatan ke Arsip.'],
    en: ['**Archive Note** now asks for confirmation before moving a note to the Archive.'] },
  { v: '1.2.0', date: '2026-12-31',
    id: ['**Status catatan** lewat menu titik tiga: Open (merah), On going (kuning), Done (hijau); catatan baru berstatus Open.', 'Folder **Arsip** di atas Baru Dihapus untuk menyimpan catatan yang tidak aktif.'],
    en: ['**Note status** from the three-dot menu: Open (red), On going (yellow), Done (green); new notes start as Open.', 'An **Archive** folder above Recently Deleted for notes you no longer work on.'] },
  { v: '1.1.0', date: '2026-12-28',
    id: ['Splash screen dan dialog **Tentang**.', 'Urutan folder dan catatan bisa digeser; catatan bisa ditarik ke folder lain.', 'Konfirmasi sebelum memindahkan catatan.', 'Menu titik tiga pada folder: Ganti Nama dan Hapus.'],
    en: ['Splash screen and **About** dialog.', 'Folders and notes can be reordered by dragging; notes can be dropped onto another folder.', 'Confirmation before moving a note.', 'Three-dot menu on folders: Rename and Delete.'] },
  { v: '1.0.0', date: '2026-12-23',
    id: ['Rilis pertama: tampilan tiga panel dan editor teks kaya (judul, tebal, miring, daftar, centang).', 'Folder, sematkan catatan, dan pencarian.', 'Baru Dihapus dengan penghapusan otomatis setelah 30 hari.', 'Kartu preview saat hover, dua bahasa (Indonesia/English), tema Auto/Terang/Gelap.', 'Ekspor ke Markdown, HTML, PDF, dan teks biasa.'],
    en: ['First release: three-pane layout and rich text editor (titles, bold, italic, lists, checklists).', 'Folders, pinned notes, and search.', 'Recently Deleted with automatic removal after 30 days.', 'Hover preview card, two languages (Indonesia/English), Auto/Light/Dark themes.', 'Export to Markdown, HTML, PDF, and plain text.'] }
];

const dlg = document.getElementById('rel-dlg'), card = dlg.firstElementChild;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
// **tebal** -> <strong>, tanpa innerHTML
function rich(li, s) { s.split('**').forEach((p, i) => { if (p) li.append(i % 2 ? el('strong', null, p) : document.createTextNode(p)); }); }

function render() {
  const lang = getLang();
  card.textContent = '';
  const head = el('div', 'rel-head');
  head.append(el('h3', null, t('releases')));
  const x = el('button', 'icon-btn', '✕'); x.type = 'button'; x.id = 'rel-close'; x.title = t('close'); x.setAttribute('aria-label', t('close'));
  head.append(x); card.append(head);
  const body = el('div', 'rel-body'); body.tabIndex = 0;
  R.forEach((r, i) => {
    const sec = el('section', 'rel');
    const h = el('div', 'rel-h');
    h.append(el('strong', 'rel-v', 'v' + r.v));
    if (i === 0) h.append(el('span', 'rel-latest', t('latest')));
    h.append(el('span', 'rel-date', new Date(r.date + 'T12:00:00').toLocaleDateString(t('locale'), { day: 'numeric', month: 'long', year: 'numeric' })));
    const ul = el('ul'); r[lang].forEach(s => { const li = el('li'); rich(li, s); ul.append(li); });
    sec.append(h, ul); body.append(sec);
  });
  card.append(body);
}
const open = () => { render(); dlg.hidden = false; dlg.querySelector('.rel-body').focus(); };
const close = () => { dlg.hidden = true; };
document.getElementById('rel-btn').addEventListener('click', open);
dlg.addEventListener('mousedown', e => { if (e.target === dlg) close(); });
dlg.addEventListener('click', e => { if (e.target.closest('#rel-close')) close(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden) close(); }, true);
document.addEventListener('langchange', () => { if (!dlg.hidden) render(); });
})();
