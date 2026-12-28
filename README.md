# Notes

[English](README.md) · [Bahasa Indonesia](README.id.md)

Apple Notes, but for my Linux desktop. Folders on the left, your notes in the middle, the editor on the right, and that same soft yellow highlight. Everything stays on your computer in a single JSON file. No account, no sync service, no browser tab.

![Using the app](docs/video/demo.gif)

## Why this exists

I like how Apple Notes gets out of the way, and I wanted that on Linux without giving a company my notes. So this is a small Electron app that does the handful of things I actually use in a notes app and leaves out the rest.

## What it's like to use

You write in a normal rich-text editor: headings, bold, italic, underline, strikethrough, bullets, numbered lists, and checklists you can tick off. Notes live in folders, the important ones can be pinned to the top, and the search box looks at titles and the text itself.

When a list gets long, you don't have to open every note to find the right one. Rest the pointer on a note and a card pops up with the whole thing: full title, folder, when you last touched it, and the text.

<p align="center">
  <img src="docs/screenshots/hover-preview.png" alt="Hover card showing a note's full content" width="82%">
</p>

Deleting a note doesn't destroy it. It goes to **Recently Deleted**, where it waits for 30 days (each note says how many days it has left) and then disappears on its own. If you'd rather not wait, the little trash icon on a row removes it for good.

<p align="center">
  <img src="docs/screenshots/recently-deleted.png" alt="Recently Deleted with days left and a delete button on each note" width="82%">
</p>

It follows your system theme, or you can force light or dark. The interface is in Indonesian or English; the switch is at the bottom of the sidebar and takes effect immediately.

<p align="center">
  <img src="docs/screenshots/dark-theme.png" alt="Dark theme" width="49%">
  <img src="docs/screenshots/english.png" alt="English interface" width="49%">
</p>

When you need to get notes out, export one as Markdown, HTML, PDF or plain text, or export everything into a folder as Markdown files plus a JSON backup.

## Run it

You need Node.js 18 or newer.

```bash
git clone https://github.com/leopard1982/linux_mac_notes_like.git
cd linux_mac_notes_like
npm install
npm start
```

To get it into your application menu on Linux, save this as `~/.local/share/applications/catatan.desktop` (change the paths to wherever you cloned it):

```ini
[Desktop Entry]
Type=Application
Name=Notes
Exec=/path/to/linux_mac_notes_like/node_modules/electron/dist/electron /path/to/linux_mac_notes_like
Icon=/path/to/linux_mac_notes_like/app/icon.png
Categories=Utility;TextEditor;
StartupWMClass=Catatan
Terminal=false
```

### From GitHub Packages

It's also published as an npm package. GitHub Packages asks for a token even for public packages, so create a classic personal access token with `read:packages` and put this in `~/.npmrc`:

```
@leopard1982:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_TOKEN
```

```bash
npm install -g @leopard1982/linux_mac_notes_like
catatan
```

A GitHub Action publishes a new version whenever a `v*` tag is pushed.

## Install as a package

Every release has a `.deb` on the [Releases page](https://github.com/leopard1982/linux_mac_notes_like/releases): `sudo apt install ./notes-for-linux_*_amd64.deb`. To build it yourself: `npm ci && sh packaging/build-deb.sh` (needs Node.js). Snap (`snap/`) and Flatpak (`packaging/flatpak/`) recipes are included too.

## Your notes

They're all in `~/.local/share/catatan-data/catatan.json`. Copy that file and you have a backup. The file is written to a temporary file first and then swapped in, so closing the app mid-save won't corrupt it.

Drag the `⋮⋮` handle to reorder folders and notes. Drag a note onto a folder in the sidebar to move it (you'll be asked to confirm).

Shortcuts: `Ctrl/Cmd+N` new note, `Ctrl/Cmd+F` search, `Tab` / `Shift+Tab` indent and outdent in lists, and the usual `Ctrl/Cmd+B/I/U` for formatting.

## Good to know

- There is no sync between devices. That's on purpose for now.
- There's no installer yet, only the steps above.
- I develop and test on Linux (KDE). It should run on macOS and Windows since it's plain Electron, but I haven't tried.
- Note content is cleaned with DOMPurify before it's shown, and the window runs sandboxed with context isolation on.

## Poking around

The code is small and has no framework. `main.js` is the Electron side (storage, export, menu), `app/app.js` is the interface, `app/extras.js` handles themes and export, and `app/i18n.js` holds every piece of text.

Adding a language means adding one object to `app/i18n.js` and one button to the `#lang` switch in `app/index.html`. The menu text lives in `main.js`.

Screenshots and the demo above use sample notes, not real ones. Release history is in [RELEASE_NOTES.md](RELEASE_NOTES.md) (Indonesian).

## Support

This app is free. If it's useful to you, you're welcome to buy me a cup of coffee: [ko-fi.com/suryo_adhy](https://ko-fi.com/suryo_adhy) ☕

## License

MIT, see [LICENSE](LICENSE).
