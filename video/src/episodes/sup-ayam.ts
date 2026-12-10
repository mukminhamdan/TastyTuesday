import {BRAND, MUSIC} from '../lib/theme';
import type {Episode, Overlay, Shot} from '../lib/types';

/**
 * 8 Dec session (files h*): sup ayam + telur dadar in the Food Engine Cooven, plus a POV video ("santan habis").
 * From the cook: SUP AYAM = perencah sup, bawang merah, halia, bawang putih (the jar = bawang putih kisar), kentang;
 * bawang putih goreng on top at the end (cook likes the smell). The green bowl at 16:28 = keli salai, stored in a box:
 * the plan was masak lemak cili padi keli salai but the santan ran out. TELUR DADAR baked in the Cooven.
 * Cook (9 Dec): from now on NO Cooven on screen, just a normal cooking video; no recipe, NO step captions (people just
 * watch how the cook cooks); CTA "Komen & follow!"; footage must look sharp (zoomed 1080p clips upscaled in grade.py).
 * Style: NO fast-forward, plain cuts, music + SFX only, CTA "Follow saya!", faces framed out, no Cooven mode/time.
 *
 * W  h182557 (37.5 min, wide bench; face top-left, framed out with PREP): 15-30 keli salai atas pinggan, 110-115 tutup
 *    bekas, 115-190 bekas atas papan, 365-620 kupas/potong bawang merah, halia dalam pengisar kecil, 729-790 buka balang,
 *    799-911 kisar, 980-992 sudu bawang putih kisar, 993 tuang bahan kisar ke periuk, 995-1130 tumis (periuk Cooven),
 *    1040-1105 paket perencah, 1145-1240 kupas & potong kentang, 1220-1226 masuk ayam, 1280 tutup,
 *    1468-1474 pukul telur, 1400-2100 masak dalam periuk Cooven (dalam periuk tak nampak dari sudut ini).
 * K  h162857 (3.5 min): 52-75 gaul keli salai dalam mangkuk hijau.
 * M  h190358 (7.2 min, 4K close-up of the pot): 0-36 ayam dalam kuah, 42 masuk kentang, 48-60 kacau, 66-126 tutup,
 *    138-246 kacau, 252-348 tutup berwap, 354-426 buka & kacau.
 * D  h191353 (6.4 min, 4K): 0-40 kacau, 48-66 cedok ke mangkuk hijau, 90-120 periuk dibersih + rak + loyang, 126+ bakar telur.
 * H  h191436 (17 s, 4K): sup ayam dalam mangkuk hijau, bawang putih goreng di atas (hero).
 * T  h191755 (2.1 min, 4K): 7-10 tuang telur ke loyang, 17-52 bakar (lampu menyala), 55-70 buka, 72-92 bakar lagi,
 *    95-105 kembang, 112-118 angkat loyang dengan penyepit.  E h191805 (5 s, 4K): telur dadar atas pinggan (hero).
 */
const W = 'h182557s.mp4';
const K = 'h162857s.mp4';
const M = 'h190358s.mp4';
const D = 'h191353c.mp4'; // first 60 s of h191353
const H = 'h191436.mp4';
const T = 'h191755.mp4';
const E = 'h191805.mp4';
/** P  h185048 (20.8 min, 4K overhead close-up of the pot; Drive VID_20261208_185048, found 9 Dec): 0-540 periuk kosong,
 *    545-552 tuang minyak, 680 masuk bahan kisar (wap), 690-750 desis, 752-810 kacau tumis (rest not downloaded yet). */
const P = 'h185048s.mp4';
/** R  trimmed overhead clip (Drive HnVideoEditor_2026_12_09_231714765, 586 s, same camera as P; t0 ~ P 550 s):
 *    200-205 tumis, 206.5-209 tuang rempah sup bancuh air (1), 219-222 tuang baki, 222-316 kuah, 317-321 masuk ayam. */
const R = 'h2trims.mp4';

/**
 * The long clips are cut down to only the ranges used (`*s.mp4`, segments joined in order) so they can be colour
 * graded quickly (skill color-grade). Times in this file stay in ORIGINAL seconds; SEG maps them into the joined clip.
 */
const segs = (ranges: [number, number][]) => (t: number) => {
  let off = 0;
  for (const [a, b] of ranges) {
    if (t >= a && t <= b) return off + (t - a);
    off += b - a;
  }
  throw new Error(`${t}s is not in the cut-down clip`);
};
const SEG: Record<string, (t: number) => number> = {
  'h182557s.mp4': segs([[15, 25], [108, 116], [158, 165], [434, 442], [598, 607], [853, 861], [986, 998], [1096, 1104], [1164, 1172], [1218, 1226], [1466, 1474]]),
  'h190358s.mp4': segs([[0, 8], [39, 47], [298, 306], [358, 390]]),
  'h191211s.mp4': segs([[48, 57]]),
  'h162857s.mp4': segs([[54, 63]]),
  'h185048s.mp4': segs([[545, 551], [679, 687], [700, 706], [755, 761], [799, 806]]),
  'h2trims.mp4': segs([[206, 210], [218, 222], [317, 322]]),
};

