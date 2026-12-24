// The sea has gone out, further than ever.
import type { Plan, Stretch } from './stretch';
import type { World } from './world';

export const EBB: Plan = {
  wide: 1600, starts: [60], waves: [], mood: 'hope', boy: true, line: 225, air: ['#182a48', .12], echo: 0.08, beds: { wind: .4, sea: .1 }, far: [['creak', .4], ['wail', .2], ['toll', .1]],
  thumb: { pan: -250, put: [] }, parts: 1, begins: w => new Ebb(w),
};

export class Ebb implements Stretch {
  constructor(w: World) { w.yard!.edge = true; }
  fly() { /* nothing yet */ }
}
