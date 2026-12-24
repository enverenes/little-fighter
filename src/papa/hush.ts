// Under the shaft there is no light at all. What it looks like. The rules are in vein.ts.
import type { Look } from './stretch';
import type { View } from './view';

export class Vein implements Look { constructor(private v: View) {}
  fresh() { void this.v; }
}
