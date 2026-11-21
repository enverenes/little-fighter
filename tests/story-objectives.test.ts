import test from 'node:test';
import assert from 'node:assert/strict';
import type { WaveSpawn } from '../src/brawl';
import {
  createStoryObjective, objectiveTargets, hitStoryObjective, takeObjectiveWaves,
  updateStoryObjective, storyObjectiveComplete, storyObjectiveStatus, storySteam,
  storySteamHits, splitObjectiveWaves, applyStoryRouteConsequences, STORY_STEAM_DAMAGE,
  type StoryObjectiveRuntime, type ObjectiveActor, type StoryObjectiveContext,
} from '../src/story-objectives';

const actor = (x = 800, z = 418): ObjectiveActor => ({ x, z, y: 0, alive: true });
const context = (player = actor(), foes: ObjectiveActor[] = [], allEnemiesClear = true): StoryObjectiveContext => ({ player, foes, allEnemiesClear });
function breakProp(state: StoryObjectiveRuntime, id: string) {
  assert.equal(hitStoryObjective(state, id, {}), true);
  assert.equal(hitStoryObjective(state, id, {}), true);
}

test('five distinct events occupy only each act’s existing third encounter', () => {
  assert.deepEqual(Array.from({ length: 5 }, (_, chapter) => createStoryObjective(chapter, 2)?.kind), ['ferry', 'pumps', 'cooling', 'crossing', 'anchors']);
  for (let chapter = 0; chapter < 5; chapter++) for (const encounter of [0, 1, 3]) assert.equal(createStoryObjective(chapter, encounter), null);
  assert.equal(createStoryObjective(-1, 2), null); assert.equal(createStoryObjective(5, 2), null);
});

test('mooring locks take two distinct strikes; a repeated attack or projectile cannot break a lock twice', () => {
  const ferry = createStoryObjective(0, 2)!, attack = {}, id = ferry.props[0].id;
  assert.equal(hitStoryObjective(ferry, id, attack), true);
  for (let frame = 0; frame < 10; frame++) assert.equal(hitStoryObjective(ferry, id, attack), false);
  assert.equal(ferry.props[0].hits, 1);
  assert.equal(hitStoryObjective(ferry, id, {}), true);
  assert.equal(hitStoryObjective(ferry, id, {}), false);
  assert.equal(storyObjectiveComplete(ferry), false);
  updateStoryObjective(ferry, context(), 300);
  breakProp(ferry, ferry.props[1].id);
  assert.equal(storyObjectiveComplete(ferry), true);
  assert.equal(ferry.releasedAt, 300, 'ferry departure animation begins on release, not at the age of the encounter');
  assert.deepEqual(objectiveTargets(ferry), []);
});

test('pump hold accumulates six seconds only inside the zone with no nearby living foe', () => {
  const pumps = createStoryObjective(1, 2)!, player = actor();
  updateStoryObjective(pumps, context(player), 120);
  assert.equal(pumps.progress, 120);
  updateStoryObjective(pumps, context(player, [actor(840, 418)], false), 90);
  assert.equal(pumps.progress, 120); assert.equal(pumps.holding, false);
  player.x = 1000; updateStoryObjective(pumps, context(player), 90); assert.equal(pumps.progress, 120);
  player.x = 800; player.y = 40; updateStoryObjective(pumps, context(player), 90); assert.equal(pumps.progress, 120);
  player.y = 0; player.alive = false; updateStoryObjective(pumps, context(player), 90); assert.equal(pumps.progress, 120);
  player.alive = true;
  const deadGuard = { ...actor(800, 418), alive: false };
  updateStoryObjective(pumps, context(player, [deadGuard]), 239);
  assert.equal(storyObjectiveComplete(pumps), false);
  updateStoryObjective(pumps, context(player), 1);
  assert.equal(storyObjectiveComplete(pumps), true); assert.equal(pumps.progress, 360);
  assert.match(storyObjectiveStatus(pumps), /Pumps stopped/);
});

