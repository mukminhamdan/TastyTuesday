/**
 * Borang Tempahan (Google Form) + Google Calendar untuk Sistem Gita Gangsa (edisi Google Sheets).
 *
 * Cara pasang (sekali sahaja):
 *   1. Buka fail SistemGitaGangsa di Google Sheets (Fail → Simpan sebagai Helaian Google).
 *   2. Sambungan → Apps Script. Padam kod sedia ada, tampal SEMUA kod ini, tekan Simpan.
 *   3. Pilih fungsi "sediakanBorang" → Jalankan → benarkan akses.
 * Selepas itu menu "Gita Gangsa" muncul dalam Google Sheets.
 *
 * Apa yang berlaku setiap kali pelanggan menghantar borang:
 *   - pelanggan ditambah ke helaian Pelanggan (jika belum ada)
 *   - tempahan baharu ditambah ke helaian Tempahan (status "Pertanyaan Baharu")
 *   - acara dicipta dalam Google Calendar "Tempahan Gita Gangsa"
 *   - e-mel makluman dihantar kepada pemilik, dan e-mel pengesahan kepada pelanggan
 * Kalendar juga dikemas kini setiap jam mengikut helaian Tempahan (status, tarikh, pembatalan).
 */

// ------------------------------------------------------------------ tetapan
var NAMA_KALENDAR = 'Tempahan Gita Gangsa';
var NAMA_HELAIAN_JAWAPAN = 'Jawapan Borang';
var NAMA_HELAIAN_PETA = '_Kalendar';
var TEMPOH_LALAI_JAM = 3; // jika pelanggan tidak isi masa tamat

// Tajuk soalan borang (digunakan juga untuk membaca jawapan; jangan ubah selepas borang dicipta)
var S = {
  nama: 'Nama penuh',
  tel: 'No. telefon (WhatsApp)',
  emel: 'E-mel',
  syarikat: 'Syarikat / organisasi (jika ada)',
  jenis: 'Jenis majlis',
  acara: 'Nama majlis',
  tarikh: 'Tarikh majlis',
  mula: 'Masa mula',
  tamat: 'Masa tamat',
  tempat: 'Tempat / dewan',
  alamat: 'Alamat penuh lokasi',
  pakej: 'Pakej / servis yang diminati',
  khas: 'Catatan / permintaan khas',
  bayar: 'Cara bayaran deposit pilihan',
};
var LAJUR_NO = 'No. Tempahan';
var LAJUR_STATUS = 'Status proses';

var WARNA_STATUS = {
  'Pertanyaan Baharu': 'YELLOW',
  'Menunggu Sebut Harga': 'ORANGE',
  'Sebut Harga Dihantar': 'ORANGE',
  'Menunggu Pengesahan': 'ORANGE',
  'Disahkan': 'BLUE',
  'Deposit Dibayar': 'CYAN',
  'Dibayar Penuh': 'GREEN',
  'Selesai': 'GRAY',
};

// ------------------------------------------------------------------ menu
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Gita Gangsa')
    .addItem('1. Sediakan borang tempahan & kalendar', 'sediakanBorang')
    .addItem('Tunjuk pautan borang (untuk WhatsApp)', 'tunjukPautan')
    .addSeparator()
    .addItem('Kemas kini Google Calendar sekarang', 'kemaskiniKalendar')
    .addItem('Proses jawapan borang yang tertinggal', 'prosesTertinggal')
    .addItem('Kemas kini pilihan borang (servis & jenis majlis)', 'kemaskiniPilihanBorang')
    .addToUi();
}

