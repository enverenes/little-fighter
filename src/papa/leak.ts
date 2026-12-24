// The smith's tower, as the boy sees it. What it looks like. The rules are in sluice.ts.
import type { Look } from './stretch';
import type { View } from './view';

export class Leak implements Look { constructor(private v: View) {}
  fresh() { void this.v; }
}
