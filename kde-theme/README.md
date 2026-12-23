# Tema KDE gaya macOS

- `kwin-tabbox/macswitcher2` : Alt+Tab ala Cmd+Tab (satu ikon per aplikasi, penanda biru di aplikasi terpilih).
  Pasang ke `~/.local/share/kwin/tabbox/`, lalu atur `kwinrc` bagian `[TabBox]`: `LayoutName=macswitcher2`, `ApplicationsMode=1`.
  KWin menyimpan cache QML: kalau mengubah `main.qml`, salin paket ke Id baru.
- `plasma-desktoptheme/WhiteSurSoft` : tema Plasma terang (panel, dock, popup). Pasang ke `~/.local/share/plasma/desktoptheme/`,
  lalu `plasma-apply-desktoptheme WhiteSurSoft`.
