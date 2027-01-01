#!/usr/bin/env node
// Builds standalone/SistemGitaGangsa.html: the claude.ai Artifact edition turned into one
// self-contained file that opens in any browser, offline, without a Claude account.
//   - claude.use('db')        -> a small localStorage store with the same calls
//   - claude.use('downloads') -> an ordinary browser download
//   - logo and the PDF libraries (jsPDF 2.5.1, jspdf-autotable 3.8.2) are inlined
// Usage: node scripts/build-standalone.mjs [vendorDir]
//   vendorDir holds jspdf-2.5.1/ and jspdf-autotable-3.8.2/ unpacked from `npm pack`;
//   when it is omitted the script runs `npm pack` itself in a temporary folder.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let vendor = process.argv[2];
if (!vendor) {
  vendor = mkdtempSync(join(tmpdir(), 'gg-vendor-'));
  execSync('npm pack jspdf@2.5.1 jspdf-autotable@3.8.2 --silent', { cwd: vendor, stdio: 'ignore' });
  for (const n of ['jspdf-2.5.1', 'jspdf-autotable-3.8.2']) {
    mkdirSync(join(vendor, n), { recursive: true });
    execSync(`tar -xzf ${n}.tgz -C ${n}`, { cwd: vendor });
  }
}
const lib = (p) => {
  const f = join(vendor, p);
  if (!existsSync(f)) throw new Error('Tiada fail: ' + f);
  const s = readFileSync(f, 'utf8');
  if (/<\/script/i.test(s)) throw new Error('Skrip mengandungi </script>: ' + p);
  return s;
};
const jspdf = lib('jspdf-2.5.1/package/dist/jspdf.umd.min.js');
const autotable = lib('jspdf-autotable-3.8.2/package/dist/jspdf.plugin.autotable.min.js');
const logo = 'data:image/jpeg;base64,' + readFileSync(join(root, 'artifact/logo.jpg')).toString('base64');

let html = readFileSync(join(root, 'artifact/sistem-gita-gangsa.html'), 'utf8');
const swap = (from, to) => {
  const n = html.split(from).length - 1;
  if (n !== 1) throw new Error(`Dijangka 1 padanan, dapat ${n}: ${String(from).slice(0, 80)}`);
  html = html.replace(from, () => to);
};
const swapRe = (re, to) => {
  const m = html.match(re);
  if (!m) throw new Error('Tiada padanan: ' + re);
  html = html.replace(re, () => to);
};

// head: full document, no claude.ai meta, no web fonts (works offline)
swapRe(/^<title>[\s\S]*?<style>/, `<!DOCTYPE html>
<html lang="ms">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#16130f">
<title>Sistem Gita Gangsa</title>
<link rel="icon" href="${logo}">
<style>`);
swap('</style>', '</style>\n</head>\n<body>');
swapRe(/claude-header\{[^}]*\}/, '.apphead{display:flex;align-items:center;gap:12px;min-height:64px}');
swap('<claude-header>', '<div class="apphead">');
swap('</claude-header>', '</div>');
swap('<img src="logo.jpg" alt="">', `<img id="logoImg" src="${logo}" alt="">`);

// PDF libraries inline
swapRe(/<script src="https:\/\/cdnjs[^"]*jspdf\.umd\.min\.js"><\/script>/, `<script>${jspdf}</script>`);
swapRe(/<script src="https:\/\/cdnjs[^"]*autotable\.min\.js"><\/script>/, `<script>${autotable}</script>`);

// backup wording: data lives in this browser only
swap('Simpan salinan data secara berkala.', 'Data disimpan dalam pelayar ini sahaja, di peranti ini. Muat turun sandaran sekurang-kurangnya seminggu sekali dan simpan di Google Drive atau WhatsApp kepada diri sendiri.${lastBackupText()}');

// reminder on the dashboard and settings when a backup is overdue
swap("el.innerHTML = (readOnly ? '<div class=\"note err\">Anda hanya boleh melihat data ini.</div>' : '') + (dataNote || '') + html;",
  "el.innerHTML = (dataNote || '') + ((view === 'utama' || view === 'tetapan') ? backupNote() : '') + html;");

