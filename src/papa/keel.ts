// The ship of the net-mender, as it looks. Only a frame so far: the pictures are being painted.
import { Scape, type Tint } from './scape';
import type { View } from './view';
import { GAPS, SEA, STARS, type Hulk } from './hulk';

const TINT: Tint = {
  name: 'hulk', dark: '#070b09', shade: 'rgba(7,11,9,.55)', chip: ['#232c22', '#8d9160'], grit: ['#6b6f4a', '#454c36', '#232c22'], dirt: ['#7d8056', '#4c5239', '#262e23'], wood: ['#8d8a5c', '#5b5b40', '#2f3428'], drops: ['#e9e6a8', '#6f7a52'],
  air: [214, 214, 150], dust: ['#f0ec9e', '#8d8c4e'], hue: ['#ddd89a', '#8fb7a4'], sky: '#aeb184', rim: '#e4e0a0', fire: '#a9e4cf',
  sea: ['#0c1410', 'rgba(9,15,12,.84)', '#e9e6a8', '#7a8458', '#5c6748', '#3c4836'], skin: ['rgba(9,15,12,.5)', '#e9e6a8', '#8d9566', '#46523d', '#aeb07a', '#6d7754'],
};
export class Keel extends Scape<Hulk> {
  constructor(v: View) { super(v, { rooms: [], sea: SEA, gaps: GAPS, pools: [], rings: [], rotten: [], stars: STARS, thin: true }, TINT); }
  protected inside() { return 0; } protected open() { return []; } protected lies(): [string, number, number][] { return []; } street() { return true; } signs() { return null; } over() {} front() {}
}
