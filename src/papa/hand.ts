// Where his free hand is in his drawings, for whatever is not drawn into it: the end of the chain, a flame, her wooden sword.

/** Which one of its film, how far ahead of his feet, how high above them. */
type At = readonly [nth: number, ahead: number, up: number];
/** Measured in the films. In a drawing between two of these it is between them as well. */
const FILMS: Readonly<Record<string, readonly At[]>> = {
  Ch: [[6, 18, 36], [8, 8, 41], [10, 4, 44], [12, 1, 46], [16, 1, 46], [18, 5, 46], [19, 21, 42], [20, 44, 37], [36, 41, 37], [47, 40, 37], [50, 34, 36], [51, 21, 36], [52, -7, 36], [59, -10, 36], [78, -10, 36], [82, -1, 38], [83, 50, 38], [97, 50, 38]],
  Ha: [[4, 19, 18], [6, 21, 15], [8, 22, 12], [12, 22, 8], [20, 22, 5], [36, 21, 8], [40, 20, 13], [44, 19, 22], [48, 16, 34], [55, 7, 47], [74, 7, 47], [76, 8, 45], [78, 19, 50], [80, 27, 54], [97, 27, 54]],
  A: [[5, 3, 65], [25, 3, 65]], Lg: [[1, 2, 59]], Lp: [[1, 2, 59]], I: [[1, 18, 20]], W: [[1, 20, 23]], B: [[20, 21, 19], [44, 17, 21]], U: [[4, 19, 24], [17, 12, 27], [67, 12, 27], [96, 18, 20]], J: [[57, 25, 32], [70, 26, 30], [78, 25, 27], [86, 19, 20]], T: [[31, 14, 34], [40, 18, 30]],
  Su: [[55, 13, 23]], Wu: [[1, 18, 20], [5, 17, 19], [12, 11, 27], [19, 13, 27], [25, 18, 28], [29, 20, 29], [33, 18, 28], [37, 13, 27], [41, 9, 30], [45, 9, 30], [49, 10, 27], [53, 15, 27], [57, 18, 28]],
  Ru: [[23, 18, 34], [26, 21, 35], [30, 22, 40], [34, 21, 43], [38, 22, 43], [42, 23, 37], [46, 21, 34], [52, 18, 34]], Ku: [[33, 20, 38], [35, 22, 41], [57, 21, 43], [75, 23, 42], [95, 24, 39]], Bu: [[13, 24, 32], [25, 22, 31], [39, 18, 31]],
  Vu: [[1, 14, 27], [2, 19, 36], [3, 15, 29], [5, 13, 26], [10, 13, 25], [11, 17, 35], [12, 18, 26], [13, 20, 36], [14, 14, 22], [15, 17, 20], [16, 13, 44], [17, 13, 28], [18, 17, 46], [19, 13, 28], [20, 13, 42], [21, 13, 28], [22, 11, 26], [23, 13, 24]],
};

/** In units, ahead of his feet and above them. Where nobody has measured it, it is where he has it when he only stands there. */
export function hand(pic: string): readonly [ahead: number, up: number] {
  const m = /^([A-Z][a-z]?)(\d+)$/.exec(pic), l = m && FILMS[m[1]]; if (!l) return hand('I1'); const n = +m[2], i = l.findIndex(a => a[0] >= n), b = l[i < 0 ? l.length - 1 : i], a = l[Math.max(0, i - 1)], k = i < 1 || b[0] === a[0] ? 1 : (n - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