// ------------------------------------------------------------------ persediaan
function sediakanBorang() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var props = PropertiesService.getDocumentProperties();
  julat_(ss, 'T_No'); // pastikan ini fail sistem yang betul

  var form = null;
  if (props.getProperty('FORM_ID')) {
    try {
      form = FormApp.openById(props.getProperty('FORM_ID'));
    } catch (e) {
      form = null;
    }
  }
  var baharu = !form;
  if (baharu) {
    form = FormApp.create('Borang Tempahan - ' + tetapan_(ss, 'NamaPerniagaan', 'Gita Gangsa Enterprise'));
    binaSoalan_(ss, form);
    form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    props.setProperty('FORM_ID', form.getId());
    SpreadsheetApp.flush();
    Utilities.sleep(2000);
    namakanHelaianJawapan_(ss, form);
  }
  aturBorang_(ss, form);

  // Kalendar khas untuk tempahan
  kalendar_();

  // Pencetus (trigger): jawapan borang + kemas kini kalendar setiap jam
  ScriptApp.getProjectTriggers().forEach(function (t) {
    ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('bilaBorangDihantar').forSpreadsheet(ss).onFormSubmit().create();
  ScriptApp.newTrigger('kemaskiniKalendar').timeBased().everyHours(1).create();

  kemaskiniKalendar();
  tunjukPautan();
  if (baharu) {
    SpreadsheetApp.getActiveSpreadsheet().toast('Borang tempahan dan kalendar telah disediakan.', 'Gita Gangsa', 8);
  }
}

function binaSoalan_(ss, form) {
  var telefon = new RegExp('^[0-9+\\-\\s()]{9,16}$');
  form.addTextItem().setTitle(S.nama).setRequired(true);
  form
    .addTextItem()
    .setTitle(S.tel)
    .setHelpText('Contoh: 012-345 6789')
    .setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextMatchesPattern(telefon.source).setHelpText('Sila masukkan nombor telefon yang sah').build());
  form
    .addTextItem()
    .setTitle(S.emel)
    .setHelpText('Untuk menerima pengesahan tempahan (pilihan)')
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build());
  form.addTextItem().setTitle(S.syarikat);

  form.addPageBreakItem().setTitle('Butiran majlis');
  form.addListItem().setTitle(S.jenis).setRequired(true);
  form.addTextItem().setTitle(S.acara).setHelpText('Contoh: Majlis Perkahwinan Ali & Siti');
  form.addDateItem().setTitle(S.tarikh).setRequired(true);
  form.addTimeItem().setTitle(S.mula).setRequired(true);
  form.addTimeItem().setTitle(S.tamat);
  form.addTextItem().setTitle(S.tempat).setRequired(true);
  form.addParagraphTextItem().setTitle(S.alamat);
  form.addCheckboxItem().setTitle(S.pakej).setRequired(true);
  form.addParagraphTextItem().setTitle(S.khas);

  form.addPageBreakItem().setTitle('Bayaran deposit');
  form.addMultipleChoiceItem().setTitle(S.bayar).setRequired(true);
  kemaskiniPilihan_(ss, form);
}

/** Tetapan borang + teks bayaran (dijalankan semula setiap kali persediaan dibuat). */
function aturBorang_(ss, form) {
  var nama = tetapan_(ss, 'NamaPerniagaan', 'Gita Gangsa Enterprise');
  form.setDescription(
    nama +
      '\nTerima kasih kerana memilih kami. Sila isi butiran majlis anda. Kami akan menghubungi anda melalui WhatsApp ' +
      'dengan sebut harga dan pengesahan tarikh.\n\nTelefon / WhatsApp: ' +
      tetapan_(ss, 'Telefon', '')
  );
  form.setConfirmationMessage('Terima kasih! Tempahan anda telah diterima.\n\n' + teksBayaran_(bacaTetapanBayaran_(ss), 'borang'));
  form.setCollectEmail(false);
  form.setAllowResponseEdits(false);
  form.setLimitOneResponsePerUser(false);
  try {
    form.setRequireLogin(false);
  } catch (e) {
    /* hanya untuk akaun Google Workspace */
  }
  // Maklumat bayaran + gambar QR DuitNow pada halaman terakhir borang
  var item = cariItem_(form, S.bayar);
  if (item) item.setHelpText(teksBayaran_(bacaTetapanBayaran_(ss), 'borang'));
  var qr = tetapan_(ss, 'PautanQR', '');
  // Replace any previous QR picture so a changed link in Tetapan takes effect
  form.getItems(FormApp.ItemType.IMAGE).forEach(function (it) {
    form.deleteItem(it);
  });
  if (qr) {
    try {
      var blob = DriveApp.getFileById(idDrive_(qr)).getBlob();
      form.addImageItem().setTitle('Imbas QR DuitNow untuk bayaran deposit').setImage(blob);
    } catch (e) {
      SpreadsheetApp.getActiveSpreadsheet().toast('Gambar QR DuitNow tidak dapat dibaca: ' + e.message, 'Gita Gangsa', 10);
    }
  }
}

function kemaskiniPilihanBorang() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var form = borang_();
  kemaskiniPilihan_(ss, form);
  aturBorang_(ss, form);
  ss.toast('Pilihan borang telah dikemas kini.', 'Gita Gangsa', 5);
}

