import { Irons } from './irons';
import { Murk } from './murk';
import { Soot } from './soot';
import { Spokes } from './spokes';
// What the stretches of the way look like that look after themselves (stretch.ts).
import { Arches } from './arches';
import { Awash } from './awash';
import { Causeway } from './posts';
import { Eaves } from './eaves';
import { Ebb } from './strand';
import { Frost } from './floe';
import { Gate } from './winch';
import { Rails } from './cart';
import { Leak } from './leak';
import { Spire } from './spire';
import type { Look, Name } from './stretch';
import { Fen } from './fen';
import { Keel } from './keel';
import { Moonless } from './moonless';
import { Lode } from './lode';
import { Vein } from './hush';
import type { View } from './view';

export const looks = (v: View): Record<Name, Look> => ({ causeway: new Causeway(v), gate: new Gate(v), rails: new Rails(v), vein: new Vein(v), sluice: new Leak(v), frost: new Frost(v), ebb: new Ebb(v), belfry: new Spire(v), roofs: new Eaves(v), marsh: new Fen(v), hulk: new Keel(v), mole: new Arches(v), ward: new Irons(v), cistern: new Murk(v), tread: new Spokes(v), tideway: new Awash(v), works: new Soot(v), delve: new Lode(v), pit: new Moonless(v) });
