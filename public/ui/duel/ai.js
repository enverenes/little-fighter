// Morrow runs on the same 60 Hz clock as Ronin. Each stroke locks a landing
// point, reach and cue together. Dodging after that point never retargets it.
(() => {
  const floor = 216;
  const cap = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const face = (b,h) => Math.sign(h.x - b.x) || b.dir || -1;
  const moves = {
    anchor:   {cue:'parry',pose:'slam', wind:35,release:44,reach:84,radius:56,damage:19},
    hook:     {cue:'parry',pose:'sweep',wind:22,release:29,reach:74,radius:59,damage:14},
    breach:   {cue:'dash', pose:'slam', wind:41,release:42,reach:85,radius:84,damage:22},
    rip:      {cue:'dash', pose:'sweep',wind:24,release:32,reach:76,radius:74,damage:17},
    breaker:  {cue:'jump', pose:'slam', wind:40,release:45,leap:true,damage:17},
    undertow: {cue:'jump', pose:'slam', wind:32,release:32,leap:true,cross:true,damage:19},
    // Hold the blade up before the final downward stroke. This catches
    // an early parry but the timing marks continue to show the true impact.
    sentence: {cue:'parry',pose:'slam', wind:49,release:47,reach:86,radius:62,damage:24},
    backwash: {cue:'jump', pose:'sweep',wind:25,release:30,damage:15}
  };
  const patterns = [
    [['anchor'], ['breaker'], ['breach'], ['hook','anchor'], ['breaker','hook'], ['rip','anchor']],
    [['undertow','rip'], ['hook','sentence'], ['breach','backwash','anchor'],
     ['rip','undertow','hook'], ['breaker','backwash'], ['hook','rip','sentence']]
  ];

  function begin(b,h) {
    b.move = b.chain[b.part];
    const s = moves[b.move];
    b.dir = face(b,h);
    b.startX = b.x;
    const gap = Math.abs(h.x - b.x);
    const travel = s.cue === 'jump' ? 0 : cap(gap-s.reach,0,s.cue === 'dash' ? 263 : 57);
    b.endX = cap(Math.round(b.x+b.dir*travel),36,444);
    b.crossing = false;
    if (s.leap) {
      // The first leap stops in front. The enraged vault crosses overhead
      // unless the player's back is already against the edge of the stage.
      const beyond = h.x + b.dir*74;
      b.crossing = !!s.cross && beyond >= 40 && beyond <= 440 && gap < 215;
      b.endX = cap(Math.round(b.crossing ? beyond : h.x - b.dir*74),40,440);
    }
    b.target = s.cue === 'jump' ? 240 : b.endX+b.dir*s.reach;
    b.radius = s.cue === 'jump' ? 240 : s.radius;
    b.wind = Math.max(20,s.wind - (b.phase === 2 && !s.leap ? 3 : 0));
    b.contact = Math.round(s.release*.36);
    b.action = 'swing';
    b.age = 0;
  }

  function swing(b,events) {
    const s = moves[b.move];
    const age = b.age++, t = age-b.wind;
    const final = b.part === b.chain.length-1;
    b.left = Math.max(0,b.contact-t);
    if (t <= b.contact) b.cue = s.cue;
    if (t < 0) {
      b.pose = s.leap ? 'leap' : 'wind';
      b.p = age/(b.wind-1);
      if (s.leap) {
        const u = cap((b.p-.15)/.85,0,1);
        b.x = Math.round(b.startX+(b.endX-b.startX)*u*u*(3-2*u));
        b.y = floor-Math.round(32*u+4*u*(1-u)*48);
        if (b.crossing && b.p >= .72) b.dir = Math.sign(b.startX-b.endX);
      }
      return;
    }

    b.pose = s.pose;
    const u = Math.min(1,t/b.contact);
    b.p = t <= b.contact ? .36*u : .36+.64*(t-b.contact)/(s.release-b.contact);
    if (s.leap) {
      b.y = floor-Math.round(32*(1-u*u));
    } else {
      b.x = Math.round(b.startX+(b.endX-b.startX)*u*u*(3-2*u));
    }
    if (t === b.contact) {
      events.push({type:'hit',kind:s.cue,x:b.target,r:b.radius,damage:s.damage});
    }
    b.open = final && t > b.contact;
    if (t === s.release) {
      if (final) {
        b.action = 'rest';
        b.wait = (b.phase === 1 ? 23 : 13)+(b.chain.length-1)*7;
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
      b.idleTicks = b.next = 0;
      b.stun = b.stun || 0;
    }
    const grounded = b.y === floor;
    b.y = floor;
    b.cue = '';
    b.left = 0;
    b.open = false;
    if (b.hp <= 0) {
      if (b.action !== 'fall') { b.action = 'fall'; b.age = 0; }
      b.pose = 'fall';
      b.p = Math.min(1,b.age++/39);
      return;
    }
    if (b.stun > 0) {
      if (b.action !== 'stun') { b.action = 'stun'; b.age = 0; }
      b.pose = 'stun';
      b.p = b.age/Math.max(1,b.age+b.stun-1);
      b.age++;
      b.open = true;
      b.stun--;
      return;
    }
    if (b.action === 'stun') { b.action = 'rest'; b.wait = 9; }
    if (b.phase === 1 && b.hp <= 200 && grounded) {
      b.phase = 2;
      b.next = 0;
      b.action = 'roar';
      b.dir = face(b,h);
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
      b.p = b.idleTicks++ % 48 / 47;
      b.dir = face(b,h);
      b.open = !!b.chain;
      return;
    }
    if (b.action === 'rest') {
      const options = patterns[b.phase-1];
      b.chain = options[b.next++ % options.length];
      if (Math.abs(h.x-b.x)>270 && b.next>1 && moves[b.chain[0]].cue==='parry') {
        b.chain = b.phase === 1 ? ['breach'] : ['breach','backwash'];
      }
      b.part = 0;
      b.action = 'pursue';
      b.age = 0;
    }
    if (b.action === 'pursue') {
      const kind = moves[b.chain[0]].cue;
      b.dir = face(b,h);
      if (Math.abs(h.x-b.x) > (kind==='parry' ? 109 : kind==='dash' ? 320 : 205) && b.age<87) {
        b.x = cap(Math.round(b.x+b.dir*(b.phase===1 ? 2 : 3)),36,444);
        b.pose = 'run';
        b.p = b.age++ % 24 / 23;
        return;
      }
      begin(b,h);
    }
    if (b.action === 'chain') begin(b,h);
    swing(b,events);
  };
})();
