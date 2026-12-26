// How near one stands. A scene on the street may cut to exactly twice as near, and back again, and never to anything in between: so every dot stays a square, and it is as large as in the pictures of the story.
// Once it is near, the picture may glide along whoever it looks at, a whole dot at a time.
export interface Spot { x: number; z: number; y: number }
/** So high above his feet and so far beside him; `to`: where it glides from there, and in how many ticks. */
export interface Lens { of: Spot; up: number; on: number; to?: readonly [up: number, on: number, ticks: number]; t: number }
/** What is seen of the picture. */
export const NEAR = { w: 320, h: 180 } as const;
/** Its left upper corner, never beyond the edge. `cam`: where the picture begins on the street, `top`: where the street begins in the picture. */
export function corner(l: Lens, cam: number, top: number): readonly [x: number, y: number] {
  const n = l.to ? Math.min(1, l.t / l.to[2]) : 0, k = n * n * (3 - 2 * n), up = l.up + (l.to ? (l.to[0] - l.up) * k : 0), on = l.on + (l.to ? (l.to[1] - l.on) * k : 0), within = (v: number, m: number) => Math.max(0, Math.min(m, Math.round(v)));
  return [within(l.of.x + on - cam - NEAR.w / 2, NEAR.w), within(top + l.of.z - l.of.y - up - NEAR.h / 2, NEAR.h)];
}