// downloads: plain browser download
swapRe(/async function saveFile\(filename, data\)\{[\s\S]*?\n\}/, `async function saveFile(filename, data){
  const type = /\\.json$/.test(filename) ? 'application/json' : /\\.ics$/.test(filename) ? 'text/calendar' : 'application/octet-stream';
  const blob = data instanceof Blob ? data : new Blob([data], {type});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  if (/^sandaran-/.test(filename)) { try { localStorage.setItem(BACKUP_KEY, todayISO()); } catch {} render(); }
}
const BACKUP_KEY = 'gita-gangsa-sandaran-terakhir';
function lastBackup(){ try { return localStorage.getItem(BACKUP_KEY) || ''; } catch { return ''; } }
function lastBackupText(){ const d = lastBackup(); return d ? ' Sandaran terakhir: <b>' + dmy(d) + '</b>.' : ' <b>Belum pernah buat sandaran.</b>'; }
function backupNote(){
  const has = COLS.some(c => c !== 'services' && S[c].length);
  if (!has) return '';
  const d = lastBackup(); const days = d ? Math.floor((Date.parse(todayISO()) - Date.parse(d)) / 864e5) : Infinity;
  if (days < 7) return '';
  return '<div class="note err row between"><span>' + (d ? 'Sandaran terakhir ' + days + ' hari lalu.' : 'Belum ada sandaran.') + ' Data hanya ada dalam pelayar ini: jika pelayar dikosongkan, data hilang.</span><button class="btn sm" data-act="backup">Muat turun sandaran</button></div>';
}`);
swap("fetch('logo.jpg').then(r => r.ok ? r.blob() : null).then(b => { if (!b) return; const fr = new FileReader(); fr.onload = () => { logoData = fr.result; }; fr.readAsDataURL(b); }).catch(() => {});",
  "logoData = document.getElementById('logoImg').src;");

// data: localStorage store with the calls the app makes on claude.use('db')
swapRe(/  const claude = window\.claude;\n[\s\S]*?Pastikan anda log masuk ke claude\.ai\.<\/div>'; render\(\); return; \}\n/,
`  db = makeLocalDb();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {}
`);
swap('// ------------------------------------------------------------------ boot', `// ------------------------------------------------------------------ local store (browser localStorage)
function makeLocalDb(){
  const KEY = 'gita-gangsa-data-v1';
  const clone = (o) => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  let data = null;
  try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  if (!data) {
    const t = new Date().toISOString();
    data = {services: {[rid()]: {name: 'Perkhidmatan Gamelan (6 Pemain)', price: 180000, desc: 'Persembahan gamelan tradisional, 6 pemain', createdAt: t, updatedAt: t}}};
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
  }
  const subs = new Set();
  const emit = () => subs.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  const write = (col, fn) => {
    const prev = data[col];
    data[col] = fn({...(prev || {})});
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { data[col] = prev; const err = new Error('Storan pelayar penuh'); err.code = 'quota_exceeded'; throw err; }
    emit();
  };
  window.addEventListener('storage', e => { if (e.key !== KEY) return; try { data = JSON.parse(e.newValue || '{}') || {}; } catch { return; } emit(); });
  const docRef = (col, id) => ({
    id,
    set: async (body) => write(col, m => { m[id] = clone(body); return m; }),
    delete: async () => write(col, m => { delete m[id]; return m; }),
    onSnapshot(cb){ const f = () => { const v = (data[col] || {})[id]; cb({exists: v !== undefined, data: () => clone(v), metadata: {fromCache: false}}); }; subs.add(f); f(); return () => subs.delete(f); },
  });
  return {
    collection: (col) => ({
      doc: (id) => docRef(col, id || rid()),
      onSnapshot(cb){ const f = () => cb({docs: Object.entries(data[col] || {}).map(([id, v]) => ({id, data: () => clone(v)})), metadata: {fromCache: false}}); subs.add(f); f(); return () => subs.delete(f); },
    }),
    doc: (path) => { const [col, id] = path.split('/'); return docRef(col, id); },
  };
}

// ------------------------------------------------------------------ boot`);

html = html.replace(/<\/script>\s*$/, '</script>\n</body>\n</html>\n');
for (const bad of ['claude.use', 'window.claude', 'claude-header', '<script src="http', 'fonts.googleapis', "'logo.jpg'", 'readOnly ?']) {
  if (html.includes(bad)) throw new Error('Masih ada rujukan: ' + bad);
}
mkdirSync(join(root, 'standalone'), { recursive: true });
const out = join(root, 'standalone/SistemGitaGangsa.html');
writeFileSync(out, html);
console.log(`Siap: ${out} (${(html.length / 1024).toFixed(0)} KB)`);
