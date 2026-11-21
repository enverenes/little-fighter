"""Isana's key poses (native pixels, y up, feet centre at 0,0, facing +x).

Harpoon: `at` is the shaft point under the reference hand (`gF`, else `gB`), `ang` the direction
from the butt to the barbed point, `gF` / `gB` how far along the shaft (0 butt .. 1 tip) each hand
grips. A hand that does not grip the shaft reaches for `hF` / `hB`.
"""
from __future__ import annotations

import math

POSES: dict[str, dict] = {}


def pose(name: str, **p) -> dict:
    POSES[name] = p
    return p


def stance(name, dy=0.0, lean=6.0, ang=57.0, braid=12, coat=10, fF=(7, 0), fB=(-7.5, 0), toeF=0, toeB=4, hx=0.0,
           **kw):
    p = dict(hip=(hx, 25.0 + dy), lean=lean, head=-2 - lean * 0.2, fF=fF, fB=fB, toeF=toeF, toeB=toeB,
             harp=dict(at=(13 + hx * 0.6, 32.5 + dy), ang=ang, gF=0.6, gB=0.34, z='mid'), coat=coat, braid=braid)
    p.update(kw)
    return pose(name, **p)


# --- Idle: slow breath, the point drifting a pixel ---------------------------------------------------
stance('idle0', dy=0.0, lean=6.0, ang=57, braid=12, coat=10)
stance('idle1', dy=-0.5, lean=6.8, ang=56.5, braid=15, coat=11)
stance('idle2', dy=-0.9, lean=7.4, ang=56, braid=18, coat=12)
stance('idle3', dy=-0.5, lean=6.8, ang=56.5, braid=15, coat=11)

# --- Walk: guard carried, stepping heel-toe ----------------------------------------------------------
WALK = [  # hip y, front foot (x, y, toe), back foot (x, y, toe)
    (24.5, (8, 0, 10), (-8, 1.0, -28)),
    (24.1, (5, 0, 0), (-9, 3.0, -32)),
    (25.0, (1, 0, 0), (-1, 4.2, -12)),
    (25.4, (-4, 0, -8), (5, 2.2, 8)),
    (24.5, (-8, 1.0, -28), (8, 0, 10)),
    (24.1, (-9, 3.0, -32), (5, 0, 0)),
    (25.0, (-1, 4.2, -12), (1, 0, 0)),
    (25.4, (5, 2.2, 8), (-4, 0, -8)),
]
for i, (hy, f, b) in enumerate(WALK):
    bob = hy - 25.0
    stance(f'walk{i}', dy=bob, lean=8, ang=57 - bob * 1.5, fF=(f[0], f[1]), toeF=f[2], fB=(b[0], b[1]), toeB=b[2],
           braid=14 + (i % 4) * 3, coat=12 + (2 if i % 4 in (1, 2) else 0))

# --- Run: body leaning in, harpoon levelled at the target like a lance --------------------------------
RUN = [
    (24.0, (11, 3, 15), (-11, 0.5, -35)),
    (23.2, (8, 0, 0), (-12, 5, -45)),
    (23.6, (2, 0, 0), (-7, 10, -25)),
    (25.2, (-5, 1.5, -25), (4, 8, 0)),
    (24.0, (-11, 0.5, -35), (11, 3, 15)),
    (23.2, (-12, 5, -45), (8, 0, 0)),
    (23.6, (-7, 10, -25), (2, 0, 0)),
    (25.2, (4, 8, 0), (-5, 1.5, -25)),
]
for i, (hy, f, b) in enumerate(RUN):
    pose(f'run{i}', hip=(0, hy), lean=17, head=-9, fF=(f[0], f[1]), toeF=f[2], fB=(b[0], b[1]), toeB=b[2],
         harp=dict(at=(13, hy + 7), ang=9 + (i % 2) * 1.5, gF=0.56, gB=0.3, z='mid'), armB='over',
         coat=34 + (i % 4) * 4, coatLen=15, braid=48 + (i % 2) * 8)

# --- Jump -------------------------------------------------------------------------------------------
pose('crouch', hip=(0, 18.8), lean=18, head=-10, fF=(7.5, 0), fB=(-8, 0), toeB=-8,
     harp=dict(at=(12, 27), ang=42, gF=0.6, gB=0.34, z='mid'), coat=16, braid=6)
pose('jump_rise', hip=(0, 26), lean=6, head=-6, fF=(5, 8), fB=(-5, 3.5), toeF=-10, toeB=-40,
     harp=dict(at=(9, 40), ang=68, gF=0.58, gB=0.33, z='mid'), coat=-10, coatLen=14, braid=-20)
