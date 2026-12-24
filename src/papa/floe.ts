// The sea has frozen. What it looks like. The rules are in frost.ts.
import type { Look } from './stretch';
import type { View } from './view';

export class Frost implements Look { constructor(private v: View) {}
  fresh() { void this.v; }
}
