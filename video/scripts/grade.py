#!/usr/bin/env python3
"""Professional colour grade for cooking footage, done on the clip itself (before Remotion adds graphics).

    python3 -I scripts/grade.py <out_dir> <clip.mp4|frame.jpg> [...]  # graded copies, same file names
    python3 -I scripts/grade.py --compare <out.jpg> <clip.mp4> [...]   # before | after stills only (fast check)
    options: --preset pro|bright|moody   --strength 0..1 (default 1)   --at 12,40,95 (seconds for --compare)
             --upscale 2   for 1080p clips the episode zooms > 1.5x: lanczos 2x + stronger sharpen, so the zoomed shot
                           stays crisp (Chrome's own scaling of a small frame looks blurry)

Per clip it measures the footage, then builds one ffmpeg chain:
  1. white balance  - grey-world on neutral mid-tone pixels, corrected ~70% towards a warm-neutral white
                      (food stays appetising, the kitchen's orange/green cast goes away)
  2. exposure       - black / white points from the 0.5% / 99.7% luma percentiles, mid-tone gamma towards a
                      bright food median
  3. denoise        - light hqdn3d (phone footage in kitchen light is noisy; clean shadows read as "expensive")
  4. tone curve     - soft S-curve with a highlight roll-off (contrast without clipping whites / steam)
  5. colour         - vibrance (boosts dull colours, protects skin and already-saturated sauce), gentle split tone
                      (cool clean shadows, warm highlights)
  6. detail         - contrast-adaptive sharpen (0.5; 0.7 after --upscale)
The look is applied in Remotion with `look: 'pro'` (neutral CSS + soft vignette), so graphics stay brand-exact.
"""
import json, os, subprocess, sys
import numpy as np

PRESETS = {
    # contrast curve points (x/y), vibrance, split tone (shadow r,b / highlight r,b), median target
    'pro': dict(curve='0/0 0.06/0.045 0.25/0.225 0.5/0.51 0.75/0.785 0.92/0.925 1/0.98', vib=0.1,
                split=(-0.02, 0.025, 0.012, -0.008), median=0.47, warm=(1.015, 1.0, 0.975)),
    'bright': dict(curve='0/0 0.06/0.05 0.25/0.24 0.5/0.54 0.75/0.81 0.92/0.93 1/0.98', vib=0.2,
                   split=(-0.01, 0.015, 0.025, -0.015), median=0.52, warm=(1.035, 1.0, 0.955)),
    'moody': dict(curve='0/0 0.08/0.05 0.25/0.19 0.5/0.48 0.75/0.78 0.92/0.92 1/0.97', vib=0.16,
                  split=(-0.04, 0.05, 0.04, -0.03), median=0.40, warm=(1.04, 1.0, 0.95)),
}


IMAGE = ('.jpg', '.jpeg', '.png', '.webp')


def duration(path):
    if path.lower().endswith(IMAGE):
        return 0.0
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', path],
                         capture_output=True, text=True, check=True).stdout
    return float(json.loads(out)['format']['duration'])


def frame_rgb(path, t, w=144, h=256):
    seek = [] if path.lower().endswith(IMAGE) else ['-ss', f'{t:.2f}']
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', *seek, '-i', path, '-frames:v', '1',
                          '-vf', f'scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(h, w, 3).astype(np.float32) / 255 if len(raw) == w * h * 3 else None


def measure(path, n=16):
    d = duration(path)
    n = n if d else 1
    frames = [f for f in (frame_rgb(path, d * (i + 0.5) / n) for i in range(n)) if f is not None]
    px = np.concatenate([f.reshape(-1, 3) for f in frames])
    y = px @ np.array([0.2126, 0.7152, 0.0722])
    mx, mn = px.max(1), px.min(1)
    sat = (mx - mn) / np.maximum(mx, 1e-3)
    neutral = (y > 0.18) & (y < 0.88) & (sat < 0.28)
    ref = px[neutral] if neutral.sum() > 500 else px[(y > 0.15) & (y < 0.9)]
    return dict(mean=ref.mean(0), lo=float(np.percentile(y, 0.5)), hi=float(np.percentile(y, 99.7)),
                med=float(np.median(y)))


