// How he goes from one fire of the coast to another one is here: whoever has woken two of them finds the way from the first to the second in his sleep.
// It knows nothing of the game, so that the save can ask it (save.ts).
/** What he has fetched somewhere, as the save keeps it (trove.ts): place, and what. */
export const KEPT_ID = /^[a-z]{2,12}:(anchor|shard|word|cord)$/;
/** The fires one can go to, what they are called, as which part of its place each of them begins, and what that place is. */
export const ROADS = {
  roofs0: ['HARBOUR', 1, 'VILLAGE'], roofs1: ['LAST DOOR', 3, 'VILLAGE'], marsh0: ['FERRY', 2, 'MARSH'], marsh1: ['THE DARK', 4, 'MARSH'], hulk0: ['GUN DECK', 2, 'SHIP'], hulk1: ['HER NET', 6, 'SHIP'], belfry0: ['NAVE', 1, 'TOWER'], belfry1: ['SHAFT', 2, 'TOWER'],
} as const satisfies Record<string, readonly [name: string, part: number, where: string]>;
export type Road = keyof typeof ROADS;
/** Where he can go from this one. */
export const roads = (fires: readonly string[], here: string) => (Object.keys(ROADS) as Road[]).filter(q => q !== here && fires.includes(q));
export const placeOf = (road: string) => road.slice(0, -1);
