import {BRAND, MUSIC} from '../lib/theme';
import type {Episode, Overlay, Shot} from '../lib/types';

/**
 * Big Mac puff pastry, two videos (cook's choice): 1) prep (sauce, patty, wrap, freeze), 2) bake in the Food Engine Cooven.
 * From the cook: sauce = mayonis, mustard, jeruk timun (kisar), bawang (kisar), sos cili; patty beli siap (grilled in the
 * Cooven); inside = patty + sos + keju; eggwash before baking; the boxed ones are frozen, can also bake straight away.
 * Same style as the recent videos: NO fast-forward, plain cuts, Kampung Malam, CTA "Follow saya!", music + SFX only.
 *
 * S  g164150 (8.7 min, top-down bowl): 40-60 mayonis, 64-72 mustard, 192-224 kisar jeruk timun, 232-248 masuk,
 *    336-376 kisar bawang, 392-402 masuk, 422-426 sos cili, 440-460 gaul, (404-416, 434-438, 466-492 other items, not
 *    named), 494-520 gaul sampai sebati.
 * G  g173954 (8.9 min, 4K, grill pan): 8-16 alas kertas, 18-30 susun patty, 32-320 grill (heater light flickers),
 *    328-352 dibalik/ditekan, 360-528 grill lagi.  P g174217 (42 s, 4K): angkat patty siap.
 * T  g173328 (4 min): puff pastry cair atas pinggan, 88-100 pindah ke papan.  C g173841 (4.8 min): 4-25 potong 4.
 * W  g174413 (11.3 min, wide; faces at the top at ~90/150/370/560 s, framed out): 405-410 letak patty, 415-425 sos,
 *    455-465 keju, 505-520 tutup, 530-600 tekan tepi, 605-615 garpu, 620-650 masuk bekas.
 * B  g183457 (14.8 min, 4K): 0-30 pastry atas kertas, 62-66 toreh pangkah, 75-82 & 97-107 sapu eggwash, 167-181 masuk Cooven,
 *    182-555 bakar, 560-575 toreh lagi, 580-810 bakar, 815-840 siap, 850-875 atas papan, 880-885 pinggan.
 */
const S = 'g164150.mp4';
const G = 'g173954.mp4';
const C = 'g173841.mp4';
const W = 'g174413.mp4';
const B = 'g183457.mp4';

const CTA_TITLE: Overlay = {type: 'title', pos: 'bottom', at: 0.3, lines: [{t: 'Follow saya!', hl: true, size: 96}]};
const HOOK_SFX = [{src: 'sting', at: 0, vol: 0.5}, {src: 'impact', at: 0.2, vol: 0.4}, {src: 'shimmer', at: 0.8, vol: 0.4}];

// framings (source fractions; visible region = [f - f/s, f + (1 - f)/s])
const DRIFT = {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.08, x: 0.5, y: 0.5}};
const BOWL = {from: {s: 1.15, x: 0.5, y: 0.6}, to: {s: 1.2, x: 0.5, y: 0.6}};
const BOARD = {from: {s: 1.6, x: 0.37, y: 0.93}, to: {s: 1.66, x: 0.37, y: 0.93}}; // pastry sheet, Cooven out of frame
/** wrapping area on the left of the board; faces (top of frame) kept out */
const WRAP = {from: {s: 2.3, x: 0.09, y: 0.71}, to: {s: 2.4, x: 0.09, y: 0.71}};

const cut = (src: string, from: number, to: number, zoom: Shot['zoom'], extra: Partial<Shot> = {}): Shot => ({
  src,
  from,
  to,
  enter: 'cut',
  zoom,
  ...extra,
});
const step = (n: number, text: string, at?: number): Overlay => ({type: 'step', n, text, at});
const COMMON = {series: BRAND, musicBed: 0.5, clipGain: 0, asmrDuck: 1, look: 'premium' as const};

