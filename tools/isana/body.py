"""Isana's body: bone lengths, part shapes and the draw order, from a pose to a native frame."""
from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np

from rig import (H, OX, OY, PAL, SMEAR, OUTLINE, W, Canvas, bresenham, capsule, ellipse, ik2, polar, polygon,
                 tapered, v, level_of, LIGHT, GRID, SS)

# Bone lengths and radii in native pixels (56 px from sole to crown)
THIGH, SHIN = 12.6, 12.2
TORSO = 15.0
NECK = 2.2
HEAD_R = 5.5
UPPER_ARM, FOREARM = 9.6, 8.8
HARPOON = 62.0
ANKLE_UP = 2.2           # ankle height above the sole


@dataclass
class Solved:
    hip: np.ndarray
    neck: np.ndarray
    head: np.ndarray
    spine: np.ndarray       # unit vector pelvis -> neck
    shoulderF: np.ndarray
    shoulderB: np.ndarray
    elbowF: np.ndarray
    elbowB: np.ndarray
    handF: np.ndarray
    handB: np.ndarray
    kneeF: np.ndarray
    kneeB: np.ndarray
    ankleF: np.ndarray
    ankleB: np.ndarray
    toeF: np.ndarray
    toeB: np.ndarray
    hipF: np.ndarray
    hipB: np.ndarray
    butt: np.ndarray | None
    tip: np.ndarray | None


def harpoon_line(h: dict) -> tuple[np.ndarray, np.ndarray]:
    ang = h['ang']
    d = polar(ang, 1.0)
    ref = h.get('ref', h.get('gF') if h.get('gF') is not None else h.get('gB', 0.5))
    at = v(*h['at'])
    butt = at - d * HARPOON * ref
    return butt, butt + d * HARPOON


def solve(p: dict) -> Solved:
    hip = v(*p['hip'])
    lean = math.radians(p.get('lean', 0))
    spine = np.array([math.sin(lean), math.cos(lean)])
    neck = hip + spine * TORSO
    head_dir = math.radians(p.get('lean', 0) * 0.5 + p.get('head', 0))
    head = neck + np.array([math.sin(head_dir), math.cos(head_dir)]) * (NECK + HEAD_R - 0.6) + v(0.6, 0)
    side = np.array([spine[1], -spine[0]])   # forward across the chest
    shoulder = neck - spine * 2.2
    shoulderF = shoulder + side * 0.6
    shoulderB = shoulder - side * 1.2 + spine * 0.3
    hipF = hip + side * 0.8 - spine * 0.4
    hipB = hip - side * 0.8 - spine * 0.2

    butt = tip = None
    h = p.get('harp')
    grips = {}
    if h:
        butt, tip = harpoon_line(h)
        for key in ('gF', 'gB'):
            if h.get(key) is not None:
                grips[key] = butt + (tip - butt) * h[key]

    def arm(sh, target, bend):
        return ik2(sh, target, UPPER_ARM, FOREARM, bend)

    tF = grips.get('gF', v(*p['hF']) if p.get('hF') is not None else shoulderF + v(3, -14))
    tB = grips.get('gB', v(*p['hB']) if p.get('hB') is not None else shoulderB + v(-2, -14))
    elbowF, handF = arm(shoulderF, tF, p.get('eF', -1))
    elbowB, handB = arm(shoulderB, tB, p.get('eB', -1))

    def leg(hp, ankle, bend):
        return ik2(hp, ankle, THIGH, SHIN, bend)

    aF = v(*p['fF']) + v(0, ANKLE_UP)
    aB = v(*p['fB']) + v(0, ANKLE_UP)
    kneeF, ankleF = leg(hipF, aF, p.get('kF', 1))
    kneeB, ankleB = leg(hipB, aB, p.get('kB', 1))
    toeF = ankleF + polar(p.get('toeF', 0), 4.6)
    toeB = ankleB + polar(p.get('toeB', 0), 4.6)
    return Solved(hip, neck, head, spine, shoulderF, shoulderB, elbowF, elbowB, handF, handB,
                  kneeF, kneeB, ankleF, ankleB, toeF, toeB, hipF, hipB, butt, tip)


# --- Parts ------------------------------------------------------------------------------------

