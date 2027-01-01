# Catatan Rilis

## v1.5.1 (1 Januari 2027)

- **Lampiran file** di catatan (maks. 10 MB per file): tombol penjepit di ribbon, daftar lampiran di atas editor, dan ikon penjepit kecil di daftar catatan.
- **Warna folder** bisa diganti lewat menu titik tiga, sama dengan 8 warna bookmark.
- **Panel** folder bisa diciutkan dan digeser lebarnya; daftar catatan bisa digeser (minimal 300 px). Lebar diingat.
- Sidebar: **Semua Catatan** di atas, **Arsip** dan **Baru Dihapus** di atas Folder Baru, hanya daftar folder yang digulir. Tooltip folder menampilkan nama dan jumlah catatan.
- Menu **Hapus Folder** dihilangkan.
- Tema terang lebih redup (krem); jendela dibuka maksimal; tidak ada scrollbar halaman.

## v1.5.0 (1 Januari 2027)

- **Ribbon** bergaya Microsoft Office dua baris dengan grup berlabel: Gaya, Font, Catatan, Papan klip, Riwayat, Rata, Paragraf, Zoom.
- **Font**: jenis dan ukuran font; **rata** kiri/tengah/kanan; **zoom** editor (− / persen / +, Ctrl+roda) yang diingat.
- **Potong, Salin, Tempel**, **Undo/Redo** (sampai 1000 langkah per catatan, selama aplikasi terbuka), dan tombol **Cetak**.
- Dropdown di tema gelap kini terbaca; bookmark tidak lagi menabrak judul catatan.
- **Folder terakhir** yang dipilih dibuka kembali saat aplikasi dijalankan.
- Judul jendela menampilkan versi aplikasi.

## v1.4.0 (31 Desember 2026)

- Tombol **Versi Rilis** di samping Tentang: jendela yang bisa digulir berisi tanggal dan fitur tiap versi, versi terbaru di paling atas. Data ada di `app/releases.js` dan harus ditambah tiap rilis.

## v1.3.1 (31 Desember 2026)

- **Warna bookmark** catatan: menu titik tiga (⋯) punya deretan 8 warna (merah, oranye, kuning, hijau, tosca, biru, ungu, merah muda). Bookmark tampil di baris catatan, warna bawaannya kuning.

## v1.3.0 (31 Desember 2026)

- **Catatan suara**: tombol mikrofon di bilah atas catatan merekam suara (maksimal 5 menit). Rekaman tersimpan di dalam catatan, bisa diputar dari pemutar di atas editor, dan dihapus dengan konfirmasi. Catatan yang hanya berisi rekaman tidak ikut terhapus otomatis, dan baris catatan menampilkan 🎙 jumlah rekaman. Ekspor HTML menyertakan rekaman.
- Snap: izin `audio-record` ditambahkan agar mikrofon bisa dipakai.

## v1.2.1 (31 Desember 2026)

- Menu **Arsip** di titik tiga diganti menjadi **Arsipkan Catatan** dan kini meminta konfirmasi sebelum catatan dipindah ke Arsip.

## v1.2.0 (31 Desember 2026)

- **Status catatan**: menu titik tiga (⋯) di setiap catatan berisi tiga status: **Open** (merah), **On going** (kuning), dan **Done** (hijau). Catatan baru otomatis berstatus Open, dan warnanya tampil sebagai titik di judul catatan.
- **Arsip**: pilihan *Arsip* di menu titik tiga memindahkan catatan ke folder baru **Arsip** (di atas Baru Dihapus). Catatan terarsip tidak muncul di Semua Catatan maupun folder biasa, dan bisa dikeluarkan lagi lewat menu yang sama.

## v1.1.0 (28 Desember 2026)

- **Splash screen** 5 detik saat aplikasi dibuka: nama, versi, pembuat, dan hak cipta (2026, otomatis menjadi "2026 - tahun berjalan" setelah 2026).
- **Tentang** di sidebar, tampilannya sama dengan splash, ditambah tautan *By Me A Cup of Coffee* ke ko-fi.com/suryo_adhy.
- **Urutan folder** bisa digeser lewat handle `⋮⋮` (kecuali Baru Dihapus).
- **Urutan catatan** bisa digeser lewat handle, dan catatan bisa ditarik ke folder lain di sidebar. Urutan manual tidak berubah saat catatan diedit; catatan baru muncul paling atas.
- **Konfirmasi** sebelum memindahkan catatan ke folder lain (lewat tarik maupun pilihan folder).
- **Menu titik tiga (⋯)** di setiap folder: Ganti Nama dan Hapus folder (folder bawaan hanya bisa diganti nama).
- README: ajakan membelikan secangkir kopi.

## v1.0.0 (23 Desember 2026)

Rilis pertama aplikasi **Catatan**, aplikasi catatan desktop bergaya Apple Notes.

### Fitur

- Tampilan tiga panel: folder, daftar catatan, dan editor.
- Editor teks kaya: judul, heading, subheading, isi, tebal, miring, garis bawah, coret, daftar poin, daftar nomor, dan daftar centang.
- Folder: buat, pindahkan catatan antar folder, dan hapus folder (catatan dipindah ke folder bawaan).
- Sematkan catatan agar selalu di atas, dan pencarian pada judul serta isi.
- **Baru Dihapus**: catatan dihapus otomatis setelah **30 hari**, sisa hari tampil di setiap catatan. Catatan bisa dipulihkan, atau dihapus permanen langsung dari daftar lewat ikon tempat sampah saat kursor diarahkan.
- **Kartu preview saat hover**: judul lengkap, waktu ubah, folder, dan isi catatan.
- **Dua bahasa**: Indonesia dan English, termasuk menu aplikasi. Pilihan diingat.
- Tema Auto (ikut sistem), Terang, dan Gelap.
- Ekspor satu catatan ke Markdown, HTML, PDF, atau teks biasa, serta ekspor semua catatan beserta cadangan JSON.

### Catatan teknis

- Semua data disimpan lokal di `~/.local/share/catatan-data/catatan.json`, tanpa akun dan tanpa koneksi internet.
- Penulisan data bersifat atomik, sehingga file tidak rusak jika aplikasi tertutup mendadak.
- Isi catatan disanitasi dengan DOMPurify; jendela berjalan dengan `contextIsolation` dan `sandbox` aktif.

### Diketahui / belum ada

- Belum ada sinkronisasi antar perangkat atau ke layanan cloud.
- Belum ada paket instalasi siap pakai; jalankan dari sumber dengan `npm install` lalu `npm start`.