/** 1. Prep: sauce, patty, wrap, freeze */
export const bigMacPrep: Episode = {
  ...COMMON,
  id: 'BigMacPrep',
  name: 'Big Mac puff pastry: prep frozen',
  music: MUSIC.kampungMalam.file,
  musicStart: 1,
  shots: [
    cut(B, 880, 884.5, DRIFT, {
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.2, lines: [{t: 'BIG MAC', size: 110}, {t: 'PUFF PASTRY', hl: true, size: 90}, {t: 'prep frozen', marker: true, size: 60}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: HOOK_SFX,
    }),
    // sauce
    cut(S, 44, 46.5, BOWL, {overlays: [step(1, 'Mayonis & mustard')], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(S, 64, 67, BOWL, {overlays: [step(1, 'Mayonis & mustard', -2.5)]}),
    cut(S, 200, 203.5, BOWL, {overlays: [step(2, 'Jeruk timun, kisar')]}),
    cut(S, 396, 399.5, BOWL, {overlays: [step(3, 'Bawang, kisar')]}),
    cut(S, 422, 425.5, BOWL, {overlays: [step(4, 'Sos cili')], sfx: [{src: 'pop-bubble', at: 1.5, vol: 0.3}]}),
    cut(S, 512, 516, BOWL, {
      overlays: [step(5, 'Gaul rata'), {type: 'label', text: 'sos siap!', x: 520, y: 470, rotate: -4, size: 76, at: 1.6}],
      sfx: [{src: 'ding-sparkle', at: 1.6, vol: 0.35}],
    }),
    // patty
    cut(G, 20, 24, DRIFT, {overlays: [step(6, 'Grill patty dalam Cooven')], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(G, 400, 403.5, DRIFT, {overlays: [step(6, 'Grill patty dalam Cooven', -4)]}),
    // pastry + wrap
    cut(C, 9, 12.5, BOARD, {overlays: [step(7, 'Potong puff pastry')]}),
    cut(W, 405, 408.5, WRAP, {overlays: [step(8, 'Patty, sos & keju')]}),
    cut(W, 456, 460, WRAP, {overlays: [step(8, 'Patty, sos & keju', -3.5)], sfx: [{src: 'pop-bubble', at: 1.5, vol: 0.3}]}),
    cut(W, 508, 512, WRAP, {overlays: [step(9, 'Tutup, tekan tepi')]}),
    cut(W, 605, 609, WRAP, {overlays: [step(9, 'Tutup, tekan tepi', -4)]}),
    cut(W, 620, 623, WRAP, {
      overlays: [step(10, 'Simpan dalam freezer')],
      sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}],
    }),
    cut(W, 645, 648.5, WRAP, {overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

/** 2. Bake in the Cooven */
export const bigMacBakar: Episode = {
  ...COMMON,
  id: 'BigMacBakar',
  name: 'Big Mac puff pastry: bakar',
  music: MUSIC.kampungMalam.file,
  musicStart: 128, // prep uses 1-62
  shots: [
    cut(B, 818, 822.5, DRIFT, {
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.2, lines: [{t: 'BIG MAC', size: 110}, {t: 'PUFF PASTRY', hl: true, size: 90}, {t: 'bakar guna Cooven', marker: true, size: 56}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: HOOK_SFX,
    }),
    cut(B, 61, 66, DRIFT, {overlays: [step(1, 'Toreh pangkah')], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(B, 75, 80, DRIFT, {overlays: [step(2, 'Sapu eggwash')]}),
    cut(B, 177, 181, DRIFT, {overlays: [step(3, 'Masuk Cooven')]}),
    cut(B, 186, 190, DRIFT, {overlays: [step(3, 'Masuk Cooven', -5)], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(B, 566, 571, DRIFT, {overlays: [step(4, 'Toreh lagi, sambung bakar')]}),
    cut(B, 586, 590, DRIFT, {overlays: [step(4, 'Toreh lagi, sambung bakar', -5)]}),
    cut(B, 826, 830, DRIFT, {
      overlays: [{type: 'label', text: 'kembang!', x: 520, y: 470, rotate: -4, size: 80, at: 1}],
      sfx: [{src: 'ding-sparkle', at: 1, vol: 0.35}],
    }),
    cut(B, 856, 860, DRIFT, {overlays: [step(5, 'Angkat')]}),
    cut(B, 880.5, 885, {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.12, x: 0.5, y: 0.45}}, {
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.5, lines: [{t: 'BIG MAC PUFF', size: 84}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.7, count: 12, spread: 320},
      ],
      sfx: [{src: 'boom', at: 0.5, vol: 0.4}, {src: 'ding-sparkle', at: 0.7, vol: 0.4}],
    }),
    cut(B, 832, 835.5, DRIFT, {overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

export const BIG_MAC = [bigMacPrep, bigMacBakar];