/** hook title in the same look as the IG grid covers (Thumbnail): yellow marker kicker, big white name, yellow sticker */
const coverTitle = (kicker: string, name: string[], sticker: string): Overlay => ({
  type: 'title',
  pos: 'center',
  at: 0.2,
  lines: [
    {t: kicker, marker: true, color: '#FFC93C', size: 110},
    ...name.map((t) => ({t, size: 150})),
    {t: sticker, hl: true, size: 80},
  ],
});
const CTA_TITLE: Overlay = {type: 'title', pos: 'bottom', at: 0.3, lines: [{t: 'Komen & follow!', hl: true, size: 92}]};
const HOOK_SFX = [{src: 'sting', at: 0, vol: 0.5}, {src: 'impact', at: 0.2, vol: 0.4}, {src: 'shimmer', at: 0.8, vol: 0.4}];

// framings (source fractions; visible region = [f - f/s, f + (1 - f)/s])
const DRIFT = {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.08, x: 0.5, y: 0.5}};
/** wide bench: lower part only (face is at y < 0.4) */
const prep = (x: number) => ({from: {s: 1.8, x, y: 1}, to: {s: 1.86, x, y: 1}}); // <= 1.8x keeps the 1080p clip sharp
const PREP = prep(0.34);
/** keli salai bowl, bottom-left of h162857 */
const KELI = prep(0);

const cut = (src: string, from: number, to: number, zoom: Shot['zoom'], extra: Partial<Shot> = {}): Shot => ({
  src,
  from: SEG[src] ? SEG[src](from) : from,
  to: SEG[src] ? SEG[src](to) : to,
  enter: 'cut',
  zoom,
  ...extra,
});
const COMMON = {series: BRAND, musicBed: 0.5, clipGain: 0, asmrDuck: 1, look: 'pro' as const}; // footage graded with scripts/grade.py

