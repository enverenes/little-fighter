"""Isana's pixel rig: a posed 2-D skeleton rendered to the game's native sprite grid.

Poses are written in native pixels with y pointing UP and the feet centre at (0, 0),
the fighter facing +x. Every body part is drawn at SS x resolution with a small
cel-shading model (fixed light from the upper front), reduced to native pixels by
coverage, composited back-to-front, then outlined. Thin props (the harpoon shaft,
the face) are drawn straight onto the native grid so they stay crisp.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field

import numpy as np

SS = 4                     # supersampling factor for the soft volumes
W, H = 192, 128            # native frame canvas
OX, OY = 80, 104           # feet origin inside the frame (image space, y down)

# --- Palette -----------------------------------------------------------------------
# Tones per material: line, shadow, base, light, highlight
MATERIALS: dict[str, list[str]] = {
    'skin':   ['#3e2419', '#6b3f2b', '#8f5b3c', '#b07650', '#c9956b'],
    'hair':   ['#343448', '#65647d', '#9c9aac', '#c1becc', '#e1dce6'],
    'coat':   ['#211a31', '#3c2a48', '#63415e', '#896077', '#b98c9d'],
    'vest':   ['#101b29', '#1d2b40', '#30435c', '#4a637a', '#71899a'],
    'bronze': ['#34271d', '#60442b', '#956a3b', '#c79955', '#edd099'],
    'lining': ['#2a1a0f', '#5a3a2a', '#7a4c34', '#9a6446', '#b27a56'],
    'fur':    ['#5a4d3c', '#95866d', '#c2b391', '#ddd0b1', '#ece3cc'],
    'pants':  ['#11131d', '#1f2333', '#2d3348', '#414a66', '#556082'],
    'boot':   ['#211b23', '#362932', '#514049', '#755b59', '#a28071'],
    'wrap':   ['#4c4538', '#968b77', '#c4b9a2', '#ddd4c0', '#ebe5d6'],
    'belt':   ['#3a2a14', '#7a5c30', '#a6834a', '#c9a766', '#dcc083'],
    'wood':   ['#2c1a0e', '#5a3a20', '#7f5530', '#a57543', '#bf8f58'],
    'steel':  ['#2a303c', '#5a6576', '#8b97aa', '#c1cad8', '#e2e8f0'],
    'red':    ['#3c0f16', '#7a1f2a', '#a8303c', '#d0504e', '#e7766a'],
    'glow':   ['#2a1f5c', '#5e49c4', '#8f7bff', '#c4b6ff', '#efeaff'],
    'eye':    ['#140e18', '#140e18', '#241a2c', '#6d5ab8', '#b8a8ff'],
    'mouth':  ['#3e1b17', '#5a2620', '#7a3a30', '#8f4a3c', '#9c5a48'],
}
OUTLINE = '#140f1a'
SMEAR = '#ffffff'          # pure white smear pixels: the renderer tints them with the fighter's accent


def hex_rgb(h: str) -> tuple[int, int, int]:
    return int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)


class Palette:
    """Every colour the atlas may use, as indices into one table (0 = transparent)."""

    def __init__(self) -> None:
        self.colors: list[tuple[int, int, int, int]] = [(0, 0, 0, 0)]
        self.index: dict[str, int] = {}
        self.add(OUTLINE)
        self.add(SMEAR)
        for tones in MATERIALS.values():
            for h in tones:
                self.add(h)

    def add(self, h: str) -> int:
        if h not in self.index:
            self.index[h] = len(self.colors)
            self.colors.append((*hex_rgb(h), 255))
        return self.index[h]

    def tone(self, material: str, level: int) -> int:
        return self.index[MATERIALS[material][max(0, min(4, level))]]

    def rgba(self, idx: np.ndarray) -> np.ndarray:
        table = np.array(self.colors, dtype=np.uint8)
        return table[idx]


PAL = Palette()

LIGHT = np.array([0.42, 0.62, 0.66])
LIGHT = LIGHT / np.linalg.norm(LIGHT)


def level_of(intensity: np.ndarray, bands=(-0.08, 0.5, 0.86)) -> np.ndarray:
    lv = np.full(intensity.shape, 1, dtype=np.int8)
    lv[intensity >= bands[0]] = 2
    lv[intensity >= bands[1]] = 3
    lv[intensity >= bands[2]] = 4
    return lv


# --- Geometry helpers ------------------------------------------------------------------

def v(x: float, y: float) -> np.ndarray:
    return np.array([float(x), float(y)])


def polar(angle_deg: float, length: float) -> np.ndarray:
    a = math.radians(angle_deg)
    return np.array([math.cos(a) * length, math.sin(a) * length])


def ik2(root: np.ndarray, target: np.ndarray, l1: float, l2: float, bend: int) -> tuple[np.ndarray, np.ndarray]:
    """Two-bone IK. bend=+1 puts the joint counter-clockwise of the root->target line."""
    d_vec = target - root
    d = float(np.linalg.norm(d_vec))
    reach = l1 + l2 - 1e-3
    if d < 1e-3:
        d_vec, d = np.array([0.0, -1.0]), 1e-3
    end = root + d_vec / max(d, 1e-6) * min(d, reach)
    d = min(max(d, abs(l1 - l2) + 1e-3), reach)
    base = math.atan2(d_vec[1], d_vec[0])
    cos_a = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)
    a = math.acos(max(-1.0, min(1.0, cos_a)))
    joint = root + np.array([math.cos(base + bend * a), math.sin(base + bend * a)]) * l1
    return joint, end


# --- Hi-res canvas -------------------------------------------------------------------------

class Grid:
    """Sample positions of every supersampled pixel, in pose space (y up)."""

    def __init__(self) -> None:
        ys, xs = np.mgrid[0:H * SS, 0:W * SS]
        self.px = (xs + 0.5) / SS - OX
        self.py = OY - (ys + 0.5) / SS


GRID = Grid()


@dataclass
class Part:
    name: str
    group: str
    material: str
    mask: np.ndarray                     # hi-res bool
    level: np.ndarray                    # hi-res int8 shade level (valid where mask)
    threshold: float = 0.5               # native coverage needed to keep a pixel


def _bbox(points: list[np.ndarray], pad: float) -> tuple[slice, slice]:
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    x0 = int(max(0, math.floor((min(xs) - pad + OX) * SS)))
    x1 = int(min(W * SS, math.ceil((max(xs) + pad + OX) * SS)))
    y0 = int(max(0, math.floor((OY - max(ys) - pad) * SS)))
    y1 = int(min(H * SS, math.ceil((OY - min(ys) + pad) * SS)))
    return slice(y0, max(y0, y1)), slice(x0, max(x0, x1))


def capsule(name: str, group: str, material: str, a: np.ndarray, b: np.ndarray, ra: float, rb: float,
            threshold: float = 0.5, bands=(-0.08, 0.5, 0.86), round_a=True, round_b=True) -> Part:
    mask = np.zeros((H * SS, W * SS), dtype=bool)
    level = np.zeros((H * SS, W * SS), dtype=np.int8)
    sy, sx = _bbox([a, b], max(ra, rb) + 1)
    px, py = GRID.px[sy, sx], GRID.py[sy, sx]
    d = b - a
    dd = float(d @ d) or 1e-6
    t_raw = ((px - a[0]) * d[0] + (py - a[1]) * d[1]) / dd
    t = np.clip(t_raw, 0, 1)
    cx, cy = a[0] + t * d[0], a[1] + t * d[1]
    r = ra + (rb - ra) * t
    ox, oy = px - cx, py - cy
    dist = np.hypot(ox, oy)
    inside = dist <= r
    if not round_a:
        inside &= t_raw >= 0
    if not round_b:
        inside &= t_raw <= 1
    nx, ny = ox / r, oy / r
    nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
    inten = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]
    mask[sy, sx] = inside
    level[sy, sx] = level_of(inten, bands)
    return Part(name, group, material, mask, level, threshold)


def ellipse(name: str, group: str, material: str, c: np.ndarray, rx: float, ry: float, angle: float = 0.0,
            threshold: float = 0.5, bands=(-0.08, 0.5, 0.86), clip=None) -> Part:
    mask = np.zeros((H * SS, W * SS), dtype=bool)
    level = np.zeros((H * SS, W * SS), dtype=np.int8)
    sy, sx = _bbox([c], max(rx, ry) + 1)
    px, py = GRID.px[sy, sx] - c[0], GRID.py[sy, sx] - c[1]
    ca, sa = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    lx = (px * ca + py * sa) / rx
    ly = (-px * sa + py * ca) / ry
    rr = lx * lx + ly * ly
    inside = rr <= 1
    if clip is not None:
        inside &= clip(GRID.px[sy, sx], GRID.py[sy, sx])
    nx = lx * ca - ly * sa
    ny = lx * sa + ly * ca
    nz = np.sqrt(np.clip(1 - rr, 0, 1))
    inten = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]
    mask[sy, sx] = inside
    level[sy, sx] = level_of(inten, bands)
    return Part(name, group, material, mask, level, threshold)


def polygon(name: str, group: str, material: str, pts: list[np.ndarray], shade=None,
            threshold: float = 0.5) -> Part:
    """Filled polygon. `shade(px, py) -> level array` colours it (default: base tone)."""
    mask = np.zeros((H * SS, W * SS), dtype=bool)
    level = np.zeros((H * SS, W * SS), dtype=np.int8)
    sy, sx = _bbox(pts, 1)
    px, py = GRID.px[sy, sx], GRID.py[sy, sx]
    inside = np.zeros(px.shape, dtype=bool)
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        cond = (y1 > py) != (y2 > py)
        with np.errstate(divide='ignore', invalid='ignore'):
            xint = (x2 - x1) * (py - y1) / (y2 - y1 + 1e-12) + x1
        inside ^= cond & (px < xint)
    mask[sy, sx] = inside
    level[sy, sx] = shade(px, py) if shade else 2
    return Part(name, group, material, mask, level, threshold)


def tapered(name: str, group: str, material: str, a: np.ndarray, b: np.ndarray, widths: list[tuple[float, float]],
            front_bias: list[tuple[float, float]] | None = None, threshold: float = 0.5,
            bands=(-0.08, 0.5, 0.86)) -> Part:
    """A body segment from a to b whose half-width follows `widths` [(t, w)], shaded as a cylinder.
    `front_bias` shifts the centre line sideways (e.g. the chest bulging forward)."""
    mask = np.zeros((H * SS, W * SS), dtype=bool)
    level = np.zeros((H * SS, W * SS), dtype=np.int8)
    wmax = max(w for _, w in widths)
    sy, sx = _bbox([a, b], wmax + 2)
    px, py = GRID.px[sy, sx], GRID.py[sy, sx]
    d = b - a
    length = float(np.linalg.norm(d)) or 1e-6
    u = d / length
    nrm = np.array([u[1], -u[0]])          # right-hand normal (forward when the spine points up)
    rel_x, rel_y = px - a[0], py - a[1]
    t = (rel_x * u[0] + rel_y * u[1]) / length
    s = rel_x * nrm[0] + rel_y * nrm[1]
    ts = [p[0] for p in widths]
    ws = [p[1] for p in widths]
    w = np.interp(t, ts, ws)
    if front_bias:
        s = s - np.interp(t, [p[0] for p in front_bias], [p[1] for p in front_bias])
    inside = (t >= 0) & (t <= 1) & (np.abs(s) <= w)
    ns = np.clip(s / np.maximum(w, 1e-3), -1, 1)
    nx = ns * nrm[0]
    ny = ns * nrm[1] + 0.25
    nz = np.sqrt(np.clip(1 - ns * ns, 0, 1))
    inten = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]
    mask[sy, sx] = inside
    level[sy, sx] = level_of(inten, bands)
    return Part(name, group, material, mask, level, threshold)


# --- Native layers ---------------------------------------------------------------------

class Canvas:
    """Native frame: palette indices, owning group and draw depth per pixel."""

    def __init__(self) -> None:
        self.idx = np.zeros((H, W), dtype=np.int16)
        self.group = np.full((H, W), '', dtype=object)
        self.depth = np.full((H, W), -1, dtype=np.int16)
        self.material = np.full((H, W), '', dtype=object)
        self.level = np.zeros((H, W), dtype=np.int8)
        self.order = 0

    def put_part(self, part: Part) -> None:
        cov = part.mask.reshape(H, SS, W, SS).mean(axis=(1, 3))
        keep = cov >= part.threshold
        if not keep.any():
            self.order += 1
            return
        # Shade: the most common level among the covered sub-pixels of each native pixel
        lv = np.where(part.mask, part.level, 0).reshape(H, SS, W, SS).transpose(0, 2, 1, 3).reshape(H, W, SS * SS)
        m = part.mask.reshape(H, SS, W, SS).transpose(0, 2, 1, 3).reshape(H, W, SS * SS)
        counts = np.stack([((lv == k) & m).sum(axis=2) for k in range(5)], axis=2)
        best = counts.argmax(axis=2).astype(np.int8)
        best = np.maximum(best, 1)
        self._paint(keep, part.group, part.material, best)

    def _paint(self, keep: np.ndarray, group: str, material: str, levels: np.ndarray | int) -> None:
        lv = np.broadcast_to(np.asarray(levels, dtype=np.int8), keep.shape)
        tones = np.array([PAL.tone(material, k) for k in range(5)], dtype=np.int16)
        self.idx[keep] = tones[lv[keep]]
        self.group[keep] = group
        self.material[keep] = material
        self.level[keep] = lv[keep]
        self.depth[keep] = self.order
        self.order += 1

    def put_pixels(self, pixels: list[tuple[int, int, str, int]], group: str) -> None:
        """Native pixels in pose space: (x, y, material, level)."""
        for x, y, mat, lv in pixels:
            ix, iy = OX + int(round(x)), OY - int(round(y))
            if 0 <= ix < W and 0 <= iy < H:
                self.idx[iy, ix] = PAL.tone(mat, lv) if mat != 'smear' else PAL.index[SMEAR]
                self.group[iy, ix] = group
                self.material[iy, ix] = mat
                self.level[iy, ix] = lv
                self.depth[iy, ix] = self.order
        self.order += 1

    def pose_to_image(self, p: np.ndarray) -> tuple[float, float]:
        return OX + p[0], OY - p[1]


def bresenham(x0: int, y0: int, x1: int, y1: int) -> list[tuple[int, int]]:
    pts = []
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
    err = dx + dy
    while True:
        pts.append((x0, y0))
        if x0 == x1 and y0 == y1:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x0 += sx
        if e2 <= dx:
            err += dx
            y0 += sy
    return pts
