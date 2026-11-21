"""Isana's select-screen portrait: a 96 x 96 pixel bust in her sprite palette, saved 12x (1152 px, crisp at any size).

    python3 tools/isana/portrait.py
"""
from __future__ import annotations

import math
import os

import numpy as np
from PIL import Image

from rig import MATERIALS, OUTLINE, hex_rgb

N, SS = 96, 4
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
L = np.array([0.55, -0.42, 0.72]); L /= np.linalg.norm(L)       # light from the upper right, in front

ys, xs = np.mgrid[0:N * SS, 0:N * SS]
PX, PY = (xs + 0.5) / SS, (ys + 0.5) / SS                        # sample positions in portrait pixels (y down)

# Layer buffers at supersampled resolution: material name + tone level per sample
mat = np.full(PX.shape, '', dtype=object)
lvl = np.zeros(PX.shape, dtype=np.int8)
EXTRA = {'bg0': '#0b0f1c', 'bg1': '#121a2e', 'bg2': '#1b2440', 'bg3': '#2b2658', 'bg4': '#3d2f78',
         'sclera': '#d9d2cc', 'scar': '#d7ab83', 'lash': '#140e18'}


def bands(i, cuts=(-0.12, 0.42, 0.82)):
    lv = np.full(i.shape, 1, dtype=np.int8)
    lv[i >= cuts[0]] = 2; lv[i >= cuts[1]] = 3; lv[i >= cuts[2]] = 4
    return lv


def ellipsoid(cx, cy, rx, ry, rot=0.0):
    ca, sa = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    dx, dy = PX - cx, PY - cy
    lx, ly = (dx * ca + dy * sa) / rx, (-dx * sa + dy * ca) / ry
    rr = lx * lx + ly * ly
    nx, ny = lx * ca - ly * sa, lx * sa + ly * ca
    nz = np.sqrt(np.clip(1 - rr, 0, 1))
    return rr <= 1, nx * L[0] + ny * L[1] + nz * L[2]


def poly(pts):
    inside = np.zeros(PX.shape, dtype=bool)
    for i in range(len(pts)):
        (x1, y1), (x2, y2) = pts[i], pts[(i + 1) % len(pts)]
        cond = (y1 > PY) != (y2 > PY)
        with np.errstate(divide='ignore', invalid='ignore'):
            xint = (x2 - x1) * (PY - y1) / (y2 - y1 + 1e-12) + x1
        inside ^= cond & (PX < xint)
    return inside


def stroke(a, b, r0, r1):
    a, b = np.array(a, float), np.array(b, float)
    d = b - a; dd = float(d @ d) or 1e-6
    t = np.clip(((PX - a[0]) * d[0] + (PY - a[1]) * d[1]) / dd, 0, 1)
    cx, cy = a[0] + t * d[0], a[1] + t * d[1]
    r = r0 + (r1 - r0) * t
    ox, oy = PX - cx, PY - cy
    dist = np.hypot(ox, oy)
    nz = np.sqrt(np.clip(1 - (dist / r) ** 2, 0, 1))
    return dist <= r, (ox / r) * L[0] + (oy / r) * L[1] + nz * L[2]


def paint(mask, material, level):
    mat[mask] = material
    lvl[mask] = np.broadcast_to(level, mask.shape)[mask] if isinstance(level, np.ndarray) else level


# --- Background: deep water with a violet glow behind her head ---------------------------------------------
g = np.clip(1 - np.hypot(PX - 60, PY - 30) / 74, 0, 1)
bgl = np.select([g > 0.74, g > 0.52, g > 0.32, g > 0.14], [4, 3, 2, 1], 0).astype(np.int8)
paint(np.ones(PX.shape, bool), 'bg', bgl)

# --- Harpoon over her left shoulder (viewer's right) ---------------------------------------------------------
m, _ = stroke((70, 98), (89, 20), 1.6, 1.5)
paint(m, 'wood', np.where(PX - 70 - (98 - PY) * 0.244 > -0.3, 3, 1))
m, _ = stroke((85.6, 36), (88.2, 25), 2.0, 2.0)
paint(m, 'red', 2)
barbs = poly([(86.4, 25.5), (91.6, 25.0), (93.4, 17.5), (92.0, 21.5), (86.9, 21.0), (84.6, 17.8)])
blade = poly([(87.3, 22.5), (91.4, 22.2), (93.4, 11.0), (91.6, 1.5), (88.2, 10.5)])
paint(barbs | blade, 'steel', np.where(PX > 90.4, 4, np.where(PX > 88.8, 3, 2)))

