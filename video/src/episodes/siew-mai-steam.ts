import {BRAND, MUSIC} from '../lib/theme';
import type {Episode, Overlay, Shot} from '../lib/types';

/**
 * Cara masak siew mai frozen: steam dalam Food Engine Cooven (one video).
 * Cook's requests: NO fast-forward shots (every shot plays at normal speed, long waits are cut out),
 * shots joined with plain cuts so it feels natural; say "steam" only (no mode, temperature or time on screen).
 * The live recording has speech (other hosts), but the video is music ("Kampung Malam") + SFX only, as usual.
 *
 * L  d162206 (14.5 min, 4K, camera on the pot; 1080x1920 proxy): 0-4 screen "PRE" (not used), 9-20 berwap (panas),
 *    118-143 susun siew mai beku (penyepit), 143-147 tutup, 150-756 steam, 763-768 buka tudung (siap),
 *    775-805 angkat ke pinggan, 814-817 pinggan.
 * C  d160656 (6.5 s, 4K): close-up siew mai masak atas pinggan.
 * IMG img162231 / img162346: the cook's photos; the Cooven screen (temp/time) at the top is zoomed out of frame.
 */
const L = 'd162206.mp4';
const C = 'd160656.mp4';
const IMG1 = 'img162231.jpg';
const IMG2 = 'img162346.jpg';

const CTA = 'Follow saya!';

const POT = {from: {s: 1.08, x: 0.5, y: 0.5}, to: {s: 1.13, x: 0.5, y: 0.5}};
const DRIFT = {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.08, x: 0.5, y: 0.5}};
/** photo: Cooven screen (y < ~0.26) out of frame */
const PLATE_ONLY = {from: {s: 1.36, x: 0.5, y: 1.0}, to: {s: 1.42, x: 0.5, y: 1.0}};

const RECAP: Overlay = {
  type: 'recipe',
  title: 'SIEW MAI FROZEN',
  items: [
    {qty: 'PANAS', name: 'Cooven dulu'},
    {qty: 'SUSUN', name: 'siew mai beku'},
    {qty: 'STEAM', name: 'tutup & tunggu'},
    {qty: 'SIAP', name: 'terus hidang'},
  ],
  note: 'tak payah thaw!',
  cta: CTA,
};

const cut = (src: string, from: number, to: number, extra: Partial<Shot> = {}): Shot => ({
  src,
  from,
  to,
  enter: 'cut',
  zoom: POT,
  ...extra,
});

export const siewMaiSteam: Episode = {
  id: 'SiewMaiSteam',
  series: BRAND,
  name: 'Cara masak siew mai frozen',
  music: MUSIC.kampungMalam.file, // cook's choice
  musicStart: MUSIC.kampungMalam.start,
  musicBed: 0.5,
  clipGain: 0, // music + SFX only
  asmrDuck: 1,
  look: 'premium',
  shots: [
    // HOOK: steamed siew mai close-up
    cut(C, 0.2, 4.4, {
      zoom: DRIFT,
      overlays: [
        {
          type: 'title',
          pos: 'bottom',
          at: 0.2,
          lines: [{t: 'CARA MASAK', size: 72}, {t: 'SIEW MAI FROZEN', hl: true, size: 72}, {t: 'steam je!', marker: true, size: 64}],
        },
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: [{src: 'sting', at: 0, vol: 0.5}, {src: 'impact', at: 0.2, vol: 0.4}, {src: 'shimmer', at: 0.8, vol: 0.4}],
    }),
    cut(L, 9, 12.5, {overlays: [{type: 'step', n: 1, text: 'Panaskan Cooven'}], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(L, 123.5, 128.5, {overlays: [{type: 'step', n: 2, text: 'Susun siew mai beku'}]}),
    cut(L, 137, 141, {overlays: [{type: 'step', n: 2, text: 'Susun siew mai beku', at: -2}]}),
    cut(L, 143, 147, {overlays: [{type: 'step', n: 3, text: 'Tutup, steam'}], sfx: [{src: 'whoosh-soft', at: 1.5, vol: 0.3}]}),
    cut(L, 255, 259, {overlays: [{type: 'step', n: 3, text: 'Tutup, steam', at: -2}]}),
    cut(L, 763, 768, {
      overlays: [{type: 'label', text: 'siap!', x: 520, y: 470, rotate: -4, size: 80, at: 1.2}],
      sfx: [{src: 'ding-sparkle', at: 1.2, vol: 0.35}],
    }),
    cut(L, 775, 781, {overlays: [{type: 'step', n: 4, text: 'Angkat & hidang'}]}),
    // PAYOFF: the cook's photo, screen cropped out
    cut(IMG1, 0, 4.5, {
      zoom: PLATE_ONLY,
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.6, lines: [{t: 'SIEW MAI', size: 90}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 12, spread: 320},
      ],
      sfx: [{src: 'boom', at: 0.6, vol: 0.4}, {src: 'ding-sparkle', at: 0.8, vol: 0.4}],
    }),
    cut(IMG2, 0, 4.5, {
      zoom: PLATE_ONLY,
      overlays: [RECAP],
      sfx: [{src: 'whoosh-med', at: 0, vol: 0.4}, {src: 'sting-warm', at: 0.2, vol: 0.45}],
    }),
  ],
};

export const SIEW_MAI_STEAM = [siewMaiSteam];
