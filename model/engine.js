"use strict";
/* Quasi-static highline model: segmented main + backup, point load anywhere, energy method.
   Units: m, kN, kg, J. A curve is [[kN, strain fraction], ...] starting at [0, 0].
   Inlined into calculadora.html by build.py; also loaded by node for validation. */
/* the constants both calculators share (phys.js; the page puts it before this file) */
if (typeof PHYS === "undefined") var PHYS = require("./phys.js");
const G = PHYS.G;

function lin(xs, ys, x) {
  let i = 1, j = xs.length - 1;
  while (i < j) { const m = (i + j) >> 1; if (x > xs[m]) i = m + 1; else j = m; }
  return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1] || 1e-12);
}

let curveCount = 0;
/* stiffness factor k > 1 makes the webbing stiffer than its slow-pull curve */
function makeCurve(points, k) {
  const f = [0], e = [0];
  for (const [kn, strain] of points) {
    if (kn <= 0) continue;
    f.push(kn);
    e.push(Math.max(strain / (k || 1), e[e.length - 1] + 1e-6));
  }
  /* beyond the data: slope of the upper half of the curve, but never below half the overall secant,
     so that a curve that levels off (HMPE) does not turn into an infinitely stiff line */
  const max = f[f.length - 1], top = e[e.length - 1];
  let m = 0;
  while (m < f.length - 2 && f[m] < max / 2) m++;
  const slope = Math.max((top - e[m]) / (max - f[m]), 0.5 * top / max);
  return {
    id: curveCount++, f, e, max, slope: () => slope,
    strain: F => F <= 0 ? 0 : F <= max ? lin(f, e, F) : top + slope * (F - max),
    force: s => s <= 0 ? 0 : s <= top ? lin(e, f, s) : max + (s - top) / slope
  };
}

/* Pieces of webbing one after another, joined only to each other (PHYSICS.md, 20.12.2026): they share the tension, so their strains add up, each with
   its share of the unloaded length. The curves are polylines: the sum is one too, with the knots of all of them, so it is exact.
   parts: [{ curve, share, gm }], the shares add up to 1, in order from anchor A; gm: grams per metre */
const mixes = new Map();
function makeMix(parts) {
  const key = parts.map(p => p.curve.id + ":" + p.share.toFixed(7) + ":" + (p.gm || 0)).join("|");
  let mix = mixes.get(key);
  if (mix) return mix;
  const f = [...new Set(parts.flatMap(p => p.curve.f))].sort((a, b) => a - b), sum = F => parts.reduce((s, p) => s + p.share * p.curve.strain(F), 0), e = f.map(sum);
  const max = f[f.length - 1], top = e[e.length - 1], slope = parts.reduce((s, p) => s + p.share * p.curve.slope(), 0);
  mix = { id: curveCount++, f, e, max, slope: () => slope, parts, gm: parts.reduce((s, p) => s + p.share * (p.gm || 0), 0),
    strain: F => F <= 0 ? 0 : F <= max ? lin(f, e, F) : top + slope * (F - max),
    force: s => s <= 0 ? 0 : s <= top ? lin(e, f, s) : max + (s - top) / slope };
  if (mixes.size > 400) mixes.clear();
  mixes.set(key, mix);
  return mix;
}
/* the two ends of a webbing of length len cut at the share r of its length under the tension T (0: of its unloaded length): { curve, len, gm } */
function cutMix(curve, len, r, T, gm) {
  if (!curve || !curve.parts) return [{ curve, len: len * r, gm }, { curve, len: len * (1 - r), gm }];
  const long = curve.parts.map(p => p.share * (1 + p.curve.strain(T))), cut = r * long.reduce((a, b) => a + b, 0), ends = [[], []];
  let done = 0;
  curve.parts.forEach((p, i) => {
    const u = Math.min(1, Math.max(0, (cut - done) / long[i]));
    if (u > 1e-9) ends[0].push({ ...p, share: p.share * u });
    if (u < 1 - 1e-9) ends[1].push({ ...p, share: p.share * (1 - u) });
    done += long[i];
  });
  return ends.map(list => {
    const all = list.reduce((s, p) => s + p.share, 0);
    if (!list.length) return { curve, len: 0, gm };
    if (list.length === 1) return { curve: list[0].curve, len: len * all, gm: list[0].gm };
    const mix = makeMix(list.map(p => ({ ...p, share: p.share / all })));
    return { curve: mix, len: len * all, gm: mix.gm };
  });
}