# --- Shoulders: oilskin coat, rope strap, bandaged chest, fur collar ------------------------------------------
coat = poly([(-2, 96), (0, 90), (14, 82), (34, 77), (62, 77), (82, 82), (96, 90), (98, 96)])
_, ci = ellipsoid(56, 100, 52, 28)
paint(coat, 'coat', bands(ci, (-0.2, 0.78, 1.1)))
paint(poly([(40, 80), (56, 80), (49, 97)]), 'wrap', np.where(PX < 47, 2, 3))
paint(poly([(12, 84), (19, 81), (40, 97), (32, 97)]), 'belt', np.where(((PX + PY).astype(int) % 4) < 2, 2, 3))
fur_m, fur_i = ellipsoid(48, 79, 30, 7.5)
tufts = fur_m | poly([(18, 78), (22, 85), (27, 79)]) | poly([(69, 79), (74, 85), (78, 78)])
paint(tufts, 'fur', bands(fur_i + 0.18 * np.sin(PX * 1.9), (-0.3, 0.3, 0.75)))

# --- Neck and face -------------------------------------------------------------------------------------------------
paint(poly([(38, 58), (58, 58), (59, 79), (37, 79)]), 'skin', 1)
paint(poly([(46, 58), (58, 58), (59, 79), (48, 79)]), 'skin', 2)
cran = ellipsoid(47, 38, 19, 20, rot=-4)[0]
jaw = poly([(29, 40), (31.5, 53), (38, 63), (46, 68.5), (53, 67.5), (61, 59.5), (65.5, 48), (66.5, 38), (62, 28), (33, 28)])
face = cran | jaw
_, fi = ellipsoid(50, 46, 19, 23)
paint(face, 'skin', bands(fi, (-0.45, 0.33, 0.82)))
paint(face & (PX < 32.5) & (PY > 44), 'skin', 1)                 # the cheek turning away into shadow
paint(face & (PY > 63.5), 'skin', 1)                             # under the chin

# --- Hair: silver mane parted over the brow, the long braid over her right shoulder ---------------------------------
mane_m, mane_i = ellipsoid(45, 29, 23, 16, rot=-8)
cap = mane_m & ((PY < 35 - (PX - 30) * 0.16) | (PX < 31))
side = poly([(22, 26), (33, 25), (33, 46), (31, 58), (28, 70), (22, 66), (21, 44)])
fringe = (poly([(31, 26), (44, 25), (41, 41), (38, 36), (35, 41)]) | poly([(43, 24), (58, 24), (61, 36), (56, 32), (51, 38), (48, 31)])
          | poly([(57, 23), (66, 27), (68, 40), (63, 33)]))
hair = cap | side | fringe
paint(hair, 'hair', bands(mane_i + 0.2 * np.sin(PX * 1.15 + PY * 0.4), (-0.25, 0.25, 0.7)))
m, i = ellipsoid(31, 14, 7, 5.5)
paint(m, 'hair', bands(i, (-0.2, 0.3, 0.75)))
m, _ = stroke((23, 18), (41, 8), 1.0, 0.8)
paint(m, 'fur', 3)
bx, by = 25.0, 64.0
for k in range(8):
    nxp, nyp = bx + 1.4 + (k % 2) * 0.5, by + 4.6
    m, i = ellipsoid((bx + nxp) / 2, (by + nyp) / 2, 3.9 - k * 0.12, 3.1, rot=70 + (22 if k % 2 else -22))
    paint(m, 'hair', bands(i + (0.15 if k % 2 else -0.1), (-0.2, 0.3, 0.75)))
    bx, by = nxp, nyp

# --- Reduce to the 96 grid by majority vote ---------------------------------------------------------------
key = np.char.add(mat.astype(str), lvl.astype(str))
flat = key.reshape(N, SS, N, SS).transpose(0, 2, 1, 3).reshape(N, N, SS * SS)
grid_mat = np.empty((N, N), dtype=object)
grid_lv = np.zeros((N, N), dtype=np.int8)
for y in range(N):
    for x in range(N):
        vals, counts = np.unique(flat[y, x], return_counts=True)
        best = vals[counts.argmax()]
        grid_mat[y, x] = best[:-1]
        grid_lv[y, x] = int(best[-1])


def color(material: str, level: int) -> tuple[int, int, int]:
    if material == 'bg':
        return hex_rgb(EXTRA[f'bg{level}'])
    if material in EXTRA:
        return hex_rgb(EXTRA[material])
    return hex_rgb(MATERIALS[material][max(0, min(4, level))])


img = np.zeros((N, N, 3), dtype=np.uint8)
for y in range(N):
    for x in range(N):
        img[y, x] = color(grid_mat[y, x], grid_lv[y, x])


def put(x, y, material, level=2):
    if 0 <= x < N and 0 <= y < N:
        img[y, x] = color(material, level)


