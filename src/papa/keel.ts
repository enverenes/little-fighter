import { Scape } from './scape';
import type { View } from './view';
import type { Hulk } from './hulk';
export class Keel extends Scape<Hulk> { constructor(v: View) { super(v, {} as never, {} as never); } protected inside() { return 0; } protected open() { return []; } protected lies(): [string, number, number][] { return []; } street() { return true; } signs() { return null; } over() {} front() {} }
