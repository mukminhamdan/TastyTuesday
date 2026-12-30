#!/usr/bin/env python3
"""Cut, grade and assemble the footage bed for a cinematic wedding video.

Reads a JSON spec of shots and audio sections and writes one 1080x1920
30fps mp4 (graded, sharpened, with the mixed audio). Titles and motion
graphics are added on top in HyperFrames (see ../cinematic/<name>/).

Shot kinds (coordinates are in the auto-rotated source frame):
  fill  : 9:16 crop  {"cx", "y", "h"}             -> fills 1080x1920
  wide  : 16:9 crop  {"x", "y", "w"}              -> widescreen panel over
                                                     a blurred copy of itself
Common keys: src, t (source start), dur (output seconds), speed (0.5 = half
speed, frame-interpolated), stab (true: vidstab virtual tripod; a number:
smooth a handheld path over +-N frames, with stab_zoom percent crop), zoom (end scale
for a slow push-in, e.g. 1.06).
"""
import argparse, json, os, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
W, H, FPS = 1080, 1920, 30
SHARP = "cas=0.7,unsharp=lx=13:ly=13:la=0.30:cx=5:cy=5:ca=0"
DENOISE = "hqdn3d=1.5:1.5:3:3"


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit("FAILED: " + " ".join(cmd) + "\n" + r.stderr[-3000:])
    return r


def probe_wh(src):
    r = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
             "stream=width,height:stream_side_data=rotation", "-of", "json", src])
    s = json.loads(r.stdout)["streams"][0]
    w, h = s["width"], s["height"]
    rot = 0
    for sd in s.get("side_data_list", []):
        rot = int(sd.get("rotation", 0))
    return (h, w) if abs(rot) == 90 else (w, h)


def stab_detect(src, ss, t, trf, tripod=True):
    mode = "shakiness=6:accuracy=15:tripod=1" if tripod else "shakiness=10:accuracy=15:stepsize=4"
    run(["ffmpeg", "-v", "error", "-y", "-ss", f"{ss}", "-t", f"{t}", "-i", src,
         "-vf", f"fps={FPS},scale=-2:1080,vidstabdetect={mode}:result={trf}",
         "-f", "null", "-"])


def shot_filter(s, sw, sh, lut, trf):
    speed = s.get("speed", 1.0)
    pre = [f"fps={FPS}"]
    if trf:
        # detection ran on a 1080p proxy; work at that scale
        k = 1080 / sh
        if s["stab"] is True:
            pre.append(f"scale=-2:1080,vidstabtransform=input={trf}:tripod=1:optzoom=0:zoom=3:interpol=bicubic")
        else:
            # handheld camera that also pans: smooth the path over +-stab frames,
            # zoom in enough that the correction never shows a border
            pre.append(f"scale=-2:1080,vidstabtransform=input={trf}:smoothing={int(s['stab'])}:optzoom=0:"
                       f"zoom={s.get('stab_zoom', 10)}:maxshift=48:maxangle=0.04:interpol=bicubic")
    else:
        k = 1.0
    if s["kind"] == "fill":
        h = s["h"] * k
        w = h * 9 / 16
        x = s["cx"] * k - w / 2
        y = s["y"] * k
        crop = f"crop={w:.0f}:{h:.0f}:{x:.0f}:{y:.0f}"
    else:
        w = s["w"] * k
        h = w * 9 / 16
        crop = f"crop={w:.0f}:{h:.0f}:{s['x']*k:.0f}:{s['y']*k:.0f}"
    chain = pre + [crop, DENOISE]
    if s["kind"] == "fill":
        chain.append(f"scale={W}:{H}:flags=lanczos")
    else:
        chain.append(f"scale={W}:{round(W*9/16/2)*2}:flags=lanczos")
    if speed != 1.0:
        chain.append(f"setpts=PTS/{speed},minterpolate=fps={FPS}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1")
    z = s.get("zoom")
    if z:
        n = round(s["dur"] * FPS)
        ow, oh = (W, H) if s["kind"] == "fill" else (W, round(W*9/16/2)*2)
        chain.append(f"scale={ow*2}:{oh*2}:flags=lanczos,zoompan=z='1+({z}-1)*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={ow}x{oh}:fps={FPS}")
    chain += [f"lut3d={lut}", SHARP, "setsar=1"]
    v = ",".join(chain)
    if s["kind"] == "fill":
        return f"[0:v]{v},vignette=angle=PI/7[out]"
    ph = round(W * 9 / 16 / 2) * 2
    return (f"[0:v]{v},split[a][b];"
            f"[b]scale={W//8}:{H//8},boxblur=6:2,scale={W}:{H},eq=brightness=-0.06:saturation=0.85[bg];"
            f"[bg][a]overlay=0:{(H-ph)//2}[out]")


def blur_mask(w, h, path, feather=24):
    from PIL import Image, ImageFilter
    m = Image.new("L", (w, h), 0)
    m.paste(255, (feather, feather, w - feather, h - feather))
    m.filter(ImageFilter.GaussianBlur(feather / 2)).save(path)