def leg_parts(s: Solved, front: bool) -> list:
    g = 'legF' if front else 'legB'
    hp, kn, an, to = (s.hipF, s.kneeF, s.ankleF, s.toeF) if front else (s.hipB, s.kneeB, s.ankleB, s.toeB)
    parts = [
        capsule(g + '.thigh', g, 'pants', hp, kn, 3.7, 2.9),
        capsule(g + '.shin', g, 'pants', kn, an, 2.9, 2.35),
        # Tall whaler's boot: from just under the knee to the sole
        capsule(g + '.boot', g, 'boot', kn + (an - kn) * 0.34, an, 2.8, 2.4, round_a=False),
        capsule(g + '.foot', g, 'boot', an, to, 2.35, 1.7),
    ]
    # Boot cuff: a lighter fold ring below the knee
    cuff = kn + (an - kn) * 0.34
    parts.append(capsule(g + '.cuff', g, 'boot', cuff - (an - kn) * 0.04, cuff + (an - kn) * 0.06, 2.55, 2.55,
                         bands=(-0.5, -0.2, 0.6)))
    return parts


def arm_parts(s: Solved, front: bool, fist=True) -> list:
    g = 'armF' if front else 'armB'
    sh, el, hd = (s.shoulderF, s.elbowF, s.handF) if front else (s.shoulderB, s.elbowB, s.handB)
    fore = hd - el
    parts = [
        capsule(g + '.upper', g, 'skin', sh, el, 2.85, 2.2),
        capsule(g + '.fore', g, 'skin', el, hd, 2.3, 1.9),
        # Bone-white bandage wraps from mid-forearm to the knuckles
        capsule(g + '.wrap', g, 'wrap', el + fore * 0.55, hd - fore * 0.12, 2.35, 2.1, round_a=False),
        ellipse(g + '.hand', g, 'wrap' if fist else 'skin', hd, 2.4, 2.1, threshold=0.4),
    ]
    if front:
        # One bronze shoulder shell: an asymmetric hunter's silhouette, attached to the arm.
        parts.append(capsule(g+'.pauldron',g,'bronze',sh,sh+(el-sh)*.3,3.5,3.0,bands=(-.2,.45,.9)))
    return parts


def torso_parts(s: Solved, p: dict) -> list:
    parts = []
    top = s.neck - s.spine * 0.6
    # Sleeveless oilskin coat over the chest; the chest leads forward a little
    parts.append(tapered('torso.coat', 'torso', 'coat', s.hip - s.spine * 1.4, top,
                         [(0, 5.0), (0.3, 4.6), (0.62, 5.6), (0.85, 5.8), (1, 4.6)],
                         front_bias=[(0, -0.2), (0.5, 0.2), (0.78, 0.9), (1, 0.2)]))
    side=np.array([s.spine[1],-s.spine[0]])
    # Open coat, navy shirt and a single diagonal leather harness; large readable value blocks.
    parts.append(tapered('torso.vest','torso','vest',s.hip+s.spine*1.5+side*.8,top+side*.7,
                         [(0,2.2),(.5,3.1),(1,2.7)]))
    parts.append(capsule('torso.harness','torso','boot',top-side*2.2,s.hip+side*3.0,1.1,1.1))
    buckle=s.hip+s.spine*7+side*.4
    parts.append(ellipse('torso.buckle','torso','bronze',buckle,1.4,1.0))
    return parts


def coat_tail(s: Solved, p: dict, front: bool) -> list:
    """The long split coat: a back tail behind the legs and a short near-side flap."""
    flare = math.radians(p.get('coat', 8))
    side = np.array([s.spine[1], -s.spine[0]])
    waist = s.hip - s.spine * 0.8
    if not front:
        back_top = waist - side * 4.2
        front_top = waist + side * 1.5
        down = np.array([-math.sin(flare), -math.cos(flare)])
        length = p.get('coatLen', 17.5)
        back_bot = back_top + down * length + np.array([-1.5, 0])
        front_bot = front_top + np.array([-math.sin(flare * 0.6), -math.cos(flare * 0.6)]) * (length - 2.5)
        pts = [back_top, front_top, front_bot, back_bot]

        def shade(px, py):
            # Folds: two soft shadow creases along the hem direction
            along = (px - back_top[0]) * down[1] - (py - back_top[1]) * down[0]
            lv = np.full(px.shape, 2, dtype=np.int8)
            lv[np.sin(along * 1.3) > 0.55] = 1
            lv[(py - back_top[1]) * -1 > length * 0.82] = 1
            return lv
        return [polygon('coatB.tail', 'coatB', 'coat', pts, shade=shade)]
    # Near-side flap over the front thigh, following it
    thigh_dir = (s.kneeF - s.hipF) / (np.linalg.norm(s.kneeF - s.hipF) + 1e-6)
    top_a = waist + side * 3.9
    top_b = waist - side * 2.4
    flap_len = p.get('flapLen', 9.5)
    swing = np.array([-math.sin(flare * 0.5), -math.cos(flare * 0.5)])
    bot_a = top_a + (thigh_dir * 0.6 + swing * 0.4) * flap_len
    bot_b = top_b + swing * (flap_len + 1.5)

    def shade_f(px, py):
        lv = np.full(px.shape, 2, dtype=np.int8)
        rel = (px - top_a[0]) * side[0] + (py - top_a[1]) * side[1]
        lv[rel > -1.2] = 3
        lv[rel < -4.6] = 1
        return lv
    return [polygon('coatF.flap', 'coatF', 'coat', [top_a, top_b, bot_b, bot_a], shade=shade_f)]


