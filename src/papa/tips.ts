// Where the thing is that somebody will strike with, in their drawings just before a blow and at it: dots to the right of the feet in the sheet, and dots above them. Whoever isn't here holds it higher than all else they have; `null`: nothing is lifted yet.
type Tip = readonly [number, number] | null;
export const TIPS: Readonly<Record<string, Readonly<Record<string, Tip>>>> = {
  mender: { nc0: [-21, 90], na6: [40, 80], na7: [-74, 49], na10: [17, 96], na11: [-39, 8] },
  giant: { gw0: [78, 22], gw1: [78, 22], gw2: [78, 22], gw3: [78, 22], gw4: [78, 22], gw5: [78, 22], gw6: [78, 22], gw7: [78, 22], gw8: [78, 22], gw9: [78, 22], gw10: [78, 22], gw11: [78, 22], gw12: [78, 22], gw13: [78, 22], gw14: [78, 22], gw15: [78, 22],
    b20: [-65, 17], b11: [-79, 19], b12: [55, 86], b13: [52, 109], b14: [30, 124], b15: [-20, 112], b16: [-102, 32], b17: [-88, 16], b36: [-56, 20], b36b: [50, 30], b37: [100, 53], b37b: [74, 72], b38: [-52, 57], b39: [-108, 45], b39c: [-118, 28], b39d: [-120, 18], b39e: [-120, 16], bu1: [84, 24], bu2: [84, 98], bu3: [48, 202], bu4: [-104, 122], bu4b: [-106, 18], bu5: [-106, 18], bu6: [-106, 22] },
  morrow: { oc0: [-40, 5], ob6: [46, 37], ob7: [42, 49], ob8: [-54, 8], ob0: [50, 29], ob1: [39, 23], ob2: [-71, 22], ob3: [54, 44] },
  yoke: { qb0: [-31, 8], qd0: [-35, 8], qa5: [42, 9], qa6: [42, 16], qa7: [-58, 47], qa9: [-20, 94], qb4: [-40, 11], qc4: [28, 80], qc5: [-65, 60], qc6: [23, 44], qc11: [50, 48], qd3: [-53, 69], qd4: [-54, 62] },
  stoker: { fb0: null, fa6: [47, 24], fa7: [-62, 6], fb6: null, fb7: [40, 88], fb8: [5, 92] },
  sevrin: { sc0: [-20, 86], sc1: [-20, 86], sc2: [-20, 86], sc3: [-20, 86], sa6: [47, 22], sa7: [27, 77], sa8: [-52, 12], sa9: [-46, 6], sb0: [47, 33], sb1: [46, 21] },
  veyra: { yc0: null, yb6: [44, 8], yb7: [-55, 50], yb0: [21, 82], yb10: [-53, 16] },
  collector: { xe0: null, xe1: null, xe4: [57, 159], xe5: [84, 85], xe6: [-84, 100], xe7: [74, 10], xe8: [50, 154], xe9: [79, 9], xf7: [-34, 153], xf8: [28, 160], xf9: [86, 28] },
  angler: { xd0: [86, 137], xd1: [85, 145], xd2: [79, 155], xd3: [90, 124], xd4: [0, 147], xd4b: [0, 135] },
  crowned: { Sa0: [-42, 78], Ha4: [-47, 92], Ha0: [-47, 93], Hb0: [38, 16], Hc0: [76, 8], Wa0: [-76, 11], Wa1: [-82, 28], Wa2: [-79, 19], Wa3: [-73, 7], Wa4: [-77, 6], Wb0: [52, 20], Bu0: [28, 32], Bu1: [52, 28] },
  fisher: { fish6: [32, 55], fish7: [46, 39], fish8: [-52, 32] },
  mower: { xb4: [26, 8] },
  whaler: { wb3: [34, 31], wb4: [-49, 30] },
  bearer: { ba6: [-22, 32], br0: [-23, 32], ba10: [-8, 66], ba11: [-38, 8] },
  jailer: { ja6: [19, 28], ja7: [20, 32], ja8: [-34, 32] },
  ladler: { la11: [-10, 31], la10: [-43, 30] },
  husk: { ua6: [26, 42], ua7: [-42, 45], ua8: [0, 65], ua9: [-20, 8] },
  shrike: { ka7: [-14, 4], ka8: [-20, 36] },
  warden: { za9: [-24, 38], za10: [-41, 29] },
  lurer: { ia1: [-23, 22], ia2: [-27, 40], ia3: [-34, 53] },
  listener: { xc5: [8, 54], xc6: [21, 41], xc8: [2, 66], xc0: [37, 39] },
};

/** What goes farther than this from one drawing to the next is swung round the shoulder, which is so many dots above the feet. */
const SWUNG = 70, SHOULDER: Readonly<Record<string, number>> = { giant: 110, collector: 90, angler: 100 }, OTHERS = 70;
/** The same in any drawing, also in a breath or a jerk of one (`a=3`, `a!1.4`, `a~2`) and on the way from one to another (`a>b.62`): it goes along while a thing is lifted, and where every bit of a swing is drawn (`drawn`) it goes round with it; else it stays where it was when that comes down. Undefined where nobody has said. */
export function tip(who: string, pic: string, drawn = false): Tip | undefined {
  const t = TIPS[who]; if (!t) return undefined; const [a, b] = pic.split('>'); if (!b) return t[a.replace(/[=!/~].*$/, '')];
  const dot = b.lastIndexOf('.'), p = +b.slice(dot + 1) / 100, x = t[a], y = t[b.slice(0, dot)]; if (!x || !y) return p < .5 ? x : y;
  if (Math.hypot(y[0] - x[0], y[1] - x[1]) <= SWUNG) return [Math.round(x[0] + (y[0] - x[0]) * p), Math.round(x[1] + (y[1] - x[1]) * p)]; if (!drawn) return p < .7 ? x : y;
  const h = SHOULDER[who] ?? OTHERS, from = Math.atan2(x[1] - h, x[0]), turn = Math.atan2(y[1] - h, y[0]) - from, w = from + Math.atan2(Math.sin(turn), Math.cos(turn)) * p, r = Math.hypot(x[0], x[1] - h) * (1 - p) + Math.hypot(y[0], y[1] - h) * p;
  return [Math.round(Math.cos(w) * r), Math.round(h + Math.sin(w) * r)];
}
