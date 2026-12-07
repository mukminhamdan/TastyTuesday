import {BRAND, MUSIC} from '../lib/theme';
import type {Episode, Overlay, Shot} from '../lib/types';

/**
 * Cekodok pisang (one video). Batter from the 5 Dec session, frying from 7 Dec. Same style as kek-roti-tomato.ts: NO fast-forward, plain cuts, Kampung Malam,
 * CTA "Follow saya!", music + SFX only.
 *
 * From the cook: pisang, tepung gandum, gula perang, nothing else. NO recipe on screen (like the kek pisang).
 * Message: deep fry guna Food Engine Cooven (earlier videos: oven, then dehydrate; now deep fry).
 *
 * L1 e181854 (wide bench, 1080x1920): 1844-1882 lenyek pisang (garpu, mangkuk besi), 1903-1932 tepung gandum + gaul,
 *    1971-1974 tuang gula perang (bekas plastik), 1990-2016 gaul, 2096-2116 gaul sampai jadi batter, 2118+ mangkuk ditutup kain.
 * F  g181129 (11.9 min, 1080p, camera on the Cooven pot): 0-140 cekodok digoreng (pucat), 200-206 & 260-268 dibalikkan (penyepit),
 *    285-390 garing keemasan, 395-437 diangkat. 440+ = popia (bukan untuk video ini).
 */
/** e181854 cut to 1800-2130 s (e181854c) so the bundle stays small: times below are original - 1800 */
const L1 = 'e181854c.mp4';
const o = (t: number) => t - 1800;
const CTA_TITLE: Overlay = {type: 'title', pos: 'bottom', at: 0.3, lines: [{t: 'Follow saya!', hl: true, size: 96}]};

/** steel bowl on the board, Cooven and the green bowl kept out of frame */
/** frying pot, oil and cekodok fill the frame */
const FRY = {from: {s: 1.3, x: 0.5, y: 0.75}, to: {s: 1.38, x: 0.5, y: 0.75}}; // top edge (hands) out of frame
const F = 'g181129.mp4';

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
    // HOOK: golden cekodok sizzling in the Cooven
    cut(F, 300, 304.5, {
      zoom: FRY,
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.2, lines: [{t: 'CEKODOK PISANG', size: 92}, {t: 'DEEP FRY GUNA COOVEN', hl: true, size: 62}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: [{src: 'sting', at: 0, vol: 0.5}, {src: 'impact', at: 0.2, vol: 0.4}, {src: 'shimmer', at: 0.8, vol: 0.4}],
    }),
    cut(L1, o(1848), o(1852), {overlays: [step(1, 'Lenyek pisang')], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(L1, o(1903), o(1907.5), {overlays: [step(2, 'Tepung gandum')], sfx: [{src: 'pop-bubble', at: 1.5, vol: 0.3}]}),
    cut(L1, o(1970), o(1975), {overlays: [step(3, 'Gula perang')], sfx: [{src: 'pop-bubble', at: 2.5, vol: 0.3}]}),
    cut(L1, o(1992), o(1996), {overlays: [step(4, 'Gaul rata')]}),
    cut(L1, o(2108), o(2112), {
      overlays: [{type: 'label', text: 'batter siap!', x: 520, y: 470, rotate: -4, size: 76, at: 1}],
      sfx: [{src: 'ding-sparkle', at: 1, vol: 0.35}],
    }),
    // DEEP FRY in the Cooven (the message: oven -> dehydrate -> now deep fry)
    cut(F, 2, 7, {
      zoom: FRY,
      overlays: [
        step(5, 'Deep fry guna Cooven'),
        {type: 'title', pos: 'top', at: 0.4, lines: [{t: 'Dulu oven, lepas tu dehydrate,', size: 50}, {t: 'sekarang DEEP FRY!', hl: true, size: 70}]},
      ],
      sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}],
    }),
    cut(F, 140, 144, {zoom: FRY, overlays: [step(6, 'Goreng sampai keemasan')]}), // cook: no tong-poking shots
    cut(F, 290, 294, {
      zoom: FRY,
      overlays: [{type: 'label', text: 'garing!', x: 520, y: 470, rotate: -4, size: 80, at: 1.2}],
      sfx: [{src: 'ding-sparkle', at: 1.2, vol: 0.35}],
    }),
    // PAYOFF
    cut(F, 330, 334.5, {
      zoom: {from: {s: 1.3, x: 0.5, y: 0.75}, to: {s: 1.7, x: 0.5, y: 0.65}},
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.5, lines: [{t: 'CEKODOK', size: 90}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.7, count: 12, spread: 320},
      ],
      sfx: [{src: 'boom', at: 0.5, vol: 0.4}, {src: 'ding-sparkle', at: 0.7, vol: 0.4}],
    }),
    cut(F, 380, 383.5, {zoom: FRY, overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

export const CEKODOK = [cekodok];
