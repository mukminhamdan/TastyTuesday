import {BRAND, MUSIC} from '../lib/theme';
import type {Episode, Overlay, Shot} from '../lib/types';

/**
 * 9 Dec session (files i*): TAUHU GEDIK. From the cook: tauhu stim, atas tauhu = sengkuang, timun, cili hijau,
 * siram kuah rojak, tabur kacang & bawang goreng. Also packed in 2 takeaway boxes (OK to show).
 * Style (9 Dec rules): no Cooven, no recipe, no step captions; title hook -> cooking shots (plain cuts, normal speed)
 * -> SIAP! -> "Komen & follow!". Music + SFX only, no faces.
 *
 * O  i180504 (24.5 min, 4K overhead of the bench; cut-down clip is cropped to the board, 0.62 of the width):
 *    189-259 buka paket tauhu, 600-710 hiris sengkuang (614-625 jadi batang halus), 715-760 timun, 780-800 timun hiris halus, 840-900 cili (885-900 potong halus),
 *    1180-1235 tauhu ke pinggan, 1255-1300 tabur sengkuang & timun, 1305-1340 cili, 1340-1450 siram kuah & tabur (hidangan 2).
 * S  i174223 (19.5 min, steamer pot): 34 tuang air, 402-416 masuk tauhu (dalam bekas), 420-990 stim (berwap),
 *    980-990 buka tudung, 1073-1078 angkat tauhu.
 * C  i180204 (2.5 min): 0-20 tabur hirisan, 20-36 cili hijau, 41-100 siram kuah rojak, 108-114 kacang,
 *    128-150 bawang goreng.
 * F  i180531 (12 s, 4K): hidangan siap (hero).  B  i181320 (12 s, 4K): tauhu dalam 2 bekas bungkus.
 */
const O = 'i180504s.mp4';
const S = 'i174223s.mp4';
const C = 'i180204s.mp4';
const F = 'i180531.mp4';
const B = 'i181320.mp4';

const segs = (ranges: [number, number][]) => (t: number) => {
  let off = 0;
  for (const [a, b] of ranges) {
    if (t >= a && t <= b) return off + (t - a);
    off += b - a;
  }
  throw new Error(`${t}s is not in the cut-down clip`);
};
const SEG: Record<string, (t: number) => number> = {
  [O]: segs([[240, 245], [613, 617], [782, 787], [886, 891], [1199, 1204], [1259, 1264], [1304, 1309]]),
  [S]: segs([[33, 38], [408, 414], [980, 986], [1072, 1078]]),
  [C]: segs([[0, 5], [23, 28], [41, 48], [53, 58], [107, 113], [129, 136]]),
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

export const tauhuGedik: Episode = {
  series: BRAND,
  musicBed: 0.5,
  clipGain: 0,
  asmrDuck: 1,
  look: 'pro', // footage graded with scripts/grade.py
  id: 'TauhuGedik',
  name: 'Tauhu gedik',
  music: MUSIC.kampungMalam.file,
  musicStart: 28, // 28-87 s, inside safeUntil 88
  shots: [
    cut(F, 1, 5.5, DRIFT, {
      overlays: [
        {type: 'title', pos: 'center', at: 0.2, lines: [
          // same look as the IG grid covers (Thumbnail): marker kicker, big white title, yellow sticker
          {t: 'Jom buat', marker: true, color: '#FFC93C', size: 110},
          {t: 'TAUHU', size: 150},
          {t: 'GEDIK', size: 150},
          {t: 'KUAH ROJAK!', hl: true, size: 80},
        ]},
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: HOOK_SFX,
    }),
    cut(O, 240.5, 243.5, DRIFT, {sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    // hiris halus (cook asked for the fine-cutting moments): sengkuang, timun, cili
    cut(O, 613.6, 616.9, DRIFT),
    cut(O, 782.5, 785.8, DRIFT),
    cut(O, 886.5, 889.8, DRIFT),
    cut(S, 409, 412.5, DRIFT, {sfx: [{src: 'pop-bubble', at: 1.0, vol: 0.3}]}),
    cut(S, 981, 985, DRIFT, {sfx: [{src: 'whoosh-soft', at: 0.3, vol: 0.3}]}),
    cut(S, 1074, 1077.9, DRIFT),
    cut(O, 1199.5, 1202.5, DRIFT),
    cut(O, 1259.5, 1262.5, DRIFT),
    cut(C, 1, 4, DRIFT),
    cut(C, 23.5, 26.5, DRIFT),
    cut(C, 42, 46, DRIFT, {sfx: [{src: 'pop-bubble', at: 1.5, vol: 0.3}]}),
    cut(C, 108, 111, DRIFT),
    cut(C, 131, 134.5, DRIFT, {sfx: [{src: 'shimmer', at: 0.8, vol: 0.3}]}),
    cut(F, 6, 10.5, {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.2, x: 0.5, y: 0.5}}, {
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.5, lines: [{t: 'TAUHU GEDIK', size: 96}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.7, count: 12, spread: 320},
      ],
      sfx: [{src: 'boom', at: 0.5, vol: 0.4}, {src: 'ding-sparkle', at: 0.7, vol: 0.4}],
    }),
    cut(B, 2, 5.5, DRIFT, {overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

export const TAUHU_GEDIK = [tauhuGedik];
