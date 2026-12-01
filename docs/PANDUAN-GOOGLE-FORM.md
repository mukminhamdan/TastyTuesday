# Panduan: Borang Tempahan (Google Form) + Google Calendar + WhatsApp

Selepas persediaan ini:

1. Pelanggan menghantar mesej WhatsApp, dan **balasan automatik** WhatsApp Business menghantar pautan borang tempahan.
2. Pelanggan mengisi **Google Form**: nama, telefon, tarikh, masa, tempat, pakej dan cara bayaran.
3. Secara automatik:
   - tempahan masuk ke helaian **Pelanggan** dan **Tempahan** dalam fail sistem anda (Google Sheets)
   - acara dicipta dalam **Google Calendar** "Tempahan Gita Gangsa" di telefon anda, dengan peringatan 1 hari dan 3 jam sebelum majlis
   - anda menerima **e-mel makluman** (dengan amaran jika tarikh bertindih), dan pelanggan menerima **e-mel pengesahan**
     berserta maklumat bayaran deposit (jika mereka mengisi e-mel)
4. Kalendar dikemas kini **setiap jam**. Tempahan yang anda masukkan sendiri, perubahan status (Disahkan, Deposit Dibayar dan
   sebagainya), serta pembatalan turut dikemas kini dalam Google Calendar.

**Kos:** percuma. Semuanya berjalan dalam akaun Google anda sendiri, tanpa pelayan atau komputer yang perlu sentiasa hidup.

---

## Langkah 1: Masukkan fail sistem ke Google Sheets

1. Buka **https://drive.google.com** (akaun Google perniagaan anda).
2. **Baharu → Muat naik fail** → pilih **SistemGitaGangsa.xlsx** (versi terkini).
3. Buka fail itu, kemudian **Fail → Simpan sebagai Helaian Google** (*File → Save as Google Sheets*).
4. **Gunakan fail Google Sheets yang baharu ini** mulai sekarang. Fail .xlsx asal boleh dipadam.

> Jika anda sudah mempunyai data dalam fail Excel lama, salin dan tampal data dari helaian Pelanggan, Tempahan dan
> lain-lain ke fail baharu ini (tampal di sel input sahaja).

## Langkah 2: Maklumat bayaran (DuitNow & pindahan bank)

Dalam helaian **Tetapan**, isi:
- **ID DuitNow**: no. telefon atau no. SSM yang didaftarkan sebagai DuitNow ID untuk akaun perniagaan anda
  (contohnya `019 364 7782`). Pelanggan boleh bayar melalui DuitNow tanpa mengimbas kod QR. ID ini juga dipaparkan
  pada invois dan sebut harga bercetak.
- **Pautan Google Drive gambar QR DuitNow**: muat turun kod QR DuitNow perniagaan dari aplikasi bank anda (menu
  DuitNow QR / QRPay), muat naik gambar itu ke Google Drive, klik kanan → **Kongsi → Salin pautan**, dan tampal di sini.
  Gambar QR akan dipaparkan pada halaman terakhir borang **dan dilampirkan dalam e-mel pengesahan** kepada pelanggan.
- Semak **Nama bank**, **No. akaun bank**, **Nama pemegang akaun**, **No. telefon** dan **Deposit (%)**.

Pilihan bayaran dalam borang: **DuitNow** dan **Pindahan bank**. Biarkan "Pautan bayaran FPX / kad" kosong.

> Selepas mengubah maklumat bayaran, jalankan menu **Gita Gangsa → 1. Sediakan borang tempahan & kalendar** semula
> supaya borang dikemas kini.

## Langkah 3: Pasang skrip borang (sekali sahaja)

1. Dalam fail Google Sheets, pilih **Sambungan → Apps Script** (*Extensions → Apps Script*).
2. Padam semua kod dalam editor, kemudian **tampal semua kandungan fail `BorangTempahan.gs`**.
3. Tekan ikon **Simpan** (💾).
4. Di bar atas, pilih fungsi **`sediakanBorang`** dan tekan **Jalankan** (▶ *Run*).
5. Google akan meminta kebenaran:
   - **Semak kebenaran** → pilih akaun anda.
   - Jika keluar *"Google hasn't verified this app"*, klik **Advanced → Go to ... (unsafe)**. Ini skrip anda sendiri
     dalam akaun anda; Google memaparkan amaran ini untuk semua skrip peribadi.
   - Klik **Allow**. Skrip perlukan akses ke Sheets, Forms, Calendar, Gmail (untuk e-mel makluman) dan Drive (untuk gambar QR).
6. Kembali ke tab Google Sheets. Satu tetingkap akan memaparkan **pautan borang**. Salin pautan itu.

Selepas ini menu **Gita Gangsa** muncul di bar menu Google Sheets (muat semula halaman jika belum kelihatan).

## Langkah 4: Sambungkan ke WhatsApp Business