def belt_parts(s: Solved) -> list:
    side = np.array([s.spine[1], -s.spine[0]])
    c = s.hip + s.spine * 0.9
    parts = [capsule('belt.band', 'belt', 'belt', c - side * 4.6, c + side * 4.8, 1.0, 1.0, bands=(-0.1, 0.55, 1.1))]
    # Rope coil hanging on the back hip
    coil = c - side * 3.4 - s.spine * 3.2
    parts.append(ellipse('belt.coil', 'belt', 'belt', coil, 2.1, 1.8, threshold=0.5, bands=(0.1, 0.75, 1.1)))
    return parts


def collar_parts(s: Solved) -> list:
    side = np.array([s.spine[1], -s.spine[0]])
    c = s.neck - s.spine * 1.2 - side * 0.4
    ang = math.degrees(math.atan2(side[1], side[0]))
    return [ellipse('torso.fur', 'fur', 'fur', c, 5.8, 2.15, angle=ang, bands=(-0.2, 0.35, 0.8))]


def head_parts(s: Solved, p: dict) -> list:
    hc = s.head
    tilt = p.get('lean', 0) * 0.5 + p.get('head', 0)
    parts = [capsule('head.neck', 'head', 'skin', s.neck - s.spine * 0.6, hc - v(0.6, 2.5), 1.6, 1.6)]
    # Jaw leads the skull a little
    ta = math.radians(-tilt)
    rot = lambda q: np.array([q[0] * math.cos(ta) - q[1] * math.sin(ta), q[0] * math.sin(ta) + q[1] * math.cos(ta)])
    parts.append(ellipse('head.skull', 'head', 'skin', hc, HEAD_R, HEAD_R, bands=(-0.15, 0.45, 0.9)))
    parts.append(ellipse('head.jaw', 'head', 'skin', hc + rot(v(1.7, -2.4)), 3.3, 2.6, angle=-tilt, bands=(-0.15, 0.45, 0.9)))

    # Hair: a silver mane over the crown and the back of the skull, fringe over the brow
    hcx, hcy = hc

    def hair_clip(px, py):
        dx, dy = px - hcx, py - hcy
        # rotate into head space
        rx = dx * math.cos(-ta) - dy * math.sin(-ta)
        ry = dx * math.sin(-ta) + dy * math.cos(-ta)
        ang = np.degrees(np.arctan2(ry, rx))
        return (ang > 38) | (ang < -118) | (rx < -1.0) | (np.hypot(rx, ry) > HEAD_R + 0.15)
    parts.append(ellipse('head.hair', 'hair', 'hair', hc + rot(v(-0.8, 0.9)), HEAD_R + 1.0, HEAD_R + 0.8,
                         clip=hair_clip, bands=(-0.05, 0.45, 0.8)))
    # Fringe locks falling over the forehead
    for i, (bx, by, ln) in enumerate([(3.6, 3.4, 2.6), (1.8, 4.6, 3.2)]):
        a = hc + rot(v(bx, by))
        b = a + rot(v(1.3, -ln))
        parts.append(capsule(f'head.fringe{i}', 'hair', 'hair', a, b, 1.25, 0.55, threshold=0.45, bands=(-0.05, 0.4, 0.8)))
    # Top-knot tie and whale-bone pin at the crown
    knot = hc + rot(v(-3.4, 4.4))
    parts.append(ellipse('head.knot', 'hair', 'hair', knot, 2.1, 1.7, angle=-tilt, bands=(-0.05, 0.4, 0.8)))
    parts.append(capsule('head.pin', 'hair', 'fur', knot + rot(v(-2.4, 1.6)), knot + rot(v(2.0, -0.4)), 0.55, 0.55, threshold=0.35,
                         bands=(-0.5, 0.1, 0.9)))
    return parts