pose('jump_apex', hip=(0, 27), lean=12, head=-8, fF=(7, 12), fB=(-3, 10), toeF=5, toeB=-30,
     harp=dict(at=(11, 37), ang=38, gF=0.58, gB=0.33, z='mid'), coat=18, coatLen=13, braid=10)
pose('jump_fall', hip=(0, 26), lean=4, head=-4, fF=(6, 2.5), fB=(-5, 5), toeF=0, toeB=-30,
     harp=dict(at=(10, 36), ang=52, gF=0.6, gB=0.35, z='mid'), coat=-18, coatLen=15, braid=-35)

pose('skid', hip=(-2.5, 22.5), lean=-10, head=-2, fF=(13, 0), fB=(-5, 0), toeF=18,
     harp=dict(at=(10, 31), ang=48, gF=0.6, gB=0.34, z='mid'), coat=-14, braid=-24)

# --- Normals ----------------------------------------------------------------------------------------
# Jab: a short straight thrust from the guard
pose('p1_chamber', hip=(-1.5, 24.6), lean=0, head=-3, fF=(7, 0), fB=(-8.5, 0),
     harp=dict(at=(3, 34), ang=4, gF=0.52, gB=0.26, z='mid'), armB='over', coat=8, braid=10)
pose('p1_thrust', hip=(3.5, 24.2), lean=13, head=-7, fF=(12, 0), fB=(-7, 0.5), toeB=-18, face='fierce',
     harp=dict(at=(23, 35), ang=1, gF=0.42, gB=0.2, z='mid'), armB='over', coat=20, braid=30,
     smears=[dict(kind='line', x0=26, x1=66, y=36, w=1), dict(kind='line', x0=40, x1=62, y=34, w=0)])
pose('p1_recover', hip=(1, 24.5), lean=8, head=-4, fF=(9, 0), fB=(-7.5, 0),
     harp=dict(at=(14, 34), ang=22, gF=0.56, gB=0.3, z='mid'), armB='over', coat=14, braid=20)

# Rising cut: the barbed head scythes up from the floor
pose('p2_wind', hip=(-1, 23.4), lean=12, head=-4, fF=(8, 0), fB=(-8.5, 0),
     harp=dict(at=(7, 25), ang=-24, gF=0.55, gB=0.3, z='mid'), armB='over', coat=12, braid=8)
pose('p2_slash', hip=(3.5, 24.6), lean=2, head=-8, fF=(11, 0), fB=(-7, 0.5), toeB=-15, face='fierce',
     harp=dict(at=(12, 41), ang=64, gF=0.5, gB=0.28, z='mid'), armB='over', coat=24, braid=34,
     smears=[dict(kind='arc', cx=6, cy=30, r0=31, r1=38, a0=-35, a1=62)])
pose('p2_follow', hip=(2.5, 24.8), lean=-2, head=-6, fF=(10, 0), fB=(-7.5, 0),
     harp=dict(at=(10, 43), ang=82, gF=0.5, gB=0.3, z='mid'), armB='over', coat=16, braid=22)

# Finisher: the whole shaft brought down overhead like a whale lance
pose('fin_raise', hip=(-1, 25.6), lean=-7, head=-8, fF=(7.5, 0), fB=(-8, 0), face='shout',
     harp=dict(at=(1, 47), ang=152, gF=0.45, gB=0.26, z='mid'), armB='over', coat=6, braid=-10)
pose('fin_smash', hip=(4.5, 20.5), lean=24, head=2, fF=(13, 0), fB=(-8.5, 0.5), toeB=-25, face='shout',
     harp=dict(at=(17, 27), ang=-30, gF=0.4, gB=0.2, z='mid'), armB='over', coat=30, braid=40,
     smears=[dict(kind='arc', cx=10, cy=28, r0=30, r1=41, a0=84, a1=-36, taper=True)])
pose('fin_hold', hip=(4.5, 20.0), lean=21, head=2, fF=(13, 0), fB=(-8.5, 0.5), toeB=-25,
     harp=dict(at=(17, 25), ang=-33, gF=0.4, gB=0.2, z='mid'), armB='over', coat=22, braid=26)

# Running lunge
pose('ra_brace', hip=(0, 23.2), lean=20, head=-10, fF=(9, 0), fB=(-11, 1), toeB=-32,
     harp=dict(at=(6, 30), ang=4, gF=0.5, gB=0.24, z='mid'), armB='over', coat=36, braid=50)
