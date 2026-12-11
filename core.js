// Pure game logic (no DOM), so `node tests/core.test.mjs` can check it.
export const SPEED = 330;      // px/s: the reference moves 5.5 px per 60 fps frame
export const WIDTH = 148;      // corridor width from the reference
export const BALL = 24;
export const PICKUP = 11; // character pickups are visibly smaller than the player ball // seconds either side of the bounce

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Random pick that avoids the most recent picks. `recent` is mutated.
export function pickFresh(items, recent, key = x => x, keep = 100, random = Math.random) {
  // Defensive against stale or malformed localStorage values on mobile browsers.
  if (!Array.isArray(recent)) recent = [];
  if (!Array.isArray(items) || items.length === 0) return null;
  let pool = items.filter(i => !recent.includes(key(i)));
  if (!pool.length) {
    const last = recent[recent.length - 1];
    pool = items.length > 1 ? items.filter(i => key(i) !== last) : items;
  }
  const item = pool[Math.floor(random() * pool.length)];
  if (item == null) return null;
  recent.push(key(item));
  while (recent.length > Math.min(keep, Math.max(0, items.length - 1))) recent.shift();
  return item;
}

// Beat grid from raw mono samples.
// shortcut: assumes one steady tempo per track; use a tempo tracker if live-played songs drift.
export function detectBeats(samples, sampleRate) {
  const hop = 512, fps = sampleRate / hop, n = Math.floor(samples.length / hop);
  const env = new Float32Array(n);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    let e = 0;
    for (let j = i * hop + 1; j < (i + 1) * hop; j++) {
      const d = samples[j] - samples[j - 1] * 0.6;
      e += d * d;
    }
    const level = Math.log(1 + (e / hop) * 1000);
    env[i] = Math.max(0, level - prev);
    prev = level;
  }
  const at = x => {
    const i = Math.floor(x), f = x - i;
    return i + 1 < n ? env[i] * (1 - f) + env[i + 1] * f : 0;
  };
  const comb = (period, phase) => {
    let s = 0, c = 0;
    for (let x = phase; x < n - 1; x += period) { s += at(x); c++; }
    return c ? s / c : 0;
  };
  const best = (lo, hi, step) => {
    let top = { score: -1, period: fps / 2, phase: 0 };
    for (let bpm = lo; bpm <= hi; bpm += step) {
      const period = (60 / bpm) * fps;
      const prior = Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.9) ** 2);
      for (let phase = 0; phase < period; phase++) {
        const score = comb(period, phase) * prior;
        if (score > top.score) top = { score, period, phase, bpm };
      }
    }
    return top;
  };
  const coarse = best(70, 180, 1);
  const fine = coarse.score > 0 ? best(coarse.bpm - 1, coarse.bpm + 1, 0.1) : coarse;
  const period = fine.period / fps, beats = [];
  for (let t = fine.phase / fps; t < samples.length / sampleRate; t += period) beats.push(t);
  return beats;
}

// Which beats become wall bounces: every 1, 2 or 4 beats, never closer than 0.45 s.
export function cornerTimes(beats, random, leadIn = 1.6) {
  const usable = beats.filter(t => t >= leadIn);
  const period = beats.length > 1 ? beats[1] - beats[0] : 0.5;
  const base = Math.max(1, Math.ceil(0.45 / period));
  const out = [];
  for (let i = 0; i < usable.length;) {
    out.push(usable[i]);
    i += base * (random() < 0.28 && base * 2 * period <= 1.3 ? 2 : 1);
  }
  return out;
}

function pointSegment(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const u = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - a.x - dx * u, py - a.y - dy * u);
}

// Procedural corridor: each run starts in a different direction and turns across the full 2D plane.
export function buildPath(times, random) {
  const points = [{ x: 0, y: 0, t: 0, drift: 0 }];
  let angle = random() * Math.PI * 2;
  let turnSide = random() < 0.5 ? -1 : 1;
  for (let i = 0; i < times.length; i++) {
    const a = points[points.length - 1], length = SPEED * (times[i] - a.t);
    let choice = null;
    for (let attempt = 0; attempt < 36 && !(choice && choice.clear >= WIDTH * 1.1); attempt++) {
      const side = random() < 0.24 ? -turnSide : turnSide;
      const h = angle + side * (1.05 + random() * 1.0);
      const x = a.x + Math.cos(h) * length, y = a.y + Math.sin(h) * length;
      let clear = Infinity;
      for (let k = Math.max(0, points.length - 18); k < points.length - 2; k++)
        for (const u of [0.25, 0.5, 0.75, 1]) clear = Math.min(clear, pointSegment(a.x+(x-a.x)*u,a.y+(y-a.y)*u,points[k],points[k+1]));
      if (!choice || clear > choice.clear) choice = {x,y,h,side,clear};
    }
    angle = choice.h; turnSide = choice.side;
    // Every section deliberately reaches one side rail, then rebounds toward the centre.
    // A small safety margin makes wall contact visible on every turn, not only by chance.
    const wallReach = WIDTH/2-BALL-2 + 12 + random()*14;
    const drift = (random()<0.5?-1:1)*wallReach;
    points.push({x:choice.x,y:choice.y,t:times[i],drift});
  }
  return points;
}

