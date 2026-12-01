// Tests for google/BorangTempahan.gs (Google Apps Script) using in-memory stand-ins for
// SpreadsheetApp, CalendarApp, MailApp, etc. The real Google services are not called.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const CODE = fs.readFileSync(new URL('../google/BorangTempahan.gs', import.meta.url), 'utf8');
const OFFSET = 8 * 3600 * 1000; // Asia/Kuala_Lumpur

const pad = (n) => String(n).padStart(2, '0');
function fmt(date, _tz, pattern) {
  const d = new Date(date.getTime() + OFFSET);
  return pattern
    .replace('yyyy', d.getUTCFullYear())
    .replace('MM', pad(d.getUTCMonth() + 1))
    .replace('dd', pad(d.getUTCDate()))
    .replace('HH', pad(d.getUTCHours()))
    .replace('mm', pad(d.getUTCMinutes()));
}
const parse = (s) => {
  const [d, t = '00:00'] = s.split(' ');
  return new Date(`${d}T${t}:00+08:00`);
};
const myDate = (iso) => new Date(`${iso}T00:00:00+08:00`);

class Sheet {
  constructor(name) {
    this.name = name;
    this.cells = new Map();
    this.formUrl = null;
  }
  getName() {
    return this.name;
  }
  setName(n) {
    this.name = n;
  }
  getFormUrl() {
    return this.formUrl;
  }
  get(r, c) {
    return this.cells.has(`${r},${c}`) ? this.cells.get(`${r},${c}`) : '';
  }
  set(r, c, v) {
    this.cells.set(`${r},${c}`, v);
  }
  getLastRow() {
    let m = 0;
    for (const [k, v] of this.cells) if (v !== '') m = Math.max(m, Number(k.split(',')[0]));
    return m;
  }
  getLastColumn() {
    let m = 0;
    for (const [k, v] of this.cells) if (v !== '') m = Math.max(m, Number(k.split(',')[1]));
    return m;
  }
  getRange(r, c, nr = 1, nc = 1) {
    return new Range(this, r, c, nr, nc);
  }
  hideSheet() {}
}

class Range {
  constructor(sheet, r, c, nr, nc) {
    Object.assign(this, { sheet, r, c, nr, nc });
  }
  getSheet() {
    return this.sheet;
  }
  getRow() {
    return this.r;
  }
  getColumn() {
    return this.c;
  }
  getValues() {
    return Array.from({ length: this.nr }, (_, i) => Array.from({ length: this.nc }, (_, j) => this.sheet.get(this.r + i, this.c + j)));
  }
  getDisplayValues() {
    return this.getValues().map((row) => row.map((v) => (Object.prototype.toString.call(v) === '[object Date]' ? fmt(v, '', 'dd/MM/yyyy') : String(v))));
  }
  getValue() {
    return this.sheet.get(this.r, this.c);
  }
  setValue(v) {
    // Like typing into Sheets: ISO dates become dates
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) v = myDate(v);
    this.sheet.set(this.r, this.c, v);
    return this;
  }
  setValues(rows) {
    rows.forEach((row, i) => row.forEach((v, j) => this.sheet.set(this.r + i, this.c + j, v)));
    return this;
  }
  setNumberFormat() {
    return this;
  }
  setFontWeight() {
    return this;
  }
  clearContent() {
    for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sheet.set(this.r + i, this.c + j, '');
    return this;
  }
}

