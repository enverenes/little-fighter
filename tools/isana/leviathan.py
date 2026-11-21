"""The leviathan Isana calls with her ultimate: a scarred, glowing whale in the same pixel language as the fighters.

Drawn head to the right on a native canvas; the game rotates it along its breach arc and scales it 2x.
"""
from __future__ import annotations

import math

import numpy as np

from rig import OUTLINE, PAL

LW, LH = 204, 76          # native canvas
CY = 38                    # spine height at rest

# Leviathan tones (line, shadow, base, light, highlight) — registered with the shared palette
TONES = {
    'hide':  ['#0b0a17', '#141328', '#1f1d3b', '#2e2b55', '#433f74'],
    'belly': ['#2a2842', '#4c4970', '#6c6894', '#8e8ab4', '#aba7cc'],
    'glow':  ['#2a1f5c', '#5e49c4', '#8f7bff', '#c4b6ff', '#efeaff'],
    'tooth': ['#5b5570', '#9f99b4', '#cfcadf', '#e4e0ee', '#e4e0ee'],
    'maw':   ['#1a0710', '#3a0f1f', '#5c1a2e', '#7a2a3e', '#7a2a3e'],
    'scar':  ['#3a3858', '#56537a', '#7a769e', '#9a96bc', '#9a96bc'],
}
for tones in TONES.values():
    for h in tones:
        PAL.add(h)


def tone(mat: str, lv: int) -> int:
    return PAL.index[TONES[mat][lv]]


def profile(x: float) -> tuple[float, float, float]:
    """Spine centre and top / bottom half-thickness along the body (x from tail 0 to snout ~200)."""
    cy = CY + 3.0 * math.sin((x - 40) / 70)            # a slow S through the body
    if x < 14:
        return cy, 0, 0
    if x < 60:                                         # tail stock
        t = (x - 14) / 46
        return cy, 3 + 9 * t ** 1.2, 3 + 8 * t ** 1.2
    if x < 150:                                        # body swelling into the chest
        t = (x - 60) / 90
        return cy, 12 + 9 * math.sin(t * math.pi / 2), 11 + 8 * math.sin(t * math.pi / 2)
    if x < 199:                                        # blunt battering-ram head
        t = (x - 150) / 49
        top = 21 - 3 * t - 14 * max(0, t - 0.78) ** 1.4 * 6
        bot = 19 - 2 * t - 14 * max(0, t - 0.8) ** 1.4 * 6
        return cy - 1.5 * t, max(0, top), max(0, bot)
    return cy, 0, 0


