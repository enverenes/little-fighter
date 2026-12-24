// The causeway out to the prison.
import type { Plan, Stretch } from './stretch';
import type { World } from './world';

export const CAUSEWAY: Plan = {
  wide: 1600, starts: [60], waves: [], mood: 'cold', line: 240, air: ['#10222c', .2], echo: 0.12, beds: { sea: .8, wind: .6 }, far: [['toll', .2], ['creak', .5], ['wail', .4]],
  thumb: { pan: -250, put: [] }, parts: 1, begins: w => new Causeway(w),
};

export class Causeway implements Stretch {
  constructor(w: World) { w.yard!.edge = true; }
  fly() { /* nothing yet */ }
}