/** 1. Sup ayam */
export const supAyam: Episode = {
  ...COMMON,
  id: 'SupAyam',
  name: 'Sup ayam',
  music: MUSIC.kampungMalam.file,
  musicStart: 1,
  shots: [
    cut(H, 1, 5.5, DRIFT, {
      overlays: [
        coverTitle('Jom buat', ['SUP', 'AYAM'], 'SIMPLE & SEDAP'),
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: HOOK_SFX,
    }),
    cut(W, 436, 439.5, PREP, {sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(W, 855, 858, PREP),
    cut(W, 1166, 1170, prep(0.45)),
    cut(W, 988, 991.5, PREP, {sfx: [{src: 'pop-bubble', at: 1.5, vol: 0.3}]}),
    // tumis -> rempah sup bancuh air -> ayam (cook's order), overhead close-up of the pot
    cut(P, 546, 549, DRIFT),
    cut(P, 679.5, 683.5, DRIFT, {sfx: [{src: 'whoosh-soft', at: 0.3, vol: 0.3}]}),
    cut(P, 800, 804, DRIFT),
    cut(R, 206.3, 209.6, DRIFT, {sfx: [{src: 'whoosh-soft', at: 0.2, vol: 0.3}]}),
    cut(R, 317.3, 321.5, DRIFT, {sfx: [{src: 'pop-bubble', at: 1.2, vol: 0.3}]}),
    cut(M, 41, 45, DRIFT, {sfx: [{src: 'pop-bubble', at: 1.2, vol: 0.3}]}),
    cut(D, 48, 52, DRIFT),
    cut(H, 5.5, 9.5, DRIFT, {sfx: [{src: 'shimmer', at: 0.8, vol: 0.3}]}),
    cut(H, 9.5, 14, {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.25, x: 0.5, y: 0.5}}, {
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.5, lines: [{t: 'SUP AYAM', size: 96}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.7, count: 12, spread: 320},
      ],
      sfx: [{src: 'boom', at: 0.5, vol: 0.4}, {src: 'ding-sparkle', at: 0.7, vol: 0.4}],
    }),
    cut(D, 24, 27.5, DRIFT, {overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

/** 2. Telur dadar */
export const telurDadarBakar: Episode = {
  ...COMMON,
  id: 'TelurDadarBakar',
  name: 'Telur dadar',
  music: MUSIC.kampungMalam.file,
  musicStart: 45, // sup ayam uses 1-52
  shots: [
    cut(E, 0, 4, DRIFT, {
      overlays: [
        coverTitle('Jom buat', ['TELUR', 'DADAR'], 'GEBU!'),
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: HOOK_SFX,
    }),
    cut(W, 1468, 1472, prep(0.5), {sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(T, 6, 10, DRIFT),
    cut(T, 18, 22, DRIFT, {sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(T, 80, 84, DRIFT),
    cut(T, 96, 100, DRIFT, {sfx: [{src: 'ding-sparkle', at: 1, vol: 0.35}]}),
    cut(T, 113, 117, DRIFT),
    cut(E, 1.2, 4.9, {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.2, x: 0.5, y: 0.5}}, {
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.4, lines: [{t: 'TELUR DADAR', size: 90}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.6, count: 12, spread: 320},
      ],
      sfx: [{src: 'boom', at: 0.4, vol: 0.4}, {src: 'ding-sparkle', at: 0.6, vol: 0.4}],
    }),
    cut(T, 40, 43.5, DRIFT, {overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

/** 3. POV: nak masak lemak cili padi keli salai, santan habis -> plan B sup ayam + telur dadar (galau music) */
export const povSantanHabis: Episode = {
  ...COMMON,
  id: 'PovSantanHabis',
  name: 'POV: santan habis',
  music: MUSIC.galauGitar.file,
  musicStart: MUSIC.galauGitar.start,
  shots: [
    cut(K, 56, 61, KELI, {overlays: [coverTitle('POV', ['SANTAN', 'HABIS...'], 'PLAN B!')]}),
    cut(W, 18, 22.5, PREP, {
      overlays: [{type: 'quote', at: 0.3, lines: [{t: 'POV: nak masak'}, {t: 'lemak cili padi keli salai'}, {t: 'tapi santan habis...', accent: true}]}],
    }),
    cut(W, 110, 114, PREP, {overlays: [{type: 'quote', at: 0.3, lines: [{t: 'Simpan dulu la keli salai'}]}]}),
    cut(W, 160, 163.5, PREP, {
      overlays: [{type: 'quote', at: 0.2, shown: 1, lines: [{t: 'Simpan dulu la keli salai'}, {t: 'nanti kita jumpa lagi', accent: true}]}],
    }),
    cut(M, 2, 5.5, DRIFT, {overlays: [{type: 'quote', at: 0.3, lines: [{t: 'Plan B:'}, {t: 'sup ayam', accent: true}]}], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(M, 300, 303.5, DRIFT, {overlays: [{type: 'quote', at: 0, shown: 2, lines: [{t: 'Plan B:'}, {t: 'sup ayam', accent: true}]}]}),
    cut(D, 48, 51.5, DRIFT, {overlays: [{type: 'quote', at: 0, shown: 2, lines: [{t: 'Plan B:'}, {t: 'sup ayam', accent: true}]}]}),
    cut(T, 6, 9.5, DRIFT, {overlays: [{type: 'quote', at: 0.3, lines: [{t: '+ telur dadar', accent: true}]}], sfx: [{src: 'pop-bubble', at: 0.3, vol: 0.3}]}),
    cut(T, 113, 116.5, DRIFT, {overlays: [{type: 'quote', at: 0, shown: 1, lines: [{t: '+ telur dadar', accent: true}]}]}),
    cut(H, 2, 6.5, DRIFT, {
      overlays: [
        {type: 'quote', at: 0.4, lines: [{t: 'Plan B pun'}, {t: 'sedap rupanya', accent: true}]},
        {type: 'sparkles', x: 520, y: 760, at: 1.2, count: 10, spread: 300},
      ],
      sfx: [{src: 'shimmer', at: 1.2, vol: 0.35}],
    }),
    cut(H, 10, 13.5, DRIFT, {overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

/** 4. Quote video (cook: faces are OK here). Same calm format as the ikan bakar / pes gulai quotes, normal speed. */
const WIDE = 'h191211s.mp4'; // wide shot of the bench + Cooven during the telur dadar (19:12)
const BY = '— MUKMIN MASAK';
const QUOTE = [{t: 'Plan tak jadi pun tak apa.'}, {t: 'Masak apa yang ada,'}, {t: 'tetap sedap.', accent: true}];
export const supAyamQuote: Episode = {
  ...COMMON,
  id: 'SupAyam-Quote',
  name: 'Sup ayam quote',
  music: MUSIC.kampungMalam2.file,
  musicStart: MUSIC.kampungMalam2.start,
  shots: [
    cut(W, 600, 605, {from: {s: 1.2, x: 0.3, y: 0.7}, to: {s: 1.26, x: 0.3, y: 0.7}}, {
      overlays: [{type: 'quote', at: 0.5, lines: QUOTE.slice(0, 1)}],
      sfx: [{src: 'whoosh-soft', at: 0, vol: 0.35}],
    }),
    cut(WIDE, 50, 55, {from: {s: 1.2, x: 0.4, y: 0.6}, to: {s: 1.26, x: 0.4, y: 0.6}}, {
      overlays: [{type: 'quote', at: 0.2, shown: 1, lines: QUOTE.slice(0, 2)}],
    }),
    cut(M, 360, 365, DRIFT, {overlays: [{type: 'quote', at: 0.2, shown: 2, lines: QUOTE}], sfx: [{src: 'shimmer', at: 1.0, vol: 0.3}]}),
    cut(E, 0, 4, DRIFT, {overlays: [{type: 'quote', at: -1, shown: 3, lines: QUOTE}]}),
    cut(H, 2, 7, DRIFT, {overlays: [{type: 'quote', at: -1, shown: 3, lines: QUOTE, by: BY}], sfx: [{src: 'sting-warm', at: 0.3, vol: 0.35}]}),
  ],
};

export const SUP_AYAM = [supAyam, telurDadarBakar, povSantanHabis, supAyamQuote];
