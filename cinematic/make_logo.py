#!/usr/bin/env python3
"""Turn the Gita Gangsa badge (black script on white, gold ring) into a
transparent watermark: white -> transparent, script -> cream, ring stays gold."""
import sys
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert("RGB")).astype(np.float32) / 255
r, g, b = im[..., 0], im[..., 1], im[..., 2]
mx, mn = im.max(-1), im.min(-1)
sat = (mx - mn) / np.maximum(mx, 1e-3)
lum = 0.299 * r + 0.587 * g + 0.114 * b
gold = sat > 0.28
alpha = np.clip((1 - lum) * 1.6, 0, 1)            # script: darker = more opaque
alpha = np.where(gold, np.clip(sat * 2.2, 0, 1), alpha)
cream = np.array([251, 243, 226], np.float32) / 255
rgb = np.where(gold[..., None], im, cream)
out = np.dstack([rgb, alpha]) * 255
img = Image.fromarray(out.astype(np.uint8), "RGBA")
img = img.crop(img.getbbox())
img.thumbnail((600, 600), Image.LANCZOS)
img.save(dst)
print(dst, img.size)