/** Minimal model of the workbook's named ranges and the formulas the script relies on. */
function makeWorld() {
  const sheets = { Pelanggan: new Sheet('Pelanggan'), Tempahan: new Sheet('Tempahan'), Servis: new Sheet('Servis'), Tetapan: new Sheet('Tetapan') };
  const named = {};
  const col = (sheet, letter, rows = 500) => ({ sheet: sheets[sheet], col: letter.charCodeAt(0) - 64, row: 5, rows });
  Object.assign(named, {
    P_Nama: col('Pelanggan', 'B'), P_Syarikat: col('Pelanggan', 'C'), P_Tel: col('Pelanggan', 'E'), P_Emel: col('Pelanggan', 'F'),
    P_Lokasi: col('Pelanggan', 'H'), P_Kategori: col('Pelanggan', 'I'), P_Catatan: col('Pelanggan', 'J'),
    T_No: col('Tempahan', 'A'), T_Rekod: col('Tempahan', 'B'), T_Pelanggan: col('Tempahan', 'C'), T_Acara: col('Tempahan', 'D'),
    T_Jenis: col('Tempahan', 'E'), T_Tarikh: col('Tempahan', 'F'), T_Mula: col('Tempahan', 'G'), T_Tamat: col('Tempahan', 'H'),
    T_Tempat: col('Tempahan', 'I'), T_Alamat: col('Tempahan', 'J'), T_Pakej: col('Tempahan', 'K'), T_Pax: col('Tempahan', 'L'),
    T_Khas: col('Tempahan', 'M'), T_Dalaman: col('Tempahan', 'N'), T_Tindakan: col('Tempahan', 'O'), T_Status: col('Tempahan', 'Q'),
    T_Baki: col('Tempahan', 'T'), T_Amaran: col('Tempahan', 'U'),
    SV_Nama: col('Servis', 'A', 200), SV_Harga: col('Servis', 'D', 200),
    L_JenisAcara: { sheet: sheets.Tetapan, col: 6, row: 4, rows: 20 },
  });
  const settings = { NamaPerniagaan: 'Gita Gangsa Enterprise', Telefon: '019 364 7782', NamaBank: 'Maybank', NoAkaun: '562021651487', NamaAkaun: 'Gita Gangsa Enterprise', DepositPeratus: 0.5 };
  Object.keys(settings).forEach((k, i) => {
    named[k] = { sheet: sheets.Tetapan, col: 2, row: 4 + i, rows: 1 };
    sheets.Tetapan.set(4 + i, 2, settings[k]);
  });
  sheets.Servis.set(5, 1, 'Perkhidmatan Gamelan (6 Pemain)');
  sheets.Servis.set(5, 4, 1800);
  sheets.Servis.set(6, 1, 'Persembahan Tarian Tradisional');
  sheets.Servis.set(6, 4, 800);

  const responses = new Sheet('Form Responses 1');
  const allSheets = [...Object.values(sheets), responses];
  const ss = {
    getRangeByName: (n) => (named[n] ? new Range(named[n].sheet, named[n].row, named[n].col, named[n].rows, 1) : null),
    getSpreadsheetTimeZone: () => 'Asia/Kuala_Lumpur',
    getUrl: () => 'https://docs.google.com/spreadsheets/d/xyz',
    getSheets: () => allSheets,
    getSheetByName: (n) => allSheets.find((s) => s.getName() === n) || null,
    insertSheet: (n) => {
      const s = new Sheet(n);
      allSheets.push(s);
      return s;
    },
  };

  // "Formulas": booking numbers, status and overlap warning (simplified versions of the workbook's)
  const T = sheets.Tempahan;
  const flush = () => {
    for (let r = 5; r < 505; r++) {
      if (T.get(r, 3) === '') continue;
      T.set(r, 1, `BK-${String(r - 4).padStart(4, '0')}`);
      T.set(r, 17, T.get(r, 15) === 'Dibatalkan' ? 'Dibatalkan' : 'Pertanyaan Baharu');
      const same = [];
      for (let k = 5; k < 505; k++) {
        if (k !== r && T.get(k, 3) !== '' && T.get(k, 15) !== 'Dibatalkan' && +T.get(k, 6) === +T.get(r, 6)) {
          const s1 = T.get(r, 7) || '00:00';
          const e1 = T.get(r, 8) || '23:59';
          const s2 = T.get(k, 7) || '00:00';
          const e2 = T.get(k, 8) || '23:59';
          if (s1 < e2 && s2 < e1) same.push(k);
        }
      }
      T.set(r, 21, same.length ? '⚠ Bertindih dengan tempahan lain' : '');
    }
  };

  const events = new Map();
  let nextId = 1;
  const calendar = {
    getId: () => 'cal-1',
    createEvent: (title, start, end, opts) => {
      const ev = { id: `ev${nextId++}`, title, start, end, allDay: false, ...opts, reminders: [], color: null };
      events.set(ev.id, ev);
      return eventApi(ev);
    },
    createAllDayEvent: (title, date, opts) => {
      const ev = { id: `ev${nextId++}`, title, start: date, allDay: true, ...opts, reminders: [], color: null };
      events.set(ev.id, ev);
      return eventApi(ev);
    },
    getEventById: (id) => (events.has(id) ? eventApi(events.get(id)) : null),
  };
  function eventApi(ev) {
    return {
      getId: () => ev.id,
      setColor: (c) => (ev.color = c),
      removeAllReminders: () => (ev.reminders = []),
      addPopupReminder: (m) => ev.reminders.push(m),
      deleteEvent: () => events.delete(ev.id),
    };
  }
  const mail = [];
  const props = new Map();
  const context = {
    console,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, flush },
    Utilities: { formatDate: fmt, parseDate: parse, sleep() {} },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'owner@example.com' }) },
    MailApp: { sendEmail: (to, subject, body) => mail.push({ to, subject, body }) },
    CalendarApp: {
      getCalendarById: (id) => (id === 'cal-1' ? calendar : null),
      getCalendarsByName: () => [],
      createCalendar: () => calendar,
      EventColor: { YELLOW: 'yellow', ORANGE: 'orange', BLUE: 'blue', CYAN: 'cyan', GREEN: 'green', GRAY: 'gray' },
      Color: { YELLOW: 'y' },
    },
    PropertiesService: { getDocumentProperties: () => ({ getProperty: (k) => props.get(k) || null, setProperty: (k, v) => props.set(k, v) }) },
    LockService: { getDocumentLock: () => ({ waitLock() {}, releaseLock() {} }) },
  };
  vm.createContext(context);
  vm.runInContext(CODE, context);
  return { context, ss, sheets, responses, events, mail };
}

