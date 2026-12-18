# Ketetapan projek video (Remotion)

Aliran kerja penuh: skill **`video-masakan`** (`.claude/skills/video-masakan/SKILL.md` di akar repo).

- **Jenama**: semua video baru guna badge `BRAND` (`src/lib/theme.ts`) = **"MUKMIN MASAK"** dan hashtag `#mukminmasak`.
  Video lama (Mee, Telur, siri pizza) kekal seperti yang sudah di-post; jangan ubah kecuali diminta.
- **Muzik**: guna pustaka `MUSIC` dalam `src/lib/theme.ts`: **A `ukuleleCeria`**, **D `ukuleleIklan`** (mula dari 25s),
  **3 `ukuleleRiang`**, **4 `ukuleleFolk`**, **5 `ukuleleSiulTepuk`** (video ≤37s sahaja), **6 `ukuleleSiulan`**.
  **Bergilir A → D → 3 → 4 → 5 → 6** antara video (part 1 = A, part 2 = D, ...); patuhi `safeUntil` setiap lagu; bila lagu sama diguna semula dalam
  siri yang sama, mula dari bahagian lain (`musicStart`) supaya tak bunyi berulang. Lagu A ada *break* senyap pada
  96–115s: pastikan `musicStart + durasi video` tak terkena bahagian tu. Salinan MP3 disimpan dalam `assets/music-library/` (CC0); `scripts/fetch-assets.sh` menyediakan WAV-nya.
- **Grade warna (terkini, 9 Dis)**: pengguna mahu warna **premium & profesional**: skill **`color-grade`**
  (`scripts/grade.py` pada klip + `look: 'pro'`). Untuk semua video baru.
- Grade lama: `look: 'cinematic'` (kontras, bayang teal, sedikit neutral/sejuk supaya tak terlalu oren, vignette) bila pengguna
  mahu rupa lebih menarik/cinematic; `look: 'warm'` untuk grade ringan.
- **Peralatan (terkini, 9 Dis)**: **jangan letak / sebut Cooven lagi** dalam video baru: video masak biasa sahaja
  (tajuk, step, kapsyen dan hashtag tanpa Cooven). **Resipi tak perlu.** (Dulu: sebut "Food Engine Cooven", bukan "air fryer".)
- **Siri vs video berasingan**: hanya letak "EP" dan kad "Bersambung" bila pengguna minta siri. Video jawapan
  komen / video tunggal berakhir dengan kad recap (contoh `resepi-doh-pizza.ts`).
- **Gaya (terkini, 9 Dis, untuk SEMUA video lepas ni)**: video "tengok cara saya masak": **tiada step / kapsyen setiap langkah**,
  tiada label bahan, tiada resipi, tiada sub-tajuk tambahan (contoh "versi bakar" dibuang). Hanya: tajuk hidangan pada hook →
  shot memasak (potongan biasa, tanpa fast forward) → payoff "SIAP!" → CTA **"Komen & follow!"**. Video POV / quote kekal teks ceritanya.
  Sebab (kata pengguna): resipi senang dicari di mana-mana; yang orang tak boleh cari ialah **cara dia sendiri masak**.
  Jadi tonjolkan proses, tangan, bunyi/wap, hasil, bukan bahan & sukatan.
  Gambar mesti **tajam**: klip 1080p yang di-zoom > 1.5x di-grade dengan `grade.py --upscale 2`; preview 720x1280; final `SHARPEN=1`.
- Gaya lama: hook → langkah bernombor (`step`) → payoff → kad akhir.
  Teks/grafik mesti dalam `SAFE` (TikTok + IG). Jangan tutup muka (`faceLeft`, atau zoom ke meja).
- **Audio**: tiada suara dalam footage setakat ini; muzik CC0 + SFX CC0, akhir -14 LUFS. Pengguna mahu **bunyi asal
  klip rendah** supaya tak ganggu lagu: guna `clipGain: 0.3` dan `asmrDuck: 0.85` pada episod baru (lihat `roti-manis.ts`).
- **Aliran kerja**: transkrip dulu (Whisper), buat contact sheet, render **preview 720x1280** dan tunggu kelulusan
  sebelum `render-final.mjs`. Jangan teka bahan/sukatan; tanya pengguna dan tanda label yang belum pasti.
- **Footage**: muat turun dari folder Drive pengguna, semak semua halaman hasil carian (`nextPageToken`).

## Nota untuk video akan datang

- **Video resipi roti manis**: dah dibuat (`RotiManis-Resipi`). Bahan: 400g tepung roti, 100g tepung gandum, 300g air,
  60g gula kastor, 60g mentega masin (kiub 2 cm), 10g yis kering, 1 s/k garam. Juga:
  Food Engine Cooven mode oven **150°C, 15–20 min**; oven biasa **170°C, 15–20 min**; proof 1 = 15 min / naik double,
  proof 2 = 30–45 min sampai naik double; sapu **butter** lepas bakar.
