#!/usr/bin/env python3
"""Sharp candid stills: pick the sharpest frame, crop, grade, finish in PhotoCraft.

1. Decode every frame within +-window of the chosen moment (auto-rotated source)
   and keep the one whose face box has the highest Laplacian variance.
2. Crop. Keep native resolution when the crop is already big (4K sources),
   otherwise lanczos-upscale to 1080 wide. Light denoise, Premium Gold LUT.
   Saved as a 16-bit PNG (no sharpening yet).
3. PhotoCraft CLI: Reduce Noise -> RAW Develop (texture, clarity, sharpening
   with edge masking, luminance noise) -> Smart Sharpen, JPEG q96.

  python3 stills_pc.py picks.json --src DIR --out DIR
picks.json: [{name, src, t, box:[x0,y0,x1,y1], face:[x0,y0,x1,y1], window?}]
"""
import argparse, json, subprocess, sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
LUT = (HERE.parent / "gamelan-reels" / "premium_gold.cube").resolve()
PC = "/home/user/ext/photocraft-0.25.0-linux-x86_64/photocraft-0.25.0-linux-x86_64/bin/photocraft-cli"


def probe(src):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                        "stream=width,height,avg_frame_rate:stream_side_data=rotation", "-of", "json", src],
                       capture_output=True, text=True, check=True)
    s = json.loads(r.stdout)["streams"][0]
    w, h = s["width"], s["height"]
    rot = 0
    for sd in s.get("side_data_list", []):
        rot = int(sd.get("rotation", 0))
    if abs(rot) == 90:
        w, h = h, w
    n, d = s["avg_frame_rate"].split("/")
    return w, h, float(n) / float(d)


def lap_var(g):
    g = g.astype(np.float32)
    lap = 4 * g[1:-1, 1:-1] - g[:-2, 1:-1] - g[2:, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:]
    return float(lap.var())


def sharpest(src, t, face, win):
    w, h, fps = probe(src)
    t0 = max(0.0, t - win)
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{t0:.3f}", "-t", f"{2 * win:.3f}", "-i", src,
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    n = w * h * 3
    x0, y0, x1, y1 = face
    best, best_s, best_i, i = None, -1.0, 0, 0
    while True:
        buf = p.stdout.read(n)
        if len(buf) < n:
            break
        f = np.frombuffer(buf, np.uint8).reshape(h, w, 3)
        s = lap_var(f[y0:y1, x0:x1].mean(axis=2))
        if s > best_s:
            best, best_s, best_i = f.copy(), s, i
        i += 1
    p.wait()
    return t0 + best_i / fps, best, best_s, w, h


def photocraft(png, jpg, up):
    sharpen = 70 if up <= 1.05 else 90
    cmds = [
        ("filter.noise.reduceNoise", {"strength": 3 if up <= 1.05 else 5, "preserveDetails": 70,
                                      "reduceColorNoise": 50, "sharpenDetails": 20}),
        ("filter.cameraRaw", {"texture": 22, "clarity": 14, "dehaze": 4, "vibrance": 6,
                              "sharpenAmount": sharpen, "sharpenRadius": 0.9, "sharpenDetail": 35,
                              "sharpenMasking": 35, "noiseLuminance": 12, "noiseLuminanceDetail": 60}),
        ("filter.sharpen.smartSharpen", {"amount": 55, "radius": 0.7, "reduceNoise": 15}),
    ]
    args = [PC, "run", str(png)]
    for c, p in cmds:
        args += ["--cmd", c, "--params", json.dumps(p)]
    args += ["--out", str(jpg), "--quality", "96"]
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stdout[-2000:] + r.stderr[-2000:])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("picks")
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--only", nargs="*")
    a = ap.parse_args()
    out = Path(a.out)
    (out / "_png").mkdir(parents=True, exist_ok=True)
    for pk in json.load(open(a.picks)):
        if a.only and pk["name"] not in a.only:
            continue
        src = str(Path(a.src) / pk["src"])
        tt, frame, score, W, H = sharpest(src, pk["t"], pk["face"], pk.get("window", 1.0))
        x0, y0, x1, y1 = pk["box"]
        cw, ch = x1 - x0, y1 - y0
        crop = np.ascontiguousarray(frame[y0:y1, x0:x1])
        ow = min(cw, 2160) if cw >= 1080 else 1080
        if cw >= 1920 and ch < cw:  # landscape full frame
            ow = 1920 if cw <= 1920 else min(cw, 3840)
        oh = round(ch * ow / cw / 2) * 2
        up = ow / cw
        dn = "nlmeans=s=1.0:p=3:r=9" if up <= 1.05 else "nlmeans=s=1.6:p=5:r=11"
        vf = (f"{dn},scale={ow}:{oh}:flags=lanczos,format=rgb48le,"
              f"lut3d=file='{LUT}':interp=tetrahedral,vignette=angle=PI/8:mode=forward")
        png = out / "_png" / f"{pk['name']}.png"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{cw}x{ch}",
                        "-i", "-", "-vf", vf, "-pix_fmt", "rgb48be", str(png)], input=crop.tobytes(), check=True)
        jpg = out / f"{pk['name']}.jpg"
        photocraft(png, jpg, up)
        print(f"{jpg.name}: t={tt:.2f}s sharp={score:.0f} {ow}x{oh} up x{up:.2f}", flush=True)


if __name__ == "__main__":
    main()