function submit(world, answers) {
  const { responses } = world;
  const S = world.context.S;
  const headers = ['Timestamp', S.nama, S.tel, S.emel, S.syarikat, S.jenis, S.acara, S.tarikh, S.mula, S.tamat, S.tempat, S.alamat, S.pakej, S.khas, S.bayar];
  headers.forEach((h, i) => responses.set(1, i + 1, h));
  const row = responses.getLastRow() + 1;
  headers.forEach((h, i) => responses.set(row, i + 1, h === 'Timestamp' ? new Date() : answers[h] ?? ''));
  world.context.bilaBorangDihantar({ range: responses.getRange(row, 1, 1, headers.length) });
  return row;
}

test('pure helpers', () => {
  const { context: g } = makeWorld();
  assert.equal(g.masaTeks_('8:00 PM'), '20:00');
  assert.equal(g.masaTeks_('12:30 AM'), '00:30');
  assert.equal(g.masaTeks_('11:00:00'), '11:00');
  assert.equal(g.masaTeks_('8:15:00 PTG'), '20:15');
  assert.equal(g.masaTeks_(''), '');
  assert.equal(g.telefonAntarabangsa_('012-345 6789'), '60123456789');
  assert.equal(g.wang_(1800), '1,800.00');
  assert.equal(g.tarikhTeks_('16/8/2026'), '2026-08-16');
  assert.equal(g.tarikhPaparan_('2026-08-16'), '16/08/2026');
  assert.equal(g.labelServis_('Gamelan', 1800), 'Gamelan - RM 1,800.00');
  assert.deepEqual(
    [...g.pilihanPakej_('Perkhidmatan Gamelan (6 Pemain) - RM 1,800.00, Persembahan Tarian Tradisional - RM 800.00, Sistem bunyi sendiri')],
    ['Perkhidmatan Gamelan (6 Pemain)', 'Persembahan Tarian Tradisional', 'Sistem bunyi sendiri'],
  );
  assert.equal(g.idDrive_('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view?usp=sharing'), '1AbCdEfGhIjKlMnOpQrStUvWxYz012345');
  const ev = g.butiranAcara_({ no: 'BK-0001', status: 'Disahkan', acara: 'Majlis', pelanggan: 'Ali', tarikh: '2026-12-12', mula: '22:00', tamat: '', tempat: 'Dewan', baki: 900 });
  assert.equal(ev.tamat, '2026-12-12 23:00'); // default 3 h, capped at 23:00 the same day
  assert.equal(ev.warna, 'BLUE');
  assert.match(ev.keterangan, /Baki belum dibayar: RM 900\.00/);
  const txt = g.teksBayaran_({ bank: 'Maybank', akaun: '562021651487', pemegang: 'Gita Gangsa Enterprise', telefon: '019 364 7782', deposit: 0.5, pautan: '', qr: '' });
  assert.match(txt, /DEPOSIT \(50%\)/);
  assert.match(txt, /Maybank Gita Gangsa Enterprise \(562021651487\)/);
  assert.doesNotMatch(txt, /FPX/);
  assert.doesNotMatch(txt, /DuitNow/);
  const dn = g.teksBayaran_({ bank: 'Maybank', akaun: '562021651487', pemegang: 'Gita Gangsa Enterprise', telefon: '019 364 7782', duitnow: '019 364 7782', deposit: 0.5, pautan: '', qr: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view' }, 'emel');
  assert.match(dn, /• DuitNow: 019 364 7782 \(Gita Gangsa Enterprise\)/);
  assert.match(dn, /DuitNow QR: imbas kod QR dalam lampiran e-mel ini/);
  assert.ok(dn.indexOf('DuitNow:') < dn.indexOf('Pindahan bank'), 'DuitNow listed first');
});

test('form submission -> customer, booking, calendar event, emails', () => {
  const world = makeWorld();
  const S = world.context.S;
  const row = submit(world, {
    [S.nama]: 'Puan Aminah',
    [S.tel]: '012-345 6789',
    [S.emel]: 'aminah@example.com',
    [S.jenis]: 'Majlis Perkahwinan',
    [S.tarikh]: myDate('2027-03-20'),
    [S.mula]: '8:00:00 PM',
    [S.tamat]: '11:00:00 PM',
    [S.tempat]: 'Dewan Seri Kajang',
    [S.pakej]: 'Perkhidmatan Gamelan (6 Pemain) - RM 1,800.00',
    [S.bayar]: 'DuitNow QR',
  });
  const { Pelanggan: P, Tempahan: T } = world.sheets;
  assert.equal(P.get(5, 2), 'Puan Aminah');
  assert.equal(P.get(5, 5), '012-345 6789');
  assert.equal(P.get(5, 9), 'Individu');
  assert.equal(T.get(5, 3), 'Puan Aminah');
  assert.equal(T.get(5, 4), 'Majlis Perkahwinan');
  assert.ok(T.get(5, 6) instanceof Date);
  assert.equal(T.get(5, 7), '20:00');
  assert.equal(T.get(5, 11), 'Perkhidmatan Gamelan (6 Pemain)');
  assert.match(T.get(5, 13), /Cara bayaran pilihan: DuitNow QR/);
  // response row is marked
  const hdr = world.responses.getRange(1, 1, 1, world.responses.getLastColumn()).getValues()[0];
  assert.equal(world.responses.get(row, hdr.indexOf('No. Tempahan') + 1), 'BK-0001');
  assert.equal(world.responses.get(row, hdr.indexOf('Status proses') + 1), '✓ Diproses');
  // calendar event
  assert.equal(world.events.size, 1);
  const ev = [...world.events.values()][0];
  assert.equal(ev.title, '[Pertanyaan Baharu] Majlis Perkahwinan - Puan Aminah');
  assert.equal(ev.start.toISOString(), '2027-03-20T12:00:00.000Z'); // 8:00 PM in Malaysia
  assert.equal(ev.end.toISOString(), '2027-03-20T15:00:00.000Z');
  assert.equal(ev.location, 'Dewan Seri Kajang');
  assert.deepEqual(ev.reminders, [1440, 180]);
  assert.equal(ev.color, 'yellow');
  assert.match(ev.description, /wa\.me\/60123456789/);
  // emails
  assert.equal(world.mail.length, 2);
  assert.equal(world.mail[0].to, 'owner@example.com');
  assert.match(world.mail[0].subject, /^Tempahan baharu BK-0001/);
  assert.match(world.mail[0].body, /Anggaran     : RM 1,800\.00/);
  assert.equal(world.mail[1].to, 'aminah@example.com');
  assert.match(world.mail[1].body, /Anggaran harga: RM 1,800\.00 \(deposit 50%: RM 900\.00\)/);
  assert.match(world.mail[1].body, /Maybank Gita Gangsa Enterprise \(562021651487\)/);
});

test('second booking: existing customer reused, overlap flagged; sync is idempotent; cancellation removes event', () => {
  const world = makeWorld();
  const S = world.context.S;
  const base = { [S.tel]: '012-345 6789', [S.jenis]: 'Majlis Korporat', [S.tarikh]: myDate('2027-03-20'), [S.tempat]: 'Hotel', [S.pakej]: 'Persembahan Tarian Tradisional - RM 800.00', [S.bayar]: 'Pindahan bank' };
  submit(world, { ...base, [S.nama]: 'Syarikat ABC', [S.mula]: '7:00:00 PM', [S.tamat]: '10:00:00 PM' });
  const row2 = submit(world, { ...base, [S.nama]: 'syarikat abc ', [S.mula]: '9:00:00 PM', [S.acara]: 'Makan Malam' });
  const { Pelanggan: P, Tempahan: T } = world.sheets;
  assert.equal(P.get(6, 2), '', 'customer matched case-insensitively, not duplicated');
  assert.equal(T.get(6, 4), 'Makan Malam');
  const hdr = world.responses.getRange(1, 1, 1, world.responses.getLastColumn()).getValues()[0];
  assert.match(world.responses.get(row2, hdr.indexOf('Status proses') + 1), /Bertindih/);
  assert.match(world.mail.find((m) => m.subject.includes('BK-0002')).subject, /^⚠/);
  assert.equal(world.events.size, 2);
  // no email to customer without an email address
  assert.equal(world.mail.filter((m) => m.to !== 'owner@example.com').length, 0);

  // Sync again with nothing changed: same events, nothing recreated
  const ids = [...world.events.keys()].join();
  world.context.kemaskiniKalendar();
  assert.equal([...world.events.keys()].join(), ids);

  // Cancel booking 1 in the sheet -> its event is removed on the next sync
  T.set(5, 15, 'Dibatalkan');
  world.context.SpreadsheetApp.flush();
  world.context.kemaskiniKalendar();
  assert.equal(world.events.size, 1);
  assert.match([...world.events.values()][0].title, /Makan Malam/);
});

test('bad submission is reported, not lost', () => {
  const world = makeWorld();
  const S = world.context.S;
  const row = submit(world, { [S.nama]: '', [S.tarikh]: '' });
  const hdr = world.responses.getRange(1, 1, 1, world.responses.getLastColumn()).getValues()[0];
  assert.match(world.responses.get(row, hdr.indexOf('Status proses') + 1), /^⚠ Ralat/);
  assert.equal(world.sheets.Tempahan.get(5, 3), '');
  assert.match(world.mail[0].subject, /Ralat borang tempahan/);
});
