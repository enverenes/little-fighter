(() => {
  'use strict';
  // All times are simulation ticks. Hit stop freezes these counters with the actors.
  const FLOOR = 216;
  const bound = x => Math.min(460, Math.max(20, Math.round(x)));
  const cuts = {
    cut:   { duration: 17, impact: 6, damage: 8, reach: 85, step: 3 },
    cut2:  { duration: 18, impact: 7, damage: 9, reach: 88, step: 3 },
    heavy: { duration: 26, impact: 11, damage: 14, reach: 96, step: 4 }
  };
  const next = { cut: 'cut2', cut2: 'heavy', heavy: 'cut' };
  const bindings = {
    cut: 'KeyA', jump: 'KeyS', dash: 'ShiftLeft', parry: 'KeyD', ultimate: 'KeyR'
  };
  const dashSteps = [4,7,10,12,13,13,12,11,9,7,5,4,3,2,1,0,0,0];
  const specialHits = [12,18,24,30,36];

  window.heroTick = (h,b,keys,taps,events) => {
    const a = h.action ??= {
      move: '', age: 0, length: 0, air: 0, combo: 'cut', link: 0,
      cooldown: 0, protect: 0, counter: 0, buffered: {}, gait: 0
    };
    const axis = +keys.has('ArrowRight') - +keys.has('ArrowLeft');
    const face = () => Math.sign(b.x - h.x) || h.dir;
    const buffered = a.buffered;
    function begin(move, length, direction = face()) {
      a.move = h.pose = move;
      a.length = length;
      a.age = h.p = 0;
      h.dir = direction;
      buffered[move] = 0;
    }
    function step(dx) {
      // Permit a cross-up only in the air or during an intentional dash.
      const d = b.x - h.x;
      if (dx * d > 0 && h.y > FLOOR - 44) {
        dx = Math.sign(dx) * Math.min(Math.abs(dx), Math.max(0, Math.abs(d) - 44));
      }
      h.x = bound(h.x + dx);
    }
    function strike(damage, reach, final) {
      const distance = (b.x - h.x) * h.dir;
      const y = h.y - (h.pose === "cut" ? 54 : final ? 17 : 23);
      if (b.hp <= 0 || distance < -22 || distance > reach || y < b.y - 126 || y > b.y + 5) return;
      const x = Math.round(h.x + h.dir * Math.min(reach - 34, Math.max(0, distance - 16)));
      const counter = a.counter > 0;
      events.push({type:'strike', damage: damage + (counter ? 8 : 0),
        x, y, pose:h.pose, dir:h.dir, final, counter});
      a.counter = 0;
    }
    for (const key of ['cooldown','protect','counter','link']) {
      if (a[key] > 0) a[key]--;
    }
    for (const [move,key] of Object.entries(bindings)) {
      if (buffered[move] > 0) buffered[move]--;
      if (taps.has(key) || (move === 'dash' && taps.has('ShiftRight'))) {
        buffered[move] = move === 'cut' ? 11 : 6;
      }
    }
    if (h.riposte) {
      h.riposte = 0;
      a.counter = 48;
      a.protect = Math.max(14,a.protect);
      a.move = '';
      a.link = 0;
    }
    if (h.hp <= 0) {
      h.pose = 'fall';
      h.p = Math.min(1,(a.death = (a.death || 0) + 1) / 32);
      h.y = Math.min(FLOOR,h.y+5);
      h.parrying = h.invulnerable = false;
      return;
    }
    if (h.hurt > 0) {
      if (a.move !== 'hurt') {
        begin('hurt', h.hurt);
        a.protect = 36;
        a.link = a.counter = a.air = 0;
        for (const move in buffered) buffered[move] = 0;
      }
      h.hurt--;
    }
    if (a.age >= a.length) a.move = '';
    const cancel = cuts[a.move] && a.age >= cuts[a.move].impact + 2;
    if (!a.move || cancel) {
      if (buffered.ultimate && h.energy >= 100) {
        begin('ultimate',47);
        h.energy -= 100;
        a.link = 0;
      } else if (buffered.parry) {
        begin('parry',22);
      } else if (buffered.dash && !a.cooldown) {
        begin('dash',dashSteps.length,axis || face());
        a.cooldown = 37;
      } else if (buffered.jump && !a.air && h.y === FLOOR) {
        a.move = '';
        a.air = 1;
        buffered.jump = 0;
      } else if (!a.move && (buffered.cut || keys.has('KeyA'))) {
        const move = a.link ? a.combo : 'cut';
        begin(move,cuts[move].duration);
        buffered.cut = 0;
        a.combo = next[move];
        a.link = a.length + 15;
      }
    }
    h.parrying = a.move === 'parry' && a.age < 9;
    h.invulnerable = a.protect > 0 || (a.move === 'dash' && a.age < 14)
      || a.move === 'ultimate';
    if (a.air) {
      h.y = FLOOR - Math.round(a.air * (36 - a.air) * .205);
      a.air = a.air === 36 ? 0 : a.air + 1;
    } else if (h.y < FLOOR) h.y = Math.min(FLOOR,h.y + 6);

    // Settle on an open side after a cross-up, including at arena edges.
    if (h.y === FLOOR && a.move !== 'dash' && Math.abs(h.x - b.x) < 40) {
      let side = Math.sign(h.x - b.x) || h.dir;
      if (b.x + side * 40 < 20 || b.x + side * 40 > 460) side = -side;
      h.x = bound(h.x + side * Math.min(8, Math.abs(b.x + side * 40 - h.x)));
    }

    if (!a.move) {
      h.dir = axis || face();
      step(axis * 3);
      h.pose = a.air ? 'jump' : axis ? 'run' : 'idle';
      h.p = a.air ? (a.air - 1)/36 : (++a.gait % (axis ? 24 : 84)) / (axis ? 24 : 84);
      return;
    }
    h.pose = a.move;
    h.p = a.age / Math.max(1,a.length - 1);
    const cut = cuts[a.move];
    if (cut) {
      if (a.air) step(axis * 2);
      else if (a.age <= cut.impact && a.age > cut.impact - 4) step(h.dir * cut.step);
      if (a.age === cut.impact) strike(cut.damage, cut.reach, a.move === 'heavy');
    } else if (a.move === 'hurt') {
      if (a.age < 6) h.x = bound(h.x - h.dir * (6 - a.age));
    } else if (a.move === 'dash') {
      h.x = bound(h.x + h.dir * dashSteps[a.age]);
    } else if (a.move === 'ultimate') {
      // First lunge closes at most 132 pixels. The remaining strokes alternate sides.
      if (a.age < 12) {
        h.dir = face();
        step(Math.min(11,Math.max(0,Math.abs(b.x - h.x)-48)) * h.dir);
      }
      const burst = specialHits.indexOf(a.age);
      if (burst >= 0) {
        if (burst && Math.abs(b.x - h.x) <= 94) {
          const otherSide = b.x + face() * 52;
          if (otherSide >= 20 && otherSide <= 460) h.x = bound(otherSide);
        }
        h.dir = face();
        strike(burst === 4 ? 20 : 5,96,burst === 4);
      }
    }
    a.age++;
  };
})();