def braid_parts(s: Solved, p: dict) -> list:
    tilt = p.get('lean', 0) * 0.5 + p.get('head', 0)
    ta = math.radians(-tilt)
    rot = lambda q: np.array([q[0] * math.cos(ta) - q[1] * math.sin(ta), q[0] * math.sin(ta) + q[1] * math.cos(ta)])
    start = s.head + rot(v(-4.2, -0.6))
    swing = p.get('braid', 10)
    parts = []
    pos = start
    ang = -100 - swing * 0.35
    for i in range(6):
        ang -= swing * 0.14
        nxt = pos + polar(ang, 2.35)
        r = 1.75 - i * 0.12
        parts.append(ellipse(f'braid.{i}', 'braid', 'hair', (pos + nxt) / 2, 1.5, r, angle=ang, threshold=0.45,
                             bands=(0.1, 0.55, 0.9) if i % 2 else (-0.1, 0.4, 0.85)))
        pos = nxt
    # Bound tip
    parts.append(ellipse('braid.tie', 'braid', 'red', pos, 1.1, 1.0, threshold=0.4))
    parts.append(capsule('braid.end', 'braid', 'hair', pos, pos + polar(ang - swing * 0.2, 2.4), 1.0, 0.4, threshold=0.4))
    return parts


# --- Harpoon (native) ---------------------------------------------------------------------------

def harpoon_pixels(butt: np.ndarray, tip: np.ndarray) -> list[tuple[int, int, str, int]]:
    """A two-tone shaft, a red cloth wrap and a barbed steel head, straight on the native grid."""
    d = tip - butt
    length = float(np.linalg.norm(d))
    u = d / length
    head_len = 9.0
    socket = tip - u * head_len
    px: list[tuple[int, int, str, int]] = []
    x0, y0 = int(round(butt[0])), int(round(butt[1]))
    x1, y1 = int(round(socket[0])), int(round(socket[1]))
    line = bresenham(x0, y0, x1, y1)
    steep = abs(u[1]) > abs(u[0])
    # the lit side of the shaft faces up (or forward when it stands upright)
    off = (1, 0) if steep else (0, -1)
    lit_first = True
    for i, (x, y) in enumerate(line):
        t = i / max(1, len(line) - 1)
        mat = 'wood'
        if 0.68 < t < 0.8:
            mat = 'red'          # cloth wrap under the head
        if t < 0.05:
            mat = 'steel'        # iron butt cap
        px.append((x, y, mat, 3 if lit_first else 2))
        px.append((x + off[0], y + off[1], mat, 1))
    # Head: socket collar, two barbs, leaf blade
    n = np.array([-u[1], u[0]])
    head: list[tuple[int, int, str, int]] = []
    samples = []
    for i in range(0, int(head_len * 4) + 1):
        t = i / 4
        c = socket + u * t
        # half-width profile of the blade (0 at the socket collar, barbs at t~2.5, leaf, point)
        if t < 1.0:
            w = 1.1
        elif t < 3.2:
            w = 1.0 + (t - 1.0) * 0.95      # barbs flare out
        elif t < 3.8:
            w = 1.2
        else:
            w = 1.9 * (1 - (t - 3.8) / (head_len - 3.8)) + 0.2
        samples.append((c, w))
    grid: dict[tuple[int, int], float] = {}
    for c, w in samples:
        steps = int(w * 4) + 1
        for j in range(-steps, steps + 1):
            q = c + n * (j / 4)
            key = (int(round(q[0])), int(round(q[1])))
            side = j / max(1, steps)
            grid[key] = max(grid.get(key, -9), side)
    for (x, y), side in grid.items():
        lv = 4 if side > 0.55 else 3 if side > 0.0 else 2 if side > -0.6 else 1
        head.append((x, y, 'steel', lv))
    return px + head


# --- Frame assembly --------------------------------------------------------------------------------

NO_EDGE = {('hair', 'head'), ('head', 'hair'), ('braid', 'hair'), ('hair', 'braid'), ('belt', 'torso'), ('torso', 'belt'),
           ('fur', 'torso'), ('head', 'fur'), ('fur', 'head'), ('hair', 'fur'), ('coatF', 'torso'), ('torso', 'coatF'),
           ('belt', 'coatF'), ('coatF', 'belt'), ('belt', 'coatB'), ('torso', 'coatB'), ('coatF', 'coatB')}


