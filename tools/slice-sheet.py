#!/usr/bin/env python3
"""Slice a horizontal sprite-sheet strip into frame_NNN.png files (needs Pillow).
usage: slice-sheet.py <sheet.png> <outdir> <frameW> [--append] [--last-only] [--scale=F]
"""
import sys, pathlib, shutil
from PIL import Image
sheet, outdir, fw = sys.argv[1], pathlib.Path(sys.argv[2]), int(sys.argv[3])
append = '--append' in sys.argv; last_only = '--last-only' in sys.argv
scale = next((float(a.split('=')[1]) for a in sys.argv if a.startswith('--scale=')), 1.0)
im = Image.open(sheet).convert('RGBA')
w, h = im.size; n = w // fw
if not append and outdir.exists(): shutil.rmtree(outdir)
outdir.mkdir(parents=True, exist_ok=True)
start = len(list(outdir.glob('frame_*.png'))) if append else 0
idxs = [n - 1] if last_only else range(n)
for k, i in enumerate(idxs):
    fr = im.crop((i * fw, 0, (i + 1) * fw, h))
    if scale != 1.0: fr = fr.resize((round(fw * scale), round(h * scale)), Image.NEAREST)
    fr.save(outdir / f'frame_{start + k:03d}.png')
print(f'{pathlib.Path(sheet).name} -> {outdir} ({len(idxs)} frames, total {start + len(idxs)})')