function kemaskiniPilihan_(ss, form) {
  var jenis = nilaiBukanKosong_(julat_(ss, 'L_JenisAcara'));
  if (!jenis.length) jenis = ['Majlis Perkahwinan', 'Majlis Korporat', 'Lain-lain'];
  cariItem_(form, S.jenis).asListItem().setChoiceValues(jenis);

  var nama = julat_(ss, 'SV_Nama').getValues();
  var harga = julat_(ss, 'SV_Harga').getValues();
  var pilihan = [];
  for (var i = 0; i < nama.length; i++) {
    var n = String(nama[i][0]).trim();
    if (n) pilihan.push(labelServis_(n, harga[i][0]));
  }
  if (!pilihan.length) pilihan = ['Perkhidmatan Gamelan'];
  cariItem_(form, S.pakej).asCheckboxItem().setChoiceValues(pilihan).showOtherOption(true);

  var bayar = ['DuitNow', 'Pindahan bank'];
  if (tetapan_(ss, 'PautanBayaran', '')) bayar.push('FPX / kad (pautan bayaran)');
  cariItem_(form, S.bayar).asMultipleChoiceItem().setChoiceValues(bayar);
}

function tunjukPautan() {
  var form = borang_();
  var url = form.getPublishedUrl();
  var pendek = url;
  try {
    pendek = form.shortenFormUrl(url);
  } catch (e) {
    /* guna pautan penuh */
  }
  var html =
    '<div style="font-family:Arial;font-size:14px">' +
    '<p><b>Pautan borang tempahan</b> (salin ke mesej salam WhatsApp Business):</p>' +
    '<p><input style="width:100%;font-size:14px" value="' + pendek + '" onclick="this.select()" readonly></p>' +
    '<p><b>Contoh mesej salam WhatsApp:</b><br>Terima kasih kerana menghubungi kami! Untuk tempahan, sila isi borang ini: ' + pendek + '</p>' +
    '<p><a href="' + url + '" target="_blank">Buka borang</a> · <a href="' + form.getEditUrl() + '" target="_blank">Sunting borang</a></p></div>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(520).setHeight(260), 'Borang Tempahan');
}

// ------------------------------------------------------------------ jawapan borang
function bilaBorangDihantar(e) {
  var lock = LockService.getDocumentLock();
  lock.waitLock(30000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = e && e.range ? e.range.getSheet() : helaianJawapan_(ss);
    var row = e && e.range ? e.range.getRow() : sheet.getLastRow();
    prosesBaris_(ss, sheet, row);
  } finally {
    lock.releaseLock();
  }
}

function prosesTertinggal() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = helaianJawapan_(ss);
  var lajur = pastikanLajurStatus_(sheet);
  var n = 0;
  for (var r = 2; r <= sheet.getLastRow(); r++) {
    if (!String(sheet.getRange(r, lajur.no).getValue()).trim()) {
      prosesBaris_(ss, sheet, r);
      n++;
    }
  }
  ss.toast(n + ' jawapan diproses.', 'Gita Gangsa', 5);
}

