"""Animated previews of Isana's clips (GIF, 3x) for review and the character sheet.

    python3 tools/isana/gallery.py <out_dir>
"""
from __future__ import annotations

import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from body import render, render_harpoon_item          # noqa: E402
from leviathan import draw as draw_whale, LW, CY       # noqa: E402
from poses import POSES                                # noqa: E402
from rig import OX, OY, PAL                            # noqa: E402

BG = (35, 32, 45)
GROUND = (74, 68, 90)
SCALE = 3
TICK_MS = 1000 / 60

_cache: dict[str, Image.Image] = {}


def pose_img(name: str) -> Image.Image:
    if name not in _cache:
        _cache[name] = Image.fromarray(PAL.rgba(render(POSES[name])[0]))
    return _cache[name]


def harpoon_img() -> Image.Image:
    return Image.fromarray(PAL.rgba(render_harpoon_item()))


def dummy_img(flash=False) -> Image.Image:
    """A straw training dummy on a post (native pixels, feet at the bottom centre of a 24x46 tile)."""
    im = Image.new('RGBA', (24, 46), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    wood, wood_d, straw, straw_d, rope, line = (122, 84, 48), (84, 56, 32), (214, 180, 104), (164, 128, 64), (120, 92, 52), (20, 15, 26)
    if flash:
        wood = wood_d = straw = straw_d = rope = (255, 255, 255)
    d.rectangle([10, 20, 13, 45], fill=wood, outline=line)
    d.rectangle([12, 21, 13, 44], fill=wood_d)
    d.ellipse([4, 12, 19, 32], fill=straw, outline=line)
    d.ellipse([12, 14, 18, 30], fill=straw_d)
    d.rectangle([4, 20, 19, 22], fill=rope)
    d.ellipse([7, 2, 16, 12], fill=straw, outline=line)
    d.line([1, 24, 22, 24], fill=line)
    d.rectangle([1, 23, 22, 24], fill=wood)
    return im


def gif(path: str, frames: list[tuple[Image.Image, int]], size=(200, 84), ground=66, scale=SCALE) -> None:
    """frames: (native canvas image, ticks). Canvas images are already composed at `size`."""
    out, durs = [], []
    for im, ticks in frames:
        base = Image.new('RGBA', size, BG + (255,))
        d = ImageDraw.Draw(base)
        d.line([0, ground, size[0], ground], fill=GROUND)
        base.alpha_composite(im)
        out.append(base.convert('RGB').resize((size[0] * scale, size[1] * scale), Image.NEAREST))
        durs.append(max(20, round(ticks * TICK_MS)))
    out[0].save(path, save_all=True, append_images=out[1:], duration=durs, loop=0, optimize=False, disposal=2)


def place(canvas: Image.Image, sprite: Image.Image, fx: float, fy: float) -> None:
    """Draw a full-frame pose image with its feet at canvas (fx, fy)."""
    canvas.alpha_composite(sprite, (int(round(fx - OX)), int(round(fy - OY))))


def seq(names_ticks, size=(200, 84), ground=66, x=80, lift=None):
    frames = []
    for i, (n, t) in enumerate(names_ticks):
        c = Image.new('RGBA', size, (0, 0, 0, 0))
        dy = lift[i] if lift else 0
        place(c, pose_img(n), x, ground - dy)
        frames.append((c, t))
    return frames


def main(out: str) -> None:
    os.makedirs(out, exist_ok=True)
    loops = {
        'idle': [(f'idle{i}', 9) for i in range(4)],
        'walk': [(f'walk{i}', 5) for i in range(8)],
        'run': [(f'run{i}', 3) for i in range(8)],
        'jab': [('idle0', 12), ('p1_chamber', 5), ('p1_thrust', 6), ('p1_recover', 8), ('idle0', 10)],
        'rising-cut': [('idle0', 12), ('p2_wind', 6), ('p2_slash', 6), ('p2_follow', 10), ('idle0', 10)],
        'finisher': [('idle0', 12), ('fin_raise', 10), ('fin_smash', 7), ('fin_hold', 14), ('idle0', 10)],
        'run-lunge': [('run0', 3), ('run1', 3), ('run2', 3), ('run3', 3), ('ra_brace', 8), ('ra_thrust', 12), ('ra_follow', 16), ('idle0', 12)],
        'guard': [('idle0', 12), ('def0', 3), ('def1', 30), ('idle0', 8)],
        'hurt-dizzy': [('hurt0', 8), ('hurt1', 8), ('dz0', 10), ('dz1', 10), ('dz2', 10), ('dz1', 10), ('dz0', 10), ('idle0', 12)],
        'victory': [('vic0', 14), ('vic1', 60)],
        'grab-throw': [('catch', 20), ('cp_pull', 5), ('cp_strike', 7), ('catch', 12), ('cp_pull', 5), ('cp_strike', 7), ('catch', 10),
                       ('th_lift', 8), ('th_release', 6), ('th_follow', 14), ('idle0', 12)],
    }
    # Grid cells: 155 x 100 native at 2x; feet placed so every clip's reach stays inside
    feet_x = {'idle': 70, 'walk': 70, 'run': 60, 'jab': 50, 'rising-cut': 60, 'finisher': 55, 'run-lunge': 40, 'guard': 70,
              'hurt-dizzy': 85, 'victory': 75, 'grab-throw': 60}
    for name, frames in loops.items():
        gif(os.path.join(out, f'{name}.gif'), seq(frames, size=(155, 100), ground=90, x=feet_x[name]), size=(155, 100), ground=90, scale=2)
    # The poster's idle, larger
    gif(os.path.join(out, 'idle-3x.gif'), seq(loops['idle'], size=(110, 84), ground=76, x=52), size=(110, 84), ground=76, scale=3)

    # Jump with the air thrust: poses ride a jump arc
    arc = [('crouch', 6, 0), ('jump_rise', 5, 12), ('jump_rise', 5, 22), ('ja_wind', 5, 28), ('ja_stab', 6, 30), ('ja_stab', 6, 27),
           ('jump_fall', 5, 18), ('jump_fall', 5, 6), ('crouch', 6, 0), ('idle0', 12, 0)]
    gif(os.path.join(out, 'jump-thrust.gif'), seq([(n, t) for n, t, _ in arc], size=(155, 100), ground=94, x=60, lift=[h for *_, h in arc]), size=(155, 100), ground=94, scale=2)

    # Knockdown: thrown back, bounce, lie, get up with the harpoon as a crutch
    kd = [('hurt0', 6, 0, 0), ('fall0', 5, 14, -6), ('fall0', 5, 22, -14), ('fall1', 6, 18, -24), ('fall1', 5, 8, -32), ('fall2', 6, 2, -38),
          ('lying', 30, 0, -40), ('gu0', 4, 0, -40), ('gu1', 5, 0, -40), ('gu2', 6, 0, -40), ('gu3', 5, 0, -40), ('idle0', 14, 0, -40)]
    frames = []
    for n, t, h, dx in kd:
        c = Image.new('RGBA', (155, 100), (0, 0, 0, 0))
        place(c, pose_img(n), 112 + dx, 90 - h)
        frames.append((c, t))
    gif(os.path.join(out, 'knockdown.gif'), frames, size=(155, 100), ground=90, scale=2)

    harpoon = harpoon_img()
    hx0 = OX - 63  # harpoon item: point at (OX, OY-30); its butt 63 px behind
    dummy, dummy_hit = dummy_img(), dummy_img(True)

    # Harpoon Line on a training dummy: throw, hook, haul it in, catch
    frames = []
    W, H, G, X = 260, 110, 92, 50
    rope = (176, 140, 84)

    def scene(pose, tip=None, dummy_x=None, flash=False, pull=False):
        c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        if dummy_x is not None:
            c.alpha_composite(dummy_hit if flash else dummy, (int(dummy_x) - 12, G - 46))
        place(c, pose_img(pose), X, G)
        if tip is not None:
            hand = (X + 17, G - 32) if not pull else (X + 7, G - 31)
            butt = (tip - 63, G - 30)
            reach = tip - hand[0]
            img, ox = harpoon, int(tip - OX)
            if reach < 63:   # hauled in closer than the shaft is long: it stops at her hands
                cut = int(OX - reach)
                img, ox = harpoon.crop((cut, 0, harpoon.width, harpoon.height)), int(tip - OX) + cut
            else:
                d = ImageDraw.Draw(c)
                sag = 0 if pull else 3
                pts = [(hand[0] + (butt[0] - hand[0]) * u / 10, hand[1] + (butt[1] - hand[1]) * u / 10 + sag * 4 * (u / 10) * (1 - u / 10)) for u in range(11)]
                d.line(pts, fill=rope)
            c.alpha_composite(img, (ox, int(G - 30 - (OY - 30))))
        return c
    frames += [(scene('idle0', dummy_x=190), 20), (scene('hl_wind', dummy_x=190), 10), (scene('hl_release', dummy_x=190), 4)]
    tip = X + 22
    while tip < 186:
        tip = min(186, tip + 11)
        frames.append((scene('hl_hold', tip=tip, dummy_x=190), 2))
    frames.append((scene('hl_reel0', tip=186, dummy_x=190, flash=True, pull=True), 6))
    dx = 190
    k = 0
    while dx > X + 34:
        dx = max(X + 34, dx - 10)
        frames.append((scene('hl_reel0' if k % 2 == 0 else 'hl_reel1', tip=dx - 4, dummy_x=dx, pull=True), 3))
        k += 1
    frames += [(scene('catch', dummy_x=X + 34), 30), (scene('cp_strike', dummy_x=X + 34), 8), (scene('catch', dummy_x=X + 34), 20)]
    gif(os.path.join(out, 'harpoon-line.gif'), frames, size=(W, H), ground=G, scale=2)

    # Whalefall: vault, turn the point down, plunge, shockwave
    frames = []
    W, H, G, X = 260, 120, 108, 45
    n = 31
    for i in range(n + 1):
        u = i / n
        x, h = X + 125 * u, 4 * 60 * u * (1 - u)
        vy = 60 * 4 * (1 - 2 * u)
        pose = 'wf_gather' if i < 2 else 'wf_rise' if vy > 60 else 'wf_turn' if vy > -110 else 'wf_plunge'
        c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        place(c, pose_img(pose), x, G - h)
        frames.append((c, 2 if i else 8))
    for pose, t in (('wf_impact', 14), ('wf_impact', 8), ('wf_recover', 14), ('idle0', 16)):
        c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        place(c, pose_img(pose), X + 125, G)
        frames.append((c, t))
    gif(os.path.join(out, 'whalefall.gif'), frames, size=(W, H), ground=G, scale=2)

    gif(os.path.join(out, 'riptide.gif'), seq([('idle0', 14), ('rt_wind', 5), ('rt_front', 4), ('rt_back', 4), ('rt_front', 4), ('rt_recover', 12), ('idle0', 12)], size=(260, 100), ground=86, x=130), size=(260, 100), ground=86, scale=2)

    # Leviathan: the call, the breach, the crash across the causeway (native world scale / 1.2)
    frames = []
    W, H, G, X = 420, 200, 170, 60
    whale_c, whale_o = Image.fromarray(PAL.rgba(draw_whale(False))), Image.fromarray(PAL.rgba(draw_whale(True)))
    k = 1.5
    whale_c = whale_c.resize((int(whale_c.width * k), int(whale_c.height * k)), Image.NEAREST)
    whale_o = whale_o.resize((int(whale_o.width * k), int(whale_o.height * k)), Image.NEAREST)

    def path(t):
        u = max(0, min(1, (t - 30) / 28))
        e = 2 * u * u if u < 0.5 else 1 - (-2 * u + 2) ** 2 / 2
        sx, sy, cx, cy, ex, ey = 70, 70, 150, -320, 230, 6
        x = (1 - e) ** 2 * sx + 2 * e * (1 - e) * cx + e * e * ex
        y = (1 - e) ** 2 * sy + 2 * e * (1 - e) * cy + e * e * ey
        tx, ty = 2 * (1 - e) * (cx - sx) + 2 * e * (ex - cx), 2 * (1 - e) * (cy - sy) + 2 * e * (ey - cy)
        a = math.atan2(ty, tx)
        if e > 0.82:
            a *= max(0, 1 - (e - 0.82) / 0.18)
        return x / 1.2, y / 1.2, a
    for t in range(0, 110, 2):
        c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        pose = 'ult_raise' if t < 30 else 'ult_drive' if t < 38 else 'ult_hold' if t < 60 else 'idle0'
        place(c, pose_img(pose), X, G)
        if 26 <= t < 100:
            x, y, a = path(t)
            y += max(0, t - 58) * 2.4 / 1.2
            wimg = (whale_o if t < 64 else whale_c).rotate(-math.degrees(a), resample=Image.NEAREST, expand=True)
            layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            layer.alpha_composite(wimg, (int(X + x - wimg.width / 2), int(G + y - wimg.height / 2)))
            mask = Image.new('L', (W, H), 0)
            ImageDraw.Draw(mask).rectangle([0, 0, W, G + 28], fill=255)
            c.paste(layer, (0, 0), Image.composite(layer, Image.new('RGBA', (W, H)), mask).split()[3])
        if 58 <= t < 90:
            d = ImageDraw.Draw(c)
            age = t - 58
            for j in range(40):
                r1, r2 = (math.sin(j * 12.9898) * 43758.5453) % 1, (math.sin(j * 78.233) * 12345.678) % 1
                px_ = X + 20 + r1 * 360 / 1.2
                py_ = G - (0.5 + r2) * 5 * age + 0.13 * age * age
                if py_ < G + 2:
                    d.point((px_, py_), fill=(223, 244, 255) if j % 3 else (196, 182, 255))
        frames.append((c, 2))
    gif(os.path.join(out, 'leviathan.gif'), frames, size=(W, H), ground=G, scale=2)
    print('gifs ->', out)


if __name__ == '__main__':
    main(sys.argv[1])