// Ball position at time t, constrained by the corridor's physical side walls.
export function ballAt(points, t, hint = 0) {
  let i = Math.max(0, Math.min(hint, points.length - 2));
  while (i > 0 && points[i].t > t) i--;
  while (i < points.length - 2 && points[i + 1].t <= t) i++;
  const a=points[i], b=points[i+1], u=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t||1)));
  const dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy)||1;
  const rawSide=b.drift*Math.sin(Math.PI*u), limit=WIDTH/2-BALL-2;
  const wallHit=Math.abs(rawSide)>=limit, side=Math.max(-limit,Math.min(limit,rawSide));
  return {
    x:a.x+dx*u-(dy/len)*side,
    y:a.y+dy*u+(dx/len)*side,
    angle:Math.atan2(dy,dx),
    segment:i,
    wallHit,
    wallSide:Math.sign(rawSide),
    wallPressure:Math.min(1, Math.max(0, (Math.abs(rawSide)-limit+8)/8)),
  };
}

export function newRun() {
  return { score: 0, combo: 0, maxCombo: 0, perfect: 0, good: 0, miss: 0 };
}

export function apply(run, verdict) {
  run[verdict]++;
  if (verdict === 'miss') {
    run.combo = 0;
  } else {
    run.combo++;
    run.maxCombo = Math.max(run.maxCombo, run.combo);
    run.score += Math.round((verdict === 'perfect' ? 300 : 100) * (1 + Math.min(run.combo, 50) / 50));
  }
  return run;
}

// `notes` is a list of { t, done }. Returns 'perfect' | 'good' | null (a stray tap).
export function judgeTap(notes, t) {
  let hit = null;
  for (const note of notes) {
    if (note.done) continue;
    if (note.t - t > GOOD) break;
    if (Math.abs(note.t - t) <= GOOD) { hit = note; break; }
  }
  if (!hit) return null;
  hit.done = true;
  return Math.abs(hit.t - t) <= PERFECT ? 'perfect' : 'good';
}

// Notes that can no longer be hit.
export function expire(notes, t) {
  let missed = 0;
  for (const note of notes) {
    if (note.t + GOOD >= t) break;
    if (!note.done) { note.done = true; missed++; }
  }
  return missed;
}

export function accuracy(run) {
  const total = run.perfect + run.good + run.miss;
  return total ? Math.round((100 * (run.perfect + run.good * 0.6)) / total) : 0;
}

const STYLES = [
  { name: 'Anime Pop', bpm: [128, 142], wave: 'square', chords: [[0, 5, 3, 4], [5, 3, 0, 4]] },
  { name: 'Synthwave', bpm: [96, 112], wave: 'sawtooth', chords: [[0, 5, 2, 6], [0, 3, 5, 4]] },
  { name: 'Chiptune', bpm: [138, 156], wave: 'square', chords: [[0, 3, 4, 0], [0, 6, 5, 4]] },
  { name: 'Dream Ballad', bpm: [78, 92], wave: 'triangle', chords: [[3, 4, 2, 5], [0, 2, 3, 4]] },
  { name: 'Battle Theme', bpm: [150, 168], wave: 'sawtooth', chords: [[0, 5, 6, 0], [0, 6, 5, 6]] },
];
const WORDS_A = ['Neon', 'Crimson', 'Silver', 'Starlit', 'Thunder', 'Sakura', 'Midnight', 'Azure', 'Golden', 'Frozen'];
const WORDS_B = ['Horizon', 'Promise', 'Voyage', 'Spirit', 'Blade', 'Comet', 'Echo', 'Bloom', 'Rival', 'Dawn'];

// An original song as note data: unlimited tracks, nothing to license, exact beat map.
export function makeSong(seed) {
  const r = rng(seed);
  const pick = a => a[Math.floor(r() * a.length)];
  const style = pick(STYLES);
  const bpm = Math.round(style.bpm[0] + r() * (style.bpm[1] - style.bpm[0]));
  const beat = 60 / bpm;
  const minor = [0, 2, 3, 5, 7, 8, 10];
  const root = 45 + Math.floor(r() * 7);
  const degree = d => root + minor[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  const progression = pick(style.chords);
  const bars = Math.max(32, Math.round(110 / (beat * 4) / 4) * 4); // about two minutes
  const motif = Array.from({ length: 4 }, () => Array.from({ length: 8 }, () => pick([0, 2, 4, 1, 3, 5, null])));
  const events = [], melody = [], beats = [];
  for (let bar = 0; bar < bars; bar++) {
    const t0 = bar * beat * 4, chord = progression[bar % 4];
    const intro = bar < 2, chorus = Math.floor(bar / 8) % 2 === 1;
    for (let b = 0; b < 4; b++) {
      const t = t0 + b * beat;
      beats.push(t);
      events.push({ t, type: 'kick' });
      if (b % 2 === 1 && !intro) events.push({ t, type: 'snare' });
      events.push({ t: t + beat / 2, type: 'hat' });
      events.push({ t, type: 'bass', midi: degree(chord) - 12, dur: beat * 0.9 });
    }
    for (let s = 0; s < 8; s++) {
      const t = t0 + s * beat / 2;
      events.push({ t, type: 'pluck', midi: degree(chord + [0, 2, 4, 7][s % 4]) + 12, dur: beat * 0.4, wave: style.wave });
      const step = motif[(bar + (chorus ? 2 : 0)) % 4][s];
      if (!intro && step !== null && s % 2 === 0) {
        melody.push({ t, dur: beat * 0.95, midi: degree(chord + step + (chorus ? 7 : 4)) + 12, vowel: Math.floor(r() * 5) });
      }
    }
  }
  return {
    title: `${pick(WORDS_A)} ${pick(WORDS_B)}`, artist: 'Anime Ball Run (original)',
    style: style.name, license: 'Generated in your browser', bpm, beats, events, melody,
    duration: bars * beat * 4 + 1,
  };
}