test('crossing has three eight-second groups; ferry rescue advances one group and interruptions preserve progress', () => {
  const crossing = createStoryObjective(3, 2, ['refuge'])!, player = actor(820);
  assert.equal(crossing.groups, 1); assert.match(crossing.consequence!, /first group/);
  updateStoryObjective(crossing, context(player), 479);
  assert.equal(crossing.groups, 1);
  updateStoryObjective(crossing, context(player, [actor(820)]), 200);
  assert.equal(crossing.progress, 479);
  updateStoryObjective(crossing, context(player), 1);
  assert.equal(crossing.groups, 2); assert.equal(crossing.progress, 0);
  updateStoryObjective(crossing, context(player), 480);
  assert.equal(crossing.groups, 3); assert.equal(storyObjectiveComplete(crossing), true);
  const normal = createStoryObjective(3, 2)!;
  updateStoryObjective(normal, context(player), 1439); assert.equal(storyObjectiveComplete(normal), false);
  updateStoryObjective(normal, context(player), 1); assert.equal(storyObjectiveComplete(normal), true);
});

test('cooling seals stop steam but completion still requires cleared guards and the east exit', () => {
  const cooling = createStoryObjective(2, 2, [null, 'refuge'])!;
  assert.equal(cooling.props[0].hits, 0); assert.equal(objectiveTargets(cooling).length, 1);
  const player = actor(1410);
  updateStoryObjective(cooling, context(player), 10); assert.equal(storyObjectiveComplete(cooling), false);
  breakProp(cooling, cooling.props[1].id);
  assert.equal(storySteam(cooling), null);
  updateStoryObjective(cooling, context(player, [actor()], false), 10); assert.equal(storyObjectiveComplete(cooling), false);
  player.x = 1300; updateStoryObjective(cooling, context(player), 10); assert.equal(storyObjectiveComplete(cooling), false);
  player.x = 1410; updateStoryObjective(cooling, context(player), 1); assert.equal(storyObjectiveComplete(cooling), true);
});

test('steam warns for 90 ticks, hits once during 30 active ticks, alternates one narrow lane and respects airborne fighters', () => {
  const cooling = createStoryObjective(2, 2)!, near = actor(600, 370), safe = actor(600, 418), far = actor(600, 450), airborne = { ...actor(600, 370), y: 30 };
  assert.equal(STORY_STEAM_DAMAGE, 8);
  updateStoryObjective(cooling, context(), 89); assert.equal(storySteam(cooling)?.active, false);
  assert.deepEqual(storySteamHits(cooling, [near, safe, far, airborne]), []);
  updateStoryObjective(cooling, context(), 1); assert.equal(storySteam(cooling)?.active, true);
  assert.deepEqual(storySteamHits(cooling, [near, safe, far, airborne]), [near]);
  updateStoryObjective(cooling, context(), 29); assert.equal(storySteam(cooling)?.active, true);
  assert.deepEqual(storySteamHits(cooling, [near, safe, far, airborne]), [], 'a pulse cannot deal repeated damage');
  updateStoryObjective(cooling, context(), 1); assert.equal(storySteam(cooling)?.active, false); assert.equal(storySteam(cooling)?.z, 450);
  updateStoryObjective(cooling, context(), 90);
  assert.deepEqual(storySteamHits(cooling, [near, safe, far, airborne]), [far]);
  breakProp(cooling, cooling.props[0].id); breakProp(cooling, cooling.props[1].id);
  assert.deepEqual(storySteamHits(cooling, [near, safe, far]), []);
});

test('zero elapsed time leaves all objective and hazard timing unchanged', () => {
  for (let chapter = 0; chapter < 5; chapter++) {
    const objective = createStoryObjective(chapter, 2)!, before = { ticks: objective.ticks, progress: objective.progress, groups: objective.groups };
    for (const ticks of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) updateStoryObjective(objective, context(), ticks);
    assert.deepEqual({ ticks: objective.ticks, progress: objective.progress, groups: objective.groups }, before);
  }
});

