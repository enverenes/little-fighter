// The rails between the hammers and the shaft.
import type { Plan, Stretch } from './stretch';
import type { World } from './world';

export const RAILS: Plan = {
  wide: 1600, starts: [60], waves: [], mood: 'cold', line: 251, air: ['#241410', .15], echo: 0.28, beds: { forge: .6 }, far: [['hchain', .3], ['creak', .8], ['lsplash', .2]],
  thumb: { pan: -250, put: [] }, parts: 1, begins: w => new Rails(w),
};

export class Rails implements Stretch {
  constructor(w: World) { w.yard!.edge = true; }
  fly() { /* nothing yet */ }
}
