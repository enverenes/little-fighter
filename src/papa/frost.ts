// The sea has frozen.
import type { Plan, Stretch } from './stretch';
import type { World } from './world';

export const FROST: Plan = {
  wide: 1600, starts: [60], waves: [], mood: 'cold', boy: true, line: 240, air: ['#b8d0e0', .12], echo: 0.1, beds: { wind: .7 }, far: [['creak', .8], ['wail', .5]],
  thumb: { pan: -250, put: [] }, parts: 1, begins: w => new Frost(w),
};

export class Frost implements Stretch {
  constructor(w: World) { w.yard!.edge = true; }
  fly() { /* nothing yet */ }
}