function prosesBaris_(ss, sheet, row) {
  var lajur = pastikanLajurStatus_(sheet);
  if (String(sheet.getRange(row, lajur.no).getValue()).trim()) return; // sudah diproses
  try {
    var tz = ss.getSpreadsheetTimeZone();
    var j = bacaJawapan_(sheet, row, tz);
    if (!j.nama || !j.tarikh) throw new Error('Nama atau tarikh majlis tiada');

    // 1. Pelanggan
    var p = barisPelanggan_(ss, j.nama);
    if (p.baharu) {
      sel_(ss, 'P_Nama', p.i).setValue(j.nama);
      sel_(ss, 'P_Tel', p.i).setNumberFormat('@').setValue(j.tel);
      if (j.emel) sel_(ss, 'P_Emel', p.i).setValue(j.emel);
      if (j.syarikat) sel_(ss, 'P_Syarikat', p.i).setValue(j.syarikat);
      sel_(ss, 'P_Lokasi', p.i).setValue(j.tempat);
      sel_(ss, 'P_Kategori', p.i).setValue(j.syarikat ? 'Korporat' : 'Individu');
      sel_(ss, 'P_Catatan', p.i).setValue('Didaftarkan melalui borang tempahan');
    } else {
      if (!String(sel_(ss, 'P_Tel', p.i).getValue()).trim()) sel_(ss, 'P_Tel', p.i).setNumberFormat('@').setValue(j.tel);
      if (j.emel && !String(sel_(ss, 'P_Emel', p.i).getValue()).trim()) sel_(ss, 'P_Emel', p.i).setValue(j.emel);
    }

    // 2. Tempahan
    var t = indeksKosong_(julat_(ss, 'T_Pelanggan'));
    if (t < 0) throw new Error('Helaian Tempahan sudah penuh');
    sel_(ss, 'T_Rekod', t).setValue(Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'));
    sel_(ss, 'T_Pelanggan', t).setValue(j.nama);
    sel_(ss, 'T_Acara', t).setValue(j.acara || j.jenis || 'Majlis');
    if (j.jenis) sel_(ss, 'T_Jenis', t).setValue(j.jenis);
    sel_(ss, 'T_Tarikh', t).setValue(j.tarikh);
    if (j.mula) sel_(ss, 'T_Mula', t).setValue(j.mula);
    if (j.tamat) sel_(ss, 'T_Tamat', t).setValue(j.tamat);
    sel_(ss, 'T_Tempat', t).setValue(j.tempat);
    if (j.alamat) sel_(ss, 'T_Alamat', t).setValue(j.alamat);
    sel_(ss, 'T_Pakej', t).setValue(j.pakej.join(', '));
    var khas = [j.khas, j.bayar ? 'Cara bayaran pilihan: ' + j.bayar : ''].filter(String).join('\n');
    if (khas) sel_(ss, 'T_Khas', t).setValue(khas);
    sel_(ss, 'T_Dalaman', t).setValue('Dari borang tempahan ' + Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm'));
    SpreadsheetApp.flush();

    var no = String(sel_(ss, 'T_No', t).getValue());
    var amaran = String(sel_(ss, 'T_Amaran', t).getValue());
    if (j.tarikh < Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd')) amaran = (amaran ? amaran + '; ' : '') + '⚠ Tarikh majlis telah lepas';

    // 3. Google Calendar
    try {
      kemaskiniKalendar();
    } catch (calErr) {
      amaran = (amaran ? amaran + '; ' : '') + 'Kalendar gagal: ' + calErr.message;
    }

    // 4. Tanda jawapan
    sheet.getRange(row, lajur.no).setValue(no);
    sheet.getRange(row, lajur.status).setValue(amaran ? amaran : '✓ Diproses');

    // 5. E-mel
    var bayaran = bacaTetapanBayaran_(ss);
    var anggaran = anggaranHarga_(j.pakej, julat_(ss, 'SV_Nama').getValues(), julat_(ss, 'SV_Harga').getValues());
    emelPemilik_(ss, j, no, amaran, anggaran);
    if (j.emel) emelPelanggan_(ss, j, no, bayaran, anggaran);
  } catch (err) {
    sheet.getRange(row, lajur.status).setValue('⚠ Ralat: ' + err.message);
    try {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Ralat borang tempahan', 'Baris ' + row + ' dalam helaian "' + sheet.getName() + '": ' + err.message);
    } catch (e2) {
      /* abaikan */
    }
  }
}

function bacaJawapan_(sheet, row, tz) {
  var tajuk = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var rng = sheet.getRange(row, 1, 1, sheet.getLastColumn());
  var nilai = rng.getValues()[0];
  var papar = rng.getDisplayValues()[0];
  var j = {};
  var t = {};
  tajuk.forEach(function (h, i) {
    j[String(h).trim()] = nilai[i];
    t[String(h).trim()] = papar[i];
  });
  // Times are read from the displayed text: time-only values are 1899 dates in Sheets and
  // converting those through a time zone can drift by minutes.
  var masa = function (k) {
    return masaTeks_(t[k]);
  };
  var tarikh = isDate_(j[S.tarikh]) ? Utilities.formatDate(j[S.tarikh], tz, 'yyyy-MM-dd') : tarikhTeks_(j[S.tarikh]);
  return {
    nama: String(j[S.nama] || '').trim(),
    tel: String(j[S.tel] || '').trim(),
    emel: String(j[S.emel] || '').trim(),
    syarikat: String(j[S.syarikat] || '').trim(),
    jenis: String(j[S.jenis] || '').trim(),
    acara: String(j[S.acara] || '').trim(),
    tarikh: tarikh,
    mula: masa(S.mula),
    tamat: masa(S.tamat),
    tempat: String(j[S.tempat] || '').trim(),
    alamat: String(j[S.alamat] || '').trim(),
    pakej: pilihanPakej_(j[S.pakej]),
    khas: String(j[S.khas] || '').trim(),
    bayar: String(j[S.bayar] || '').trim(),
  };
}

// ------------------------------------------------------------------ Google Calendar
/** Selaraskan semua tempahan dalam helaian Tempahan dengan Google Calendar. */
function kemaskiniKalendar() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = ss.getSpreadsheetTimeZone();
  var cal = kalendar_();
  var peta = helaianPeta_(ss);
  var data = peta.getLastRow() > 1 ? peta.getRange(2, 1, peta.getLastRow() - 1, 3).getValues() : [];
  var lama = {};
  data.forEach(function (r) {
    if (r[0]) lama[r[0]] = { id: r[1], kunci: r[2] };
  });

  var kol = {};
  ['T_No', 'T_Pelanggan', 'T_Acara', 'T_Tarikh', 'T_Mula', 'T_Tamat', 'T_Tempat', 'T_Alamat', 'T_Pakej', 'T_Khas', 'T_Status', 'T_Baki', 'T_Pax'].forEach(function (n) {
    kol[n] = julat_(ss, n).getValues();
  });
  var paparMula = julat_(ss, 'T_Mula').getDisplayValues();
  var paparTamat = julat_(ss, 'T_Tamat').getDisplayValues();
  var telefon = telefonPelanggan_(ss);
  var baharu = [];
  var dilihat = {};

  for (var i = 0; i < kol.T_No.length; i++) {
    var no = String(kol.T_No[i][0]).trim();
    var tarikhV = kol.T_Tarikh[i][0];
    if (!no || !isDate_(tarikhV)) continue;
    var status = String(kol.T_Status[i][0]);
    if (status === 'Dibatalkan') continue; // acara tempahan yang dibatalkan dipadam dari kalendar
    dilihat[no] = true;
    var tempahan = {
      no: no,
      pelanggan: String(kol.T_Pelanggan[i][0]),
      acara: String(kol.T_Acara[i][0]),
      tarikh: Utilities.formatDate(tarikhV, tz, 'yyyy-MM-dd'),
      mula: masaTeks_(paparMula[i][0]),
      tamat: masaTeks_(paparTamat[i][0]),
      tempat: [kol.T_Tempat[i][0], kol.T_Alamat[i][0]].filter(String).join(', '),
      pakej: String(kol.T_Pakej[i][0]),
      khas: String(kol.T_Khas[i][0]),
      status: status,
      baki: Number(kol.T_Baki[i][0]) || 0,
      pax: kol.T_Pax[i][0],
      telefon: telefon[String(kol.T_Pelanggan[i][0]).trim().toLowerCase()] || '',
    };
    var acara = butiranAcara_(tempahan);
    var kunci = JSON.stringify(acara);
    var sedia = lama[no];
    if (sedia && sedia.kunci === kunci && eventWujud_(cal, sedia.id)) {
      baharu.push([no, sedia.id, kunci]);
      continue;
    }
    if (sedia) padamEvent_(cal, sedia.id);
    var ev;
    if (acara.sepanjangHari) {
      ev = cal.createAllDayEvent(acara.tajuk, Utilities.parseDate(acara.tarikh, tz, 'yyyy-MM-dd'), { location: acara.lokasi, description: acara.keterangan });
    } else {
      ev = cal.createEvent(acara.tajuk, Utilities.parseDate(acara.mula, tz, 'yyyy-MM-dd HH:mm'), Utilities.parseDate(acara.tamat, tz, 'yyyy-MM-dd HH:mm'), {
        location: acara.lokasi,
        description: acara.keterangan,
      });
    }
    if (acara.warna) ev.setColor(CalendarApp.EventColor[acara.warna]);
    ev.removeAllReminders();
    ev.addPopupReminder(24 * 60);
    ev.addPopupReminder(3 * 60);
    baharu.push([no, ev.getId(), kunci]);
  }
  // tempahan yang dibatalkan / dipadam
  Object.keys(lama).forEach(function (no) {
    if (!dilihat[no]) padamEvent_(cal, lama[no].id);
  });
  peta.getRange(2, 1, Math.max(peta.getLastRow() - 1, 1), 3).clearContent();
  if (baharu.length) peta.getRange(2, 1, baharu.length, 3).setValues(baharu);
}

function kalendar_() {
  var props = PropertiesService.getDocumentProperties();
  var id = props.getProperty('CAL_ID');
  var cal = id ? CalendarApp.getCalendarById(id) : null;
  if (!cal) {
    var sedia = CalendarApp.getCalendarsByName(NAMA_KALENDAR);
    cal = sedia.length ? sedia[0] : CalendarApp.createCalendar(NAMA_KALENDAR, { color: CalendarApp.Color.YELLOW, timeZone: SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() });
    props.setProperty('CAL_ID', cal.getId());
  }
  return cal;
}

function eventWujud_(cal, id) {
  try {
    return !!(id && cal.getEventById(id));
  } catch (e) {
    return false;
  }
}

function padamEvent_(cal, id) {
  try {
    var ev = id ? cal.getEventById(id) : null;
    if (ev) ev.deleteEvent();
  } catch (e) {
    /* sudah tiada */
  }
}

// ------------------------------------------------------------------ e-mel
function emelPemilik_(ss, j, no, amaran, anggaran) {
  var kepada = Session.getEffectiveUser().getEmail();
  var badan = [
    'Tempahan baharu diterima melalui borang:',
    '',
    'No. Tempahan : ' + no,
    'Pelanggan    : ' + j.nama + (j.syarikat ? ' (' + j.syarikat + ')' : ''),
    'Telefon      : ' + j.tel,
    'E-mel        : ' + (j.emel || '-'),
    'Majlis       : ' + (j.acara || j.jenis),
    'Tarikh       : ' + tarikhPaparan_(j.tarikh) + (j.mula ? ', ' + j.mula + (j.tamat ? ' - ' + j.tamat : '') : ''),
    'Tempat       : ' + j.tempat + (j.alamat ? ', ' + j.alamat : ''),
    'Pakej        : ' + (j.pakej.join(', ') || '-'),
    'Anggaran     : ' + (anggaran > 0 ? 'RM ' + wang_(anggaran) : '-'),
    'Bayaran      : ' + (j.bayar || '-'),
    'Catatan      : ' + (j.khas || '-'),
    '',
    amaran ? 'AMARAN: ' + amaran : 'Tiada pertindihan tarikh.',
    '',
    'Balas pelanggan melalui WhatsApp: https://wa.me/' + telefonAntarabangsa_(j.tel),
    'Buka sistem: ' + ss.getUrl(),
  ].join('\n');
  MailApp.sendEmail(kepada, (amaran ? '⚠ ' : '') + 'Tempahan baharu ' + no + ': ' + (j.acara || j.jenis) + ' (' + tarikhPaparan_(j.tarikh) + ')', badan);
}

function emelPelanggan_(ss, j, no, bayaran, anggaran) {
  var nama = tetapan_(ss, 'NamaPerniagaan', 'Gita Gangsa Enterprise');
  var badan = [
    'Salam sejahtera ' + j.nama + ',',
    '',
    'Terima kasih kerana membuat tempahan dengan ' + nama + '. Butiran tempahan anda:',
    '',
    'No. rujukan : ' + no,
    'Majlis      : ' + (j.acara || j.jenis),
    'Tarikh      : ' + tarikhPaparan_(j.tarikh) + (j.mula ? ', ' + j.mula : ''),
    'Tempat      : ' + j.tempat,
    'Pakej       : ' + (j.pakej.join(', ') || '-'),
    anggaran > 0 ? 'Anggaran harga: RM ' + wang_(anggaran) + ' (deposit ' + Math.round(bayaran.deposit * 100) + '%: RM ' + wang_(anggaran * bayaran.deposit) + ')' : '',
    '',
    'Kami akan menghubungi anda melalui WhatsApp untuk mengesahkan tarikh dan menghantar sebut harga rasmi.',
    '',
    teksBayaran_(bayaran, bayaran.qr ? 'emel' : 'borang'),
    '',
    'Yang benar,',
    nama,
  ]
    .filter(function (x) {
      return x !== null;
    })
    .join('\n');
  var pilihan = { name: nama };
  if (bayaran.qr) {
    try {
      pilihan.attachments = [DriveApp.getFileById(idDrive_(bayaran.qr)).getBlob().setName('QR-DuitNow-' + nama.replace(/\s+/g, '-') + '.png')];
    } catch (e) {
      /* hantar tanpa lampiran */
    }
  }
  MailApp.sendEmail(j.emel, 'Tempahan diterima: ' + no + ' - ' + nama, badan, pilihan);
}

// ------------------------------------------------------------------ fungsi tulen (diuji dalam tests/google-script.test.js)
function bacaTetapanBayaran_(ss) {
  return {
    bank: tetapan_(ss, 'NamaBank', ''),
    akaun: String(tetapan_(ss, 'NoAkaun', '')),
    pemegang: tetapan_(ss, 'NamaAkaun', ''),
    telefon: String(tetapan_(ss, 'Telefon', '')),
    duitnow: String(tetapan_(ss, 'IDDuitNow', '')),
    deposit: Number(tetapan_(ss, 'DepositPeratus', 0.5)) || 0.5,
    pautan: tetapan_(ss, 'PautanBayaran', ''),
    qr: tetapan_(ss, 'PautanQR', ''),
  };
}

/** konteks: 'borang' (QR shown on the form) or 'emel' (QR attached to the email). */
function teksBayaran_(b, konteks) {
  var baris = ['MAKLUMAT BAYARAN DEPOSIT (' + Math.round(b.deposit * 100) + '%)'];
  baris.push('Deposit dibayar selepas anda menerima sebut harga daripada kami.');
  if (b.duitnow) baris.push('• DuitNow: ' + b.duitnow + (b.pemegang ? ' (' + b.pemegang + ')' : ''));
  if (b.qr) baris.push('• DuitNow QR: ' + (konteks === 'emel' ? 'imbas kod QR dalam lampiran e-mel ini' : 'imbas kod QR pada borang ini'));
  if (b.bank || b.akaun) baris.push('• Pindahan bank: ' + [b.bank, b.pemegang].filter(String).join(' ') + (b.akaun ? ' (' + b.akaun + ')' : ''));
  if (b.pautan) baris.push('• FPX / kad: ' + b.pautan);
  baris.push('Sila nyatakan nama anda atau no. tempahan sebagai rujukan bayaran.');
  if (b.telefon) baris.push('Sila hantar bukti bayaran melalui WhatsApp ke ' + b.telefon + '.');
  baris.push('Tempahan hanya disahkan selepas deposit diterima.');
  return baris.join('\n');
}

function labelServis_(nama, harga) {
  var h = Number(harga);
  return h > 0 ? nama + ' - RM ' + wang_(h) : nama;
}

/** Jawapan kotak semak ("A - RM 1,800.00, B") → senarai nama servis tanpa harga. */
function pilihanPakej_(v) {
  if (!v) return [];
  var teks = Array.isArray(v) ? v.join(', ') : String(v);
  return teks
    .split(/,\s(?=[^\d])/)
    .map(function (x) {
      return x.replace(/\s-\sRM\s[\d,]+(\.\d{2})?\s*$/, '').trim();
    })
    .filter(String);
}

function anggaranHarga_(pakej, nama, harga) {
  var jumlah = 0;
  pakej.forEach(function (p) {
    for (var i = 0; i < nama.length; i++) {
      if (String(nama[i][0]).trim().toLowerCase() === p.toLowerCase()) {
        jumlah += Number(harga[i][0]) || 0;
        break;
      }
    }
  });
  return jumlah;
}

function butiranAcara_(t) {
  var sepanjangHari = !t.mula;
  var mula = t.tarikh + ' ' + (t.mula || '00:00');
  var tamat;
  if (!sepanjangHari) {
    var hm = t.mula.split(':').map(Number);
    var akhir = t.tamat && t.tamat > t.mula ? t.tamat : ('0' + Math.min(hm[0] + TEMPOH_LALAI_JAM, 23)).slice(-2) + ':' + ('0' + hm[1]).slice(-2);
    tamat = t.tarikh + ' ' + akhir;
  }
  var ket = [
    'No. Tempahan: ' + t.no,
    'Status: ' + t.status,
    'Pelanggan: ' + t.pelanggan + (t.telefon ? ' (' + t.telefon + ')' : ''),
    t.telefon ? 'WhatsApp: https://wa.me/' + telefonAntarabangsa_(t.telefon) : '',
    t.pakej ? 'Pakej: ' + t.pakej : '',
    t.pax ? 'Bil. pemain / peserta: ' + t.pax : '',
    t.baki > 0 ? 'Baki belum dibayar: RM ' + wang_(t.baki) : '',
    t.khas ? 'Catatan: ' + t.khas : '',
  ].filter(String);
  return {
    tajuk: '[' + t.status + '] ' + t.acara + ' - ' + t.pelanggan,
    tarikh: t.tarikh,
    sepanjangHari: sepanjangHari,
    mula: mula,
    tamat: tamat || null,
    lokasi: t.tempat,
    keterangan: ket.join('\n'),
    warna: WARNA_STATUS[t.status] || null,
  };
}

/** "8:00 PM", "20:00", "8:00:00 PTG" → "20:00"; anything else → "". */
function masaTeks_(v) {
  var m = String(v || '').match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM|PG|PTG|A\.M\.|P\.M\.)?/i);
  if (!m) return '';
  var h = Number(m[1]);
  if (h > 23) return '';
  var ap = (m[3] || '').toUpperCase().replace(/\./g, '');
  if ((ap === 'PM' || ap === 'PTG') && h < 12) h += 12;
  if ((ap === 'AM' || ap === 'PG') && h === 12) h = 0;
  return ('0' + h).slice(-2) + ':' + m[2];
}

