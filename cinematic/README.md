# Cinematic wedding videos — 26 Dec 2026

Three 9:16 cinematic videos plus sharp candid stills.

| Video | Couple | Footage |
|---|---|---|
| Pagi (majlis pernikahan) | Hannah Maryam & Emir | `video_20261226_092258` (via `gamelan_01_pentas_pagi` edit) |
| Tengah hari | Muhamad Nursyahmi & Nur Syuhada | `VID_20261226_194855_613` |
| Malam | Adleen & Nazmie | entrance `VID_..203807`, kompang `VID_..195823` + `VID_..203253`, silat `video_..204005`, gamelan `video_..204912` |

Pipeline:

1. `footage.py SPEC OUT --src-dir DIR` cuts, stabilises, slow-mos, grades
   (Premium Gold LUT) and sharpens each shot, then mixes and loudness-normalises
   the audio (-14 LUFS). Specs: `night_adleen_nazmie.json`, `midday_nursyahmi_syuhada.json`.
2. `make_hf.py TITLES BED OUTDIR` writes a HyperFrames project (names, chapter
   cards, letterbox, end card) over the bed; render with
   `npx hyperframes render --fps 30 --crf 17`.
3. `stills_pc.py stills_26dis.json --src DIR --out DIR` picks the sharpest
   frame, crops and grades, then finishes in PhotoCraft (Reduce Noise, RAW
   Develop texture/clarity/sharpen, Smart Sharpen).

Moments where anyone is holding or using a phone are cropped out or skipped
(e.g. silat panels are framed above the guests recording; the entrance slow-mo
skips the seconds where a guest raises a phone).
