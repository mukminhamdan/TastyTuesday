import {BRAND, MUSIC} from '../lib/theme';
import type {Episode, Overlay, Shot} from '../lib/types';

/**
 * One cooking session, four videos: kek pisang, roti (doh frozen buatan sendiri), sundried cherry tomato,
 * and a question video (the choc coins sank). Cook's requests: NO fast-forward (every shot at normal speed,
 * long parts cut out, plain cuts), no recipe for the kek pisang, Kampung Malam, CTA "Follow saya!".
 * No speech in any clip.
 *
 * L1 e181854 (37.7 min, 1080x1920, wide bench): 655-704 telur + buang tali pusat (mangkuk merah jambu),
 *    990-996 belah tomato ceri, 1174-1186 tabur oregano/parsli/garam, 1500-1506 tuang adunan, 1640-1650 choc coin.
 * L1 also: 70-180 sapu butter dalam loyang bulat, 190-330 susun doh beku (6 biji).
 * L2 e195013 (28 min): 0 loyang ditutup kain (proof), 78-96 doh dah naik, 192-252 kek diterbalikkan atas pinggan (choc coin di bawah), 1113-1127 sapu butter atas roti,
 *    1160-1183 roti keluar ke pinggan, 1296-1354 susun tomato dalam Cooven.
 * 4K shorts: e184757 (choc coin + bakar kek), e194958 (kek siap dalam periuk), e195044 (angkat kek),
 *    e195854 (kek dihiris/dicarik), e195211 (doh masuk Cooven + bakar), e201015 (roti siap),
 *    e201724 (0-75 susun tomato dalam Cooven, 78-336 tutup & keringkan), e224442 (tomato kering masuk bekas + olive oil), e224452 (sundried tomato dalam minyak).
 */
const L1 = 'e181854.mp4';
const L2 = 'e195013.mp4';
const CTA_TITLE: Overlay = {type: 'title', pos: 'bottom', at: 0.3, lines: [{t: 'Follow saya!', hl: true, size: 96}]};

// framings (source fractions)
const DRIFT = {from: {s: 1.03, x: 0.5, y: 0.5}, to: {s: 1.08, x: 0.5, y: 0.5}};
const EGGS = {from: {s: 1.9, x: 0.15, y: 0.58}, to: {s: 1.95, x: 0.15, y: 0.58}};
const EGG_HANDS = {from: {s: 2.3, x: 0.1, y: 0.55}, to: {s: 2.4, x: 0.1, y: 0.55}};
const PANS = {from: {s: 2.1, x: 0.05, y: 0.58}, to: {s: 2.2, x: 0.05, y: 0.58}};
const CUT = {from: {s: 2.0, x: 0.2, y: 0.62}, to: {s: 2.05, x: 0.2, y: 0.62}};
const TOM_BOWL = {from: {s: 2.3, x: 0.05, y: 0.56}, to: {s: 2.4, x: 0.05, y: 0.56}};
const PLATE = {from: {s: 2.2, x: 0.4, y: 0.5}, to: {s: 2.3, x: 0.4, y: 0.5}};
const TIN = {from: {s: 2.2, x: 0.2, y: 0.6}, to: {s: 2.3, x: 0.2, y: 0.6}};
const TIN1 = {from: {s: 2.3, x: 0.1, y: 0.57}, to: {s: 2.4, x: 0.1, y: 0.57}}; // L1: round tin on the board
const PROOF = {from: {s: 2.2, x: 0.12, y: 0.48}, to: {s: 2.3, x: 0.12, y: 0.48}}; // L2: covered tin / risen dough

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
const HOOK_SFX = [{src: 'sting', at: 0, vol: 0.5}, {src: 'impact', at: 0.2, vol: 0.4}, {src: 'shimmer', at: 0.8, vol: 0.4}];

