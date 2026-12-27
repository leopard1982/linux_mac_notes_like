#!/bin/sh
# Builds dist/notes-for-linux_<version>_<arch>.deb from the Electron binary in node_modules.
# Needs: npm ci already run, dpkg-deb. Run from anywhere: sh packaging/build-deb.sh
set -eu
cd "$(dirname "$0")/.."
PKG=notes-for-linux
VER=$(sed -n 's/^  "version": "\(.*\)",/\1/p' package.json | head -1)
ARCH=$(dpkg --print-architecture)
ELECTRON=node_modules/electron/dist
# npm may skip Electron's post-install download (it is missing from the lockfile's install-script flags)
[ -x "$ELECTRON/electron" ] || node node_modules/electron/install.js
[ -x "$ELECTRON/electron" ] || { echo "Electron not found: run 'npm ci' first" >&2; exit 1; }

ROOT=dist/deb-root
rm -rf "$ROOT"
APP="$ROOT/opt/$PKG"
mkdir -p "$APP/resources/app" "$ROOT/DEBIAN" "$ROOT/usr/bin" "$ROOT/usr/share/applications" \
         "$ROOT/usr/share/icons/hicolor/512x512/apps" "$ROOT/usr/share/doc/$PKG"

# Electron runtime, with its own binary renamed to the app name
cp -a "$ELECTRON"/. "$APP"/
rm -f "$APP/resources/default_app.asar"
mv "$APP/electron" "$APP/$PKG"
# application code only (no node_modules: Electron is already bundled)
cp -a main.js preload.js package.json app lib "$APP/resources/app/"
cp LICENSE "$ROOT/usr/share/doc/$PKG/copyright"

ln -s "/opt/$PKG/$PKG" "$ROOT/usr/bin/$PKG"
cp app/icon.png "$ROOT/usr/share/icons/hicolor/512x512/apps/$PKG.png"
cat > "$ROOT/usr/share/applications/$PKG.desktop" <<DESK
[Desktop Entry]
Type=Application
Name=Notes For Linux
Name[id]=Catatan
Comment=Apple Notes-style desktop notes app
Comment[id]=Aplikasi catatan desktop bergaya Apple Notes
Exec=$PKG %U
Icon=$PKG
Categories=Utility;TextEditor;
StartupWMClass=Catatan
Terminal=false
DESK

SIZE=$(du -sk "$ROOT" | cut -f1)
cat > "$ROOT/DEBIAN/control" <<CTRL
Package: $PKG
Version: $VER
Section: utils
Priority: optional
Architecture: $ARCH
Installed-Size: $SIZE
Maintainer: Suryo Adhy Chandra <suryoadhychandra@outlook.com>
Depends: libgtk-3-0t64 | libgtk-3-0, libnss3, libxss1, libxtst6, libnotify4, xdg-utils, libatspi2.0-0t64 | libatspi2.0-0, libsecret-1-0, libasound2t64 | libasound2
Homepage: https://github.com/leopard1982/linux_mac_notes_like
Description: Apple Notes-style desktop notes app
 Three-pane notes app with rich text, folders, drag and drop ordering,
 Indonesian/English interface and export to Markdown, HTML, PDF and DOCX.
 This app is free; support: https://ko-fi.com/suryo_adhy
CTRL
cat > "$ROOT/DEBIAN/postinst" <<'POST'
#!/bin/sh
set -e
# Chromium sandbox helper must be setuid root
chmod 4755 /opt/notes-for-linux/chrome-sandbox || true
exit 0
POST
chmod 755 "$ROOT/DEBIAN/postinst"
find "$ROOT" -type d -exec chmod 755 {} +

OUT="dist/${PKG}_${VER}_${ARCH}.deb"
dpkg-deb --root-owner-group -Zxz --build "$ROOT" "$OUT"
rm -rf "$ROOT"
echo "Built $OUT"
