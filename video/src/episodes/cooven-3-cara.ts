import {BRAND, MUSIC} from '../lib/theme';
import type {Episode, Overlay, Shot} from '../lib/types';

/**
 * "1 gadget, 3 cara" (separate video, cook's idea): the same Food Engine Cooven used as an OVEN (kek pisang, roti),
 * then to DEHYDRATE (sundried tomato), and now to DEEP FRY (cekodok). Ends with the question
 * "Ada tak gadget lain boleh buat macam ni?". No mode / temperature / time on screen. No fast-forward, plain cuts.
 * Clips reused from kek-roti-tomato.ts and cekodok.ts (e201724c = e201724 from 30 s).
 */
const CTA_TITLE: Overlay = {type: 'title', pos: 'bottom', at: 0.3, lines: [{t: 'Follow saya!', hl: true, size: 96}]};
const FRY = {from: {s: 1.3, x: 0.5, y: 0.62}, to: {s: 1.38, x: 0.5, y: 0.62}};
const DRIFT = {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.08, x: 0.5, y: 0.5}};

const cut = (src: string, from: number, to: number, extra: Partial<Shot> = {}): Shot => ({
  src,
  from,
  to,
  enter: 'cut',
  zoom: DRIFT,
  ...extra,
});
const mode = (n: number, text: string, at?: number): Overlay => ({type: 'step', n, text, at});

const Q = [{t: 'Ada tak gadget lain'}, {t: 'boleh buat'}, {t: 'macam ni?', accent: true}];

export const coovenTigaCara: Episode = {
  id: 'CoovenTigaCara',
  series: BRAND,
  name: 'Cooven: oven, dehydrate, deep fry',
  music: MUSIC.kampungMalam.file,
  musicStart: 33, // cekodok uses 1-52; the song dips at ~90 s
  musicBed: 0.5,
  clipGain: 0,
  asmrDuck: 1,
  look: 'premium',
  shots: [
    // HOOK
    cut('e224452.mp4', 0, 3.4, {
      overlays: [
        {
          type: 'title',
          pos: 'bottom',
          at: 0.2,
          lines: [{t: '1 GADGET', size: 100}, {t: '3 CARA MASAK', hl: true, size: 80}, {t: 'Food Engine Cooven', marker: true, size: 56}],
        },
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: [{src: 'sting', at: 0, vol: 0.5}, {src: 'impact', at: 0.2, vol: 0.4}, {src: 'shimmer', at: 0.8, vol: 0.4}],
    }),
    // 1. OVEN: kek pisang + roti
    cut('e184757.mp4', 18, 22, {overlays: [mode(1, 'Oven: kek pisang')], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut('e194958.mp4', 0, 3, {overlays: [mode(1, 'Oven: kek pisang', -4)]}),
    cut('e195211.mp4', 2, 5.5, {overlays: [mode(1, 'Oven: roti')]}),
    cut('e201015.mp4', 1.8, 4.5, {overlays: [mode(1, 'Oven: roti', -3.5)]}),
    // 2. DEHYDRATE: sundried tomato
    cut('e201724c.mp4', 10, 14, {overlays: [mode(2, 'Dehydrate: tomato')], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut('e201724c.mp4', 70, 73, {overlays: [mode(2, 'Dehydrate: tomato', -4)]}),
    cut('e224442.mp4', 22, 25, {overlays: [mode(2, 'Dehydrate: tomato', -7)]}),
    // 3. DEEP FRY: cekodok (g181129)
    cut('g181129.mp4', 3, 7, {zoom: FRY, overlays: [mode(3, 'Deep fry: cekodok')], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut('g181129.mp4', 262, 266, {zoom: FRY, overlays: [mode(3, 'Deep fry: cekodok', -4)]}),
    cut('g181129.mp4', 300, 304, {zoom: FRY, overlays: [mode(3, 'Deep fry: cekodok', -8)]}),
    // END: the question
    cut('e224442.mp4', 100, 104.5, {
      overlays: [{type: 'quote', at: 0.3, lines: Q, by: '— MUKMIN MASAK'}],
      sfx: [{src: 'shimmer', at: 0.3, vol: 0.3}],
    }),
    cut('e195854.mp4', 12, 15.4, {overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

export const COOVEN_TIGA_CARA = [coovenTigaCara];
