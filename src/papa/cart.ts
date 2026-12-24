// The rails between the hammers and the shaft. What it looks like. The rules are in rails.ts.
import type { Look } from './stretch';
import type { View } from './view';

export class Rails implements Look { constructor(private v: View) {}
  fresh() { void this.v; }
}