def render(p: dict) -> tuple[np.ndarray, dict]:
    s = solve(p)
    cv = Canvas()
    hz = (p.get('harp') or {}).get('z', 'mid')
    harp = harpoon_pixels(s.butt, s.tip) if s.butt is not None else None
    if harp and (p.get('harp') or {}).get('buried'):
        harp = [q for q in harp if q[1] >= 0]

    def put(parts):
        for part in parts:
            cv.put_part(part)

    arm_b_over = p.get('armB') == 'over'
    arm_b = arm_parts(s, False)
    if harp and hz == 'back':
        cv.put_pixels(harp, 'harpoon')
    put(arm_b if not arm_b_over else arm_b[:1])
    if harp and hz == 'behind_body':
        cv.put_pixels(harp, 'harpoon')
    put(braid_parts(s, p))
    put(coat_tail(s, p, False))
    put(leg_parts(s, False))
    put(torso_parts(s, p))
    put(collar_parts(s))
    put(head_parts(s, p))
    put(leg_parts(s, True))
    put(coat_tail(s, p, True))
    put(belt_parts(s))
    if arm_b_over:
        put(arm_b[1:])
    if harp and hz == 'mid':
        cv.put_pixels(harp, 'harpoon')
    put(arm_parts(s, True))
    if harp and hz == 'front':
        cv.put_pixels(harp, 'harpoon')

    img = finish(cv, s, p)
    meta = {
        'handF': [round(float(s.handF[0]), 1), round(float(-s.handF[1]), 1)],
        'handB': [round(float(s.handB[0]), 1), round(float(-s.handB[1]), 1)],
        'foreF': round(math.atan2(-(s.handF - s.elbowF)[1], (s.handF - s.elbowF)[0]), 2),
        'tip': None if s.tip is None else [round(float(s.tip[0]), 1), round(float(-s.tip[1]), 1)],
    }
    return img, meta


def finish(cv: Canvas, s: Solved, p: dict) -> np.ndarray:
    idx = cv.idx.copy()
    filled = idx > 0
    group, depth, material = cv.group, cv.depth, cv.material
    # Internal separation lines: a front part's rim against whatever it covers
    edge = np.zeros_like(filled)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        g2 = np.roll(np.roll(group, dy, 0), dx, 1)
        d2 = np.roll(np.roll(depth, dy, 0), dx, 1)
        f2 = np.roll(np.roll(filled, dy, 0), dx, 1)
        diff = filled & f2 & (group != g2) & (d2 < depth)
        if diff.any():
            ys, xs = np.nonzero(diff)
            for y, x in zip(ys, xs):
                if (group[y, x], g2[y, x]) in NO_EDGE or group[y, x] == 'harpoon' or g2[y, x] == 'harpoon':
                    continue
                edge[y, x] = True
    for y, x in zip(*np.nonzero(edge)):
        idx[y, x] = PAL.tone(material[y, x], 0 if material[y, x] not in ('hair', 'fur', 'wrap') else 1)

    face(idx, cv, s, p)

    # Outer outline, 4-connected
    filled = idx > 0
    grow = np.zeros_like(filled)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        grow |= np.roll(np.roll(filled, dy, 0), dx, 1)
    outline = grow & ~filled
    idx[outline] = PAL.index[OUTLINE]

    # Smears (white, unoutlined) go on top, only over empty pixels
    for sm in p.get('smears', []):
        for x, y in smear_pixels(sm):
            ix, iy = OX + x, OY - y
            if 0 <= ix < W and 0 <= iy < H and idx[iy, ix] == 0:
                idx[iy, ix] = PAL.index[SMEAR]
    return idx


