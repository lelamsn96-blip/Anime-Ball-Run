import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {SPEED, WIDTH, BALL, PICKUP, rng, pickFresh, detectBeats, cornerTimes, buildPath, ballAt, makePickup, pickupCrossed, newRun, makeSong} from '../core.js';
import {ROSTER, FRANCHISES, GUEST_ROSTER, addGuestImages, castFrom} from '../data.js';

// beat detection on click tracks of known tempo
for (const bpm of [90, 120, 150]) {
  const sr = 32000, s = new Float32Array(sr * 40), r = rng(bpm);
  for (let t = 0.3; t < 40; t += 60 / bpm) for (let i = 0; i < 600; i++) s[Math.floor(t * sr) + i] = (r() - 0.5) * Math.exp(-i / 150);
  const beats = detectBeats(s, sr);
  assert.ok(Math.abs(60 / (beats[1] - beats[0]) - bpm) < 1.5, `bpm ${bpm}`);
  for (const b of beats.slice(5, 40)) {
    const nearest = 0.3 + Math.round((b - 0.3) / (60 / bpm)) * (60 / bpm);
    assert.ok(Math.abs(b - nearest) < 0.05, `phase ${bpm}: ${b - nearest}`);
  }
}
assert.ok(detectBeats(new Float32Array(32000 * 5), 32000).length > 0, 'silence does not crash');

// songs, corners and path
for (let seed = 1; seed <= 200; seed++) {
  const song = makeSong(seed), r = rng(seed);
  const times = cornerTimes(song.beats, r);
  assert.ok(song.duration > 90 && times.length > 60);
  times.forEach((t, i) => i && assert.ok(t - times[i - 1] >= 0.44 && t - times[i - 1] <= 1.6, `gap ${t - times[i - 1]}`));
  const path = buildPath(times, r);
  let turns = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    assert.ok(Math.abs(Math.hypot(b.x - a.x, b.y - a.y) - SPEED * (b.t - a.t)) < 1e-6, 'constant speed');
    if (i > 1) {
      const p = path[i - 2];
      let d = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(a.y - p.y, a.x - p.x);
      d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
      assert.ok(d > 1 && d < 2.2, 'every corner really turns');
      turns++;
    }
    const at = ballAt(path, b.t);
    assert.ok(Math.hypot(at.x - b.x, at.y - b.y) < 1e-6, 'ball is on the corner exactly on the beat');
    // the ball never leaves the corridor
    const m = ballAt(path, (a.t + b.t) / 2);
    const off = Math.hypot(m.x - (a.x + b.x) / 2, m.y - (a.y + b.y) / 2);
    assert.ok(off <= WIDTH / 2 - BALL - 2 + 1e-6, 'inside walls');
    assert.ok(ballAt(path, (a.t + b.t) / 2).wallHit, 'every section reaches a side wall at its midpoint');
  }
  // Orbs sit exactly on the player's route and must collect across a long frame hitch.
  for (let i = 2; i < path.length - 2; i += 3) {
    const orb = makePickup(path, i, 1);
    const at = ballAt(path, orb.t, i);
    assert.ok(Math.hypot(at.x - orb.x, at.y - orb.y) < 1e-6, 'orb is placed on the real ball path');
    assert.equal(pickupCrossed(orb, orb.t - 0.25, orb.t + 0.25), true, 'orb is collected even if a frame skips over it');
    assert.equal(pickupCrossed({...orb, taken:true}, orb.t - 0.25, orb.t + 0.25), false, 'orb cannot be collected twice');
  }
  assert.ok(turns > 50);
}

// No tap grades or miss penalties: collection is the only run counter.
assert.ok(PICKUP < BALL * 0.6, 'character pickups are much smaller than the player ball');
assert.deepEqual(newRun(), {pickups: 0});
assert.equal(pickFresh([], [], x => x), null, 'empty character pools fail safely');
// no back-to-back repeats
const recent = [];
let last;
for (let i = 0; i < 500; i++) { const x = pickFresh([1, 2, 3, 4], recent); assert.notEqual(x, last); last = x; }

// data
assert.ok(FRANCHISES.length >= 100 && new Set(FRANCHISES).size === FRANCHISES.length);
assert.ok(ROSTER.length >= 90 && new Set(ROSTER.map(c => c.name)).size === ROSTER.length);
for (const c of ROSTER) if (c.clip) assert.ok(existsSync(new URL(`../assets/voices/${c.clip}.wav`, import.meta.url)), c.clip);
addGuestImages({query: {pages: {1: {title: 'Mario', thumbnail: {source: 'm.png'}}, 2: {title: 'Shrek', thumbnail: {source: 's.png'}}}, redirects: [{from: 'Shrek (character)', to: 'Shrek'}]}});
assert.deepEqual(GUEST_ROSTER.filter(g => g.img).map(g => g.img), ['m.png', 's.png']);
assert.deepEqual(castFrom({data: null}), []);
console.log(`core tests passed (${FRANCHISES.length} franchises, ${ROSTER.length} built-in characters)`);
