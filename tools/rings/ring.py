# The tower's iron ring (and its chain) in the iron of another place: every tone goes to the tone of the same rank in that place's own iron. Run in the root of the repo; does nothing for a piece that is there already.
import json, sys
import numpy as np
from PIL import Image
A = 'public/papa/art/'
def sheet(n): return json.load(open(A + n + '.json')), np.array(Image.open(A + n + '.webp').convert('RGBA'))
lum = lambda p: p[..., 0] * .3 + p[..., 1] * .59 + p[..., 2] * .11
bj, bs = sheet('belfry')
for place, iron in (('roofs', 'chain'), ('marsh', 'spike'), ('hulk', 'chain')):
    j, s = sheet(place)
    x, y, w, h = j[iron][:4]; q = s[y:y + h, x:x + w].reshape(-1, 4); q = q[q[:, 3] > 200]; own = np.unique(q[:, :3], axis=0); own = own[np.argsort(lum(own.astype(float)))]
    for name in ('ring', 'chain'):
        if name in j: continue
        x, y, w, h = bj[name][:4]; p = bs[y:y + h, x:x + w].copy(); on = p[..., 3] > 0; l = lum(p[..., :3].astype(float)); tones = np.unique(l[on]); rank = np.searchsorted(tones, l) / max(1, len(tones) - 1); p[..., :3] = np.where(on[..., None], own[np.clip((rank * (len(own) - 1)).round().astype(int), 0, len(own) - 1)], p[..., :3])
        top = s.shape[0]; more = np.zeros((h + 2, s.shape[1], 4), np.uint8); more[1:h + 1, 1:w + 1] = p; s = np.vstack([s, more]); j[name] = [1, top + 1, w, h] + list(bj[name][4:]); print(place, name, j[name], len(own))
    Image.fromarray(s).save(A + place + '.webp', lossless=True, quality=100, method=6, exact=True); json.dump(j, open(A + place + '.json', 'w'), separators=(',', ':'))
