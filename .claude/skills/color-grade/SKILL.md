---
name: color-grade
description: Professional, premium colour grade for the cooking footage in video/ (Mukmin Masak) - per-clip white balance, exposure, denoise, soft S-curve, vibrance, split tone and sharpening done on the clips with ffmpeg, then rendered in Remotion with look 'pro'. Use whenever the user asks (often in Malay) for a better / premium / professional / cinematic colour, "color grade", "warna nampak premium", "nampak profesional", "warna pucat / terlalu oren / gelap", or before rendering any new cooking video.
---

# Color grade profesional (footage masakan)

Grade dibuat **pada footage itu sendiri** dengan `video/scripts/grade.py`, bukan dengan filter CSS dalam
Remotion. Sebabnya, ffmpeg ada alat grade sebenar (curves, levels, white balance, denoise, vibrance), dan grafik
jenama (tajuk, step, label) tak terkesan, jadi warnanya kekal tepat. Dalam Remotion, episod guna `look: 'pro'`:
CSS neutral dengan vignette lembut sahaja (`ProGrade` dalam `src/components/ShotView.tsx`).

## Apa yang grade.py buat (setiap klip diukur sendiri)

1. **White balance**: grey-world pada piksel mid-tone yang neutral. Dibetulkan ~70% ke arah putih
   neutral-hangat (sasaran R:G:B 1.015:1:0.975). Cast oren atau hijau lampu dapur hilang, tapi makanan kekal menyelerakan.
2. **Exposure**: titik hitam/putih ikut persentil luma 0.5% / 99.7%. Regangan dihadkan (hitam ≤0.05,
   putih ≥0.88) supaya close-up berwarna kuat tak jadi terlalu tepu. Gamma mid-tone ke median sasaran preset.
3. **Denoise** ringan (`hqdn3d`): bayang bersih nampak "mahal".
4. **Tone curve**: S-curve lembut dengan *highlight roll-off*, jadi wap dan pinggan putih tak terbakar.
   Saturation dikurangkan sedikit (contrast menambah saturation).
5. **Warna**: `vibrance` (naikkan warna pudar, lindungi kulit dan sos yang dah tepu) + split tone halus
   (bayang sejuk bersih, highlight hangat).
6. **Detail**: `cas` (contrast-adaptive sharpen, 0.5).
7. **Upscale (`--upscale 2`)**: untuk klip **1080p yang episod zoom > 1.5x** (shot lebar yang di-crop ke meja/periuk).
   Lanczos 2x + `cas` 0.7 sebelum Remotion zoom, sebab scaling Chrome pada frame kecil nampak kabur.
   Pengguna perasan blur (9 Dis): **wajib** untuk semua shot zoom tinggi.
8. **Had zoom**: upscale tak boleh cipta detail yang tiada. Klip **1080p: zoom maksimum ~1.8x** (2.4x nampak kabur
   walaupun di-upscale); klip 4K boleh sampai ~3x. Untuk elak muka, pilih fokus `y` supaya tingkap bermula di bawah
   muka (contoh `prep()` dan `POT` dalam `sup-ayam.ts`), jangan zoom lebih dalam.

Preset: `pro` (lalai, bersih & kaya), `bright` (lebih cerah/airy), `moody` (lebih gelap, kontras). `--strength 0..1`
untuk kurangkan semua pelarasan.

## Aliran kerja

```bash
cd video
# 1. Semak dulu: before | after untuk beberapa shot penting (hero, close-up periuk, shot lebar)
python3 -I scripts/grade.py --compare /tmp/cmp.jpg --at 3,40 ~/media/proxy_x/A.mp4 ~/media/proxy_x/B.mp4
#    -> Read imej. Semak: putih neutral (pinggan, meja putih), tak oren/merah jambu, kulit natural,
#       hitam tak hancur, highlight tak terbakar, makanan nampak segar.
# 2. Grade semua klip yang digunakan oleh episod (nama fail sama), termasuk frame thumbnail .jpg
python3 -I scripts/grade.py ~/media/graded_x ~/media/proxy_x/A.mp4 ~/media/proxy_x/B.mp4   # ~0.3x masa nyata
python3 -I scripts/grade.py ~/media/graded_x --upscale 2 ~/media/proxy_x/Wide_s.mp4          # klip lebar yang di-zoom
python3 -I scripts/grade.py ~/media/thumbs_x/graded ~/media/thumbs_x/*.jpg
# 3. Public ramping dari klip graded (hard link), episod guna look 'pro'
bash scripts/make-public.sh public-x ~/media/graded_x/*.mp4
#    episod: const COMMON = {..., look: 'pro' as const}
# 4. Bundle, stills, preview seperti biasa (skill video-masakan)
```

- **Jangan grade rakaman panjang penuh** (37 min ≈ sejam). Lepas episod siap ditulis, potong bahagian yang digunakan:
  `bash scripts/cut-segments.sh ~/media/proxy_x/A.mp4 ~/media/proxy_x/As.mp4 15-25 108-116 ...` (saat bulat, ikut urutan,
  beri 1-2 s lebihan setiap sisi), kemudian guna `As.mp4` dalam episod dengan jadual `SEG` (masa asal kekal dalam
  kod; contoh `src/episodes/sup-ayam.ts`). Klip pendek (< 2 min) grade terus.
- Ruang cakera: klip graded ialah fail baru (bukan hard link). Buang `~/media/graded_x` selepas final dihantar.
- Klip yang **sengaja berwarna** (lampu Cooven menyala, cahaya lilin) tetap ok, kerana WB ikut piksel neutral sahaja.
  Kalau masih terlalu neutral, guna `--strength 0.6` untuk klip itu.
- Shot gelap: `light` per shot dalam episod masih boleh digunakan di atas `pro`.
- Jangan campur: `look: 'pro'` dengan footage **belum graded** = hampir tiada grade (CSS neutral).
  Look lama (`premium`, `cinematic`, `warm`) kekal untuk video lama; video baru guna `pro`.
- Thumbnail: guna frame graded (`thumbs_x/graded/*.jpg`) sebagai `bg`, dan **jangan** tambah `filter` warna lain.