function isDate_(v) {
  return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime());
}

function telefonAntarabangsa_(tel) {
  var n = String(tel || '').replace(/[^0-9]/g, '');
  if (n.indexOf('0') === 0) n = '6' + n;
  return n;
}

function wang_(n) {
  var v = Math.round(Number(n) * 100) / 100;
  var bah = v.toFixed(2).split('.');
  return bah[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + bah[1];
}

function tarikhPaparan_(iso) {
  var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? m[3] + '/' + m[2] + '/' + m[1] : String(iso || '');
}

/** "16/08/2026" atau "2026-08-16" → "2026-08-16". */
function tarikhTeks_(v) {
  var s = String(v || '').trim();
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}

function idDrive_(pautan) {
  var m = String(pautan).match(/[-\w]{25,}/);
  if (!m) throw new Error('Pautan Google Drive tidak sah');
  return m[0];
}

// ------------------------------------------------------------------ pembantu helaian
function julat_(ss, nama) {
  var r = ss.getRangeByName(nama);
  if (!r) throw new Error('Julat bernama "' + nama + '" tiada. Pastikan ini fail SistemGitaGangsa (versi terkini) yang telah disimpan sebagai Helaian Google.');
  return r;
}

function sel_(ss, nama, i) {
  var r = julat_(ss, nama);
  return r.getSheet().getRange(r.getRow() + i, r.getColumn());
}

function tetapan_(ss, nama, lalai) {
  var r = ss.getRangeByName(nama);
  if (!r) return lalai;
  var v = r.getValue();
  return v === '' || v === null ? lalai : v;
}

function nilaiBukanKosong_(range) {
  return range
    .getValues()
    .map(function (r) {
      return String(r[0]).trim();
    })
    .filter(String);
}

function indeksKosong_(range) {
  var v = range.getValues();
  for (var i = 0; i < v.length; i++) if (!String(v[i][0]).trim()) return i;
  return -1;
}

function barisPelanggan_(ss, nama) {
  var v = julat_(ss, 'P_Nama').getValues();
  var cari = nama.trim().toLowerCase();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).trim().toLowerCase() === cari) return { i: i, baharu: false };
  var k = indeksKosong_(julat_(ss, 'P_Nama'));
  if (k < 0) throw new Error('Helaian Pelanggan sudah penuh');
  return { i: k, baharu: true };
}

