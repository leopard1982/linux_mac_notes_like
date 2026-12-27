# Menerbitkan ke APT, Snap Store, dan Flathub

Semua build berjalan di GitHub Actions (`.github/workflows/release.yml`). Rilis dipicu dengan tag:
naikkan `version` di `package.json` dan `metainfo.xml`, lalu `git tag vX.Y.Z && git push --tags`.

## 1. APT (repositori sendiri di GitHub Pages)
Satu kali:
1. Buat kunci penanda tangan: `gpg --quick-gen-key "Notes For Linux <email>" rsa3072 sign never`
2. Ekspor kunci privat: `gpg --armor --export-secret-keys <ID>`, simpan sebagai secret repo **`APT_GPG_PRIVATE_KEY`** (Settings > Secrets > Actions). Kunci tanpa passphrase.
3. Settings > Pages > Source: **GitHub Actions**.

Pengguna memasang dengan perintah di `https://leopard1982.github.io/linux_mac_notes_like/`
(unduh kunci ke `/etc/apt/keyrings`, tambah baris `deb [signed-by=...] URL stable main`, lalu `apt install notes-for-linux`).

## 2. Snap Store
Satu kali:
1. Akun di https://snapcraft.io, lalu `snapcraft register notes-for-linux` (nama bisa sudah dipakai; kalau begitu ganti `name:` di `snap/snapcraft.yaml`).
2. `snapcraft export-login --snaps notes-for-linux --channels stable --acls package_access,package_push,package_release -` lalu simpan hasilnya sebagai secret **`SNAPCRAFT_STORE_CREDENTIALS`**.

Tiap tag, CI membuild dan mengunggah ke channel `stable`. Tanpa secret itu, job hanya membuild.

## 3. Flathub
Flathub meninjau secara manual, jadi ini lewat pull request:
1. Pastikan tag rilis (mis. `v1.1.0`) sudah ada di GitHub.
2. Fork https://github.com/flathub/flathub, buat branch dari `new-pr`, tambahkan `packaging/flatpak/flathub-manifest.yml` sebagai `io.github.leopard1982.NotesForLinux.yml`, buka PR ke branch `new-pr`.
3. Ikuti ulasan reviewer (biasanya soal izin sandbox dan metainfo). Setelah diterima, Flathub membuat repo `flathub/io.github.leopard1982.NotesForLinux` dan update berikutnya lewat PR ke repo itu.

Uji lokal: `cd packaging/flatpak && flatpak-builder --user --install --force-clean build io.github.leopard1982.NotesForLinux.yml`