/** 1. Kek pisang (no recipe), with Mak Ida's tip */
export const kekPisang: Episode = {
  ...COMMON,
  id: 'KekPisang',
  name: 'Kek pisang',
  music: MUSIC.kampungMalam.file,
  musicStart: 1,
  shots: [
    cut('e195854.mp4', 2, 6.5, DRIFT, {
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.2, lines: [{t: 'KEK PISANG', size: 100}, {t: 'BAKAR GUNA COOVEN', hl: true, size: 64}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: HOOK_SFX,
    }),
    cut(L1, 664, 668, EGGS, {overlays: [step(1, 'Pecah telur')]}),
    cut(L1, 698, 704, EGG_HANDS, {
      overlays: [
        step(1, 'Pecah telur', -2),
        {
          type: 'title',
          pos: 'top',
          at: 0.4,
          lines: [{t: 'TIP MAK IDA', hl: true, size: 64}, {t: 'buang tali pusat telur', marker: true, size: 58}, {t: 'hilang bau hanyir', marker: true, size: 58}],
        },
      ],
      sfx: [{src: 'ding', at: 0.4, vol: 0.35}],
    }),
    cut(L1, 1500, 1505, PANS, {overlays: [step(2, 'Tuang adunan ke loyang')]}),
    cut('e184757.mp4', 4, 10, DRIFT, {overlays: [step(3, 'Susun choc coin')]}),
    cut('e184757.mp4', 18, 24, DRIFT, {overlays: [step(4, 'Bakar dalam Cooven')], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut('e194958.mp4', 0, 5, DRIFT, {
      overlays: [{type: 'label', text: 'siap!', x: 520, y: 470, rotate: -4, size: 80, at: 0.8}],
      sfx: [{src: 'ding-sparkle', at: 0.8, vol: 0.35}],
    }),
    cut('e195044.mp4', 8, 13, DRIFT, {overlays: [step(5, 'Keluarkan dari loyang')]}),
    cut('e195854.mp4', 7, 12, DRIFT, {
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.4, lines: [{t: 'KEK PISANG', size: 90}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.6, count: 12, spread: 320},
      ],
      sfx: [{src: 'boom', at: 0.4, vol: 0.4}, {src: 'ding-sparkle', at: 0.6, vol: 0.4}],
    }),
    cut('e195854.mp4', 12, 15.4, DRIFT, {overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

/** 2. Roti from my own frozen dough (made in an earlier video), butter on top */
export const rotiDohFrozen: Episode = {
  ...COMMON,
  id: 'RotiDohFrozen',
  name: 'Roti doh frozen',
  music: MUSIC.kampungMalam.file,
  musicStart: 33, // 33-87 s: clear of the song's quiet dip at 90 s
  shots: [
    cut('e201015.mp4', 0, 5.6, DRIFT, {
      overlays: [
        {
          type: 'title',
          pos: 'bottom',
          at: 0.2,
          lines: [{t: 'ROTI', size: 100}, {t: 'DOH FROZEN', hl: true, size: 84}, {t: 'buatan sendiri', marker: true, size: 60}],
        },
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: HOOK_SFX,
    }),
    cut(L1, 150, 155, TIN1, {overlays: [step(1, 'Sapu butter dalam loyang')]}),
    cut(L1, 256, 262, TIN1, {overlays: [step(2, 'Susun doh beku')]}),
    cut(L2, 0, 4, PROOF, {overlays: [step(3, 'Tutup, biar proof')]}),
    cut(L2, 82, 87, PROOF, {
      overlays: [{type: 'label', text: 'dah naik!', x: 520, y: 470, rotate: -4, size: 76, at: 0.6}],
      sfx: [{src: 'pop-bubble', at: 0.6, vol: 0.35}],
    }),
    cut('e195211.mp4', 2, 7, DRIFT, {overlays: [step(4, 'Masuk Cooven, bakar')]}),
    cut('e195211.mp4', 9, 13, DRIFT, {overlays: [step(4, 'Masuk Cooven, bakar', -2)], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut(L2, 1118, 1124, TIN, {overlays: [step(5, 'Sapu butter atas roti')]}),
    cut(L2, 1160, 1166, TIN, {overlays: [step(6, 'Keluarkan dari loyang')]}),
    cut('e201015.mp4', 1.8, 5.6, DRIFT, {
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.3, lines: [{t: 'ROTI', size: 90}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.5, count: 12, spread: 320},
      ],
      sfx: [{src: 'boom', at: 0.3, vol: 0.4}, {src: 'ding-sparkle', at: 0.5, vol: 0.4}],
    }),
    cut(L2, 1190, 1193, TIN, {overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

/** 3. Sundried cherry tomato: oregano, parsli, garam; dried in the Cooven; kept in olive oil */
export const sundriedTomato: Episode = {
  ...COMMON,
  id: 'SundriedTomato',
  name: 'Sundried cherry tomato',
  music: MUSIC.kampungMalam.file,
  musicStart: 128,
  shots: [
    cut('e224452.mp4', 0, 5.5, DRIFT, {
      overlays: [
        {
          type: 'title',
          pos: 'bottom',
          at: 0.2,
          lines: [{t: 'SUNDRIED', size: 100}, {t: 'CHERRY TOMATO', hl: true, size: 80}, {t: 'guna Food Engine Cooven', marker: true, size: 54}],
        },
        {type: 'sparkles', x: 520, y: 760, at: 0.8, count: 10, spread: 300},
      ],
      sfx: HOOK_SFX,
    }),
    cut(L1, 990, 996, CUT, {overlays: [step(1, 'Belah dua')]}),
    cut(L1, 1176, 1182, TOM_BOWL, {overlays: [step(2, 'Oregano, parsli & garam')]}),
    cut('e201724.mp4', 40, 46, DRIFT, {overlays: [step(3, 'Susun dalam Cooven')]}),
    cut('e201724.mp4', 100, 104, DRIFT, {overlays: [step(4, 'Tutup, keringkan')], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.3}]}),
    cut('e224442.mp4', 20, 26, DRIFT, {overlays: [step(5, 'Dah kering, masuk bekas')]}),
    cut('e224442.mp4', 86, 92, DRIFT, {overlays: [step(6, 'Tuang olive oil')], sfx: [{src: 'pop-bubble', at: 1, vol: 0.3}]}),
    cut('e224452.mp4', 1.5, 5.5, DRIFT, {
      overlays: [
        {type: 'title', pos: 'bottom', at: 0.3, lines: [{t: 'SUNDRIED TOMATO', size: 76}, {t: 'SIAP!', hl: true, size: 120}]},
        {type: 'sparkles', x: 520, y: 760, at: 0.5, count: 12, spread: 320},
      ],
      sfx: [{src: 'boom', at: 0.3, vol: 0.4}, {src: 'ding-sparkle', at: 0.5, vol: 0.4}],
    }),
    cut('e224442.mp4', 104, 108, DRIFT, {overlays: [CTA_TITLE], sfx: [{src: 'sting-warm', at: 0.2, vol: 0.4}]}),
  ],
};

/** 4. Question video: the choc coins sank - how do I keep them on top? (no recipe card) */
const Q = [{t: 'Choc coin saya'}, {t: 'tenggelam ke bawah'}, {t: 'Macam mana nak'}, {t: 'bagi timbul?', accent: true}];
export const chocCoinSoalan: Episode = {
  ...COMMON,
  id: 'ChocCoinSoalan',
  name: 'Soalan choc coin tenggelam',
  music: MUSIC.kampungMalam.file,
  musicStart: 60,
  shots: [
    cut('e184757.mp4', 5, 10, DRIFT, {overlays: [{type: 'quote', at: 0.5, lines: Q.slice(0, 1)}], sfx: [{src: 'whoosh-soft', at: 0, vol: 0.35}]}),
    cut(L2, 224, 230, PLATE, {overlays: [{type: 'quote', at: 0.2, shown: 1, lines: Q.slice(0, 2)}], sfx: [{src: 'pop-bubble', at: 1, vol: 0.3}]}),
    cut('e195854.mp4', 3, 7.5, DRIFT, {overlays: [{type: 'quote', at: 0.2, shown: 2, lines: Q}], sfx: [{src: 'shimmer', at: 1.2, vol: 0.3}]}),
    cut('e195854.mp4', 10, 14, DRIFT, {
      overlays: [{type: 'quote', at: -1, shown: 4, lines: [...Q, {t: 'Komen tips korang!'}], by: '— MUKMIN MASAK'}],
    }),
  ],
};

export const KEK_ROTI_TOMATO = [kekPisang, rotiDohFrozen, sundriedTomato, chocCoinSoalan];
