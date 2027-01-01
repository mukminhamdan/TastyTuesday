# Sistem Gita Gangsa: fail HTML sendiri

`SistemGitaGangsa.html` ialah app yang sama seperti versi Artifact claude.ai, dalam **satu fail**.
Ia tidak memerlukan akaun Claude, internet atau pemasangan apa-apa.

## Cara guna
- **Telefon Android:** simpan fail ini dalam telefon, kemudian buka dengan **Chrome**
  (Fail / Files → tekan fail → Buka dengan Chrome). Tandakan halaman itu sebagai penanda (bookmark)
  supaya mudah dibuka semula.
- **Komputer:** klik dua kali fail itu. Ia dibuka dalam Chrome, Edge atau Firefox.

## Penting: data dan sandaran
- Data disimpan **dalam pelayar pada peranti itu sahaja**. Data di telefon tidak muncul di komputer.
- Sentiasa buka fail yang sama, di lokasi yang sama, dengan pelayar yang sama. Jika fail dipindahkan
  atau pelayar lain digunakan, data lama tidak kelihatan (tetapi tidak hilang).
- Jika anda **kosongkan data pelayar** (Clear browsing data / Clear site data), data akan hilang.
- Buat **sandaran** sekurang-kurangnya seminggu sekali: Tetapan → *Muat turun sandaran (.json)*.
  Simpan di Google Drive atau hantar ke WhatsApp sendiri. App akan mengingatkan jika sudah 7 hari.
- Untuk pindah ke peranti lain: buat sandaran di peranti lama, kemudian di peranti baharu buka fail
  ini → Tetapan → *Pulihkan dari sandaran*. Sandaran daripada versi Artifact claude.ai juga boleh dipulihkan di sini.

## Bina semula (untuk pembangun)
Fail ini dijana daripada `artifact/sistem-gita-gangsa.html`:

    node scripts/build-standalone.mjs