- **Ayam percik** (dari live, kata-kata pengguna sendiri): 1 ayam belah tengah + kuah percik blend (cili kering, halia,
  lengkuas, serai, buah keras, santan, gula melaka, garam, minyak) + daun kunyit & asam keping; Smart Cook 30 min
  (25 braise + 5 broil), siram kuah, tudung air fryer, broil 10 min. Perap: tak perlu, boleh kalau nak. Sukatan belum diberi.
  **Jangan tunjuk masa memasak** dan **jangan tunjuk muka** (fokus cara masak sahaja: zoom ke periuk/tangan) dalam video ayam percik; **tiada kotak blur**: zoom supaya tetingkap peserta live (x > 0.785) di luar frame; mesej: Smart Cook = braise + broil, 2 fungsi dalam 1,
  tak perlu alat memasak lain. **Muzik sahaja** (`clipGain: 0`, tiada bunyi live); payoff = satu pergerakan kamera licin (`zoom.path`) ke setiap bahagian ayam + kuah menggelegak.
- **Ikan bawal stim tofu** (`ikan-bawal.ts`, 3 video): sos = kicap cair, sos tiram, sos ikan, minyak bijan; halia hiris;
  tofu disusun keliling ikan; Food Engine Cooven **mode steam** (preheat dulu); tabur **bawang putih goreng**.
  Tiada sukatan/masa diberi. Pengguna: **jangan letak langkah "cek isi dengan garfu"**; label "siap stim!" ok.
  Gambar hasil (img*.jpg) dipusing 90° dan dijadikan pembuka. `look: 'premium'` + `light` setiap shot untuk betulkan cahaya.
- **Pes gulai kawah** (`pes-gulai.ts`, 1 video memasak + 2 quote): kisar bawang merah, bawang putih, halia, lengkuas;
  tumis **rempah 4 sekawan**; masuk **rempah gulai kawah**; **air asam** (mangkuk hijau, 386 s, sebelum cili boh dalam rakaman); masuk **cili boh**; tutup, masak sampai pecah minyak;
  masuk **gula nisan, garam, perasa** (dalam rakaman: selepas tudung dibuka). Render panjang meninggalkan /tmp/remotion-v4*-assets* yang besar: buang selepas render.
  **Jangan sebut mode atau masa** Cooven. Lagu: **"Kampung Malam"** (muat naik pengguna, `MUSIC.kampungMalam`; video memasak dari 1s; quote guna muat naik kedua `MUSIC.kampungMalam2` = lagu sama dari 44s, mula 50s). Tiada sukatan diberi. Format pilihan pengguna terkini: **1 video memasak + 1 video quote**; video quote **tanpa kad resipi**.
- **Ikan bakar** (`ikan-bakar.ts`, 1 video memasak + 1 quote): **pes ikan bakar saja** (permintaan pengguna: resipi simple);
  alas foil + daun pisang, sapu pes kedua-dua belah, balut foil, bakar dalam Food Engine Cooven. Lagu: dua muat naik
  "Kampung Malam" (memasak dari 1s, quote `kampungMalam2` dari 84s). Grade `premium`.
- **One pot creamy pasta** (`creamy-pasta.ts`, **satu video sahaja**): susun spageti, ayam + bawang putih, cendawan, **sikit minyak, chicken stock, garam** (satu langkah, 147 s), air,
  tutup & masak, gaul, cooking cream, gaul sampai creamy, hidang. **Tiada taburan**, **tak sebut mode Cooven**. CTA: **"Follow saya!"** sahaja.
  Klip anak-anak makan: mula-mula pengguna minta tangan sahaja, kemudian **benarkan muka**; letak 2-3 shot **tengah suap pasta**.
- **Siew mai frozen** (`siew-mai.ts`, satu video): ayam; kisar lobak merah, bawang putih, bawang merah, cendawan; telur,
  **tepung ubi**, lada hitam, minyak bijan; isi kulit wonton dalam acuan ais, bekukan, simpan dalam bekas.
  **Bahan tak perlu ditulis atas skrin** (kad recap langkah sahaja).
  **Jangan sebut cara masak** (tiada footage kukus). Lagu Kampung Malam, CTA "Follow saya!".
- **Cara masak siew mai frozen** (`siew-mai-steam.ts`): **jangan buat shot fast forward** (semua shot kelajuan biasa,
  potong bahagian panjang, sambung dengan potongan biasa supaya natural). Sebut **"steam" sahaja** (tiada mode/suhu/masa;
  skrin Cooven dalam gambar di-zoom keluar). Rakaman live ada suara hos lain, tapi video tetap lagu + SFX. Lagu Kampung Malam.