pose('ra_thrust', hip=(6, 22.4), lean=29, head=-15, fF=(15, 0), fB=(-12, 2.5), toeB=-40, face='shout',
     harp=dict(at=(28, 30.5), ang=-1, gF=0.34, gB=0.14, z='mid'), armB='over', coat=48, braid=60,
     smears=[dict(kind='line', x0=36, x1=80, y=31, w=1), dict(kind='line', x0=50, x1=76, y=28, w=0),
             dict(kind='line', x0=46, x1=74, y=34, w=0)])
pose('ra_follow', hip=(4, 23.4), lean=20, head=-10, fF=(13, 0), fB=(-10, 1.5), toeB=-30,
     harp=dict(at=(21, 31), ang=7, gF=0.4, gB=0.18, z='mid'), armB='over', coat=34, braid=40)

# Air thrust: straight down and forward
pose('ja_wind', hip=(0, 26.5), lean=4, head=-6, fF=(6, 10), fB=(-4, 7), toeB=-30,
     harp=dict(at=(4, 43), ang=-28, gF=0.5, gB=0.28, z='mid'), armB='over', coat=10, braid=-10)
pose('ja_stab', hip=(1, 26), lean=18, head=2, fF=(8, 9), fB=(-5, 8), toeB=-30, face='fierce',
     harp=dict(at=(15, 30), ang=-43, gF=0.42, gB=0.22, z='mid'), armB='over', coat=20, braid=10,
     smears=[dict(kind='ray', x0=30, y0=16, x1=50, y1=-3, w=1)])

# --- Guard: the shaft planted upright as a wall -------------------------------------------------------
pose('def0', hip=(0, 23.8), lean=5, head=-5, fF=(7, 0), fB=(-8, 0), face='fierce',
     harp=dict(at=(11.5, 37), ang=88, gF=0.6, gB=0.39, z='mid'), armB='over', coat=8, braid=10)
pose('def1', hip=(0.5, 23.0), lean=8, head=-6, fF=(7.5, 0), fB=(-8.5, 0), face='fierce',
     harp=dict(at=(12.5, 36), ang=86, gF=0.6, gB=0.39, z='mid'), armB='over', coat=10, braid=14)

# --- Taking hits --------------------------------------------------------------------------------------
pose('hurt0', hip=(-2.5, 24.4), lean=-17, head=-14, fF=(6.5, 0), fB=(-7.5, 0), face='hurt',
     harp=dict(at=(-7, 27), ang=150, gB=0.42, z='back'), hF=(13, 40), eF=1, coat=-6, braid=-20)
pose('hurt1', hip=(-3.5, 23.8), lean=-9, head=-7, fF=(6, 0), fB=(-8.5, 0), face='hurt',
     harp=dict(at=(-7, 25), ang=158, gB=0.42, z='back'), hF=(11, 31), eF=1, coat=0, braid=-8)
pose('dz0', hip=(-1, 23.6), lean=14, head=18, fF=(6, 0), fB=(-7.5, 0), face='closed',
     harp=dict(at=(14.5, 30), ang=93, gF=0.48, z='mid'), hB=(1, 20), coat=4, braid=0)
pose('dz1', hip=(0.5, 23.9), lean=7, head=10, fF=(6.5, 0), fB=(-7, 0), face='closed',
     harp=dict(at=(14.5, 30.5), ang=90, gF=0.48, z='mid'), hB=(3, 21), coat=6, braid=4)
pose('dz2', hip=(-2, 23.3), lean=18, head=22, fF=(6, 0), fB=(-8, 0), face='closed',
     harp=dict(at=(14, 29.5), ang=95, gF=0.48, z='mid'), hB=(0, 19), coat=2, braid=-4)

# Knocked flying: arched, flat, the bounce
pose('fall0', hip=(0, 23), lean=-48, head=-18, fF=(11, 12), fB=(7, 8), toeF=30, toeB=10, face='hurt',
     harp=dict(at=(-10, 34), ang=146, gB=0.42, z='back'), hF=(8, 42), eF=1, coat=-40, braid=-60)
pose('fall1', hip=(0, 12), lean=-84, head=-8, fF=(19, 13), fB=(17, 9), toeF=60, toeB=40, face='hurt',
     harp=dict(at=(-9, 21), ang=176, gB=0.45, z='back'), hF=(-4, 26), eF=1, coat=-80, braid=-80)
