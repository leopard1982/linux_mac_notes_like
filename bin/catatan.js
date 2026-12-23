#!/usr/bin/env node
// Menjalankan aplikasi Catatan: `npx @leopard1982/linux_mac_notes_like` atau `catatan` setelah instal global.
const { spawn } = require('child_process');
const path = require('path');
let electron;
try { electron = require('electron'); } catch (e) {
  console.error('Electron belum terpasang. Jalankan `npm install` terlebih dahulu.');
  process.exit(1);
}
const child = spawn(electron, [path.join(__dirname, '..')], { stdio: 'inherit' });
child.on('exit', code => process.exit(code == null ? 0 : code));
