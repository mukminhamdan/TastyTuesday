import {BRAND, MUSIC} from '../lib/theme';
import type {Episode, Overlay} from '../lib/types';

/**
 * One pot creamy pasta dalam Food Engine Cooven (one video only, cook's request).
 * From the cook: bawang putih, ayam, sikit minyak, chicken stock, garam, air, cooking cream; no topping; no Cooven mode/time;
 * kids eating: 2-3 shots of them taking a bite, faces OK.
 * No speech in either clip: text + music + SFX only.
 *
 * L  p193741 (23.8 min, 4K, fixed camera over the Cooven pot; 1080x1920 proxy):
 *    10-15 susun spageti, 22-40 ayam + bawang putih, 112-124 cendawan, 147 minyak/chicken stock/garam (one seasoning moment, not separable on camera), 176-196 tuang air,
 *    300-505 tudung tertutup, 506-545 gaul (penyepit), 745-765 tuang cooking cream, 766-832 gaul,
 *    880-1040 tutup lagi, 1140-1225 gaul, sos creamy (1209-1219 angkat spageti), 1246-1310 hidang ke pinggan.
 * K  p194200 (25 s, 4K proxy): anak-anak makan. 12.5-15 pinggan + garfu, 8.9-9.65 anak perempuan suap pasta (before: cups in frame, after: camera pans away),
 *    21-23.4 close-up anak lelaki hirup spageti (cook later allowed faces).
 */
const L = 'p193741.mp4';
const K = 'p194200.mp4';

const CTA = 'Follow saya!'; // cook: CTA is just follow

const POT = {from: {s: 1.25, x: 0.5, y: 0.42}, to: {s: 1.3, x: 0.5, y: 0.42}};
const POT_CLOSE = {from: {s: 1.5, x: 0.5, y: 0.42}, to: {s: 1.6, x: 0.5, y: 0.4}};
const COUNTER = {from: {s: 1.2, x: 0.5, y: 0.62}, to: {s: 1.26, x: 0.5, y: 0.62}};
/** kids clip: plate, fork and hands only - faces stay above the frame */
const HANDS = {from: {s: 3.0, x: 0.56, y: 0.63}, to: {s: 3.1, x: 0.56, y: 0.63}}; // tight on the plate: no cups / plastic bag

const RECAP: Overlay = {
  type: 'recipe',
  title: 'ONE POT CREAMY PASTA',
  items: [
    {qty: 'SUSUN', name: 'spageti'},
    {qty: 'MASUK', name: 'ayam & bawang putih'},
    {qty: 'MASUK', name: 'cendawan'},
    {qty: 'MASUK', name: 'minyak, stock, garam'},
    {qty: 'MASUK', name: 'air'},
    {qty: 'TUTUP', name: 'masak, gaul'},
    {qty: 'GAUL', name: 'cooking cream'},
  ],
  note: 'satu periuk je!',
  cta: CTA,
};

const step = (n: number, text: string, speed?: string, at?: number): Overlay[] => [
  {type: 'step', n, text, at},
  ...(speed ? [{type: 'speed' as const, label: speed}] : []),
];

