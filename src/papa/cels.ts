// The names of his drawings. A capital letter says from which film a drawing comes and the number which one of that film it is.
/** 'C9-11 E2-14/2': three of C one after the other, then every second one of E from 2 to 14. */
export const cels = (list: string): string[] => list.split(' ').flatMap(word => {
  const m = /^([A-Z])(\d+)(?:-(\d+)(?:\/(\d+))?)?$/.exec(word); if (!m) throw new Error('no such drawings: ' + word);
  const from = +m[2], to = +(m[3] ?? from), by = +(m[4] ?? 1); return Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => m[1] + (from + i * by));
});
