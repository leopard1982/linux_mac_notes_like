# Catatan

Aplikasi catatan desktop bergaya **Apple Notes**, dibuat dengan [Electron](https://www.electronjs.org/). Tiga panel (folder, daftar catatan, editor), editor teks kaya, tema terang/gelap, dan dua bahasa: **Indonesia** dan **English**. Semua catatan disimpan **lokal** di komputer Anda, tanpa akun dan tanpa internet.

> A three-pane, Apple Notes–style desktop notes app (Electron). Rich-text editor, light/dark theme, Indonesian & English UI. Notes are stored locally only.

## Fitur

- **Tiga panel**: folder di kiri, daftar catatan di tengah, editor di kanan.
- **Editor teks kaya**: judul / heading / subheading / isi, **tebal**, *miring*, <u>garis bawah</u>, ~~coret~~, daftar poin, daftar nomor, dan daftar centang (☑).
- **Folder**: buat folder, pindahkan catatan antar folder, hapus folder (catatan di dalamnya dipindah ke folder bawaan).
- **Sematkan** catatan agar selalu di atas.
- **Baru Dihapus** (tempat sampah): catatan dihapus otomatis setelah **30 hari** (sisa hari tampil di tiap catatan). Bisa dipulihkan, atau dihapus permanen langsung dari daftar lewat ikon tempat sampah saat kursor diarahkan ke catatan.
- **Pencarian** pada judul dan isi catatan.
- **Kartu preview saat hover**: arahkan kursor ke sebuah catatan untuk melihat judul lengkap, waktu ubah, folder, dan isinya.
- **Dua bahasa**: pilih *Indonesia* atau *English* di bagian bawah sidebar. Pilihan diingat, dan menu aplikasi ikut berganti.
- **Tema**: Auto (ikut sistem), Terang, atau Gelap.
- **Ekspor**: satu catatan ke Markdown (`.md`), HTML, PDF, atau teks biasa (`.txt`); atau **ekspor semua catatan** ke folder pilihan beserta cadangan JSON.
- **Penyimpanan aman**: data ditulis secara atomik (file sementara lalu diganti), sehingga tidak rusak jika aplikasi tertutup mendadak.
- HTML catatan disanitasi dengan [DOMPurify](https://github.com/cure53/DOMPurify); jendela berjalan dengan `contextIsolation` dan `sandbox` aktif.

## Kebutuhan

- [Node.js](https://nodejs.org/) 18 atau lebih baru (beserta npm)
- Linux, macOS, atau Windows (dikembangkan dan diuji di Linux/KDE)

## Instalasi dan menjalankan

```bash
git clone https://github.com/leopard1982/linux_mac_notes_like.git
cd linux_mac_notes_like
npm install
npm start
```

### Pintasan di menu aplikasi (Linux)

Buat file `~/.local/share/applications/catatan.desktop`, ganti `/path/ke` dengan lokasi folder proyek:

```ini
[Desktop Entry]
Type=Application
Name=Catatan
Comment=Aplikasi catatan seperti Notes di Mac
Exec=/path/ke/linux_mac_notes_like/node_modules/electron/dist/electron /path/ke/linux_mac_notes_like
Icon=/path/ke/linux_mac_notes_like/app/icon.png
Categories=Utility;TextEditor;
StartupWMClass=Catatan
Terminal=false
```

## Instal dari GitHub Packages

Paket npm tersedia di [GitHub Packages](https://github.com/leopard1982/linux_mac_notes_like/pkgs/npm/linux_mac_notes_like). GitHub Packages meminta login walau paketnya publik: buat *personal access token (classic)* dengan izin `read:packages`, lalu tambahkan ke `~/.npmrc`:

```
@leopard1982:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=TOKEN_ANDA
```

Kemudian:

```bash
npm install -g @leopard1982/linux_mac_notes_like
catatan
```

Paket diterbitkan otomatis oleh GitHub Actions (`.github/workflows/publish.yml`) setiap tag `v*` di-push.

## Pintasan keyboard

| Pintasan | Fungsi |
| --- | --- |
| `Ctrl/Cmd + N` | Catatan baru |
| `Ctrl/Cmd + F` | Fokus ke kolom cari |
| `Tab` / `Shift + Tab` | Menjorok / membatalkan jorok pada daftar |
| `Ctrl/Cmd + B`, `I`, `U` | Tebal, miring, garis bawah |

## Lokasi data

Catatan disimpan di satu file JSON:

```
~/.local/share/catatan-data/catatan.json
```

Untuk mencadangkan, salin file itu atau gunakan **Ekspor → Ekspor semua catatan…**. Preferensi tema dan bahasa disimpan di `localStorage` jendela aplikasi.

## Struktur proyek

```
.
├── main.js          # proses utama Electron: jendela, penyimpanan, ekspor, menu
├── preload.js       # jembatan aman (contextBridge) antara jendela dan proses utama
├── lib/
│   └── merge.js     # normalisasi struktur data catatan
├── app/
│   ├── index.html   # kerangka tampilan
│   ├── app.js       # logika utama: folder, daftar, editor, hover card
│   ├── extras.js    # tema dan ekspor (md/html/pdf/txt)
│   ├── i18n.js      # terjemahan Indonesia / English
│   ├── style.css    # gaya, tema terang dan gelap
│   ├── purify.min.js
│   └── icon.png / icon.svg
└── package.json
```

## Menambah atau mengubah terjemahan

Semua teks antarmuka ada di `app/i18n.js` (kamus `id` dan `en`). Teks statis di `index.html` memakai atribut `data-i18n`, `data-i18n-title`, `data-i18n-ph`, dan `data-i18n-aria`; teks dinamis di JavaScript memakai fungsi `t('kunci')`. Untuk bahasa baru, tambahkan satu objek di kamus itu dan satu tombol di `#lang` pada `index.html`. Teks menu aplikasi ada di `main.js` (objek `L`).

## Teknologi

Electron, JavaScript murni (tanpa framework), DOMPurify.

## Lisensi

[MIT](LICENSE)

Riwayat perubahan: lihat [RELEASE_NOTES.md](RELEASE_NOTES.md).