- **Kek pisang / roti doh frozen / sundried tomato / soalan choc coin** (`kek-roti-tomato.ts`, 4 video, tanpa fast forward):
  kek pisang **tanpa resipi**; tip **Mak Ida: buang tali pusat telur** (hilang bau hanyir); choc coin **tenggelam** = video soalan
  ("Macam mana nak bagi timbul? Komen tips korang!"); roti dari **doh frozen buatan sendiri**: sapu butter dalam loyang, susun doh beku, tutup & proof, bakar, **sapu butter** atas roti; sundried:
  **oregano, parsli, garam**, simpan dalam **olive oil**. Lagu Kampung Malam (bahagian berlainan setiap video).
- **Cekodok pisang** (`cekodok.ts`): bahan pisang, **tepung gandum, gula perang** (tiada lain); **tanpa resipi**; mesej:
  dulu oven, lepas tu dehydrate, **sekarang deep fry guna Cooven** (goreng = g181129, 7 Dis). Video "1 gadget, 3 cara" (oven/dehydrate/deep fry)
  dibuat tapi **pengguna tak mahu**: dibuang.
- **Big Mac puff pastry** (7 Dis, fail g*): g164150 sos, g173954 + g174217 grill patty dalam Cooven, g173328/g173841 puff pastry
  dicairkan & dipotong, g174413 balut patty (ada muka orang pada 90/150/370/560 s: elak), g183457 sapu & bakar dalam Cooven.
- **Sup ayam + telur dadar + POV santan habis** (`sup-ayam.ts`, 8 Dis, fail h*): sup ayam = **perencah sup, bawang merah, halia,
  bawang putih** (balang = bawang putih kisar), kentang; **bawang putih goreng** ditabur akhir (pengguna suka bau). Mangkuk hijau
  16:28 = **keli salai** disimpan dalam bekas: plan asal **masak lemak cili padi keli salai tapi santan habis** → video POV
  (pengguna minta POV dengan lagu "galau"; lagu trending berhak cipta tak boleh dimasukkan, jadi guna CC0 `MUSIC.galauGitar`;
  pengguna boleh tukar ke bunyi trending dalam TikTok). Telur = **telur dadar** dibakar dalam Cooven.
  **VID_20261208_185048** (7.7 GB, 4K, kamera atas periuk) mula-mula tertinggal: ada **tumis bahan** dari dekat (minyak 545 s,
  bahan kisar masuk 680 s, kacau 752+ s). Urutan (kata pengguna): **tumis → masuk rempah sup yang dah dibancuh dengan air → baru masuk ayam**
  (dalam video trim pengguna `HnVideoEditor_2026_12_09_231714765` = `h2trims.mp4`: tuang rempah air 206-209 s, ayam masuk 317-321 s; dah dimasukkan 10 Dis). Semak **semua** fail dalam folder (bandingkan senarai Drive dengan `proxy_x`) sebelum edit.
  Fail besar: muat turun penuh boleh kena "Quota exceeded"; muat turun ikut julat (`curl -r`) dalam kepingan, dan moov di hujung fail boleh diambil dulu. Sekatan "Quota exceeded" kena pada **semua** fail dari server ini (bukan satu fail), jadi salinan fail tak membantu; ia hilang sendiri selepas beberapa jam. Sementara Drive buka, terus ambil semua julat yang perlu.
- **Tauhu gedik** (`tauhu-gedik.ts`, 9 Dis, fail i*): tauhu stim; atas tauhu **sengkuang, timun, cili hijau**, siram **kuah rojak**,
  tabur **kacang & bawang goreng**. Shot tauhu dalam 2 bekas bungkus boleh dimasukkan. Fail besar (`VID_20261209_180504` 9.2 GB,
  `video_20261209_174223` 2 GB) diambil ikut julat sahaja (`stss` untuk keyframe, `scratchpad/keys.py`); klip atas meja 4K dipotong
  (crop) ke papan pemotong supaya tajam. Satu gambar (IMG_20261209_180717) ada mesin Cooven di belakang: jangan guna tanpa crop.
- **Masak lemak cili padi keli salai & daun selom** (`masak-lemak-keli.ts`, 18 Dis, fail `video_20261218_181404` = j181404, 4.7 GB, 15 min 4K,
  satu kamera statik depan periuk; muka pada 8:10, 9:40, 12:50: elak) + **`VID_20261218_183012`** = k183012 (5.6 GB, kamera atas periuk,
  masakan sama): video guna shot periuk dari k (lebih cantik) + shot papan dari j (kisar cili padi, simpul daun, gunting santan) + close-up mangkuk k 871-889.
  Bahan untuk caption: tanya pengguna (cili padi + ? dikisar, daun disimpul, santan kotak + Kara, keli salai, garam, daun selom).
  Lagu Kampung Malam dimuat naik semula 18 Dis (bekas baru): `public/music/kampung-malam.wav` (179 s) dan `kampung-malam-2.wav` (135 s);
  fail lagu tak ada dalam repo, jadi minta pengguna hantar semula jika bekas ditukar.
