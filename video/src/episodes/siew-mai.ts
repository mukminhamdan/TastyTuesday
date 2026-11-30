import {BRAND, MUSIC} from '../lib/theme';
import type {Episode, Overlay} from '../lib/types';

/**
 * Siew mai frozen (meal prep), one video only. From the cook: ayam; kisar lobak merah, bawang putih, bawang merah,
 * cendawan; telur, tepung jagung, lada hitam, minyak bijan. No cooking/steaming shown or mentioned (cook's request).
 * No speech: text + music ("Kampung Malam") + SFX only.
 *
 * L  n210703 (15 min, 4K, fixed camera over a wooden board; 1080x1920 proxy):
 *    10-95 kisar sayur (pengisar kecil), 100-226 masuk ke ayam + gaul, 240-346 telur, tepung jagung, perasa + gaul,
 *    365-445 masuk inti dalam plastik, 505-680 alas kulit dalam acuan ais, 700-835 picit inti, 840-896 acuan penuh.
 * S  n224513 (2.3 min, 4K): 0-15 acuan beku, 15-65 keluarkan siew mai beku, 70-135 susun dalam bekas + tutup.
 * IMG img225649: the cook's photo of the trays + boxes (9:16).
 */
const L = 'n210703.mp4';
const S = 'n224513.mp4';
const IMG = 'img225649.jpg';

const CTA = 'Follow saya!';

const BOWL = {from: {s: 1.3, x: 0.4, y: 0.55}, to: {s: 1.36, x: 0.4, y: 0.55}};
const CHOP = {from: {s: 1.35, x: 0.3, y: 0.5}, to: {s: 1.42, x: 0.3, y: 0.5}};
const TRAY = {from: {s: 1.25, x: 0.5, y: 0.58}, to: {s: 1.3, x: 0.5, y: 0.58}};
const HAND4K = {from: {s: 1.05, x: 0.5, y: 0.5}, to: {s: 1.1, x: 0.5, y: 0.5}};
const PHOTO_TOUR = [
  {s: 1.0, x: 0.5, y: 0.5},
  {s: 1.45, x: 0.3, y: 0.3},
  {s: 1.45, x: 0.5, y: 0.65},
  {s: 1.0, x: 0.5, y: 0.5},
];

const RECAP: Overlay = {
  type: 'recipe',
  title: 'SIEW MAI FROZEN',
  items: [
    {qty: 'KISAR', name: 'lobak, bawang, cendawan'},
    {qty: 'GAUL', name: 'ayam'},
    {qty: 'MASUK', name: 'telur & tepung jagung'},
    {qty: 'MASUK', name: 'lada hitam'},
    {qty: 'MASUK', name: 'minyak bijan'},
    {qty: 'ISI', name: 'kulit wonton'},
    {qty: 'BEKU', name: 'simpan dalam bekas'},
  ],
  cta: CTA,
};

const step = (n: number, text: string, speed?: string, at?: number): Overlay[] => [
  {type: 'step', n, text, at},
  ...(speed ? [{type: 'speed' as const, label: speed}] : []),
];
const list = (lines: string[]): Overlay => ({
  type: 'title',
  pos: 'top',
  at: 0.3,
  lines: lines.map((t) => ({t, marker: true, size: 60})),
});

export const siewMai: Episode = {
  id: 'SiewMai',
  series: BRAND,
  name: 'Siew mai frozen',
  music: MUSIC.kampungMalam.file, // cook's choice
  musicStart: MUSIC.kampungMalam.start,
  musicBed: 0.5,
  clipGain: 0, // no speech; music + SFX only
  asmrDuck: 1,
  look: 'premium',
  shots: [
    // HOOK: the cook's photo of the finished trays + boxes
    {
      src: IMG,
      from: 0,
      to: 3.4,
      enter: 'cut',
      zoom: {from: {s: 1.0, x: 0.5, y: 0.5}, to: {s: 1.1, x: 0.5, y: 0.45}},
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.2, lines: [{t: 'SIEW MAI FROZEN', size: 82}, {t: 'BUAT SENDIRI!', hl: true, size: 80}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: [{src: 'sting', at: 0, vol: 0.5}, {src: 'impact', at: 0.2, vol: 0.4}, {src: 'shimmer', at: 0.8, vol: 0.4}],
    },
    {
      src: L,
      from: 10,
      to: 95,
      rate: 22,
      enter: 'glitch',
      zoom: CHOP,
      overlays: [...step(1, 'Kisar sayur', '22x'), list(['lobak merah', 'bawang putih', 'bawang merah', 'cendawan'])],
    },
    {src: L, from: 100, to: 226, rate: 32, enter: 'zoom', zoom: BOWL, overlays: step(2, 'Gaul dengan ayam', '32x')},
    {
      src: L,
      from: 240,
      to: 346,
      rate: 27,
      enter: 'zoom',
      zoom: BOWL,
      overlays: [...step(3, 'Masuk bahan lain, gaul', '27x'), list(['telur', 'tepung jagung', 'lada hitam', 'minyak bijan'])],
      sfx: [{src: 'pop-bubble', at: 0.6, vol: 0.3}],
    },
    {src: L, from: 365, to: 445, rate: 20, enter: 'zoom', zoom: BOWL, overlays: step(4, 'Masuk inti dalam plastik', '20x')},
    {src: L, from: 505, to: 680, rate: 44, enter: 'zoom', zoom: TRAY, overlays: step(5, 'Alas kulit wonton', '44x')},
    {
      src: L,
      from: 700,
      to: 835,
      rate: 34,
      enter: 'zoom',
      zoom: TRAY,
      overlays: step(6, 'Picit inti', '34x'),
      sfx: [{src: 'pop-bubble', at: 1.5, vol: 0.3}],
    },
    {src: L, from: 838, to: 870, rate: 8, enter: 'cut', zoom: TRAY, overlays: [{type: 'label', text: 'siap!', x: 520, y: 470, rotate: -4, size: 76, at: 0.6}], sfx: [{src: 'ding-sparkle', at: 0.6, vol: 0.35}]},
    {src: S, from: 15, to: 65, rate: 12, enter: 'zoom', zoom: HAND4K, overlays: step(7, 'Bekukan, keluarkan', '12x')},
    {src: S, from: 70, to: 135, rate: 16, enter: 'zoom', zoom: HAND4K, overlays: step(8, 'Simpan dalam bekas', '16x')},
    // PAYOFF: slow tour over the photo
    {
      src: IMG,
      from: 0,
      to: 5,
      enter: 'zoom',
      zoom: {from: PHOTO_TOUR[0], to: PHOTO_TOUR[PHOTO_TOUR.length - 1], path: PHOTO_TOUR},
      overlays: [
        {type: 'title', pos: 'bottom', at: 3.4, lines: [{t: 'SIEW MAI FROZEN', size: 82}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 520, y: 760, at: 3.6, count: 12, spread: 320},
      ],
      sfx: [{src: 'riser-1s', at: 0.2, vol: 0.25}, {src: 'boom', at: 3.4, vol: 0.45}, {src: 'ding-sparkle', at: 3.6, vol: 0.4}],
    },
    {
      src: S,
      from: 125,
      to: 136,
      rate: 2.5,
      enter: 'cut',
      zoom: HAND4K,
      overlays: [RECAP],
      sfx: [{src: 'whoosh-med', at: 0, vol: 0.4}, {src: 'sting-warm', at: 0.2, vol: 0.45}],
    },
  ],
};

export const SIEW_MAI = [siewMai];
