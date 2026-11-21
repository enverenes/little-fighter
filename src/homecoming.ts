// The pilot walks the quay with a lamp. The boat can follow while the
// light is within sight. Lost ground can always be recovered by walking back.
export const PILOT_LAMP = { x: 475, z: 415 };
export const BOAT_SLIP = { x: 980, z: 415 };
export const LAMP_REACH = 175;

export function guideSkiff(boatX: number, pilotX: number): number {
  const lead = pilotX - boatX;
  if (lead <= 16 || lead > LAMP_REACH) return boatX;
  return Math.min(BOAT_SLIP.x - 28, pilotX - 16, boatX + 1.65);
}
