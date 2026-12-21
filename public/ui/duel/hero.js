(() => {
  'use strict';
  // Durations use simulation ticks. Hit stop freezes the pose, motion and input buffer together.
  const FLOOR = 216;
  const bound = x => Math.min(460, Math.max(20, Math.round(x)));
  const cuts = {
    cut:   { duration: 17, impact: 6, damage: 8, reach: 85, step: 3, height: 54 },
    cut2:  { duration: 18, impact: 7, damage: 9, reach: 88, step: 3, height: 23 },
    heavy: { duration: 26, impact: 11, damage: 14, reach: 96, step: 4, height: 17 }
  };
  const next = { cut: 'cut2', cut2: 'heavy', heavy: 'cut' };
  const skills = {
    skill1: { duration: 21, impact: 8, damage: 18, reach: 93, height: 49 }, // Gale
    skill2: { duration: 21, impact: 8, damage: 21, reach: 80, height: 58 }, // Rise
    skill3: { duration: 26, impact: 15, damage: 27, reach: 92, height: 13 } // Dive
  };
  const bindings = {
    cut: 'KeyA', jump: 'KeyS', dash: 'ShiftLeft', parry: 'KeyD', ultimate: 'KeyR',
    skill1: 'KeyQ', skill2: 'KeyW', skill3: 'KeyE'
  };
  const dashSteps = [4,7,10,12,13,13,12,11,9,7,5,4,3,2,1,0,0,0];
  const specialHits = [12,18,24,30,36];

  window.heroTick = (h,b,keys,taps,events) => {
    const a = h.action ??= {
      move: '', age: 0, length: 0, air: 0, combo: 'cut', link: 0,
      cooldown: 0, protect: 0, buffered: {}, gait: 0, hang: 0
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
    function step(dx, cross = false) {
      const d = b.x - h.x;
      if (!cross && dx * d > 0) {
        dx = Math.sign(dx) * Math.min(Math.abs(dx), Math.max(0, Math.abs(d) - 44));
      }
      h.x = bound(h.x + dx);
    }
    function approach(maxStep) {
      h.dir = face();
      step(Math.min(maxStep,Math.max(0,Math.abs(b.x - h.x)-48)) * h.dir);
    }
    function strike(damage, reach, final, height) {
      const distance = (b.x - h.x) * h.dir;
      const y = h.y - height;
      if (b.hp <= 0 || distance < -22 || distance > reach || y < b.y - 126 || y > b.y + 5) return false;
      const x = Math.round(h.x + h.dir * Math.min(reach - 25, Math.max(0, distance - 16)));
      events.push({type:'strike', damage, x, y, pose:h.pose, dir:h.dir,
        final, counter:h.pose === 'counter', aerial:h.y < FLOOR});
      return true;
    }

    for (const key of ['cooldown','protect','link']) if (a[key] > 0) a[key]--;
    for (const [move,key] of Object.entries(bindings)) {
      if (buffered[move] > 0) buffered[move]--;
      if (taps.has(key) || (move === 'dash' && taps.has('ShiftRight'))) {
        buffered[move] = move === 'cut' ? 11 : 7;
      }
    }
    if (h.hp <= 0) {
      h.pose = 'fall';
      h.p = Math.min(1,(a.death || 0) / 32);
      a.death = (a.death || 0) + 1;
      h.y = Math.min(FLOOR,h.y+5);
      h.parrying = h.invulnerable = false;
      return;
    }
    if (h.riposte) {
      h.riposte = 0;
      a.protect = Math.max(14,a.protect);
      a.link = 0;
      begin('counter',13);
    }
    if (h.hurt > 0) {
      if (a.move !== 'hurt') {
        begin('hurt', h.hurt);
        a.protect = 36;
        a.link = a.hang = a.air = 0;
        for (const move in buffered) buffered[move] = 0;
      }
      h.hurt--;
    }
    if (a.age >= a.length) a.move = '';
    const prior = cuts[a.move] || skills[a.move];
    // Buffer defense and special cancels through impact, but never skip the strike itself.
    const cancel = (prior && a.age >= prior.impact + (a.move === 'skill2' ? 5 : 2))
      || (a.move === 'dash' && a.age >= 10)
      || (a.move === 'counter' && a.age >= 9);
    const chain = cuts[a.move] && a.age >= cuts[a.move].impact + (a.air ? 5 : 7);
    if (!a.move || cancel) {
      const skill = h.energy >= 20 && Object.keys(skills).find(name => buffered[name]);
      if (buffered.ultimate && h.energy >= 100) {
        begin('ultimate',47);
        h.energy -= 100;
        a.link = 0;
      } else if (buffered.parry) {
        begin('parry',22);
      } else if (buffered.dash && !a.cooldown) {
        begin('dash',dashSteps.length,axis || face());
        a.cooldown = 37;
      } else if (skill) {
        begin(skill,skills[skill].duration);
        h.energy -= 20;
        a.launchY = h.y;
        a.link = a.hang = 0;
        if (skill !== 'skill1') a.air = 0;
      } else if (buffered.jump && !a.air && h.y === FLOOR) {
        a.move = '';
        a.air = 1;
        buffered.jump = 0;
      } else if ((!a.move || (chain && (buffered.cut || a.air))) && (buffered.cut || keys.has('KeyA'))) {
        const move = a.link ? a.combo : 'cut';
        begin(move,cuts[move].duration);
        buffered.cut = 0;
        a.combo = next[move];
        a.link = a.length + 15;
      }
    }
    h.parrying = a.move === 'parry' && a.age < 9;
    h.invulnerable = a.protect > 0 || (a.move === 'dash' && a.age < 14)
      || a.move === 'ultimate' || (a.move === 'skill1' && a.age >= 3 && a.age <= 9);

    // Rise transfers to a normal jump arc at its apex. Dive can launch from the floor
    // or an existing jump and always lands on the exact impact frame.
    if (a.move === 'skill2' && a.age <= 12) {
      const u = Math.max(0,(a.age-4)/8);
      h.y = Math.round(a.launchY + (FLOOR - 66 - a.launchY)*u*(2-u));
      if (a.age === 12) a.air = 19;
    } else if (a.move === 'skill3') {
      const apex = Math.min(a.launchY,FLOOR - 54);
      const u = Math.min(1,a.age/7);
      const v = Math.max(0,Math.min(1,(a.age-7)/8));
      h.y = Math.round(a.launchY + (apex-a.launchY)*u*(2-u) + (FLOOR-apex)*v*v);
    } else if (a.air) {
      if (a.hang > 0) a.hang--;
      else {
        h.y = FLOOR - Math.round(a.air * (36 - a.air) * .205);
        a.air = a.air === 36 ? 0 : a.air + 1;
      }
    } else if (h.y < FLOOR) h.y = Math.min(FLOOR,h.y + 6);

    // Settle on an open side after a cross-up, including at arena edges.
    if (h.y === FLOOR && a.move !== 'dash' && Math.abs(h.x - b.x) < 40) {
      let side = Math.sign(h.x - b.x) || h.dir;
      if (b.x + side * 40 < 20 || b.x + side * 40 > 460) side = -side;
      h.x = bound(h.x + side * Math.min(8, Math.abs(b.x + side * 40 - h.x)));
    }

    if (!a.move) {
      h.dir = axis || face();
      step(axis * 3, h.y < FLOOR - 44);
      const pose = a.air ? 'jump' : axis ? 'run' : 'idle';
      if (pose !== h.pose) a.gait = 0;
      h.pose = pose;
      const period = axis ? 24 : 84;
      h.p = a.air ? (a.air - 2)/34 : (a.gait++ % period) / (period-1);
      return;
    }
    h.pose = a.move;
    h.p = a.age / Math.max(1,a.length - 1);
    const cut = cuts[a.move];
    const skill = skills[a.move];
    if (cut) {
      if (a.air) step(axis * 2);
      else if (a.age <= cut.impact && a.age > cut.impact - 4) step(h.dir * cut.step);
      if (a.age === cut.impact) {
        const heavy = a.move === 'heavy';
        if (strike(cut.damage, cut.reach, heavy, cut.height) && a.air) {
          // Only a connected strike suspends gravity. A missed swing cannot hover.
          if (!heavy) a.hang = 9;
          else { a.air = 0; a.hang = 0; }
        }
      }
    } else if (skill) {
      if (a.age <= skill.impact) {
        if (a.move === 'skill1' && a.age >= 3) approach(19);
        if (a.move === 'skill2') approach(5);
        if (a.move === 'skill3' && a.age >= 7) approach(8);
      }
      if (a.age === skill.impact) strike(skill.damage,skill.reach,true,skill.height);
    } else if (a.move === 'counter') {
      if (a.age <= 6) approach(16);
      if (a.age === 6) strike(16,92,true,48);
    } else if (a.move === 'hurt') {
      if (a.age < 6) h.x = bound(h.x - h.dir * (6 - a.age));
    } else if (a.move === 'dash') {
      h.x = bound(h.x + h.dir * dashSteps[a.age]);
    } else if (a.move === 'ultimate') {
      if (a.age < 12) approach(11);
      const burst = specialHits.indexOf(a.age);
      if (burst >= 0) {
        if (burst && Math.abs(b.x - h.x) <= 94) {
          const otherSide = b.x + face() * 52;
          if (otherSide >= 20 && otherSide <= 460) h.x = bound(otherSide);
        }
        h.dir = face();
        strike(burst === 4 ? 20 : 5,96,burst === 4,burst === 4 ? 17 : 46);
      }
    }
    a.age++;
  };
})();
