const { app, BrowserWindow, ipcMain, Menu, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { norm } = require('./lib/merge');

const dataDir = path.join(app.getPath('home'), '.local', 'share', 'catatan-data');
const dataFile = path.join(dataDir, 'catatan.json');
let win = null;

const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
function writeJson(f, obj, mode) {
  fs.mkdirSync(dataDir, { recursive: true });
  const tmp = f + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj), { mode: mode || 0o644 });
  fs.renameSync(tmp, f); // atomic replace: a crash never corrupts notes
}

let data = norm(readJson(dataFile, null));
const saveData = () => writeJson(dataFile, data);

/* ---- notes store ---- */
ipcMain.handle('notes:load', () => data);
ipcMain.handle('notes:put', (_e, kind, obj) => {
  data[kind][obj.id] = obj; delete data.deleted[kind + ':' + obj.id];
  saveData(); return true;
});
ipcMain.handle('notes:del', (_e, kind, id) => {
  delete data[kind][id]; data.deleted[kind + ':' + id] = Date.now();
  saveData(); return true;
});

/* ---- export ---- */
const EXT = { md: 'md', html: 'html', pdf: 'pdf', txt: 'txt', docx: 'docx' };
const { buildDocx } = require('./lib/docx');
const os = require('os');
ipcMain.handle('export:file', async (_e, { name, format, content }) => {
  const ext = EXT[format]; if (!ext || (ext === 'docx' ? !content || typeof content.body !== 'string' : typeof content !== 'string')) throw new Error(L[lang].fmt);
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), String(name).slice(0, 80) + '.' + ext), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
  if (r.canceled || !r.filePath) return { ok: false };
  if (ext === 'pdf') {
    // Load from a temp file: a data: URL breaks (ERR_INVALID_URL) once the note holds large images.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catatan-pdf-'));
    const tmp = path.join(dir, 'note.html');
    fs.writeFileSync(tmp, content, 'utf8');
    const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
    try {
      await w.loadFile(tmp);
      fs.writeFileSync(r.filePath, await w.webContents.printToPDF({ printBackground: true, pageSize: 'A4' }));
    } finally { w.destroy(); fs.rmSync(dir, { recursive: true, force: true }); }
  } else if (ext === 'docx') fs.writeFileSync(r.filePath, buildDocx(content));
  else fs.writeFileSync(r.filePath, content, 'utf8');
  return { ok: true, path: r.filePath };
});
ipcMain.handle('export:all', async (_e, files) => {
  const r = await dialog.showOpenDialog(win, { title: L[lang].pick, properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return { ok: false };
  const root = path.join(r.filePaths[0], 'Catatan-ekspor-' + new Date().toISOString().slice(0, 10));
  for (const f of files) {
    const full = path.resolve(root, f.path);
    if (!full.startsWith(root + path.sep)) continue; // never write outside the chosen folder
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, String(f.content), 'utf8');
  }
  shell.showItemInFolder(root);
  return { ok: true, path: root };
});

function createWindow() {
  win = new BrowserWindow({
    width: 1100, height: 720, minWidth: 720, minHeight: 480,
    title: 'Catatan', icon: path.join(__dirname, 'app', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true }
  });
  // microphone only (voice notes); everything else stays denied
  const ses = win.webContents.session;
  ses.setPermissionRequestHandler((_wc, perm, cb, d) => cb(perm === 'media' && (d.mediaTypes || []).every(m => m === 'audio')));
  ses.setPermissionCheckHandler((_wc, perm) => perm === 'media');
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.maximize(); // selalu dibuka memenuhi layar
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
}

const L = {
  id: { app: 'Catatan', nu: 'Catatan Baru', find: 'Cari', quit: 'Keluar', pick: 'Pilih folder tujuan ekspor', fmt: 'Format tidak dikenal' },
  en: { app: 'Notes', nu: 'New Note', find: 'Search', quit: 'Quit', pick: 'Choose export destination folder', fmt: 'Unknown format' }
};
let lang = 'id';
function buildMenu() {
  const l = L[lang];
  if (win && !win.isDestroyed()) win.setTitle(l.app);
  Menu.setApplicationMenu(Menu.buildFromTemplate([
  { label: l.app, submenu: [
    { label: l.nu, accelerator: 'CmdOrCtrl+N', click: () => win && win.webContents.executeJavaScript('document.getElementById("new-note").click()') },
    { label: l.find, accelerator: 'CmdOrCtrl+F', click: () => win && win.webContents.executeJavaScript('document.getElementById("search").focus()') },
    { type: 'separator' }, { role: 'quit', label: l.quit } ] },
  { role: 'editMenu' },
  { role: 'viewMenu' }
  ]));
}
ipcMain.handle('app:info', () => ({ version: require('./package.json').version }));
ipcMain.handle('lang:set', (_e, l) => { if (L[l] && l !== lang) { lang = l; buildMenu(); } return true; });

app.whenReady().then(() => { createWindow(); buildMenu(); });
app.on('window-all-closed', () => app.quit());
