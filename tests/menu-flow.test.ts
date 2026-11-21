import test from 'node:test';
import assert from 'node:assert/strict';

// Verify the actual transitions through selection and into the simulation.
test('mode choice precedes fighter selection and survives Back and game start', async () => {
  const oldWindow = globalThis.window, oldStorage = globalThis.localStorage, oldFetch = globalThis.fetch;
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {value: new EventTarget(), configurable: true});
  Object.defineProperty(globalThis, 'localStorage', {value: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  }, configurable: true});
  globalThis.fetch = async () => ({ok: false} as Response);
  try {
    const {Game} = await import('../src/game');
    const {preferences} = await import('../src/preferences');
    const g: any = new Game({getContext: () => ({})} as unknown as HTMLCanvasElement);
    for (const method of ['fx', 'fxStop', 'say', 'burst', 'punchCam']) g[method] = () => {};
    assert.equal(g.phase, 'title');
    g.chooseFighter(3);
    assert.equal(g.p1Sel, 0, 'home cannot select a fighter');
    g.activateTitleItem();
    assert.equal(g.phase, 'adventure', 'the first menu action opens Story');
    g.storyDifficulty = 'veteran';
    g.beginLocal('story');
    assert.equal(g.phase, 'select');
    g.chooseFighter(3);
    g.backFromSelection();
    assert.equal(g.phase, 'adventure');
    assert.equal(g.storyDifficulty, 'veteran');
    g.beginLocal('story');
    g.confirmSelection();
    for (let i = 0; i < 45; i++) g.updateSelect();
    assert.equal(g.phase, 'fight');
    assert.equal(g.matchKind, 'story');
    assert.equal(g.player.def.id, 'kade');
    assert.equal(g.story.difficulty, 'veteran');
    g.assetsReady = false;
    const waitingTick = g.tick, waitingWave = g.stage.wave;
    for (let i = 0; i < 180; i++) g.update();
    assert.equal(g.tick, waitingTick, 'loading artwork cannot consume the intro or combat time');
    assert.equal(g.stage.wave, waitingWave, 'enemies cannot spawn while their artwork is loading');
    assert.equal(g.fighters.length, 1);
    g.assetsReady = true;
    g.update();
    assert.equal(g.tick, waitingTick + 1, 'simulation resumes when decoding completes');

    for (const kind of ['stage', 'test'] as const) {
      g.openTitle();
      g.openSetup(kind);
      assert.equal(g.phase, 'setup', 'settings appear before the roster');
      assert.equal(g.setupKind, kind);
      preferences.difficulty = 'hard'; preferences.arena = 'saltworks';
      g.beginLocal(kind);
      g.chooseFighter(1);
      g.backFromSelection();
      assert.equal(g.phase, 'setup'); assert.equal(g.setupKind, kind);
      assert.equal(preferences.difficulty, 'hard'); assert.equal(preferences.arena, 'saltworks');
      g.beginLocal(kind);
      g.confirmSelection();
      for (let i = 0; i < 45; i++) g.updateSelect();
      assert.equal(g.phase, 'fight'); assert.equal(g.matchKind, kind);
      assert.equal(g.player.def.id, kind==='stage'?'kade':'kaito'); assert.equal(g.arena, 'saltworks');
      assert.equal(g.isTest, kind === 'test');
      assert.equal(!!g.story, false);
    }
  } finally {
    Object.defineProperty(globalThis, 'window', {value: oldWindow, configurable: true});
    Object.defineProperty(globalThis, 'localStorage', {value: oldStorage, configurable: true});
    globalThis.fetch = oldFetch;
  }
});
