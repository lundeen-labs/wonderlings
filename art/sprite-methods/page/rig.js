// Beaker's cut-out rig: one small picture of painted parts, moved by numbers.
// pose(state) returns, for every part, where its mesh points go. No drawing here.
(function (root) {
  const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const turn = (p, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - cx, y = p[1] - cy; return [cx + x * c - y * s, cy + x * s + y * c]; };
  const FOOT = [300, 640], NECK = [300, 446], SHOULDER = [212, 480], ELBOW = [168, 474], TAIL = [384, 594];
  const rest = () => ({ lookX: 0, lookY: 0, tilt: 0, nod: 0, breath: 0, squash: 0, hop: 0, arm: -76, bend: -6, lid: 0, tail: 0, lean: 0, smile: 0, open: 0, oh: 0, flat: 0 });
  const ORDER = ['tail', 'arm', 'torso', 'white', 'iris', 'lid', 'head', 'closed', 'm_flat', 'm_oh', 'm_open', 'm_smile'];
  const HEAD = { white: 1, iris: 1, lid: 1, head: 1, closed: 1, m_flat: 1, m_oh: 1, m_open: 1, m_smile: 1 };
  function move(part, x, y, s) {
    let p = [x, y];
    if (part === 'tail') {
      const along = .3 * clamp((x - 380) / 90, 0, 1) + .7 * clamp((590 - y) / 180, 0, 1);
      p = turn(p, TAIL[0], TAIL[1], s.tail * D * (.35 + along));
      p = turn(p, 470, 470, s.tail * 1.6 * D * smooth(500, 415, y));
    }
    if (part === 'arm') {
      const out = smooth(196, 130, x);
      p = turn(p, ELBOW[0], ELBOW[1], s.bend * D * out);
      p = turn(p, SHOULDER[0], SHOULDER[1], s.arm * D);
    }
    if (HEAD[part]) {
      if (part === 'iris') { p[0] += s.lookX * 13; p[1] += s.lookY * 11; }
      if (MOUTH[part]) p[1] = 366 + (p[1] - 366) * (.5 + .5 * smooth(.2, .9, s[MOUTH[part]]));
      if (part === 'lid') p[1] -= (1 - s.lid) * 70;
      const dx = p[0] - 300, dy = p[1] - 320, w = Math.exp(-((dx / 175) ** 2) - (dy / 150) ** 2);
      p = [p[0] + s.lookX * (17 * w - 4 * (1 - w)), p[1] + s.lookY * (11 * w - 3 * (1 - w))];
      p[1] += s.nod * 9 * (1 - .4 * w);
      p = turn(p, NECK[0], NECK[1], s.tilt * D);
    }
    // the body breathes and leans; everything above the hips rides on it
    const up = clamp((600 - p[1]) / 160, 0, 1);
    p = [p[0] + (p[0] - 300) * .012 * s.breath * Math.sin(Math.PI * clamp((640 - p[1]) / 200, 0, 1)), p[1] - 5 * s.breath * up];
    p = turn(p, FOOT[0], FOOT[1], s.lean * D);
    p = [FOOT[0] + (p[0] - FOOT[0]) * (1 + s.squash * .55), FOOT[1] + (p[1] - FOOT[1]) * (1 - s.squash) - s.hop];
    return p;
  }
  // one mouth at a time: the strongest wins, and it opens from a thin line instead of fading in
  const MOUTH = { m_smile: 'smile', m_open: 'open', m_oh: 'oh', m_flat: 'flat' };
  const alpha = (part, s) => {
    if (part === 'closed') return smooth(.86, 1, s.lid);
    if (MOUTH[part]) { const v = s[MOUTH[part]]; return v > .22 && v >= Math.max(s.smile, s.open, s.oh, s.flat) ? 1 : 0; }
    return 1;
  };
  function meshes(atlas, cell = 22) {
    const out = {};
    for (const n of ORDER) {
      const m = atlas.parts[n], nx = Math.max(1, Math.round(m.w / cell)), ny = Math.max(1, Math.round(m.h / cell)), pts = [], uv = [], tri = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const u = m.w * i / nx, v = m.h * j / ny; pts.push([m.x + u, m.y + v]); uv.push([m.ax + u, m.ay + v]);
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1; tri.push(a, b, c, b, c + 1, c); }
      out[n] = { pts, uv, tri };
    }
    return out;
  }
  // --- the brain: targets for each number, reached through springs, so any move can cut into any other
  const STIFF = { arm: 170, bend: 170, lookX: 210, lookY: 210, tilt: 110, nod: 130, smile: 500, open: 700, oh: 500, flat: 500, lean: 120 };
  function actor() {
    const s = rest(), vel = {}; let t = 0, move = null, t0 = 0, finger = null, nextBlink = 1.6, blinkAt = -9, talkUntil = -1;
    return {
      state: s,
      play(name) { move = name; t0 = t; }, look(p) { finger = p; }, talk(sec) { talkUntil = t + sec; }, get playing() { return move; },
      step(dt) {
        t += dt; const g = rest(), k = t - t0;
        if (finger) {
          g.lookX = clamp((finger[0] - 300) / 300, -1, 1); g.lookY = clamp((finger[1] - 330) / 260, -1, 1);
          g.tilt = g.lookX * 5; g.lean = g.lookX * 1.4;
          if (finger[0] < 190) { // the finger is on his free side: point at it
            const a = Math.atan2(finger[1] - 480, finger[0] - 212) / D, painted = Math.atan2(438 - 480, 105 - 212) / D;
            let d = a - painted; d = ((d + 180) % 360 + 360) % 360 - 180; g.arm = clamp(d, -76, 34); g.bend = 0;
          }
        } else { g.tilt = 1.6 * Math.sin(t * .9); g.lookX = .22 * Math.sin(t * .47) * (Math.sin(t * .21) > 0 ? 1 : 0); }
        if (move === 'wave') {
          if (k < 2.3) { g.arm = 16 + 15 * Math.sin(k * 11); g.bend = 9 * Math.sin(k * 11 - .9); g.smile = 1; g.tilt += 5; g.nod = -.4; } else move = null;
        }
        if (move === 'tap') {
          if (k < 1.5) { g.smile = 1; g.tilt += k < .5 ? -4 : 7; g.arm = k > .18 && k < 1 ? 26 : -76; g.lookY += k > .1 && k < .6 ? -.4 : 0; } else move = null;
        }
        if (move === 'nod') { if (k < 1.3) { g.nod = Math.sin(k * 12) * (1 - k / 1.4) * 1.7; g.lookY = .3 * Math.sin(k * 12); g.smile = k > .3 ? 1 : 0; } else move = null; }
        if (t < talkUntil) { const m = Math.floor(t * 9) % 6, w = [2, 0, 1, 2, 3, 0][m]; g.smile = 0; g.open = +(w === 2 || w === 1); g.oh = +(w === 3); g.nod += .35 * Math.sin(t * 7); }
        for (const n in STIFF) { const c = 2 * Math.sqrt(STIFF[n]) * .82; vel[n] = (vel[n] || 0) + ((g[n] - s[n]) * STIFF[n] - (vel[n] || 0) * c) * dt; s[n] += vel[n] * dt; }
        for (const n of ['smile', 'open', 'oh', 'flat']) s[n] = clamp(s[n], 0, 1);
        s.breath = Math.sin(t * 2.2); s.tail = 5 * Math.sin(t * 1.7) + 3 * Math.sin(t * 2.9 + 1) + (move ? 5 * Math.sin(t * 9) : 0);
        // one hop: crouch, fly, land
        if (move === 'tap' || move === 'wave' && k < .75) {
          const h = clamp(k / .75, 0, 1), air = clamp((h - .24) / .5, 0, 1), big = move === 'tap' ? 58 : 16;
          s.hop = big * 4 * air * (1 - air); const q = move === 'tap' ? .085 : .03;
          s.squash = q * (Math.exp(-(((h - .14) / .09) ** 2)) - .6 * Math.exp(-(((h - .36) / .1) ** 2)) + .9 * Math.exp(-(((h - .82) / .07) ** 2)));
        } else { s.hop *= Math.exp(-dt * 14); s.squash *= Math.exp(-dt * 14); }
        if (t > nextBlink) { blinkAt = t; nextBlink = t + 2.4 + 2 * Math.abs(Math.sin(t * 7.3)); }
        const b = t - blinkAt; s.lid = b < .28 ? smooth(0, .09, b) * (1 - smooth(.14, .28, b)) : 0;
        return s;
      }
    };
  }
  const api = { ORDER, move, alpha, meshes, rest, actor };
  if (typeof module !== 'undefined') module.exports = api; else root.BeakerRig = api;
})(typeof self !== 'undefined' ? self : this);