test('anchors release guards once, wait for their clearance, and only then expose the next anchor', () => {
  const anchors = createStoryObjective(4, 2)!;
  assert.equal(hitStoryObjective(anchors, anchors.props[1].id, {}), false);
  for (let index = 0; index < 3; index++) {
    assert.deepEqual(objectiveTargets(anchors).map(p => p.id), [anchors.props[index].id]);
    breakProp(anchors, anchors.props[index].id);
    assert.equal(storyObjectiveComplete(anchors), false);
    updateStoryObjective(anchors, context(), 1);
    assert.equal(anchors.activeAnchor, index, 'pending wave must be drained before guards can clear');
    assert.deepEqual(takeObjectiveWaves(anchors), [index]); assert.deepEqual(takeObjectiveWaves(anchors), []);
    updateStoryObjective(anchors, context(actor(), [actor()], false), 300);
    assert.equal(anchors.activeAnchor, index);
    assert.deepEqual(objectiveTargets(anchors), []);
    updateStoryObjective(anchors, context(), 1);
    assert.equal(anchors.activeAnchor, index + 1);
  }
  assert.equal(storyObjectiveComplete(anchors), true);
});

test('Veyra opens the first anchor without releasing its guards', () => {
  const anchors = createStoryObjective(4, 2, [null, null, null, 'refuge'])!;
  assert.equal(anchors.props[0].hits, 0); assert.equal(anchors.activeAnchor, 1);
  assert.deepEqual(takeObjectiveWaves(anchors), []);
  assert.equal(hitStoryObjective(anchors, anchors.props[0].id, {}), false);
  assert.deepEqual(objectiveTargets(anchors).map(p => p.id), ['anchor-heart']);
});

test('route consequences remove only the promised escort and never mutate the authored queue', () => {
  const queue: WaveSpawn[] = [{ role: 'boss', enemy: 'sevrin' }, { role: 'wraith', enemy: 'pikeguard' }, { role: 'wraith', enemy: 'pikeguard' }, { role: 'wraith', enemy: 'cinder' }];
  const original = JSON.stringify(queue);
  assert.equal(applyStoryRouteConsequences(queue, 1, 2, ['challenge']).filter(x => x.enemy === 'pikeguard').length, 1);
  assert.equal(applyStoryRouteConsequences(queue, 2, 3, [null, 'challenge']).filter(x => x.enemy === 'pikeguard').length, 1);
  assert.deepEqual(applyStoryRouteConsequences(queue, 2, 2, ['challenge']), queue);
  assert.equal(applyStoryRouteConsequences(queue, 2, 3, [null, 'challenge'])[0].enemy, 'sevrin');
  assert.equal(JSON.stringify(queue), original);
});

test('anchor groups preserve deterministic queue order; belfry removes one keeper per applicable group', () => {
  const queue: WaveSpawn[] = ['cinder', 'cinder', 'pikeguard', 'cinder', 'raider', 'cinder'].map(enemy => ({ role: 'wraith', enemy: enemy as WaveSpawn['enemy'] }));
  assert.deepEqual(splitObjectiveWaves(queue, []).flat(), queue);
  const reduced = splitObjectiveWaves(queue, [null, null, null, 'challenge']);
  assert.deepEqual(reduced.map(group => group.length), [1, 1, 1]);
  assert.deepEqual(reduced.map(group => group.map(entry => entry.enemy)), [['cinder'], ['pikeguard'], ['raider']]);
  assert.equal(queue.length, 6);
  for (const length of [0, 1, 2, 7]) {
    const finite = splitObjectiveWaves(queue.slice(0, length), []);
    assert.equal(finite.length, 3); assert.equal(finite.flat().length, Math.min(queue.length, length));
  }
});