pose('fall2', hip=(0, 5), lean=-80, head=-4, fF=(19, 6), fB=(16, 3), toeF=50, toeB=30, face='hurt',
     harp=dict(at=(-10, 6), ang=180, gB=0.45, z='back'), hF=(-3, 12), eF=1, coat=-84, braid=-84)
pose('lying', hip=(0, 3.6), lean=-89, head=-4, fF=(22, 0), fB=(18, 0), toeF=80, toeB=70, face='closed',
     harp=dict(at=(-6, 1.2), ang=178, z='back', ref=0.35), hF=(-6, 1.5), hB=(-2, 2), eF=1, eB=1, coat=-88, braid=-90)
pose('ko0', hip=(-1, 21), lean=26, head=24, fF=(6, 0), fB=(-7, 0), face='closed',
     harp=dict(at=(6, 16), ang=28, gB=0.4, z='back'), hF=(10, 14), coat=4, braid=0)
pose('ko1', hip=(-2, 12), lean=34, head=30, fF=(8, 0), fB=(-9, 0.5), toeB=-70, face='closed',
     harp=dict(at=(6, 6), ang=12, z='back', ref=0.4), hF=(12, 4), hB=(4, 6), coat=6, braid=0)

# Getting up with the harpoon as a crutch
pose('gu0', hip=(0, 5), lean=-70, head=-6, fF=(13, 0), fB=(11, 0), toeF=10, toeB=10, face='closed',
     harp=dict(at=(-6, 1.2), ang=178, z='back', ref=0.35), hF=(-8, 2), hB=(-4, 2), eF=1, eB=1, coat=-70, braid=-70)
pose('gu1', hip=(0, 7.5), lean=-26, head=-6, fF=(13, 0), fB=(10, 0), face='normal',
     harp=dict(at=(9, 11), ang=74, gF=0.2, z='mid'), hB=(-8, 3), eB=1, coat=-40, braid=-30)
pose('gu2', hip=(0, 13.5), lean=10, head=-2, fF=(8, 0), fB=(-10.5, 0.5), toeB=-65,
     harp=dict(at=(11, 23), ang=88, gF=0.4, z='mid'), hB=(1, 14), coat=-6, braid=-10)
pose('gu3', hip=(0, 20.5), lean=12, head=-4, fF=(7, 0), fB=(-8, 0),
     harp=dict(at=(11, 30), ang=62, gF=0.6, gB=0.35, z='mid'), coat=6, braid=4)

# Pickup: a knee dip, free hand to the floor
pose('pk1', hip=(0, 21.5), lean=24, head=4, fF=(7, 0), fB=(-8, 0),
     harp=dict(at=(-7, 22), ang=128, gB=0.4, z='back'), hF=(13, 10), coat=12, braid=12)
pose('pk2', hip=(0, 18.5), lean=40, head=12, fF=(7.5, 0), fB=(-8.5, 0), toeB=-12,
     harp=dict(at=(-6, 19), ang=134, gB=0.4, z='back'), hF=(15, 3), coat=16, braid=18)

# Victory: harpoon planted, chin up
pose('vic0', hip=(0, 25.6), lean=-2, head=-8, fF=(6, 0), fB=(-7, 0), face='fierce',
     harp=dict(at=(12, 40), ang=91, gF=0.64, z='mid'), hB=(-5, 25), eB=1, coat=14, braid=24)
pose('vic1', hip=(0, 26), lean=-4, head=-10, fF=(6, 0), fB=(-7, 0), face='fierce',
     harp=dict(at=(12, 41), ang=90, gF=0.66, z='mid'), hB=(-5, 26), eB=1, coat=18, braid=30)

# --- Harpoon Line (D>A): javelin wind-up, release, hold the line, reel ---------------------------------
pose('hl_wind', hip=(-2.5, 24.6), lean=-9, head=-6, fF=(9, 0), fB=(-9.5, 0), face='fierce',
     harp=dict(at=(-6, 48), ang=6, gF=0.56, z='back'), hB=(15, 39), eB=-1, armB='over', coat=4, braid=-6)
pose('hl_release', hip=(4, 24), lean=17, head=-5, fF=(13, 0), fB=(-7, 0.5), toeB=-22, face='shout',
     hF=(24, 37), hB=(-9, 29), eB=1, coat=30, braid=40)
pose('hl_hold', hip=(1, 24.6), lean=2, head=-4, fF=(11, 0), fB=(-8.5, 0), face='fierce',
     hF=(17, 32), hB=(11, 30), armB='over', coat=14, braid=16)
