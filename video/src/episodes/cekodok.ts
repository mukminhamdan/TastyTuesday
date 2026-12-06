import {BRAND, MUSIC} from '../lib/theme';
import type {Episode, Overlay, Shot} from '../lib/types';

/**
 * Cekodok pisang (DRAFT, one video). Cook: the batter part first; the frying footage will be added to Drive later.
 * Not rendered yet (cook's request). Same style as kek-roti-tomato.ts: NO fast-forward, plain cuts, Kampung Malam,
 * CTA "Follow saya!", music + SFX only.
 *
 * From the cook: pisang, tepung gandum, gula perang, nothing else. NO recipe on screen (like the kek pisang).
 * Message: deep fry guna Food Engine Cooven (earlier videos: oven, then dehydrate; now deep fry).
 *
 * L1 e181854 (wide bench, 1080x1920): 1844-1882 lenyek pisang (garpu, mangkuk besi), 1903-1932 tepung gandum + gaul,
 *    1971-1974 tuang gula perang (bekas plastik), 1990-2016 gaul, 2096-2116 gaul sampai jadi batter, 2118+ mangkuk ditutup kain.
 * TODO: footage goreng cekodok (hook + deep fry + payoff) bila dah dimuat naik.
 */
const L1 = 'e181854.mp4';
const CTA_TITLE: Overlay = {type: 'title', pos: 'bottom', at: 0.3, lines: [{t: 'Follow saya!', hl: true, size: 96}]};

/** steel bowl on the board, Cooven and the green bowl kept out of frame */
const BOWL = {from: {s: 2.7, x: 0, y: 0.6}, to: {s: 2.8, x: 0, y: 0.6}};

const cut = (src: string, from: number, to: number, extra: Partial<Shot> = {}): Shot => ({
  src,
  from,
  to,
  enter: 'cut',
  zoom: BOWL,
  ...extra,
});
const step = (n: number, text: string, at?: number): Overlay => ({type: 'step', n, text, at});

export const cekodok: Episode = {
  id: 'Cekodok',
  series: BRAND,
  name: 'Cekodok pisang',
  music: MUSIC.kampungMalam.file,
  musicStart: MUSIC.kampungMalam.start,
  musicBed: 0.5,
  clipGain: 0, // music + SFX only
  asmrDuck: 1,
  look: 'premium',
  shots: [
    // HOOK (temporary: smooth batter; swap for the frying / cekodok siap footage)
    cut(L1, 2108, 2114, {
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.2, lines: [{t: 'CEKODOK', size: 110}, {t: 'PISANG', hl: true, size: 100}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: [{src: 'sting', at: 0, vol: 0.5}, {src: 'impact', at: 0.2, vol: 0.4}, {src: 'shimmer', at: 0.8, vol: 0.4}],
    }),
    cut(L1, 1848, 1853, {overlays: [step(1, 'Lenyek pisang')], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(L1, 1864, 1868, {overlays: [step(1, 'Lenyek pisang', -5)]}),
    cut(L1, 1903, 1909, {overlays: [step(2, 'Tepung gandum')], sfx: [{src: 'pop-bubble', at: 1.5, vol: 0.3}]}),
    cut(L1, 1969, 1976, {overlays: [step(3, 'Gula perang')], sfx: [{src: 'pop-bubble', at: 2.5, vol: 0.3}]}),
    cut(L1, 1992, 1998, {overlays: [step(4, 'Gaul rata')]}),
    cut(L1, 2098, 2104, {overlays: [step(4, 'Gaul rata', -6)]}),
    cut(L1, 2108, 2114, {
      overlays: [{type: 'label', text: 'batter siap!', x: 520, y: 470, rotate: -4, size: 76, at: 1.5}],
      sfx: [{src: 'ding-sparkle', at: 1.5, vol: 0.35}],
    }),
    // TODO (footage belum ada): step 5 'Deep fry guna Cooven' (+ title "Dulu oven, lepas tu dehydrate, sekarang DEEP FRY!")
    //   -> payoff "CEKODOK SIAP!" -> CTA
    cut(L1, 2112, 2116, {overlays: [CTA_TITLE]}),
  ],
};

export const CEKODOK = [cekodok];
