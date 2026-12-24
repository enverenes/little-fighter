// The causeway out to the prison. What it looks like. The rules are in causeway.ts.
import type { Look } from './stretch';
import type { View } from './view';

export class Causeway implements Look { constructor(private v: View) {}
  fresh() { void this.v; }
}