def render_shot(i, s, lut, work):
    src = s["src"]
    sw, sh = probe_wh(src)
    speed = s.get("speed", 1.0)
    span = s["dur"] * speed + 0.5
    trf = None
    if s.get("stab"):
        trf = str(work / f"s{i:02d}.trf")
        stab_detect(src, s["t"], span, trf, tripod=s["stab"] is True)
    out = work / f"s{i:02d}.mp4"
    fc = shot_filter(s, sw, sh, lut, trf)
    extra = []
    if s.get("blur"):
        # [0:v] -> blurred boxes -> [bv]; the shot chain then reads [bv]
        pre, k = ["[0:v]split=" + str(len(s["blur"]) + 1) + "[base]" + "".join(f"[r{j}]" for j in range(len(s["blur"])))], 1
        cur = "base"
        for j, (bx, by, bw, bh) in enumerate(s["blur"]):
            mp = work / f"s{i:02d}_m{j}.png"
            blur_mask(bw, bh, mp)
            extra += ["-loop", "1", "-i", str(mp)]
            pre.append(f"[r{j}]crop={bw}:{bh}:{bx}:{by},gblur=sigma=16,format=yuva420p[bl{j}];"
                       f"[{k}:v]format=gray[mk{j}];[bl{j}][mk{j}]alphamerge[am{j}];"
                       f"[{cur}][am{j}]overlay={bx}:{by}:shortest=1[o{j}]")
            cur, k = f"o{j}", k + 1
        fc = ";".join(pre) + f";[{cur}]null[bv];" + fc.replace("[0:v]", "[bv]", 1)
    n = round(s["dur"] * FPS)
    run(["ffmpeg", "-v", "error", "-y", "-ss", f"{s['t']}", "-t", f"{span}", "-i", src, *extra,
         "-filter_complex", fc, "-map", "[out]", "-frames:v", str(n), "-an",
         "-c:v", "libx264", "-preset", "medium", "-crf", "12", "-pix_fmt", "yuv420p",
         "-r", str(FPS), str(out)])
    return out, n


def build_audio(spec, total, work):
    """Sections: {src, t (source start), at (output start), dur, fade_in, fade_out, gain}"""
    inputs, parts = [], []
    for k, a in enumerate(spec["audio"]):
        inputs += ["-ss", f"{a['t']}", "-t", f"{a['dur']}", "-i", a["src"]]
        fi, fo = a.get("fade_in", 0.5), a.get("fade_out", 1.5)
        g = a.get("gain", 1.0)
        d = int(a["at"] * 1000)
        parts.append(f"[{k}:a]aresample=48000,aformat=channel_layouts=stereo,volume={g},"
                     f"afade=t=in:d={fi},afade=t=out:st={a['dur']-fo}:d={fo},adelay={d}|{d}[a{k}]")
    mix = "".join(f"[a{k}]" for k in range(len(spec["audio"])))
    fc = ";".join(parts) + f";{mix}amix=inputs={len(spec['audio'])}:normalize=0,apad,atrim=0:{total}[m]"
    raw = work / "mix.wav"
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc, "-map", "[m]", str(raw)])
    # two-pass loudnorm to -14 LUFS
    r = run(["ffmpeg", "-hide_banner", "-i", str(raw), "-af",
             "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"])
    js = r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1]
    m = json.loads(js)
    out = work / "mix_norm.wav"
    run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af",
         f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
         f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,"
         f"afade=t=out:st={total-spec.get('tail_fade', 2.0)}:d={spec.get('tail_fade', 2.0)}",
         "-ar", "48000", str(out)])
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("spec")
    ap.add_argument("out")
    ap.add_argument("--src-dir", required=True)
    ap.add_argument("--work", default=None)
    ap.add_argument("--only", type=int, nargs="*", help="re-render only these shot indices")
    a = ap.parse_args()
    spec = json.load(open(a.spec))
    global FPS
    FPS = spec.get("fps", FPS)
    lut = str((HERE.parent / "gamelan-reels" / spec.get("lut", "premium_gold.cube")).resolve())
    work = Path(a.work or tempfile.mkdtemp(prefix="cine_"))
    work.mkdir(parents=True, exist_ok=True)
    for s in spec["shots"]:
        s["src"] = str(Path(a.src_dir) / s["src"])
    for au in spec["audio"]:
        au["src"] = str(Path(a.src_dir) / au["src"])
    files, frames = [], 0
    for i, s in enumerate(spec["shots"]):
        f = work / f"s{i:02d}.mp4"
        n = round(s["dur"] * FPS)
        if a.only is None or i in a.only or not f.exists():
            f, n = render_shot(i, s, lut, work)
            print(f"shot {i:02d} {s['src'].split('/')[-1]} t={s['t']} dur={s['dur']}", flush=True)
        files.append(f)
        frames += n
    total = frames / FPS
    lst = work / "list.txt"
    lst.write_text("".join(f"file '{f}'\n" for f in files))
    aud = build_audio(spec, total, work)
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-i", str(aud),
         "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k",
         "-shortest", a.out])
    print(f"wrote {a.out} ({total:.2f}s)")


if __name__ == "__main__":
    main()