# Silhouette outline against the water
fig = grid_mat != 'bg'
edge = fig & ~(np.roll(fig, 1, 0) & np.roll(fig, -1, 0) & np.roll(fig, 1, 1) & np.roll(fig, -1, 1))
for y, x in zip(*np.nonzero(edge)):
    if 0 < y < N - 1 and 0 < x < N - 1:
        img[y, x] = hex_rgb(OUTLINE)
# Internal lines: jaw against the neck, hair against the face, collar top
for y in range(1, N - 1):
    for x in range(1, N - 1):
        m0 = grid_mat[y, x]
        below, right = grid_mat[y + 1, x], grid_mat[y, x + 1]
        if m0 == 'hair' and (below == 'skin' or right == 'skin' or grid_mat[y, x - 1] == 'skin'):
            img[y, x] = color('hair', 0)
        if m0 == 'skin' and below == 'skin' and y > 52 and grid_lv[y, x] > grid_lv[y + 1, x] + 1:
            img[y, x] = color('skin', 0)
        if m0 == 'fur' and grid_mat[y - 1, x] in ('skin', 'coat'):
            img[y, x] = color('fur', 1)

# --- Face details, placed by hand -----------------------------------------------------------------------------
# Rim light from the glow along the top of her hair
for y in range(1, N - 1):
    for x in range(1, N - 1):
        if grid_mat[y, x] == 'hair' and grid_mat[y - 1, x] == 'bg' and grid_lv[y - 1, x] >= 2 and x > 36:
            img[y, x] = color('glow', 3)
            if grid_mat[y + 1, x] == 'hair':
                img[y + 1, x] = color('hair', 4)
# Brows: drawn down toward the nose (resolve, not anger)
for x, y in ((34, 39), (35, 39), (36, 39), (37, 39), (38, 40), (39, 40), (40, 40), (41, 41), (42, 41), (43, 42)):
    put(x, y, 'hair', 0)
for x, y in ((35, 40), (36, 40), (37, 40)):
    put(x, y, 'hair', 1)
for x, y in ((53, 42), (54, 41), (55, 40), (56, 40), (57, 39), (58, 39), (59, 39)):
    put(x, y, 'hair', 0)
# Near eye (open): lash line, white, violet iris with its glint
EYE = [".LLLLLLLL.",
       "LWWIIIWWW.",
       ".WWIGIWWs.",
       "...sss...."]
for r, row in enumerate(EYE):
    for c, ch in enumerate(row):
        x, y = 34 + c, 42 + r
        if ch == 'L': put(x, y, 'lash')
        elif ch == 'W': put(x, y, 'sclera')
        elif ch == 'I': put(x, y, 'eye', 3 if r == 1 else 2)
        elif ch == 'G': put(x, y, 'glow', 4)
        elif ch == 's': put(x, y, 'skin', 1)
FAR = ["LLLLLLL",
       "WIIIWW.",
       "IGIWW..",
       ".ss...."]
for r, row in enumerate(FAR):
    for c, ch in enumerate(row):
        x, y = 53 + c, 42 + r
        if ch == 'L': put(x, y, 'lash')
        elif ch == 'W': put(x, y, 'sclera')
        elif ch == 'I': put(x, y, 'eye', 3 if r == 1 else 2)
        elif ch == 'G': put(x, y, 'glow', 4)
        elif ch == 's': put(x, y, 'skin', 1)
# Lit planes: forehead, the far cheekbone, the bridge of the nose
for x, y in ((52, 33), (53, 33), (54, 34), (55, 34), (56, 35), (57, 35), (59, 47), (60, 47), (60, 48), (61, 49), (50, 45), (50, 46), (50, 47)):
    put(x, y, 'skin', 4)
# Nose: bridge in shadow, a lit tip, the nostril
for y in range(46, 53):
    put(49, y, 'skin', 1)
put(50, 53, 'skin', 1); put(51, 54, 'skin', 0); put(52, 54, 'skin', 1); put(53, 53, 'skin', 4); put(52, 53, 'skin', 3)
# Mouth: set, one corner lifted
for x in range(45, 54):
    put(x, 59, 'mouth', 1 if 45 < x < 53 else 2)
put(54, 58, 'mouth', 2); put(55, 57, 'skin', 1)
for x in range(46, 53):
    put(x, 60, 'skin', 4)
for x in range(47, 52):
    put(x, 61, 'skin', 1)
# An old line scar through the near brow and cheek
for x, y in ((38, 37), (38, 38), (39, 47), (40, 48), (40, 49), (41, 50)):
    put(x, y, 'scar')
# Whale-bone hook in the ear
put(30, 51, 'fur', 3); put(30, 52, 'fur', 3); put(31, 53, 'fur', 2)

out = Image.fromarray(img).resize((N * 12, N * 12), Image.NEAREST)
path = os.path.join(ROOT, 'public', 'portraits', 'isana-pixel-fallback.png')
out.save(path, optimize=True)
print('wrote', path)