export const creamyPasta: Episode = {
  id: 'CreamyPasta',
  series: BRAND,
  name: 'One pot creamy pasta',
  music: MUSIC.kampungMalam.file, // the cook's latest song choice
  musicStart: MUSIC.kampungMalam.start,
  musicBed: 0.5,
  clipGain: 0, // no speech; music + SFX only
  asmrDuck: 1,
  look: 'premium',
  shots: [
    // HOOK: creamy spaghetti lifted from the pot
    {
      src: L,
      from: 1209,
      to: 1219,
      rate: 2,
      enter: 'cut',
      zoom: POT_CLOSE,
      overlays: [
        {
          type: 'title',
          pos: 'bottom',
          at: 0.2,
          lines: [{t: 'ONE POT', size: 84}, {t: 'CREAMY PASTA', hl: true, size: 84}, {t: 'Food Engine Cooven', marker: true, size: 60}],
        },
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: [{src: 'sting', at: 0, vol: 0.5}, {src: 'impact', at: 0.2, vol: 0.4}, {src: 'shimmer', at: 0.8, vol: 0.4}],
    },
    {src: L, from: 8, to: 18, rate: 3, enter: 'glitch', zoom: POT, overlays: step(1, 'Susun spageti', '3x')},
    {
      src: L,
      from: 22,
      to: 40,
      rate: 5,
      enter: 'zoom',
      zoom: POT,
      overlays: step(2, 'Masuk ayam & bawang putih', '5x'),
      sfx: [{src: 'pop-bubble', at: 1.2, vol: 0.3}],
    },
    {src: L, from: 112, to: 124, rate: 3, enter: 'zoom', zoom: POT, overlays: step(3, 'Masuk cendawan', '3x')},
    {
      src: L,
      from: 145,
      to: 157,
      rate: 3,
      enter: 'zoom',
      zoom: POT,
      overlays: step(4, 'Minyak, chicken stock & garam', '3x'),
      sfx: [{src: 'pop-bubble', at: 0.7, vol: 0.3}],
    },
    {
      src: L,
      from: 176,
      to: 196,
      rate: 5,
      enter: 'zoom',
      zoom: POT,
      overlays: step(5, 'Masuk air', '5x'),
      sfx: [{src: 'pop-bubble', at: 0.8, vol: 0.3}],
    },
    {
      src: L,
      from: 300,
      to: 505,
      rate: 60,
      enter: 'zoom',
      zoom: POT,
      overlays: step(6, 'Tutup, masak', '60x'),
      sfx: [{src: 'clock-fast', at: 0, vol: 0.2}],
    },
    {src: L, from: 506, to: 545, rate: 10, enter: 'zoom', zoom: POT, overlays: step(7, 'Gaul', '10x')},
    {
      src: L,
      from: 745,
      to: 765,
      rate: 5,
      enter: 'zoom',
      zoom: POT,
      overlays: step(8, 'Masuk cooking cream', '5x'),
      sfx: [{src: 'pop-bubble', at: 0.8, vol: 0.3}],
    },
    {src: L, from: 1140, to: 1206, rate: 16, enter: 'zoom', zoom: POT, overlays: step(9, 'Gaul sampai creamy', '16x')},
    {src: L, from: 1246, to: 1310, rate: 16, enter: 'zoom', zoom: COUNTER, overlays: step(10, 'Hidang', '16x')},
    // the kids eating (cook: faces are fine now): plate close-up, then two "suap" moments
    {
      src: K,
      from: 12.5,
      to: 15,
      enter: 'cut',
      zoom: HANDS,
      overlays: [{type: 'label', text: 'jom makan!', x: 520, y: 470, rotate: -4, size: 72, at: 0.4}],
      sfx: [{src: 'ding-sparkle', at: 0.4, vol: 0.35}],
    },
    {
      src: K,
      from: 8.9,
      to: 9.65,
      rate: 0.5, // the camera pans away after 9.7 s; slow-mo on the bite
      enter: 'cut',
      zoom: {from: {s: 2.1, x: 0.32, y: 0.26}, to: {s: 2.2, x: 0.32, y: 0.26}}, // girl + her plate only (cook: hide the messy table)
      sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}],
    },
    {
      src: K,
      from: 21,
      to: 23.4,
      enter: 'cut',
      zoom: {from: {s: 1.8, x: 0.5, y: 0.1}, to: {s: 1.88, x: 0.5, y: 0.1}}, // face + plate, cups out
      overlays: [{type: 'label', text: 'slurrp!', x: 700, y: 470, rotate: -4, size: 76, at: 0.5}],
      sfx: [{src: 'pop-bubble', at: 0.5, vol: 0.35}],
    },
    {
      src: L,
      from: 1290,
      to: 1306,
      rate: 4,
      enter: 'cut',
      zoom: COUNTER,
      overlays: [RECAP],
      sfx: [{src: 'whoosh-med', at: 0, vol: 0.4}, {src: 'sting-warm', at: 0.2, vol: 0.45}],
    },
  ],
};

export const CREAMY_PASTA = [creamyPasta];