def smear_pixels(sm: dict) -> list[tuple[int, int]]:
    kind = sm.get('kind', 'arc')
    args = {k: val for k, val in sm.items() if k != 'kind'}
    if kind == 'arc':
        return arc_pixels(**args)
    out: set[tuple[int, int]] = set()
    if kind == 'line':
        x0, x1, y, w = int(sm['x0']), int(sm['x1']), int(sm['y']), sm.get('w', 0)
        for x in range(min(x0, x1), max(x0, x1) + 1):
            out.add((x, y))
            f = (x - x0) / max(1, x1 - x0)
            if w and 0.25 < f < 0.92:
                out.add((x, y - 1))
        return sorted(out)
    if kind == 'ray':
        pts = bresenham(int(sm['x0']), int(sm['y0']), int(sm['x1']), int(sm['y1']))
        steep = abs(sm['y1'] - sm['y0']) > abs(sm['x1'] - sm['x0'])
        for i, (x, y) in enumerate(pts):
            out.add((x, y))
            if sm.get('w', 0) and 0.2 < i / max(1, len(pts) - 1) < 0.9:
                out.add((x + 1, y) if steep else (x, y - 1))
        return sorted(out)
    if kind == 'ring':
        cx, cy, rx, ry, w = sm['cx'], sm['cy'], sm['rx'], sm['ry'], sm.get('w', 1)
        front = sm.get('front')
        for yy in range(int(cy - ry - 2), int(cy + ry + 3)):
            for xx in range(int(cx - rx - 2), int(cx + rx + 3)):
                e = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
                inner = ((xx - cx) / max(1, rx - w * 2.2)) ** 2 + ((yy - cy) / max(0.8, ry - w * 0.8)) ** 2
                if e <= 1 and inner >= 1:
                    if front is True and yy > cy:
                        continue
                    if front is False and yy < cy:
                        continue
                    out.add((xx, yy))
        return sorted(out)
    return []


def arc_pixels(cx: float, cy: float, r0: float, r1: float, a0: float, a1: float, taper=True) -> list[tuple[int, int]]:
    """A crescent smear between radii r0..r1 over angles a0..a1 (deg), thinning toward a0."""
    out = set()
    lo, hi = min(a0, a1), max(a0, a1)
    for yy in range(int(cy - r1 - 2), int(cy + r1 + 3)):
        for xx in range(int(cx - r1 - 2), int(cx + r1 + 3)):
            dx, dy = xx - cx, yy - cy
            r = math.hypot(dx, dy)
            a = math.degrees(math.atan2(dy, dx))
            for k in (-360, 0, 360):
                aa = a + k
                if lo <= aa <= hi:
                    f = (aa - a0) / (a1 - a0) if a1 != a0 else 1
                    inner = r1 - (r1 - r0) * (f if taper else 1)
                    if inner <= r <= r1:
                        out.add((xx, yy))
    return sorted(out)


def face(idx: np.ndarray, cv: Canvas, s: Solved, p: dict) -> None:
    kind = p.get('face', 'normal')
    tilt = p.get('lean', 0) * 0.5 + p.get('head', 0)
    ta = math.radians(-tilt)
    rot = lambda q: np.array([q[0] * math.cos(ta) - q[1] * math.sin(ta), q[0] * math.sin(ta) + q[1] * math.cos(ta)])

    def put(q, mat, lv, only=('head',)):
        pt = s.head + rot(q)
        ix, iy = OX + int(round(pt[0])), OY - int(round(pt[1]))
        if 0 <= ix < W and 0 <= iy < H and cv.group[iy, ix] in only:
            idx[iy, ix] = PAL.tone(mat, lv) if mat != 'outline' else PAL.index[OUTLINE]

    if kind in ('normal', 'shout', 'fierce'):
        put(v(2.6, 0.4), 'eye', 1)
        put(v(2.6, -0.6), 'eye', 3)          # violet iris glint
        put(v(1.6, 1.8), 'hair', 1)          # brow
        put(v(2.6, 1.8), 'hair', 1)
        if kind == 'fierce':
            put(v(3.5, 1.4), 'hair', 1)
    elif kind in ('hurt', 'closed'):
        put(v(2.0, 0.2), 'eye', 1)
        put(v(3.0, -0.3), 'eye', 1)
        put(v(1.6, 1.6), 'hair', 1)
    put(v(0.0, -0.8), 'skin', 1)             # ear shadow
    put(v(-0.5, -0.2), 'skin', 1)
    if kind == 'shout':
        put(v(3.6, -2.6), 'mouth', 1)
        put(v(3.2, -3.1), 'mouth', 0)
    elif kind == 'hurt':
        put(v(3.5, -2.8), 'mouth', 1)
    else:
        put(v(3.8, -2.7), 'skin', 1)         # mouth corner


def render_harpoon_item() -> np.ndarray:
    """The harpoon alone, lying level with its point at the frame origin (the thrown projectile)."""
    tip = v(0, 30)
    butt = tip - v(HARPOON, 0)
    cv = Canvas()
    cv.put_pixels(harpoon_pixels(butt, tip), 'harpoon')
    idx = cv.idx.copy()
    filled = idx > 0
    grow = np.zeros_like(filled)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        grow |= np.roll(np.roll(filled, dy, 0), dx, 1)
    idx[grow & ~filled] = PAL.index[OUTLINE]
    return idx