def chain(m, preset='pro', strength=1.0, upscale=1):
    p = PRESETS[preset]
    k = strength
    # 1. white balance: gains that move the neutral mean ~70% towards the warm-neutral target
    mean = m['mean'] / m['mean'][1]
    target = np.array(p['warm'])
    gains = np.clip((target / mean) ** (0.7 * k), 0.82, 1.2)
    gains = gains / gains.max() if gains.max() > 1.08 else gains  # never blow out a channel
    # 2. exposure: levels from percentiles (limited so a dark or bright scene is not forced to grey)
    lo = min(max(m['lo'] - 0.01, 0), 0.05) * k
    hi = max(min(m['hi'] + 0.01, 1), 0.88)
    hi = 1 - (1 - hi) * k
    med = (m['med'] - lo) / (hi - lo)
    gamma = float(np.clip(np.log(max(med, 0.05)) / np.log(p['median']), 0.8, 1.35))  # eq: gamma > 1 brightens
    gamma = 1 + (gamma - 1) * k
    sr, sb, hr, hb = (v * k for v in p['split'])
    f = [
        f'colorchannelmixer=rr={gains[0]:.4f}:gg={gains[1]:.4f}:bb={gains[2]:.4f}',
        f'colorlevels=rimin={lo:.3f}:gimin={lo:.3f}:bimin={lo:.3f}:rimax={hi:.3f}:gimax={hi:.3f}:bimax={hi:.3f}',
        f'eq=gamma={gamma:.3f}:saturation={1 - 0.07 * k:.3f}',  # contrast adds saturation; give some back
        'hqdn3d=1.2:1.2:4:4',
        *([f'scale=iw*{upscale}:ih*{upscale}:flags=lanczos'] if upscale > 1 else []),
        f"curves=master='{p['curve']}'",
        f"vibrance=intensity={p['vib'] * k:.3f}",
        f'colorbalance=rs={sr:.3f}:bs={sb:.3f}:rh={hr:.3f}:bh={hb:.3f}',
        f"cas=strength={0.7 if upscale > 1 else 0.5}",
        'format=yuv420p',
    ]
    return ','.join(f), dict(gains=[round(float(g), 3) for g in gains], lo=round(lo, 3), hi=round(hi, 3),
                             gamma=round(gamma, 3))


def main(argv):
    preset, strength, at, compare, upscale = 'pro', 1.0, None, None, 1
    args = []
    it = iter(argv)
    for a in it:
        if a == '--preset': preset = next(it)
        elif a == '--strength': strength = float(next(it))
        elif a == '--at': at = [float(x) for x in next(it).split(',')]
        elif a == '--compare': compare = next(it)
        elif a == '--upscale': upscale = int(next(it))
        else: args.append(a)
    if compare:
        clips, tiles = args, []
        tmp = os.path.splitext(compare)[0]
        for ci, clip in enumerate(clips):
            m = measure(clip)
            vf, info = chain(m, preset, strength, upscale)
            print(os.path.basename(clip), info)
            ts = at or [duration(clip) * x for x in (0.3, 0.7)]
            for ti, t in enumerate(ts):
                out = f'{tmp}-{ci}-{ti}.jpg'
                subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{t:.2f}', '-i', clip, '-frames:v', '1',
                                '-filter_complex', f'[0]split[a][b];[a]scale=405:720[a2];[b]{vf},scale=405:720[g];[a2][g]hstack', out], check=True)
                tiles.append(out)
        cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-y']
        for t in tiles: cmd += ['-i', t]
        cmd += ['-filter_complex', f"{''.join(f'[{i}]' for i in range(len(tiles)))}vstack={len(tiles)}" if len(tiles) > 1 else 'null', compare]
        subprocess.run(cmd, check=True)
        for t in tiles: os.remove(t)
        print(compare)
        return
    out_dir, clips = args[0], args[1:]
    os.makedirs(out_dir, exist_ok=True)
    for clip in clips:
        m = measure(clip)
        vf, info = chain(m, preset, strength, upscale)
        out = os.path.join(out_dir, os.path.basename(clip))
        if clip.lower().endswith(IMAGE):  # thumbnail frames: same grade, still image out
            subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', clip, '-vf', vf.replace(',format=yuv420p', ''),
                            '-frames:v', '1', '-q:v', '2', out], check=True)
            print(os.path.basename(clip), preset, info, 'ok', flush=True)
            continue
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', clip, '-vf', vf, '-c:v', 'libx264', '-preset', 'fast',
                        '-crf', '17', '-g', '30', '-c:a', 'copy', '-movflags', '+faststart', out], check=True)
        print(os.path.basename(clip), preset, info, 'ok', flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])
