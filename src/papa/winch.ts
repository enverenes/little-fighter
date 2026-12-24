// The gate under the tower. It only stays open as long as somebody holds it. What it looks like. The rules are in gate.ts.
import type { Look } from './stretch';
import type { View } from './view';

export class Gate implements Look { constructor(private v: View) {}
  fresh() { void this.v; }
}
