# Catatan

[English](README.md) · [Bahasa Indonesia](README.id.md)

Apple Notes, tapi untuk desktop Linux. Folder di kiri, catatan di tengah, editor di kanan, lengkap dengan sorot kuning lembutnya. Semua tersimpan di komputer Anda dalam satu file JSON. Tanpa akun, tanpa layanan sinkronisasi, tanpa tab browser.

![Cara pakainya](docs/video/demo.gif)

## Kenapa dibuat

Saya suka cara Apple Notes tidak merepotkan, dan saya ingin rasa itu ada di Linux tanpa menyerahkan catatan ke perusahaan lain. Jadi ini aplikasi Electron kecil yang hanya mengerjakan hal-hal yang memang saya pakai di aplikasi catatan, dan sisanya sengaja ditinggalkan.

## Rasanya dipakai

Menulisnya di editor teks biasa: judul, tebal, miring, garis bawah, coret, poin, nomor, dan daftar centang yang bisa dicentang. Catatan dikelompokkan dalam folder, yang penting bisa disematkan di atas, dan kolom cari memeriksa judul sekaligus isinya.

Kalau daftar sudah panjang, Anda tidak perlu membuka satu per satu untuk menemukan yang dicari. Diamkan kursor di sebuah catatan, lalu muncul kartu berisi semuanya: judul lengkap, folder, kapan terakhir diubah, dan isinya.

<p align="center">
  <img src="docs/screenshots/hover-preview.png" alt="Kartu hover menampilkan isi catatan" width="82%">
</p>

Menghapus catatan tidak langsung memusnahkannya. Catatan pindah ke **Baru Dihapus**, menunggu 30 hari (tiap catatan menunjukkan sisa harinya), lalu hilang sendiri. Kalau tidak mau menunggu, ikon tempat sampah kecil di baris catatan menghapusnya selamanya.

<p align="center">
  <img src="docs/screenshots/recently-deleted.png" alt="Baru Dihapus dengan sisa hari dan tombol hapus di tiap catatan" width="82%">
</p>

Tampilannya mengikuti tema sistem, atau bisa dipaksa terang atau gelap. Antarmukanya tersedia dalam bahasa Indonesia dan English; tombol pilihannya ada di bawah sidebar dan langsung berlaku.

<p align="center">
  <img src="docs/screenshots/dark-theme.png" alt="Tema gelap" width="49%">
  <img src="docs/screenshots/english.png" alt="Antarmuka English" width="49%">
</p>

Saat perlu mengeluarkan catatan, ekspor satu catatan ke Markdown, HTML, PDF, atau teks biasa, atau ekspor semuanya ke satu folder berupa file Markdown beserta cadangan JSON.

## Menjalankan

Butuh Node.js 18 atau lebih baru.

```bash
git clone https://github.com/leopard1982/linux_mac_notes_like.git
cd linux_mac_notes_like
npm install
npm start
```

Supaya muncul di menu aplikasi Linux, simpan ini sebagai `~/.local/share/applications/catatan.desktop` (ganti path sesuai lokasi hasil clone):

```ini
[Desktop Entry]
Type=Application
Name=Catatan
Exec=/path/ke/linux_mac_notes_like/node_modules/electron/dist/electron /path/ke/linux_mac_notes_like
Icon=/path/ke/linux_mac_notes_like/app/icon.png
Categories=Utility;TextEditor;
StartupWMClass=Catatan
Terminal=false
```

### Dari GitHub Packages

Aplikasi ini juga terbit sebagai paket npm. GitHub Packages meminta token walau paketnya publik, jadi buat personal access token (classic) dengan izin `read:packages`, lalu isi `~/.npmrc`:

```
@leopard1982:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=TOKEN_ANDA
```

```bash
npm install -g @leopard1982/linux_mac_notes_like
catatan
```

GitHub Actions menerbitkan versi baru setiap kali tag `v*` di-push.

## Pasang sebagai paket

Setiap rilis punya file `.deb` di [halaman Releases](https://github.com/leopard1982/linux_mac_notes_like/releases): `sudo apt install ./notes-for-linux_*_amd64.deb`. Untuk membuatnya sendiri: `npm ci && sh packaging/build-deb.sh` (perlu Node.js). Resep Snap (`snap/`) dan Flatpak (`packaging/flatpak/`) juga sudah disertakan.

## Catatan Anda

Semuanya ada di `~/.local/share/catatan-data/catatan.json`. Salin file itu dan Anda sudah punya cadangan. File ditulis dulu ke file sementara baru ditukar, jadi menutup aplikasi di tengah penyimpanan tidak akan merusaknya.

Geser handle `⋮⋮` untuk mengubah urutan folder dan catatan. Tarik catatan ke sebuah folder di sidebar untuk memindahkannya (akan ada konfirmasi).

Pintasan: `Ctrl/Cmd+N` catatan baru, `Ctrl/Cmd+F` cari, `Tab` / `Shift+Tab` menjorok dan membatalkan jorok di daftar, dan `Ctrl/Cmd+B/I/U` untuk format teks.

## Perlu diketahui

- Belum ada sinkronisasi antar perangkat. Ini sengaja, untuk saat ini.
- Belum ada installer, baru langkah di atas.
- Saya mengembangkan dan menguji di Linux (KDE). Seharusnya jalan di macOS dan Windows karena Electron biasa, tetapi belum pernah saya coba.
- Isi catatan dibersihkan dengan DOMPurify sebelum ditampilkan, dan jendelanya berjalan dalam sandbox dengan context isolation aktif.

## Ingin ikut mengutak-atik

Kodenya kecil dan tanpa framework. `main.js` sisi Electron (penyimpanan, ekspor, menu), `app/app.js` antarmukanya, `app/extras.js` tema dan ekspor, dan `app/i18n.js` menyimpan semua teks.

Menambah bahasa cukup dengan satu objek baru di `app/i18n.js` dan satu tombol di pilihan `#lang` pada `app/index.html`. Teks menu ada di `main.js`.

Tangkapan layar dan demo di atas memakai catatan contoh, bukan catatan sungguhan. Riwayat rilis ada di [RELEASE_NOTES.md](RELEASE_NOTES.md).

## Dukung saya

Aplikasi ini gratis. Kalau bermanfaat, boleh belikan saya secangkir kopi: [ko-fi.com/suryo_adhy](https://ko-fi.com/suryo_adhy) ☕

## Lisensi

MIT, lihat [LICENSE](LICENSE).
