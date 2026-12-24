// The sea has gone out, further than ever. What it looks like. The rules are in ebb.ts.
import type { Look } from './stretch';
import type { View } from './view';

export class Ebb implements Look { constructor(private v: View) {}
  fresh() { void this.v; }
}
