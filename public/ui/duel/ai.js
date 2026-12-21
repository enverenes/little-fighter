// Morrow's encounter runs on a 60 Hz simulation clock. All distances use
// the same integer grid as the sprites. No timers survive a fresh boss object.
(() => {
  const cap = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const face = (b,h) => Math.sign(h.x - b.x) || b.dir || -1;
  const moves = {
    anchor: {cue:'parry', pose:'slam', wind:37, release:42, reach:87, radius:56, damage:19},
    hook:   {cue:'parry', pose:'sweep',wind:22, release:29, reach:71, radius:61, damage:14},
    tide:   {cue:'jump',  pose:'sweep',wind:43, release:48, damage:17},
    breach: {cue:'dash',  pose:'slam', wind:45, release:43, reach:87, radius:86, damage:23},
    rip:    {cue:'dash',  pose:'sweep',wind:29, release:35, reach:71, radius:75, damage:18}
  };
  // Finishers hold the anchor on the ground. Earlier strokes in a chain
  // have shorter recovery, but always complete their contact pose.
  const sequences = [
    [['anchor'], ['tide'], ['breach'], ['hook','anchor'], ['tide','hook']],
    [['rip','tide'], ['hook','hook','anchor'], ['breach','hook'], ['tide','rip','anchor']]
  ];

  function begin(b,h) {
    const s = moves[b.chain[b.part]];
    b.dir = face(b,h);
    b.startX = b.x;
    const gap = Math.abs(h.x - b.x);
    const travel = s.cue === 'jump' ? 0 : cap(gap - s.reach, 0,
      s.cue === 'dash' ? 248 : 56);
    b.endX = cap(Math.round(b.x + b.dir * travel), 36, 444);
    b.target = s.cue === 'jump' ? 240 : b.endX + b.dir * s.reach;
    b.radius = s.cue === 'jump' ? 240 : s.radius;
    b.wind = s.wind - (b.phase === 2 ? 4 : 0);
    b.contact = Math.round(s.release * .36);
    b.action = 'swing';
    b.age = 0;
  }

  function swing(b,events) {
    const s = moves[b.chain[b.part]];
    const age = b.age++;
    const t = age - b.wind;
    const final = b.part === b.chain.length-1;
    b.pose = t < 0 ? 'wind' : s.pose;
    b.p = t < 0 ? (age + 1)/b.wind : t <= b.contact
      ? .36*t/b.contact
      : .36 + .64*(t-b.contact)/(s.release-b.contact);
    b.left = Math.max(0,b.contact-t);
    if (t <= b.contact) b.cue = s.cue;
    if (t >= 0) {
      const u = Math.min(1,t/b.contact);
      b.x = Math.round(b.startX + (b.endX-b.startX)*u*u*(3-2*u));
    }
    if (t === b.contact) {
      events.push({type:'hit',kind:s.cue,x:b.target,r:b.radius,damage:s.damage});
    }
    b.open = final && t > b.contact;
    if (t >= s.release) {
      if (final) {
        b.action = 'rest';
        b.wait = b.phase === 1 ? 24 : 13;
      } else {
        b.part++;
        b.action = 'chain';
      }
    }
  }

  window.bossTick = (b,h,events) => {
    if (!b.action) {
      b.phase = 1;
      b.action = 'rest';
      b.wait = 20;
      b.next = 0;
      b.stun = b.stun || 0;
    }
    b.y = 216;
    b.cue = '';
    b.left = 0;
    b.open = false;
    if (b.hp <= 0) {
      if (b.action !== 'fall') { b.action = 'fall'; b.age = 0; }
      b.pose = 'fall';
      b.p = Math.min(1,b.age++/40);
      return;
    }
    if (b.stun > 0) {
      if (b.action !== 'stun') { b.action = 'stun'; b.age = 0; }
      b.pose = 'stun';
      b.p = b.age/(b.age+b.stun);
      b.age++;
      b.open = true;
      b.stun--;
      return;
    }
    if (b.action === 'stun') { b.action = 'rest'; b.wait = 9; }
    if (b.phase === 1 && b.hp <= 200) {
      b.phase = 2;
      b.next = 0;
      b.action = 'roar';
      b.age = 0;
    }
    if (b.action === 'roar') {
      b.pose = 'roar';
      b.p = b.age++/63;
      if (b.age === 64) { b.action = 'rest'; b.wait = 6; }
      return;
    }
    if (b.action === 'rest' && b.wait > 0) {
      b.wait--;
      b.pose = 'idle';
      b.p = 0;
      b.dir = face(b,h);
      b.open = !!b.chain;
      return;
    }
    if (b.action === 'rest') {
      const options = sequences[b.phase-1];
      b.chain = options[b.next++ % options.length];
      // Punish repeated retreats with a running breach rather than whiffing.
      if (Math.abs(h.x-b.x)>270 && b.next>1 && moves[b.chain[0]].cue==='parry') {
        b.chain = b.phase === 1 ? ['breach'] : ['breach','tide'];
      }
      b.part = 0;
      b.action = 'pursue';
      b.age = 0;
    }
    if (b.action === 'pursue') {
      const kind = moves[b.chain[0]].cue;
      const gap = Math.abs(h.x-b.x);
      b.dir = face(b,h);
      if (kind !== 'jump' && gap > (kind==='dash' ? 320 : 109) && b.age<87) {
        b.x = cap(Math.round(b.x+b.dir*(b.phase===1 ? 2 : 3)),36,444);
        b.pose = 'run';
        b.p = b.age++ % 24 / 24;
        return;
      }
      begin(b,h);
    }
    if (b.action === 'chain') begin(b,h);
    swing(b,events);
  };
})();
