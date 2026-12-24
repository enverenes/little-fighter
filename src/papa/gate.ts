// The gate under the tower. It only stays open as long as somebody holds it.
import type { Plan, Stretch } from './stretch';
import type { World } from './world';

export const GATE: Plan = {
  wide: 1600, starts: [60], waves: [], mood: 'cold', boy: true, line: 236, air: ['#2a1614', .14], echo: 0.2, beds: { sea: .5, wind: .4, forge: .15 }, far: [['gchain', .3], ['creak', .6], ['toll', .14]],
  thumb: { pan: -250, put: [] }, parts: 1, begins: w => new Gate(w),
};

export class Gate implements Stretch {
  constructor(w: World) { w.yard!.edge = true; }
  fly() { /* nothing yet */ }
}
