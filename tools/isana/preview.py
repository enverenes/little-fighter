"""Quick look: render poses to a magnified contact sheet (development aid)."""
from __future__ import annotations

import sys

import numpy as np
from PIL import Image

from body import render
from rig import PAL, W, H, OX, OY


def to_image(idx: np.ndarray) -> Image.Image:
    return Image.fromarray(PAL.rgba(idx), 'RGBA')


def sheet(poses: list[dict], out: str, scale: int = 4, cols: int = 6, crop=(40, 10, 160, 112), bg=(58, 52, 70)) -> None:
    x0, y0, x1, y1 = crop
    cw, ch = (x1 - x0) * scale, (y1 - y0) * scale
    rows = (len(poses) + cols - 1) // cols
    out_img = Image.new('RGBA', (cw * cols, ch * rows), bg + (255,))
    for i, p in enumerate(poses):
        idx, _ = render(p)
        im = to_image(idx).crop(crop).resize((cw, ch), Image.NEAREST)
        cell = Image.new('RGBA', (cw, ch), bg + (255,))
        # ground line at the feet
        for x in range(cw):
            cell.putpixel((x, (OY - y0) * scale), (90, 84, 104, 255))
        cell.alpha_composite(im)
        out_img.paste(cell, ((i % cols) * cw, (i // cols) * ch))
    out_img.save(out)


if __name__ == '__main__':
    from poses import POSES
    names = sys.argv[2:] or list(POSES)
    sheet([POSES[n] for n in names], sys.argv[1])


def tight(poses: list[dict], out: str, cols: int = 6, max_w: int = 1900, bg=(58, 52, 70), labels=None) -> None:
    """Contact sheet cropped to the union of the frames, as large as fits."""
    import numpy as np
    frames = [render(p)[0] for p in poses]
    mask = np.zeros_like(frames[0], dtype=bool)
    for f in frames:
        mask |= f > 0
    ys, xs = np.nonzero(mask)
    x0, x1 = xs.min() - 2, xs.max() + 3
    y0, y1 = ys.min() - 2, max(ys.max() + 3, OY + 2)
    cw0, ch0 = x1 - x0, y1 - y0
    cols = min(cols, len(frames))
    scale = max(2, min(8, max_w // (cw0 * cols)))
    cw, ch = cw0 * scale, ch0 * scale
    rows = (len(frames) + cols - 1) // cols
    img = Image.new('RGBA', (cw * cols, ch * rows), bg + (255,))
    for i, f in enumerate(frames):
        im = to_image(f).crop((x0, y0, x1, y1)).resize((cw, ch), Image.NEAREST)
        cell = Image.new('RGBA', (cw, ch), bg + (255,))
        gy = (OY - y0) * scale
        for x in range(cw):
            if 0 <= gy < ch:
                cell.putpixel((x, gy), (96, 88, 110, 255))
        gx = (OX - x0) * scale
        for y in range(ch):
            if 0 <= gx < cw and y % 6 < 3:
                cell.putpixel((gx, y), (80, 74, 94, 255))
        cell.alpha_composite(im)
        img.paste(cell, ((i % cols) * cw, (i // cols) * ch))
    img.save(out)
