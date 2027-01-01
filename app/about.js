/* Splash (5 detik saat start) dan dialog Tentang: kartu yang sama, Tentang punya tambahan tautan Ko-fi. */
(() => {
const SPLASH_MS = 5000, START = 2026, KOFI = 'https://ko-fi.com/suryo_adhy';
let version = '';
const years = () => { const y = new Date().getFullYear(); return y > START ? START + ' - ' + y : String(START); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function fill(card, full) {
  card.textContent = '';
  const logo = el('img', 'ab-logo'); logo.src = 'icon.png'; logo.alt = ''; logo.width = 84; logo.height = 84;
  card.append(logo, el('h3', 'ab-title', 'Notes For Linux'),
    el('p', 'ab-ver', 'Notes For Linux version: ' + (version || '…')),
    el('p', 'ab-by', 'by: Suryo Adhy Chandra'),
    el('p', 'ab-copy', '(c) ' + years()));
  if (full) {
    const a = el('a', 'ab-coffee'); a.href = KOFI; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.append(el('span', 'cup', '☕'), el('span', null, t('coffee')));
    const row = el('div', 'row'); const b = el('button', 'primary', t('close')); b.type = 'button'; b.id = 'about-close';
    row.append(el('span', 'grow'), b, el('span', 'grow'));
    card.append(a, row);
  } else card.append(el('div', 'ab-bar'));
}

const splash = document.getElementById('splash'), dlg = document.getElementById('about-dlg');
function showSplash() {
  fill(splash.firstElementChild, false);
  splash.querySelector('.ab-bar').style.setProperty('--ms', SPLASH_MS + 'ms');
}
function hideSplash() {
  splash.classList.add('out');
  setTimeout(() => splash.remove(), 400);
}
showSplash();
const started = Date.now();
const ready = (window.nativeStore && window.nativeStore.info ? window.nativeStore.info().catch(() => ({})) : Promise.resolve({}))
  .then(i => { version = (i && i.version) || ''; window.appVersion = version; if (version) document.title = t('appName') + ' v' + version; if (splash.isConnected) showSplash(); });
// timer runs from the first paint, always exactly 5s whatever the version lookup does
setTimeout(hideSplash, SPLASH_MS - (Date.now() - started));

function openAbout() {
  fill(dlg.firstElementChild, true); dlg.hidden = false;
  dlg.querySelector('#about-close').focus();
}
const closeAbout = () => { dlg.hidden = true; };
document.getElementById('about-btn').addEventListener('click', openAbout);
dlg.addEventListener('mousedown', e => { if (e.target === dlg) closeAbout(); });
dlg.addEventListener('click', e => { if (e.target.closest('#about-close')) closeAbout(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden) closeAbout(); }, true);
document.addEventListener('langchange', () => { if (!dlg.hidden) fill(dlg.firstElementChild, true); });
})();
