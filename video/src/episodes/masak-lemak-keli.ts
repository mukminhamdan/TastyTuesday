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
 * Cut-down clips (scratch cutj.sh, crop of the 4K frame -> 1080x1920, graded with grade.py --preset pro):
 *  P j_p: pot crop x540 y1560 900x1600.   D j_d: board crop x0 y2098 980x1742.
 *  D2 j_d2: board + plate x300 y1707 1200x2133.   B j_b: final bowl x0 y2500 680x1209.
 */
const P = 'j_p.mp4';
const D = 'j_d.mp4';
const D2 = 'j_d2.mp4';
const B = 'j_b.mp4';

const segs = (ranges: [number, number][]) => (t: number) => {
  let off = 0;
  for (const [a, b] of ranges) {
    if (t >= a && t <= b) return off + (t - a);
    off += b - a;
  }
  throw new Error(`${t}s is not in the cut-down clip`);
};
const SEG: Record<string, (t: number) => number> = {
  [P]: segs([[140.5, 146.5], [308.5, 316.5], [341.5, 347.5], [445.5, 451], [548.5, 553.5], [555.5, 560], [761.5, 767], [769.5, 774], [835.5, 841]]),
  [D]: segs([[29.5, 33.5], [44.5, 49], [135.5, 139], [221.5, 226], [300.5, 304.5]]),
  [D2]: segs([[0.5, 4]]),
  [B]: segs([[889.5, 896.6]]),
};

const CTA_TITLE: Overlay = {type: 'title', pos: 'bottom', at: 0.3, lines: [{t: 'Komen & follow!', hl: true, size: 92}]};
const HOOK_SFX = [{src: 'sting', at: 0, vol: 0.5}, {src: 'impact', at: 0.2, vol: 0.4}, {src: 'shimmer', at: 0.8, vol: 0.4}];
const DRIFT = {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.08, x: 0.5, y: 0.5}};
/** pot shots: the crop keeps the whole pot; push in a little towards the rim where the hands work */
const POT = {from: {s: 1.12, x: 0.5, y: 0.36}, to: {s: 1.18, x: 0.5, y: 0.36}};
const POT_HIGH = {from: {s: 1.08, x: 0.5, y: 0.25}, to: {s: 1.14, x: 0.5, y: 0.25}};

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
    cut(B, 893.5, 896.5, {from: {s: 1.12, x: 0.45, y: 0.6}, to: {s: 1.2, x: 0.45, y: 0.6}}, {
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
    cut(D2, 0.6, 3.1, DRIFT, {sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(D, 29.6, 32.3, DRIFT),
    cut(D, 45.5, 48.5, DRIFT),
    cut(P, 142.5, 146.3, POT_HIGH, {sfx: [{src: 'whoosh-soft', at: 0.6, vol: 0.3}]}),
    cut(D, 222.3, 225.3, DRIFT),
    cut(D, 301, 304.3, DRIFT),
    cut(P, 309.5, 314, POT),
    cut(P, 342.5, 346.5, POT, {sfx: [{src: 'pop-bubble', at: 1.2, vol: 0.3}]}),
    cut(P, 446.5, 450, POT),
    cut(P, 549, 553, POT),
    cut(P, 762.3, 766, POT_HIGH, {sfx: [{src: 'whoosh-soft', at: 0.3, vol: 0.3}]}),
    cut(P, 770, 773.8, POT, {sfx: [{src: 'pop-bubble', at: 1.0, vol: 0.3}]}),
    cut(P, 836.5, 840.9, POT_HIGH),
    cut(B, 889.6, 894, {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.15, x: 0.45, y: 0.58}}, {
      overlays: [
        {type: 'title', pos: 'top', at: 1.2, lines: [{t: 'MASAK LEMAK', size: 96}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 420, y: 1100, at: 1.4, count: 12, spread: 320},
      ],
      sfx: [{src: 'boom', at: 1.2, vol: 0.4}, {src: 'ding-sparkle', at: 1.4, vol: 0.4}],
    }),
    cut(B, 894, 896.55, {from: {s: 1.15, x: 0.45, y: 0.58}, to: {s: 1.22, x: 0.45, y: 0.58}}, {
      overlays: [CTA_TITLE],
      sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}],
    }),
  ],
};

export const MASAK_LEMAK_KELI = [masakLemakKeli];