/* Root of a rising function between lo and hi: false position (Illinois), with a bisection every third step for the kinks of the curves.
   side(x) answers for a place where f is exactly 0 over a stretch: true = go down. */
function rise(f, lo, hi, tol, side) {
  let fl = NaN, fh = NaN, last = 0;
  for (let i = 0; i < 80 && hi - lo > tol; i++) {
    let x = (lo + hi) / 2;
    if (i % 3 !== 2 && fl === fl && fh === fh) { const g = (lo * fh - hi * fl) / (fh - fl); if (g > lo && g < hi) x = g; }
    const v = f(x);
    if (v === 0 && !side) return x;
    if (v > 0 || v === 0 && side(x)) { hi = x; fh = v; if (last > 0) fl /= 2; last = 1; } else { lo = x; fl = v; if (last < 0) fh /= 2; last = -1; }
    if (v !== 0 && Math.abs(v) < 1e-12) return x;
  }
  return (lo + hi) / 2;
}

/* length of one segment (main and backup in parallel) at line tension T */
function segmentLength(p, T) {
  const useMain = p.main && !p.broken;
  if (!useMain && !p.back) return Infinity;
  if (!useMain) return p.backLen * (1 + p.back.strain(T));
  const alone = p.mainLen * (1 + p.main.strain(T));
  if (!p.back || alone <= p.backLen) return alone;
  let lo = p.backLen, hi = alone;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const F = p.main.force(mid / p.mainLen - 1) + p.back.force(mid / p.backLen - 1);
    if (F > T) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

const T_GRID = (() => {
  const g = [];
  for (let t = 0; t < 12; t += 0.05) g.push(t);
  for (let t = 12; t < 40; t += 0.25) g.push(t);
  for (let t = 40; t <= 120; t += 1) g.push(t);
  return g;
})();

/* value of a T_GRID table at tension T: the place in the grid is computed, not searched */
function atTension(ys, T) {
  const i = T < 12 ? Math.floor(T / 0.05) : T < 40 ? 240 + Math.floor((T - 12) / 0.25) : 352 + Math.floor(T - 40);
  const j = Math.max(1, Math.min(T_GRID.length - 1, T_GRID[i] > T ? i : i + 1));
  return ys[j - 1] + (ys[j] - ys[j - 1]) * (T - T_GRID[j - 1]) / (T_GRID[j] - T_GRID[j - 1]);
}

/* Lengths of a segment over T_GRID, per metre of its main (or of its backup when the main is gone). They depend only on the curves and on how
   much longer the backup is, so every split and every trial length of the same webbing shares one table: this is where the time went. */
const unitTables = new Map();
function unitLengths(p) {
  const useMain = p.main && !p.broken, ratio = useMain && p.back ? Math.round(1e9 * p.backLen / p.mainLen) / 1e9 : 0;
  const key = (useMain ? p.main.id : "-") + "|" + (p.back ? p.back.id : "-") + "|" + ratio;
  let table = unitTables.get(key);
  if (!table) {
    const unit = useMain ? { main: p.main, mainLen: 1, back: p.back, backLen: ratio } : { back: p.back, backLen: 1 };
    table = Float64Array.from(T_GRID, t => segmentLength(unit, t));
    if (unitTables.size > 400) unitTables.clear();
    unitTables.set(key, table);
  }
  return table;
}

/* one side of the line: tension and stored energy as functions of its stretched length */
function makeSide(pieces) {
  const n = T_GRID.length, S = new Float64Array(n), U = new Float64Array(n);
  for (const p of pieces) {
    const useMain = p.main && !p.broken, len = useMain ? p.mainLen : p.backLen;
    if (!(len > 0)) continue; /* a load right on a joint leaves nothing of the segment on one side */
    const table = unitLengths(p);
    for (let i = 0; i < n; i++) S[i] += len * table[i];
  }
  for (let i = 1; i < n; i++) {
    if (S[i] < S[i - 1] + 1e-9) S[i] = S[i - 1] + 1e-9;
    U[i] = U[i - 1] + 0.5 * (T_GRID[i] + T_GRID[i - 1]) * 1000 * (S[i] - S[i - 1]);
  }
  return {
    S0: S[0],
    length: T => atTension(S, T),
    tension: len => len <= S[0] ? 0 : lin(S, T_GRID, len),
    energy: len => len <= S[0] ? 0 : lin(S, U, len)
  };
}

function lineLength(segs, T) { return segs.reduce((s, p) => s + segmentLength(p, T), 0); }

/* split the line at horizontal position x0 of the unloaded, pretensioned line */
function split(segs, T0, x0) {
  const A = [], B = [];
  let done = 0, passed = false;
  segs.forEach((p, i) => {
    const l = segmentLength({ ...p, broken: false }, T0);
    if (passed) B.push({ ...p, i });
    else if (done + l >= x0 || i === segs.length - 1) {
      const r = Math.min(1, Math.max(0, (x0 - done) / l));
      if (p.main && p.main.parts || p.back && p.back.parts) {
        /* each side gets its own pieces; the backup is taped along the main, so it is cut at the same share of its own length */
        const m = cutMix(p.main, p.mainLen, r, T0, p.mainGm), b = cutMix(p.back, p.backLen, r, 0, p.backGm);
        [A, B].forEach((side, k) => side.push({ ...p, i, main: m[k].curve, mainLen: m[k].len, mainGm: m[k].gm, back: b[k].curve, backLen: b[k].len, backGm: b[k].gm }));
      } else {
        A.push({ ...p, i, mainLen: p.mainLen * r, backLen: p.backLen * r });
        B.push({ ...p, i, mainLen: p.mainLen * (1 - r), backLen: p.backLen * (1 - r) });
      }
      passed = true;
    } else A.push({ ...p, i });
    done += l;
  });
  return [A, B];
}

/* Weight of the line, kN. Pieces without mainGm / backGm (grams per metre) are weightless: the line is then straight, as in the
   test benches this engine is checked against. */
const weightOf = pieces => pieces.reduce((t, p) => t + p.mainLen * (p.mainGm || 0) + (p.backLen || 0) * (p.backGm || 0), 0) * G / 1e6;

/* mean tension of the empty line that shows T0 at the anchor. Hardly tensioned, a line hangs by its own weight and the anchor
   cannot show less than about 0.8 of that weight: the model stops at the weight itself. */
const emptyTension = (T0, W) => { const T = Math.max(T0, W); return Math.sqrt(T * T - W * W / 4); };
/* how much longer than its span the empty line is because it sags (parabola) */
const emptyExcess = (T, W) => W ? W * W / (24 * T * T) : 0;

/* a sagging line is longer than its span: position x0 along the span, measured along the line */
const along = (segs, D, T0, x0) => weightOf(segs) ? x0 * lineLength(segs, T0) / D : x0;

/* One side of the line with its own weight W hangs as a shallow arc below the straight line between its ends (chord c,
   horizontal projection h). With the mean tension T:
     its length is  c + K / T²,  K = W² h² / (24 c),  and the arc lowers its weight by an energy of 2 K / T.
   Both come from the same parabola, so that the energy stays the integral of the force. The other part of the weight, half of it
   on the load point, is added to the person's mass by whoever calls (see «line» in catchPerson). */
function heldAt(side, W, h, c) {
  if (!W || !(h > 0)) return { T: side.tension(c), len: c, U: side.energy(c), dip: 0 };
  const s = springAt(side, c, W * W * h * h / (24 * c), W);
  return { ...s, dip: W * c / (8 * s.T) };
}

/* tension T of a spring `side` whose stretched length is c + K / T² */
function springAt(side, c, K, W) {
  const straight = side.tension(c);
  if (!(K > 0)) return { T: straight, len: c, U: side.energy(c) };
  const miss = T => side.length(T) - c - K / (T * T);
  let lo = Math.max(straight, 1e-6), hi = Math.max(2 * lo, W);
  while (miss(hi) < 0 && hi < 1e4) { lo = hi; hi *= 2; }
  let fl = miss(lo), fh = miss(hi), T = hi;
  if (fl >= 0) T = lo;
  else for (let i = 0, last = 0; i < 60 && hi - lo > 1e-9 * hi; i++) {
    /* false position; a bisection every third step, for the steep start of K / T² */
    T = i % 3 === 2 ? (lo + hi) / 2 : (lo * fh - hi * fl) / (fh - fl);
    const f = miss(T);
    if (Math.abs(f) < 1e-10) break;
    if (f < 0) { lo = T; fl = f; if (last < 0) fh /= 2; last = -1; } else { hi = T; fh = f; if (last > 0) fl /= 2; last = 1; }
  }
  const len = side.length(T);
  return { T, len, U: side.energy(len) - 2000 * K / T };
}

const isBroken = (broken, i) => broken === "all" || broken === i;

/* a line of span D with the load at x0 and the mean tension T0 when empty; broken = index of the segment whose main is cut, -1, or "all" */
function makeSystem(segs, D, T0, x0, broken) {
  const pieces = split(segs, T0, along(segs, D, T0, x0)), [Wa, Wb] = pieces.map(weightOf);
  const parts = pieces.map(side => makeSide(side.map(p => ({ ...p, broken: isBroken(broken, p.i) }))));
  const [a, b] = parts;
  function at(y) {
    const x = rise(x => {
      const la = Math.hypot(x, y), lb = Math.hypot(D - x, y);
      return heldAt(a, Wa, x, la).T * x / la - heldAt(b, Wb, D - x, lb).T * (D - x) / lb;
    }, 0, D, 1e-9, x => x >= x0), la = Math.hypot(x, y), lb = Math.hypot(D - x, y);
    const A = heldAt(a, Wa, x, la), B = heldAt(b, Wb, D - x, lb), Ta = A.T, Tb = B.T;
    /* pull on an anchor: sideways and down; the weight of its side of the line adds to the pull down */
    const pull = (T, h, c, W) => ({ side: T * h / (c || 1), down: T * y / (c || 1) + W / 2 }), ends = [pull(Ta, x, la, Wa), pull(Tb, D - x, lb, Wb)];
    return {
      x, y, la, lb, Ta, Tb, V: Ta * y / (la || 1) + Tb * y / (lb || 1), U: A.U + B.U, len: A.len + B.len,
      ends, anchorA: Math.hypot(ends[0].side, ends[0].down), anchorB: Math.hypot(ends[1].side, ends[1].down), dipA: A.dip, dipB: B.dip
    };
  }
  return { a, b, at, restEnergy: a.energy(x0) + b.energy(D - x0) };
}

const solve = (f, lo, hi) => rise(f, lo, hi, 1e-7, () => false);

const hang = (sys, mass, D) => sys.at(solve(y => sys.at(y).V * 1000 - mass * G, 0, 3 * D));

/* lowest point of a weight released `drop` m above the unloaded line (a hoisted test weight; a person starts from
   the sagging line instead: see catchPerson) */
const fall = (sys, mass, D, drop, rest) => sys.at(solve(y => sys.at(y).U - rest - mass * G * (drop + y), 0, 3 * D));

/* energy stored in the main of segment `index` at the state `s` (lost when that main breaks) */
function mainEnergy(segs, D, T0, x0, index, s) {
  let total = 0;
  split(segs, T0, along(segs, D, T0, x0)).forEach((side, k) => side.forEach(p => {
    if (!isBroken(index, p.i) || !p.main) return;
    const T = k ? s.Tb : s.Ta, len = segmentLength({ ...p, broken: false }, T);
    const e = len / (p.mainLen || 1e-12) - 1;
    for (let j = 1; j <= 60; j++) total += 1000 * p.main.force(e * (j - 0.5) / 60) * p.mainLen * e / 60;
  }));
  return total;
}

/* A person who starts at rest `rise` m above the standing position (0 = standing) comes down and is stopped by the
   line, with the main of segment `index` gone ("all": every main; -1: nothing breaks).
   Energy balance between the two instants of rest:
     U_after(y) - U_start = g (m (y - y_stand + free + rise) + line (y - y_stand))
   free = height of the body's centre above the line when standing + leash below it when caught.
   U_start = energy held at the start by whatever survives; what the lost main had stored leaves with it.
   Same convention as the ISA backup-fall simulator for a bounce: the line starts as it is when standing and the
   person only gains the height `rise` (half of the bounce amplitude).
   `line` = mass of the line that moves with the load point. A line pulled down at one point follows a triangle, so on
   average it drops half as far as the load: line = half of its weight (checked against a chain of masses). The same
   mass weighs on the standing position. The sag of the line under its own weight is in U (see heldAt).
   `known` = { intact, stand } of the same line and person, to save computing them again for every fall. */
function catchPerson(segs, D, T0, x0, mass, index, free, rise, line = 0, known = null) {
  const intact = known ? known.intact : makeSystem(segs, D, T0, x0, -1);
  const stand = known ? known.stand : hang(intact, mass + line, D);
  const E = stand.U - mainEnergy(segs, D, T0, x0, index, stand);
  const after = index === -1 ? intact : makeSystem(segs, D, T0, x0, index);
  const y = solve(v => after.at(v).U - E - G * (mass * (v - stand.y + free + rise) + line * (v - stand.y)), stand.y, 3 * D);
  return { stand, peak: after.at(y) };
}

/* Friction between the leash ring and the webbing: the value that fits the ISA tests best (review/sliding_ring.js). */
const RING_FRICTION = 0.1;

/* Where the leash ring stops, for a person at (px, py) on a leash of length l, when the side of anchor A carries k times the
   tension of the other side. k = 1 is a ring without friction: it goes where the two straight sides are shortest together and
   the leash halves the angle between them. Pure geometry, whatever the webbing. */
function ringSpot(D, px, py, l, k = 1) {
  let lo = -1.5, hi = 1.5, s;
  for (let i = 0; i < 34; i++) {
    const phi = (lo + hi) / 2, x = px + l * Math.sin(phi), y = py - l * Math.cos(phi), la = Math.hypot(x, y) || 1e-9, lb = Math.hypot(D - x, y) || 1e-9;
    s = { phi, x, y, la, lb };
    /* pull of the two sides along the circle the ring can move on */
    if ((-k * x / la + (D - x) / lb) * Math.cos(phi) - (k * y / la + y / lb) * Math.sin(phi) > 0) lo = phi; else hi = phi;
  }
  return s;
}

/* tension of one side whose ends are a chord c apart (horizontal projection h), sagging under its weight W as in heldAt */
function sideTension(pieces, W, h, c) {
  const K = c > 0 ? W * W * h * h / (24 * c) : 0;
  /* the shared tables of makeSide: on a line of 50 segments this was most of the time */
  const { length } = makeSide(pieces);
  let lo = 1e-6, hi = 200;
  for (let i = 0; i < 32; i++) { const T = Math.sqrt(lo * hi); if (length(T) - K / (T * T) > c) hi = T; else lo = T; }
  return Math.sqrt(lo * hi);
}

/* The same line as one spring: the webbing runs through the ring.
   Without friction its tension is the same from anchor to anchor. With friction the two sides may differ by up to e^(friction · wrap
   angle), as a rope around a post: see hold(). The spring then works at the mean tension of the two sides, weighted by their lengths. */
function makeSliding(segs, D, leash, broken) {
  const pieces = segs.map((p, i) => ({ ...p, broken: isBroken(broken, i) })), W = weightOf(segs), spring = makeSide(pieces);
  return {
    D, length: spring.length,
    /* y = depth of the person minus the leash, so that it is the depth of the ring when the leash hangs straight */
    at(px, y, k = 1) {
      const r = ringSpot(D, px, y + leash, leash, k), chord = r.la + r.lb, Wa = W * r.la / chord, Wb = W - Wa;
      const K = W ? (Wa * Wa * r.x * r.x / r.la + Wb * Wb * (D - r.x) * (D - r.x) / r.lb) / 24 : 0;
      const h = springAt(spring, chord, K, W), Tb = h.T * chord / (k * r.la + r.lb), Ta = k * Tb;
      /* the near side is steeper, so it pulls its anchor down more */
      const pull = (T, span, c, w) => ({ side: T * span / c, down: T * r.y / c + w / 2 }), ends = [pull(Ta, r.x, r.la, Wa), pull(Tb, D - r.x, r.lb, Wb)];
      return {
        x: r.x, y: r.y, phi: r.phi, la: r.la, lb: r.lb, Ta, Tb, len: h.len, U: h.U, V: Ta * r.y / r.la + Tb * r.y / r.lb,
        ends, anchorA: Math.hypot(ends[0].side, ends[0].down), anchorB: Math.hypot(ends[1].side, ends[1].down), dipA: W ? Wa * r.la / (8 * Ta) : 0, dipB: W ? Wb * r.lb / (8 * Tb) : 0
      };
    },
    /* How many times the tension of the other side the side of A carries once friction stops the ring in the state s. If the ring had stayed on
       the webbing under the person's feet (T0, x0), the sides would differ by `stuck`; the ring slips until the difference is what friction holds. */
    hold(s, T0, x0) {
      const wrap = Math.PI - Math.acos(Math.max(-1, Math.min(1, (s.x * (s.x - D) + s.y * s.y) / (s.la * s.lb)))), limit = Math.exp(RING_FRICTION * wrap);
      const [a, b] = split(segs, T0, along(segs, D, T0, x0)).map(side => side.map(p => ({ ...p, broken: isBroken(broken, p.i) })));
      const stuck = sideTension(a, weightOf(a), s.x, s.la) / sideTension(b, weightOf(b), D - s.x, s.lb);
      return Math.min(limit, Math.max(1 / limit, stuck));
    }
  };
}

/* lowest state of a fall: miss(state) > 0 once the line has taken all the energy. First without friction; the sides it leaves unequal are then
   kept unequal on a second pass. The heat of that friction is not subtracted. */
function lowest(line, px, miss, from, to, T0, x0) {
  const find = k => line.at(px, solve(y => miss(line.at(px, y, k)), from, to), k), free = find(1), k = line.hold(free, T0, x0);
  return Math.abs(k - 1) < 1e-3 ? free : find(k);
}

/* Air. Person: drag area PHYS.BODY_CDA, 0.7 m2 (it was 0.4, upright in a harness; 0.7 is what the free falls and the long rope jumps give,
   16.12.2026: see phys.js); webbing: 25 mm wide, drag coefficient 1.2 (flat against the wind 2, but it turns). */
const AIR = { DENSITY: PHYS.RHO, BODY: PHYS.BODY_CDA, WEB: PHYS.CD_ROPE * .025 };

/* lowest(), with the air taking part of the energy on the way down. The line follows a triangle: at a share s of its length it moves at s times
   the speed of the person. From that its air drag counts for a quarter of its length and its mass for a third. Only the part of the speed
   across the webbing is braked, hence the cube of the cosine. Along the way the speed obeys  dE/dy = force - drag · speed²:
   a long fall ends in a steady speed instead of gathering energy for ever. `share` (0 to 1) scales the drag. */
function lowestInAir(line, px, miss, from, to, T0, x0, mass, lineMass, share) {
  const find = k => {
    const moving = mass + lineMass / 3, steps = 60;
    let y = from, s = line.at(px, y, k), before = miss(s), lost = 0;
    for (let i = 0, dy = Math.max(.25, (to - from) / 4000); i < 400 && y < to; i++) {
      const cosA = s.x / (s.la || 1), cosB = (line.D - s.x) / (s.lb || 1);
      const drag = share * AIR.DENSITY / 2 * (AIR.BODY + AIR.WEB * (s.la * cosA ** 3 + s.lb * cosB ** 3) / 4);
      /* kinetic energy now, and after a step with this drag */
      const energy = Math.max(0, -before - lost), next = line.at(px, y + dy, k), after = miss(next), z = 2 * drag * dy / moving, fade = z > 1e-9 ? (1 - Math.exp(-z)) / z : 1;
      const left = energy * Math.exp(-z) + (before - after) * fade;
      if (left <= 0) {
        if (dy < 1e-4 || i > 390) return next;
        dy /= 3; /* the stop is inside this step */
        continue;
      }
      lost = -after - left;
      y += dy; s = next; before = after;
      dy = Math.min(dy * 1.35, (to - from) / steps, Math.max(.25, (y - from) / 6));
    }
    return s;
  };
  const free = find(1), k = line.hold(free, T0, x0);
  return Math.abs(k - 1) < 1e-3 ? free : find(k);
}

/* The jolt of a long fall, when the falling person tightens webbing that hangs back in the air. It has two upper limits:
     the energy: the pull without any air, `free`;
     the mass of the webbing. A string pulled lengthwise at the speed u answers with the tension T for which  u = ∫ sqrt(dT · dε / mass per metre)
     from 0 to T, whatever its length (the formula for a weight that hits a cable; with a constant stiffness T = u · sqrt(stiffness · mass per metre)).
   The body moves at the speed v, u = v · cos, and the leash gets both sides, 2 T cos; cos: how steep the sides are at the lowest point.
   v: the speed of a body that has fallen so far through the air; its limit for 80 kg is 57 m/s. Returns the pull on the leash and the tension of the line, kN. */
function snap(line, free, mass, lineMass, height) {
  const limit = 2 * mass * G / (AIR.DENSITY * AIR.BODY), v = Math.sqrt(limit * (1 - Math.exp(-2 * G * height / limit)));
  const cos = (free.y / (free.la || 1) + free.y / (free.lb || 1)) / 2, step = .1, full = line.length(0);
  let T = 0, u = 0, before = full;
  while (u < v * cos && T < 60) {
    const next = line.length(T += step);
    u += Math.sqrt(1000 * step * (next - before) / lineMass);
    before = next;
  }
  const pull = Math.min(free.V, 2 * T * cos);
  return { pull, T: pull / (2 * cos || 1) };
}

/* `fall` with a ring that slides: a test weight released `drop` m above where the empty line catches it (bench tests only) */
function fallSliding(segs, D, T0, x0, mass, drop, leash) {
  const line = makeSliding(segs, D, leash, -1), rest = makeSystem(segs, D, T0, x0, -1).restEnergy;
  const s = lowest(line, x0, q => q.U - rest - mass * G * (drop + q.y + leash * Math.cos(q.phi) - leash), 0, 3 * D, T0, x0);
  return { ...s, V: s.V / Math.cos(s.phi) };
}

/* What gives way between the line and the person (16.12.2026): the body in its harness, a spring of PHYS.BODY_K, always; with `dyn` also a leash
   of dynamic rope (PHYS.DYN), in series. At the pull F (kN) along the leash they stretch x m and hold U J. The damping of the body takes some
   energy away: left out, which is the cautious side. The rope-jumping engine has the same body (calc/rj/engine.js).
   Against the field data (review/field_margin.js, field_leash.js): the body alone moves the leash force by 1 to 4 %, mean error 25,7 → 25,4 %;
   a dynamic leash on every test takes the ISA tests from 19 to 12 % but the hall tests with a stiff leash from 10 to 40 %, so it is a choice. */
function leashSpring(leash, dyn = false) {
  const { k1, k3 } = PHYS.DYN, K = PHYS.BODY_K;
  return F => {
    if (!(F > 0)) return { x: 0, U: 0 };
    if (!dyn) return { x: 1000 * F / K, U: (1000 * F) ** 2 / (2 * K) };
    let lo = 0, hi = 1;
    for (let i = 0; i < 40; i++) { const e = (lo + hi) / 2; if (k1 * e + k3 * e ** 3 < F) lo = e; else hi = e; }
    const e = (lo + hi) / 2;
    return { x: leash * e + 1000 * F / K, U: 1000 * leash * (k1 * e * e / 2 + k3 * e ** 4 / 4) + (1000 * F) ** 2 / (2 * K) };
  };
}

/* catchPerson with a ring that slides. The person comes straight down: the catch lasts about a second, too short to swing far
   sideways (checked in time with review/sliding_ring.js). In the middle of the line it is the same balance as catchPerson.
   In the result V is the pull along the leash plus the weight of `line`, as in catchPerson. `air`: see lowestInAir. */
function catchSliding(segs, D, T0, x0, mass, index, freeFall, rise, leash, line = 0, known = null, air = 0, dyn = false) {
  const intact = known ? known.intact : makeSystem(segs, D, T0, x0, -1);
  const stand = known ? known.stand : hang(intact, mass + line, D);
  const E = stand.U - mainEnergy(segs, D, T0, x0, index, stand), after = makeSliding(segs, D, leash, index);
  /* depth of the person less the leash = s.y + leash cos(phi) - leash. The search starts at the standing depth: higher up there is a second
     solution, the top of the rebound */
  const w = line * G / 1000, spring = leashSpring(leash, dyn);
  /* the leash and the body stretch by x along the leash at the pull on the person, (V - w) / cos */
  const miss = s => { const p = spring((s.V - w) / Math.cos(s.phi)); return s.U + p.U - E - G * (mass * (s.y + (leash + p.x) * Math.cos(s.phi) - leash - stand.y + freeFall + rise) + line * (s.y - stand.y)); };
  /* a long backup lets the person down several times the span */
  const bottom = 3 * D + segs.reduce((t, p) => t + p.backLen, 0);
  const onLeash = s => ({ ...s, V: (s.V - w) / Math.cos(s.phi) + w });
  const free = air && index === -1 ? null : lowest(after, stand.x, miss, stand.y, bottom, T0, x0);
  if (!air) return { stand, peak: onLeash(free) };
  const peak = onLeash(lowestInAir(after, stand.x, miss, stand.y, bottom, T0, x0, mass, 2 * line, air));
  return { stand, peak, snap: free && snap(after, { ...free, V: onLeash(free).V - w }, mass, 2 * line, free.y - stand.y + freeFall + rise) };
}

if (typeof module !== "undefined") {
  module.exports = { G, leashSpring, makeCurve, makeMix, cutMix, segmentLength, lineLength, split, makeSystem, hang, fall, catchPerson, catchSliding, fallSliding, makeSliding, ringSpot, RING_FRICTION, AIR, weightOf, emptyTension, emptyExcess, along };
}
