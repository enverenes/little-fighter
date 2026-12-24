// Under the shaft there is no light at all.
import type { Plan, Stretch } from './stretch';
import type { World } from './world';

export const VEIN: Plan = {
  wide: 1600, starts: [60], waves: [], mood: 'cold', line: 240, air: ['#04060a', .2], echo: 0.4, beds: { shaft: .4 }, far: [['mdrip', 1.4], ['creak', .5]],
  thumb: { pan: -250, put: [] }, parts: 1, begins: w => new Vein(w),
};

export class Vein implements Stretch {
  constructor(w: World) { w.yard!.edge = true; }
  fly() { /* nothing yet */ }
}