pose('hl_reel0', hip=(-3, 24), lean=-14, head=-3, fF=(11, 0), fB=(-9, 0), face='shout',
     hF=(7, 31), hB=(1, 27), armB='over', coat=-4, braid=-8)
pose('hl_reel1', hip=(-4.5, 23.6), lean=-19, head=-1, fF=(11, 0), fB=(-9.5, 0), face='shout',
     hF=(3, 29), hB=(-3, 26), armB='over', coat=-8, braid=-14)

# --- Whalefall (D^A): gather, vault, flip the point down, plunge, impact --------------------------------
pose('wf_gather', hip=(0, 18), lean=22, head=-8, fF=(8, 0), fB=(-8.5, 0), toeB=-10,
     harp=dict(at=(11, 29), ang=62, gF=0.55, gB=0.3, z='mid'), armB='over', coat=18, braid=10)
pose('wf_rise', hip=(0, 27), lean=-4, head=-10, fF=(4, 3), fB=(-5, 6), toeF=-30, toeB=-50, face='fierce',
     harp=dict(at=(3, 50), ang=162, gF=0.55, gB=0.36, z='mid'), armB='over', coat=-22, coatLen=16, braid=-40)
pose('wf_turn', hip=(0, 28), lean=10, head=-4, fF=(7, 13), fB=(-2, 10), toeF=10, toeB=-20, face='fierce',
     harp=dict(at=(9, 41), ang=-70, gF=0.22, gB=0.1, z='mid'), armB='over', coat=16, coatLen=13, braid=20)
pose('wf_plunge', hip=(0, 28), lean=18, head=6, fF=(6, 15), fB=(-3, 13), toeF=20, toeB=-10, face='shout',
     harp=dict(at=(8, 41), ang=-84, gF=0.2, gB=0.08, z='mid'), armB='over', coat=40, coatLen=14, braid=60,
     smears=[dict(kind='ray', x0=4, y0=20, x1=4, y1=-8, w=1), dict(kind='ray', x0=12, y0=16, x1=12, y1=-4, w=0)])
pose('wf_impact', hip=(2.5, 16.5), lean=30, head=6, fF=(10.5, 0), fB=(-9.5, 0), toeB=-30, face='shout',
     harp=dict(at=(15, 25), ang=-64, gF=0.28, gB=0.13, z='mid', buried=True), armB='over', coat=26, braid=36,
     smears=[dict(kind='ring', cx=26, cy=0, rx=30, ry=5, w=2), dict(kind='ring', cx=26, cy=0, rx=18, ry=3, w=1)])
pose('wf_recover', hip=(1, 20), lean=16, head=-2, fF=(9, 0), fB=(-9, 0),
     harp=dict(at=(13, 27), ang=28, gF=0.56, gB=0.3, z='mid'), armB='over', coat=12, braid=14)

# --- Riptide (D>J): a low spinning sweep with the harpoon on its full length ----------------------------
pose('rt_wind', hip=(0, 17.5), lean=26, head=-8, fF=(9, 0), fB=(-10, 0), toeB=-10,
     harp=dict(at=(5, 16), ang=172, gF=0.45, gB=0.3, z='mid'), armB='over', coat=20, braid=20)
pose('rt_front', hip=(3, 16.5), lean=28, head=-10, fF=(11, 0), fB=(-10, 0.5), toeB=-30, face='shout',
     harp=dict(at=(14, 10), ang=-4, gF=0.38, gB=0.18, z='mid'), armB='over', coat=40, braid=50,
     smears=[dict(kind='ring', cx=4, cy=4, rx=64, ry=9, w=2, front=True)])
pose('rt_back', hip=(-2, 16.5), lean=20, head=-6, fF=(10, 0), fB=(-10, 0.5), toeB=-30, face='shout',
     harp=dict(at=(-12, 10), ang=184, gF=0.38, gB=0.18, z='back'), coat=-10, braid=-30,
     smears=[dict(kind='ring', cx=0, cy=4, rx=64, ry=9, w=2, front=False)])
pose('rt_recover', hip=(1, 20.5), lean=16, head=-4, fF=(9, 0), fB=(-9, 0),
     harp=dict(at=(12, 22), ang=14, gF=0.55, gB=0.3, z='mid'), armB='over', coat=16, braid=16)

# --- Ultimate: raise the harpoon to the sky, then drive it into the causeway --------------------------
pose('ult_raise', hip=(0, 25.8), lean=-4, head=-14, fF=(6.5, 0), fB=(-7.5, 0), face='shout',
     harp=dict(at=(6, 47), ang=89, gF=0.16, gB=0.05, z='mid'), armB='over', coat=20, braid=30)