function telefonPelanggan_(ss) {
  var nama = julat_(ss, 'P_Nama').getValues();
  var tel = julat_(ss, 'P_Tel').getValues();
  var peta = {};
  for (var i = 0; i < nama.length; i++) {
    var n = String(nama[i][0]).trim().toLowerCase();
    if (n) peta[n] = String(tel[i][0]).trim();
  }
  return peta;
}

function borang_() {
  var id = PropertiesService.getDocumentProperties().getProperty('FORM_ID');
  if (!id) throw new Error('Borang belum disediakan. Pilih menu Gita Gangsa → 1. Sediakan borang tempahan & kalendar.');
  return FormApp.openById(id);
}

function cariItem_(form, tajuk) {
  var items = form.getItems();
  for (var i = 0; i < items.length; i++) if (items[i].getTitle() === tajuk) return items[i];
  return null;
}

function namakanHelaianJawapan_(ss, form) {
  var id = form.getId();
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var url = sheets[i].getFormUrl();
    if (url && url.indexOf(id) >= 0) {
      if (!ss.getSheetByName(NAMA_HELAIAN_JAWAPAN)) sheets[i].setName(NAMA_HELAIAN_JAWAPAN);
      pastikanLajurStatus_(sheets[i]);
      return sheets[i];
    }
  }
  return null;
}