def draw(open_mouth: bool) -> np.ndarray:
    idx = np.zeros((LH, LW), dtype=np.int16)
    mat = np.full((LH, LW), '', dtype=object)
    for x in range(LW):
        cy, top, bot = profile(x + 0.5)
        for y in range(LH):
            yy = y + 0.5
            if cy - top <= yy <= cy + bot and top + bot > 0:
                rel = (yy - (cy - top)) / max(1e-3, top + bot)   # 0 back .. 1 belly
                if rel > 0.72 and x > 30:
                    idx[y, x] = tone('belly', 3 if rel < 0.8 else 2)
                    mat[y, x] = 'belly'
                else:
                    lv = 4 if rel < 0.06 else 3 if rel < 0.2 else 2 if rel < 0.55 else 1
                    idx[y, x] = tone('hide', lv)
                    mat[y, x] = 'hide'
    # Flukes: two swept lobes off the tail stock, the upper one catching the light
    from PIL import Image, ImageDraw
    for pts, lv in (([(26, CY - 2), (15, CY - 6), (3, CY - 19), (8, CY - 8), (2, CY - 3)], 2),
                    ([(26, CY + 1), (15, CY + 4), (4, CY + 15), (9, CY + 5), (2, CY)], 1)):
        m = Image.new('L', (LW, LH), 0)
        ImageDraw.Draw(m).polygon(pts, fill=255)
        mask = np.array(m) > 0
        idx[mask & (idx == 0)] = tone('hide', lv)
        mat[mask & (mat == '')] = 'hide'
    # Throat pleats on the belly under the head
    for x in range(118, 192, 4):
        cy, top, bot = profile(x)
        for y in range(int(cy + bot * 0.45), int(cy + bot)):
            if 0 <= y < LH and mat[y, x] == 'belly':
                idx[y, x] = tone('belly', 1)
    # Pectoral fin behind the head, swept down and back
    for i in range(22):
        t = i / 21
        fx, fy = 138 - 16 * t, CY + 12 + 13 * t
        w = 4.5 * (1 - t) + 0.8
        for yy in range(int(fy - w), int(fy + w) + 1):
            xx = int(fx)
            if 0 <= yy < LH and 0 <= xx < LW:
                idx[yy, xx] = tone('hide', 2 if yy < fy else 1)
                mat[yy, xx] = 'hide'
                if xx + 1 < LW:
                    idx[yy, xx + 1] = tone('hide', 2 if yy < fy else 1)
                    mat[yy, xx + 1] = 'hide'
    # Dorsal ridge knuckles
    for x in range(64, 128, 9):
        cy, top, _ = profile(x)
        for k in range(3):
            for dx in range(-2 + k, 3 - k):
                y = int(cy - top) - 1 - k
                if 0 <= y < LH:
                    idx[y, x + dx] = tone('hide', 3)
                    mat[y, x + dx] = 'hide'
    # Old harpoon scars (pale gashes) and rows of bioluminescent spots along the flank
    for sx, sy, ln in ((96, -6, 10), (112, -2, 7), (150, -9, 9), (80, 2, 6)):
        cy, _, _ = profile(sx)
        for i in range(ln):
            x, y = sx + i, int(cy + sy - i * 0.5)
            if 0 <= y < LH and mat[y, x] == 'hide':
                idx[y, x] = tone('scar', 2)
    for row, (off, step, start, end) in enumerate(((-4, 7, 50, 176), (4, 9, 70, 160))):
        for x in range(start, end, step):
            cy, top, bot = profile(x)
            y = int(cy + off)
            if 0 <= y < LH and mat[y, x] == 'hide':
                idx[y, x] = tone('glow', 3)
                if row == 0 and x % 2 == 0 and mat[y, x + 1] == 'hide':
                    idx[y, x + 1] = tone('glow', 2)
    # Eye: a violet ember under a heavy brow
    ex, ey = 172, int(profile(172)[0] - 6)
    for dx, dy, lv in ((0, 0, 4), (1, 0, 3), (0, 1, 3), (1, 1, 2), (-1, 0, 2)):
        idx[ey + dy, ex + dx] = tone('glow', lv)
    for dx in range(-3, 4):
        idx[ey - 2, ex + dx] = tone('hide', 4 if dx < 2 else 3)
    # Jaw line and, when roaring, a gaping maw of peg teeth
    cy_h = profile(185)[0]
    if open_mouth:
        for x in range(150, 200):
            t = (x - 150) / 49
            top_y = int(cy_h + 1 + t * 1)
            gape = int(2 + 11 * t)
            for y in range(top_y, top_y + gape):
                if 0 <= y < LH and 0 <= x < LW and idx[y, x]:
                    idx[y, x] = tone('maw', 2 if y < top_y + gape // 2 else 1)
                    mat[y, x] = 'maw'
            if x % 3 == 0 and x > 156:
                for y in (top_y, top_y + 1):
                    if idx[y, x]:
                        idx[y, x] = tone('tooth', 2)
                yb = top_y + gape - 1
                for y in (yb, yb - 1):
                    if 0 <= y < LH and idx[y, x]:
                        idx[y, x] = tone('tooth', 3)
    else:
        for x in range(152, 198):
            y = int(cy_h + 2 + (x - 152) * 0.05)
            if idx[y, x]:
                idx[y, x] = tone('hide', 0)
            if x % 4 == 0 and x > 160 and idx[y + 1, x]:
                idx[y + 1, x] = tone('tooth', 1)
    # Outline
    filled = idx > 0
    grow = np.zeros_like(filled)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        grow |= np.roll(np.roll(filled, dy, 0), dx, 1)
    idx[grow & ~filled] = PAL.index[OUTLINE]
    return idx