pose('ult_drive', hip=(3.5, 20.5), lean=26, head=4, fF=(12, 0), fB=(-9, 0.5), toeB=-30, face='shout',
     harp=dict(at=(15, 25), ang=-58, gF=0.3, gB=0.14, z='mid', buried=True), armB='over', coat=36, braid=44,
     smears=[dict(kind='ring', cx=24, cy=0, rx=36, ry=6, w=2)])
pose('ult_hold', hip=(3, 21.5), lean=18, head=-6, fF=(12, 0), fB=(-9, 0.5), toeB=-30, face='fierce',
     harp=dict(at=(15, 25.5), ang=-58, gF=0.3, gB=0.14, z='mid', buried=True), armB='over', coat=24, braid=30)

# --- Grab: fist in the collar, harpoon kept in the rear hand; butt strike; overhead heave ---------------
pose('catch', hip=(0, 24.6), lean=9, head=-5, fF=(8, 0), fB=(-8, 0), face='fierce',
     harp=dict(at=(-8, 26), ang=126, gB=0.4, z='back'), hF=(19, 37), coat=10, braid=12)
pose('cp_pull', hip=(-1, 24.4), lean=4, head=-4, fF=(8, 0), fB=(-8.5, 0), face='fierce',
     harp=dict(at=(-2, 31), ang=180, gB=0.3, z='mid'), armB='over', hF=(18, 37), coat=8, braid=8)
pose('cp_strike', hip=(2, 24.2), lean=14, head=-6, fF=(10, 0), fB=(-7.5, 0.5), toeB=-15, face='shout',
     harp=dict(at=(9, 32), ang=180, gB=0.36, z='mid'), armB='over', hF=(18, 38), coat=20, braid=26)
pose('th_lift', hip=(-2, 23.6), lean=-12, head=-12, fF=(8, 0), fB=(-8.5, 0), face='shout',
     harp=dict(at=(-6, 30), ang=128, z='back', ref=0.45), hF=(6, 51), hB=(1, 50), armB='over', coat=-4, braid=-16)
pose('th_release', hip=(4, 23), lean=22, head=-2, fF=(13, 0), fB=(-7.5, 0.5), toeB=-20, face='shout',
     harp=dict(at=(-5, 30), ang=128, z='back', ref=0.45), hF=(21, 31), hB=(16, 33), armB='over', coat=30, braid=40)
pose('th_follow', hip=(3, 24), lean=12, head=-4, fF=(12, 0), fB=(-7.5, 0.5),
     harp=dict(at=(-5, 30), ang=128, z='back', ref=0.45), hF=(16, 26), hB=(12, 27), armB='over', coat=18, braid=24)

# --- Carried item: the harpoon rides in the rear hand, the free hand swings or throws --------------------
pose('sw_raise', hip=(-1, 25), lean=-6, head=-8, fF=(8, 0), fB=(-8, 0), face='fierce',
     harp=dict(at=(-8, 26), ang=128, gB=0.4, z='back'), hF=(1, 49), eF=1, coat=6, braid=0)
pose('sw_strike', hip=(3.5, 23.8), lean=16, head=-4, fF=(12, 0), fB=(-7.5, 0.5), toeB=-18, face='shout',
     harp=dict(at=(-6, 25), ang=132, gB=0.4, z='back'), hF=(21, 30), coat=24, braid=30)
pose('sw_follow', hip=(2.5, 24.4), lean=10, head=-4, fF=(11, 0), fB=(-7.5, 0),
     harp=dict(at=(-6, 25), ang=130, gB=0.4, z='back'), hF=(15, 22), coat=16, braid=20)
pose('ta_cock', hip=(-2, 24.8), lean=-8, head=-6, fF=(9, 0), fB=(-9, 0), face='fierce',
     harp=dict(at=(-9, 25), ang=126, gB=0.4, z='back'), hF=(-7, 44), eF=1, coat=4, braid=-4)
pose('ta_release', hip=(3.5, 24), lean=15, head=-4, fF=(12, 0), fB=(-7, 0.5), toeB=-20, face='shout',
     harp=dict(at=(-6, 25), ang=132, gB=0.4, z='back'), hF=(21, 38), coat=26, braid=34)


def angle_of(p: dict) -> float:
    return math.radians(p['harp']['ang']) if p.get('harp') else 0.0