function helaianJawapan_(ss) {
  var sh = ss.getSheetByName(NAMA_HELAIAN_JAWAPAN);
  if (sh) return sh;
  sh = namakanHelaianJawapan_(ss, borang_());
  if (!sh) throw new Error('Helaian jawapan borang tidak dijumpai');
  return sh;
}

/** Tambah lajur "No. Tempahan" & "Status proses" di hujung helaian jawapan. */
function pastikanLajurStatus_(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var tajuk = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  var no = tajuk.indexOf(LAJUR_NO) + 1;
  var st = tajuk.indexOf(LAJUR_STATUS) + 1;
  if (!no) {
    no = lastCol + 1;
    sheet.getRange(1, no).setValue(LAJUR_NO).setFontWeight('bold');
  }
  if (!st) {
    st = Math.max(no, lastCol) + 1;
    sheet.getRange(1, st).setValue(LAJUR_STATUS).setFontWeight('bold');
  }
  return { no: no, status: st };
}

function helaianPeta_(ss) {
  var sh = ss.getSheetByName(NAMA_HELAIAN_PETA);
  if (!sh) {
    sh = ss.insertSheet(NAMA_HELAIAN_PETA);
    sh.getRange(1, 1, 1, 3).setValues([['No. Tempahan', 'ID acara kalendar', 'Kunci']]);
    sh.hideSheet();
  }
  return sh;
}
