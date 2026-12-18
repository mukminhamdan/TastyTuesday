import {BRAND, MUSIC} from '../lib/theme';
import type {Episode, Overlay, Shot} from '../lib/types';

/**
 * 18 Dec session (file video_20261218_181404 = j181404, 15 min, 4K portrait, one static camera in front of the pot):
 * MASAK LEMAK CILI PADI KELI SALAI & DAUN SELOM.
 * Style (9 Dec rules): no Cooven, no recipe, no step captions; cover-style title hook -> cooking shots (plain cuts,
 * normal speed) -> SIAP! -> "Komen & follow!". Music + SFX only, no faces (8:10, 9:40, 12:50 show the cook's face: avoided).
 *
 * Raw log (s): 0-15 cili padi + pinggan daun selom/keli; 20-50 masuk cili padi dalam pengisar tangan; 45-130 kisar;
 * 135-140 buka pengisar; 140-147 tuang pes ke periuk (berwap); 175-200 kacau / tuang air; 220-240 simpul daun, potong batang;
 * 300-304 gunting kotak santan; 309-316 tuang santan; 336 kotak Kara; 342-347 masuk keli salai; 445-451 garam;
 * 549-553 daun selom; 615-760 tudung; 762-766 buka tudung berwap; 770-800 kacau; 836-888 cedok ke mangkuk; 889-896 mangkuk siap.
 *
 * Second camera VID_20261218_183012 = k183012 (14.9 min, 4K, close over the pot; same cook, about 65-80 s earlier than j):
 * 71-75 tuang pes (berdesis, berwap), 104-112 air + kacau, 146 daun kunyit, 165 serai, 188 ?, 236-245 tuang santan,
 * 270-285 keli salai, 476-482 daun selom, 550-690 tudung kaca berwap, 690 buka tudung, 758-762 cedok keli, 777-781 cedok kuah,
 * 871-893 mangkuk siap (close-up; 878-881 siram kuah atas keli).
 *
 * Cut-down clips (scratch cutj.sh, crop of the 4K frame -> 1080x1920, graded with grade.py --preset pro):
 *  D j_d: board crop x0 y2098 980x1742.
 *  K k_p: overhead pot x270 y0 1890x3360.   KB k_b: bowl close-up, full frame.
 *  D2 j_d2: board + plate x300 y1707 1200x2133.
 */
const D = 'j_d.mp4';
const D2 = 'j_d2.mp4';
const K = 'k_p.mp4';
const KB = 'k_b.mp4';

const segs = (ranges: [number, number][]) => (t: number) => {
  let off = 0;
  for (const [a, b] of ranges) {
    if (t >= a && t <= b) return off + (t - a);
    off += b - a;
  }
  throw new Error(`${t}s is not in the cut-down clip`);
};
const SEG: Record<string, (t: number) => number> = {
  [D]: segs([[29.5, 33.5], [44.5, 49], [135.5, 139], [221.5, 226], [300.5, 304.5]]),
  [D2]: segs([[0.5, 4]]), // front camera: board shots only
  [K]: segs([[70, 75.5], [145, 149], [235, 241.5], [269.5, 276], [475.5, 482.5], [485.5, 490], [684.5, 691], [758, 763]]),
  [KB]: segs([[871, 875], [877, 889]]),
};

const CTA_TITLE: Overlay = {type: 'title', pos: 'bottom', at: 0.3, lines: [{t: 'Komen & follow!', hl: true, size: 92}]};
const HOOK_SFX = [{src: 'sting', at: 0, vol: 0.5}, {src: 'impact', at: 0.2, vol: 0.4}, {src: 'shimmer', at: 0.8, vol: 0.4}];
const DRIFT = {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.08, x: 0.5, y: 0.5}};

const cut = (src: string, from: number, to: number, zoom: Shot['zoom'], extra: Partial<Shot> = {}): Shot => ({
  src,
  from: SEG[src] ? SEG[src](from) : from,
  to: SEG[src] ? SEG[src](to) : to,
  enter: 'cut',
  zoom,
  ...extra,
});

export const masakLemakKeli: Episode = {
  series: BRAND,
  musicBed: 0.5,
  clipGain: 0,
  asmrDuck: 1,
  look: 'pro', // footage graded with scripts/grade.py
  id: 'MasakLemakKeli',
  name: 'Masak lemak cili padi keli salai & daun selom',
  music: MUSIC.kampungMalam.file,
  musicStart: 20, // 20-77 s, inside safeUntil 88
  shots: [
    cut(KB, 871.3, 874.5, DRIFT, {
      overlays: [
        {type: 'title', pos: 'center', at: 0.2, lines: [
          // same look as the IG grid covers (Thumbnail): marker kicker, big white title, yellow sticker
          {t: 'Jom buat', marker: true, color: '#FFC93C', size: 110},
          {t: 'MASAK LEMAK', size: 130},
          {t: 'KELI SALAI', size: 130},
          {t: 'CILI PADI & DAUN SELOM', hl: true, size: 62},
        ]},
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: HOOK_SFX,
    }),
    cut(D2, 0.6, 2.9, DRIFT, {sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(D, 29.8, 32.2, DRIFT),
    cut(D, 45.8, 48.4, DRIFT),
    cut(K, 70.8, 75, DRIFT, {sfx: [{src: 'whoosh-soft', at: 0.6, vol: 0.3}]}), // pes masuk, berdesis
    cut(D, 222.5, 225.1, DRIFT),
    cut(K, 145.6, 148.2, DRIFT),
    cut(D, 301.2, 303.8, DRIFT),
    cut(K, 235.7, 240.6, DRIFT), // tuang santan
    cut(K, 270, 275, DRIFT, {sfx: [{src: 'pop-bubble', at: 1.2, vol: 0.3}]}), // keli salai
    cut(K, 476, 481, DRIFT), // daun selom
    cut(K, 486, 489, DRIFT),
    cut(K, 686, 690.8, DRIFT, {sfx: [{src: 'whoosh-soft', at: 3.9, vol: 0.3}]}), // tudung berwap -> buka
    cut(K, 758.3, 762.5, DRIFT),
    cut(KB, 877.5, 882.3, {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.12, x: 0.5, y: 0.5}}, {
      overlays: [
        {type: 'title', pos: 'top', at: 1.2, lines: [{t: 'MASAK LEMAK', size: 96}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 520, y: 1100, at: 1.4, count: 12, spread: 320},
      ],
      sfx: [{src: 'boom', at: 1.2, vol: 0.4}, {src: 'ding-sparkle', at: 1.4, vol: 0.4}],
    }),
    cut(KB, 884, 888, DRIFT, {overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

export const MASAK_LEMAK_KELI = [masakLemakKeli];
