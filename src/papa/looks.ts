// What the stretches of the way look like that look after themselves (stretch.ts).
import { Causeway } from './posts';
import { Ebb } from './strand';
import { Frost } from './floe';
import { Gate } from './winch';
import { Rails } from './cart';
import type { Look, Name } from './stretch';
import { Vein } from './hush';
import type { View } from './view';

export const looks = (v: View): Record<Name, Look> => ({ causeway: new Causeway(v), gate: new Gate(v), rails: new Rails(v), vein: new Vein(v), frost: new Frost(v), ebb: new Ebb(v) });