Dalam aplikasi **WhatsApp Business** di telefon:

1. **⋮ → Alatan perniagaan → Mesej salam** (*Business tools → Greeting message*) → hidupkan.
2. Tulis mesej, contohnya:
   ```
   Terima kasih kerana menghubungi Gita Gangsa Enterprise! 🎶
   Untuk membuat tempahan, sila isi borang ini (2 minit):
   https://forms.gle/xxxxxxx
   Kami akan membalas dengan sebut harga secepat mungkin.
   ```
3. Pilih penerima: **Semua orang**. Simpan.
4. (Disyorkan) **Alatan perniagaan → Profil perniagaan → Laman web**: tampal pautan borang yang sama.
5. (Pilihan) **Balasan pantas**: cipta `/borang` yang mengandungi pautan borang, supaya mudah dihantar kepada sesiapa sahaja.

## Langkah 5: Cuba sendiri

1. Buka pautan borang di telefon dan hantar satu tempahan ujian.
2. Dalam 1 minit, semak:
   - helaian **Tempahan**: baris baharu dengan status "Pertanyaan Baharu"
   - helaian **Jawapan Borang**: lajur "No. Tempahan" dan "Status proses" = ✓ Diproses
   - **Google Calendar** (aplikasi telefon): kalendar "Tempahan Gita Gangsa", dengan acara pada tarikh tersebut
   - **E-mel** anda: "Tempahan baharu BK-…"
3. Padam tempahan ujian: dalam helaian Tempahan, set **Tindakan = Dibatalkan**. Acara akan hilang dari kalendar
   dalam masa 1 jam, atau segera melalui menu **Gita Gangsa → Kemas kini Google Calendar sekarang**.

## Langkah 6: Google Calendar di telefon

Kalendar **"Tempahan Gita Gangsa"** muncul secara automatik dalam aplikasi Google Calendar (akaun yang sama).
Warna acara mengikut status:

| Warna | Status |
|---|---|
| Kuning | Pertanyaan Baharu |
| Oren | Menunggu / Sebut Harga Dihantar |
| Biru | Disahkan |
| Biru muda | Deposit Dibayar |
| Hijau | Dibayar Penuh |
| Kelabu | Selesai |

Tempahan yang **dibatalkan dipadam** dari kalendar. Setiap acara mengandungi telefon pelanggan, pautan WhatsApp, pakej
dan baki yang belum dibayar.

> Untuk berkongsi kalendar dengan pekerja: Google Calendar (komputer) → ⚙ Tetapan kalendar "Tempahan Gita Gangsa"
> → **Kongsi dengan orang tertentu**.

---

## Menu "Gita Gangsa" dalam Google Sheets

| Menu | Fungsi |
|---|---|
| **1. Sediakan borang tempahan & kalendar** | Persediaan pertama. Selamat dijalankan semula, kerana borang yang sama digunakan. |
| **Tunjuk pautan borang** | Paparkan pautan untuk WhatsApp |
| **Kemas kini Google Calendar sekarang** | Selaraskan kalendar serta-merta (biasanya automatik setiap jam) |
| **Proses jawapan borang yang tertinggal** | Proses jawapan yang belum mempunyai No. Tempahan (contohnya jika berlaku ralat) |
| **Kemas kini pilihan borang** | Selepas menukar helaian **Servis** atau **Jenis acara**, kemas kini pilihan dalam borang |

## Bayaran

- **Borang tidak menerima bayaran.** Ia memaparkan cara bayaran: DuitNow (ID dan kod QR) serta pindahan bank.
- Pelanggan membayar deposit **selepas menerima sebut harga** anda, dan menghantar bukti bayaran melalui **WhatsApp**.
- Rekod bayaran di helaian **Bayaran**. Resit, baki dan status tempahan (Deposit Dibayar) dikemas kini secara automatik,
  begitu juga warna acara dalam Google Calendar.

## Masalah biasa

| Masalah | Penyelesaian |
|---|---|
| *Julat bernama "T_No" tiada* | Anda menggunakan fail lama atau fail .xlsx. Ikut Langkah 1 dengan **SistemGitaGangsa.xlsx versi terkini**. |
| Menu "Gita Gangsa" tidak muncul | Muat semula halaman Google Sheets. |
| Jawapan masuk tetapi tiada tempahan | Lihat lajur **Status proses** dalam helaian Jawapan Borang, kemudian guna menu **Proses jawapan borang yang tertinggal**. |
| Tiada e-mel diterima | Semak folder *Spam*. Had Gmail percuma: 100 e-mel sehari. |
| Mahu ubah soalan borang | Menu **Tunjuk pautan borang → Sunting borang**. **Jangan tukar tajuk soalan sedia ada**, kerana skrip membaca jawapan mengikut tajuk. |
| Gambar QR tidak keluar | Pastikan pautan Google Drive betul, kemudian jalankan semula **1. Sediakan borang**. |
