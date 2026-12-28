// How the great one in the sea gets from one pose into another: along the drawings there are, and by way of other poses if nobody has drawn the straight way.
import { FINER, way } from './flow';

type Drawn = Parameters<typeof way>[0];
/** So many drawings mean that somebody was filmed on the way. Of the others there are too few: such a way is only taken if it saves her `POOR` filmed ones. */
const FILMED = 5, POOR = 3;

/** All drawings between the two, in their order, with the poses she comes by. Empty if there is no way at all. */
export function route(drawn: Drawn, from: string, to: string): readonly string[] {
  const next = new Map<string, Set<string>>(), join = (a: string, b: string) => { (next.get(a) ?? next.set(a, new Set()).get(a)!).add(b); };
  for (const n in drawn) { const m = /^(g[ab]\d+)>(g[ab]\d+)\./.exec(n); if (m) { join(m[1], m[2]); join(m[2], m[1]); } }
  const far = new Map([[from, 0]]), back = new Map<string, string>(), open = new Set([from]);
  while (open.size) {
    let at = ''; for (const p of open) if (!at || far.get(p)! < far.get(at)!) at = p; if (at === to) break; open.delete(at);
    for (const p of next.get(at) ?? []) { const d = far.get(at)! + (way(drawn, at, p, FINER).length < FILMED ? POOR : 1); if (d < (far.get(p) ?? 1e9)) { far.set(p, d); back.set(p, at); open.add(p); } }
  }
  if (from === to || !back.has(to)) return []; const by = [to]; while (by[0] !== from) by.unshift(back.get(by[0])!);
  return by.slice(1).flatMap((p, i) => [...way(drawn, by[i], p, FINER).map(([, pic]) => pic), ...(p === to ? [] : [p])]);
}
/** So many ticks it takes her, if she was meant to take `ticks`: a drawing isn't seen longer than four ticks, and only something sudden runs through them faster than two. */
export const takes = (ticks: number, drawings: number, sudden: boolean) => drawings ? Math.max(drawings * (sudden ? 1 : 2), Math.min(drawings * 4, ticks)) : ticks;
