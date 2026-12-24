"use strict";
/* Haul systems of industrial climbing: cross haul, controlled deviation, trolley, skate block, and a cross haul pulled out of its plane (3D). Physics and sources: ../../PHYSICS.md, «Промальп».
   Plane x (from the left anchor), y up, 0 = the ground. Metres, kilonewtons, kilograms. Every rope is static and only pulls. A load at rest hangs as
   on ideal pulleys (friction may hold it a little to either side); the losses of the pulleys count when a rope is moved and when a trolley rolls free.
   The system rests where its energy is least: ropes stretched along their way plus the height of the load. This energy is convex in the place of the
   pulley or the plate for all the systems, so there is one answer and a descent always finds it.
   With two contours everything is doubled side by side: the same lengths, half of the load on each; the forces given are those of one contour.
   A second contour left slack (loose) carries nothing until the first one breaks. */
var IND = (() => {
  const P = typeof PHYS !== "undefined" ? PHYS : require("../phys.js"), ROPES = typeof RJ_ROPES !== "undefined" ? RJ_ROPES : require("../rj/materials.js").RJ_ROPES, ruN = s => s;
  const G = P.G / 1000, GROUND = 300, TINY = 1e-5, KNOT = 0.4; /* kN per kg; stiffness of the ground, kN/m; what keeps a load on slack ropes in its place, kN/m; least way from the pulley to the load, m */
  const SYS = {
    trolley: { name: ruN("Троллей"), ropes: { m: ruN("Троллей"), l: ruN("Управляющая левая"), r: ruN("Управляющая правая") } },
    guy: { name: ruN("Управляемая оттяжка"), ropes: { l: ruN("Оттяжка"), r: ruN("Рабочая верёвка") } },
    cross: { name: ruN("Перекрёстное вытягивание"), ropes: { l: ruN("Левая верёвка"), r: ruN("Правая верёвка") } },
    skate: { name: ruN("Скейтблок"), ropes: { m: ruN("Верёвка") } },
    tri: { name: ruN("Вытягивание из плоскости"), ropes: { l: ruN("Левая верёвка"), r: ruN("Правая верёвка"), g: ruN("Оттяжка") } },
  };
  /* SLIP, STIFF: the rope begins to run through an I'D S, and the handle is hard to move (tests by Petzl); ONE, TWO: working load of an I'D S, kg; HAND: what a person pulls with
     both hands, kg (Petzl: 20–40); SAG: the least sag under a load in the middle, of the span (ICOP, annex L); GRIP: what a hanging person holds himself on the rope with, kg; KNOTTED: rope with knots, kN */
  const LIMITS = { STIFF: 5, SLIP: 6.4, ONE: 150, TWO: 250, HAND: 40, SAG: 0.1, GRIP: 20, KNOTTED: 15, TMAX: 12, KNOTS: 2, eta: [20, 99], spare: [0.02, 5], from: [0.5, 99.5], xC: [-50, 150], zC: [0.5, 60], hC: [0.3, 120], D: [2, 100], hA: [1, 120], hB: [0.3, 120], mass: [10, 500], low: [0, 5], men: [1, 4], hold: [0.5, 15] };
  /* what the pull of the hands becomes at the rope: 3:1 through an I'D S, which lets a third through (33 %, RopeLab), a pulley 90 %; 6:1 is one more pulley on the tail */
  const ETA = 0.9, ID = 0.33, GAIN = { 1: ID, 3: 1 + ETA + ETA * ID, 6: (1 + ETA + ETA * ID) * (1 + ETA) };

  /* efficiency at a turn of 180°, %: the maker's figures (Petzl) for the pulleys, tests of RopeLab for the light pulley wheel and the carabiner */
  const PULLEYS = {
    97: [ruN("шкив 51 мм на подшипнике"), "Petzl MINDER L1"], 95: [ruN("шкив 38 мм на подшипнике"), "Petzl RESCUE M, TANDEM SPEED"], 91: [ruN("шкив 25 мм на подшипнике"), "Petzl RESCUE S, SPIN S1"],
    71: [ruN("втулка вместо подшипника"), "Petzl FIXE, MOBILE"], 65: [ruN("ролик в карабине"), "Petzl ULTRALÉGÈRE"], 42: [ruN("карабин без блочка"), ""],
  };
  const CARABINER = 42;
  /* the force at which the rope begins to run through the device that holds it, kN (user, 23.12.2026; the data and their sources: SLIP.md): slow pulls, the least where the sources
     differ. As the pulleys: chosen from the list or one's own number. PEAK: in a jerk the force gets that much over it (I'D S: 1,2–1,4 by Petzl) */
  const GRIPS = {
    8.5: ruN("Petzl MAESTRO S, верёвка 10 мм"), 8.4: ruN("Petzl I'D L, верёвка 12,5 мм"), 7.3: ruN("CMC CLUTCH, верёвка 10,5–11 мм"), 6.4: ruN("Petzl I'D S, верёвка 11 мм"), 5: ruN("Petzl I'D S, верёвка 10,5 мм; ISC D4"),
    3.9: ruN("CMC MPD, верёвка 11 мм"), 3.8: ruN("Petzl I'D S, мягкая новая верёвка 11 мм"), 2.3: ruN("Petzl SHUNT, верёвка 10,5–11 мм"),
  }, PEAK = 1.4;
  /* what is left of the tension behind a pulley that turns the rope by so many radians while it runs. A wheel loses in its axle, by the force on it: T1 − T2 = c·|T1 + T2|, c from
     the figure at 180°. A carabiner rubs along the arc: e^(−μθ). */
  function left(eta, turn) {
    const e = eta / 100; if (eta === CARABINER) return e ** (turn / Math.PI);
    const c = (1 - e) / (1 + e), q = Math.cos(turn); let k = e;
    for (let i = 0; i < 30; i++) k = 1 - c * Math.sqrt(Math.max(0, 1 + k * k - 2 * k * q));
    return k;
  }
  /* control from below (user, 20.12.2026): a controlled rope turns over a pulley at its anchor and goes straight down to the descender on the ground. The lengths stay those
     beyond the anchor; the pulley adds its loss to the pull at the descender and carries the vector sum of the two strands: T·√(2 − 2·sin of the rope over the horizontal) */
  const BELOW = ["trolley", "guy", "cross", "tri"], below = s => !!s.below && BELOW.includes(s.sys);
  function down(s, o, dir) {
    if (!below(s)) return; o.redir = {};
    for (const [k, r] of Object.entries(o.ropes)) {
      const u = dir[r.at]; if (!u) continue;
      const turn = Math.acos(Math.max(-1, Math.min(1, u[1]))), q = left(s.eta, turn), on = (t, t2) => Math.hypot(u[0] * t, u[1] * t - t2, (u[2] || 0) * t), T = r.T, H = o.haul[k];
      o.redir[k] = { at: r.at, T: on(T, T), haul: on(H, H / q), turn: turn * 180 / Math.PI, k: q };
      o.anchors[r.at] = on((s.sys === "trolley" ? o.anchors[r.at] : o.anchors[r.at] - T) + T, T); o.haul[k] = H / q; o.keep[k] *= q;
    }
  }
  /* how many contours carry the load */
  const load = s => s.two && !s.loose ? 2 : 1;
  /* the one that is left when the other breaks; the slack one has its slack */
  const rest = s => s.loose ? { ...s, h0: undefined, x0: undefined, L: Object.fromEntries(Object.entries(s.L).map(([k, v]) => [k, v + s.spare])) } : s;

  /* ---------- the rope ---------- */
  const pts = [[0, 0], ...ROPES.static.pts.filter(p => p[0] > 0)], N = pts.length;
  /* tension of one rope by its strain */
  function pull(e) {
    if (!(e > 0)) return 0;
    let i = 1; while (i < N - 1 && e > pts[i][1]) i++;
    const [F0, e0] = pts[i - 1], [F1, e1] = pts[i];
    return F0 + (F1 - F0) * (e - e0) / (e1 - e0);
  }
  function strain(F) {
    if (!(F > 0)) return 0;
    let i = 1; while (i < N - 1 && F > pts[i][0]) i++;
    const [F0, e0] = pts[i - 1], [F1, e1] = pts[i];
    return e0 + (e1 - e0) * (F - F0) / (F1 - F0);
  }

  /* ---------- the balance ---------- */
  /* least of a convex function of two variables by its gradient: Newton's direction, or straight down where that fails, and the place along it where the slope is gone */
  function settle(grad, x, y) {
    let g = grad(x, y);
    for (let i = 0; i < 200; i++) {
      const size = Math.hypot(g[0], g[1]); if (size < 1e-9) break;
      const h = 1e-6, a = grad(x + h, y), b = grad(x, y + h), xx = (a[0] - g[0]) / h, xy = (a[1] - g[1] + b[0] - g[0]) / 2 / h, yy = (b[1] - g[1]) / h, det = xx * yy - xy * xy;
      let dx = -(yy * g[0] - xy * g[1]) / det, dy = -(xx * g[1] - xy * g[0]) / det;
      if (!(det > 1e-12) || !(dx * g[0] + dy * g[1] < 0) || !(Math.hypot(dx, dy) < 50)) { dx = -g[0] / size; dy = -g[1] / size; }
      const slope = t => { const q = grad(x + t * dx, y + t * dy); return q[0] * dx + q[1] * dy; };
      let lo = 0, hi = 1, s = slope(1);
      if (s < 0) { for (let k = 0; k < 40 && s < 0; k++) { lo = hi; hi *= 2; s = slope(hi); } }
      let t = hi; if (Math.abs(s) > 1e-3 * Math.abs(g[0] * dx + g[1] * dy)) { for (let k = 0; k < 40; k++) { t = (lo + hi) / 2; if (slope(t) > 0) hi = t; else lo = t; } }
      x += t * dx; y += t * dy; g = grad(x, y);
      if (t * Math.hypot(dx, dy) < 1e-11) break;
    }
    return [x, y];
  }
  const to = (x, y, a) => { const d = Math.max(1e-9, Math.hypot(a[0] - x, a[1] - y)); return [(a[0] - x) / d, (a[1] - y) / d, d]; };
  const anchors = s => ({ A: [0, s.hA], B: [s.D, s.hB] });
  /* where the system rests. n: contours that hold */
  function solve(s, n = load(s)) {
    if (Number.isFinite(s.h0) && RUNS.includes(s.sys)) { const o = stuck(s, n); if (o) return o; }
    if (s.sys === "tri") return solve3(s, n);
    if (parked(s)) return read(s, n, s.from, heightAt(s, s.from, n));
    if (s.sys === "trolley" && Number.isFinite(s.x0)) { const o = rub(s, n); if (o) return o; }
    const { A, B } = anchors(s), W = s.mass * G, low = s.low, T = (len, L) => n * pull(len / L - 1), mid = s.D / 2, hold = x => TINY * (x - mid), up = y => y < low ? GROUND * (low - y) : 0;
    let grad;
    if (s.sys === "cross") grad = (x, y) => { const a = to(x, y, A), b = to(x, y, B), Ta = T(a[2], s.L.l), Tb = T(b[2], s.L.r); return [hold(x) - Ta * a[0] - Tb * b[0], W - up(y) - Ta * a[1] - Tb * b[1]]; };
    else if (s.sys === "trolley") grad = (x, y) => {
      const a = to(x, y, A), b = to(x, y, B), Tm = T(a[2] + b[2], s.L.m), Ta = Tm + (s.left ? T(a[2], s.L.l) : 0), Tb = Tm + (s.right ? T(b[2], s.L.r) : 0);
      return [hold(x) - Ta * a[0] - Tb * b[0], W - up(y) - Ta * a[1] - Tb * b[1]];
    };
    else if (s.sys === "skate") grad = (x, y) => { const a = to(x, y, A), b = to(x, y, B), t = T(2 * a[2] + b[2], s.L.m); return [hold(x) - 2 * t * a[0] - t * b[0], W - up(y) - 2 * t * a[1] - t * b[1]]; };
    else {
      /* the deviation: the load hangs on the working rope under the pulley, so the rope carries its weight, whatever the place of the pulley. Only the knot
         at the pulley (the rope pulls more) or the ground (it pulls less) change that. What is left to find is the place of the pulley */
      const free = s.L.r * (1 + strain(W / n));
      grad = (x, y) => {
        const a = to(x, y, A), b = to(x, y, B), Ta = T(a[2], s.L.l), drop = free - b[2];
        const jam = drop < KNOT, t = jam ? T(b[2] + KNOT, s.L.r) : y - drop < low ? T(b[2] + Math.max(KNOT, y - low), s.L.r) : W;
        /* the pulley never lies lower than the load standing on the ground */
        /* with the load on the ground and the ropes slack the pulley falls by its own weight (19.12.2026: it stayed in the air) */
        const down = jam ? W - (y - KNOT < low ? up(y - KNOT) : 0) : t + PULLEY * Math.max(0, 1 - t / W) + (y - low < KNOT ? -GROUND * (KNOT - (y - low)) : 0);
        return [hold(x) - Ta * a[0] - t * b[0], down - Ta * a[1] - t * b[1]];
      };
    }
    const [x, y] = settle(grad, s.D * 0.45, Math.max(low + 0.5, Math.min(s.hA, s.hB) * 0.5));
    return read(s, n, x, y);
  }
  /* ---------- friction keeps the pulley from its balance ---------- */
  /* Guy, skate block, pull out of the plane: the rope that is hauled or paid out runs over the pulley only when the tensions of its two sides differ enough; until then the pulley
     travels with the rope, and after it stops it stays off the place of the balance. h0 is the unstretched rope beyond the pulley (the side of the load). With h0 as it was the two
     sides are two separate ropes; where their tensions differ more than the friction holds, rope runs over until they differ just as much (19.12.2026, the idea of the user) */
  const RUNS = ["guy", "skate", "tri"], PULLEY = 0.002;
  /* the two sides with h0 fixed: the place, the tension at the descender and beyond, what it may differ by */
  function split(s, n, h0) {
    if (s.sys === "tri") { const o = solve3(s, n, h0); return { o, x: o.x, y: o.y, near: o.ropes.r.T, far: o.far, k: left(s.eta, o.turn * Math.PI / 180) }; }
    const { A, B } = anchors(s), W = s.mass * G, mid = s.D / 2, hold = x => TINY * (x - mid), Lb = Math.max(0.05, s.L[s.sys === "guy" ? "r" : "m"] - h0), T = (len, L) => n * pull(len / L - 1), two = s.sys === "skate";
    const [x, y] = settle((x, y) => { const a = to(x, y, A), b = to(x, y, B), t = T(b[2], Lb), Ta = two ? 2 * T(2 * a[2], h0) : T(a[2], s.L.l); return [hold(x) - Ta * a[0] - t * b[0], W - Ta * a[1] - t * b[1]]; }, s.D * 0.45, Math.max(s.low + 0.5, Math.min(s.hA, s.hB) * 0.5));
    const a = to(x, y, A), b = to(x, y, B), turn = two ? Math.PI - Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) : Math.PI - Math.acos(Math.max(-1, Math.min(1, -b[1])));
    /* the skate block: the two strands over it together, the upper pulley takes its part as well */
    const k1 = left(s.eta, turn), k2 = left(s.eta, Math.PI); return { x, y, near: pull(b[2] / Lb - 1), far: two ? pull(2 * a[2] / h0 - 1) : W / n, k: two ? k1 * (1 + k2) / 2 : k1, back: two ? (1 / k1) * (1 + 1 / k2) / 2 : 1 / k1 };
  }
  function stuck(s, n) {
    const base = { ...s, h0: undefined }, even = solve(base, n), key = s.sys === "skate" ? "m" : "r"; if (even.down || even.near || even.ropes[key].slack || !(even.h0 > 0.05)) return null;
    /* over 0: hauled more than the friction holds; under 0: paid out more */
    const off = q => { const r = Math.log(Math.max(1e-6, q.near) / Math.max(1e-6, q.far)), up = -Math.log(q.k), dn = -Math.log(q.back ?? 1 / q.k); return { up: r - up, dn: r - dn }; };
    const h = Math.min(s.L[key] - 0.05, Math.max(0.05, s.h0)); let q = split(s, n, h), e = off(q), at = h;
    if (e.up > 1e-6 || e.dn < -1e-6) { const side = e.up > 0 ? "up" : "dn"; let a = h, b = even.h0; for (let i = 0; i < 26; i++) { at = (a + b) / 2; q = split(s, n, at); if ((off(q)[side] > 0) === (side === "up")) a = at; else b = at; } }
    const o = q.o || read(s, n, q.x, q.y, { h0: at, near: q.near, far: q.far }); if (o.down || o.jam || !Number.isFinite(o.x + o.y) || s.sys === "guy" && (o.hang < KNOT || o.load[1] < s.low)) return null;
    o.h0 = at; o.even = even; const P = v => s.sys === "tri" ? v.V : [v.x, v.y]; o.shift = Math.hypot(...P(o).map((v, i) => v - P(even)[i])); o.moved = Math.hypot(...o.load.map((v, i) => v - even.load[i]));
    return o;
  }
  /* The trolley with control ropes: its own pulley rubs on the main rope and holds it where it stands (x0) until the pull along the rope is larger; then it goes only so far that the
     friction holds it again. A carabiner stays where it is when a control rope is paid out, a pulley rolls after the rope (user, 20.12.2026). At every x the height is the one at which
     all the ropes carry the weight; what is left along the rope, over, falls with x, as the energy is convex */
  function rub(s, n) {
    const even = solve({ ...s, x0: undefined }, n); if (even.down || even.near) return null;
    const { A, B } = anchors(s), W = s.mass * G, T = (len, L) => n * pull(len / L - 1), parts = (x, y) => { const a = to(x, y, A), b = to(x, y, B), Tm = T(a[2] + b[2], s.L.m); return { a, b, Tm, Ta: Tm + (s.left ? T(a[2], s.L.l) : 0), Tb: Tm + (s.right ? T(b[2], s.L.r) : 0) }; };
    const high = x => { let lo = s.low, hi = Math.max(s.hA, s.hB); for (let i = 0; i < 44; i++) { const c = (lo + hi) / 2, q = parts(x, c); if (q.Ta * q.a[1] + q.Tb * q.b[1] > W) lo = c; else hi = c; } return (lo + hi) / 2; };
    const at = x => { const y = high(x), q = parts(x, y), d = 0.01, slope = (high(x + d) - high(x - d)) / 2 / d, over = (q.Ta * q.a[0] + q.Tb * q.b[0]) / Math.hypot(1, slope); return { x, y, over, fric: rubs(s, q.a, q.b, q.Tm) }; };
    let q = at(clampTo(s.x0, [0.02 * s.D, 0.98 * s.D]));
    if (Math.abs(q.over) > q.fric) { let a = q.x, b = even.x; for (let i = 0; i < 30; i++) { q = at((a + b) / 2); if (Math.abs(q.over) > q.fric) a = q.x; else b = q.x; } q = at(b); }
    if (q.y - s.low < 0.02) return null;
    const o = read(s, n, q.x, q.y, { over: q.over / n }); o.even = even; o.shift = o.moved = Math.hypot(q.x - even.x, q.y - even.y); return o;
  }
  /* what the pulley of a trolley holds on the main rope, kN; a, b: the directions to the anchors, T: the tension */
  const rubs = (s, a, b, T) => { const e = s.eta / 100; if (s.eta !== CARABINER) return (1 - e) / (1 + e) * T * Math.hypot(a[0] + b[0], a[1] + b[1]); const k = left(s.eta, Math.PI - Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1])))); return 2 * T * (1 - k) / (1 + k); };
  /* the state with the place kept by friction as it is now, for another length of a rope */
  const kept = (s, n) => RUNS.includes(s.sys) ? { ...s, h0: solve(s, n).h0 } : s.sys === "trolley" && !parked(s) ? { ...s, x0: solve(s, n).x } : s;
  /* a rope is hauled in or paid out: the new lengths, and where the rope on the pulley has come to */
  function run(s, L) {
    const next = { ...s, L: { ...s.L, ...L } };
    if (s.sys === "trolley") { if (next.at && !parked(next)) {
        /* the control rope has come tight and takes the trolley along; at the lowest place it is an ordinary trolley again */
        let a = 0.02 * s.D, b = 0.98 * s.D; for (let i = 0; i < 40; i++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (heightAt(next, p) < heightAt(next, q)) b = q; else a = p; }
        let lo = (a + b) / 2, hi = next.from; if (!parked({ ...next, from: lo })) { next.at = false; next.x0 = lo; } else { for (let i = 0; i < 30; i++) { const c = (lo + hi) / 2; if (parked({ ...next, from: c })) lo = c; else hi = c; } next.from = lo; }
      } else if (!parked(s)) next.x0 = solve(s).x;
      if (!parked(next)) next.x0 = solve(next).x;
      return next; }
    if (!RUNS.includes(s.sys)) return next;
    next.h0 = solve(s).h0; next.h0 = solve(next).h0; return next;
  }
  /* ---------- a trolley nobody holds ---------- */
  const free = s => s.sys === "trolley" && !s.left && !s.right;
  /* held by nothing but the friction and the hands: no control ropes at all, or put where the one it has does not pull (at), as long as that one stays slack */
  const parked = s => free(s) || s.sys === "trolley" && !!s.at && (() => { const { A, B } = anchors(s), y = heightAt(s, s.from); return (!s.left || s.L.l >= to(s.from, y, A)[2]) && (!s.right || s.L.r >= to(s.from, y, B)[2]); })();
  /* how hard it is pulled down along the rope at x, and what the friction of the pulley holds, kN; side: the way it would roll */
  function grip(s, x = s.from, n = load(s)) {
    const { A, B } = anchors(s), d = 0.01, y = heightAt(s, x, n), a = to(x, y, A), b = to(x, y, B), T = n * pull((a[2] + b[2]) / s.L.m - 1), F = T * (a[0] + b[0]), slope = (heightAt(s, x + d, n) - heightAt(s, x - d, n)) / 2 / d, e = s.eta / 100;
    const k = left(s.eta, Math.PI - Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1])))), f = s.eta === CARABINER ? 2 * T * (1 - k) / (1 + k) : (1 - e) / (1 + e) * Math.hypot(F, T * (a[1] + b[1]));
    return { pull: Math.abs(F) / Math.hypot(1, slope), fric: f, side: F > 0 ? "r" : "l" };
  }
  /* the main rope alone, the pulley held at x: how high it hangs */
  function heightAt(s, x, n = load(s)) {
    const { A, B } = anchors(s), W = s.mass * G; let lo = s.low, hi = Math.max(s.hA, s.hB);
    const up = y => { const a = to(x, y, A), b = to(x, y, B), T = n * pull((a[2] + b[2]) / s.L.m - 1); return T * (a[1] + b[1]); };
    if (up(lo) < W) return lo; for (let i = 0; i < 50; i++) { const c = (lo + hi) / 2; if (up(c) > W) lo = c; else hi = c; } return (lo + hi) / 2;
  }
  /* let go at s.from: down the rope and up the other side, by the energy that the axle leaves (no air), back again, until the slope no longer moves it. turns: where it stops on the way */
  function roll(s) {
    const n = load(s), { A, B } = anchors(s), N = 240, e = 0.6, e0 = s.eta / 100, c = (1 - e0) / (1 + e0), W = s.mass * G, at = i => e + (s.D - 2 * e) * i / N, F = [], f = [], ys = [];
    for (let i = 0; i <= N; i++) {
      const x = at(i), y = heightAt(s, x, n), a = to(x, y, A), b = to(x, y, B), T = n * pull((a[2] + b[2]) / s.L.m - 1), R = Math.hypot(T * (a[0] + b[0]), T * (a[1] + b[1])); ys.push(y); F.push(T * (a[0] + b[0]));
      f.push(s.eta === CARABINER ? 2 * T * (1 - left(s.eta, Math.PI - Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))))) / (1 + left(s.eta, Math.PI - Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))))) : c * R);
    }
    for (let i = 0; i <= N; i++) { const j = Math.min(N, i + 1), k = Math.max(0, i - 1); f[i] *= Math.hypot(1, (ys[j] - ys[k]) / (at(j) - at(k))); }
    const val = (v, x) => { const q = Math.min(N - 1e-9, Math.max(0, (x - e) / (s.D - 2 * e) * N)), i = Math.floor(q); return v[i] + (v[i + 1] - v[i]) * (q - i); }, h = (s.D - 2 * e) / N / 4;
    let x = Math.min(s.D - e, Math.max(e, s.from ?? 1)); const turns = [], on = ys.some(y => y <= s.low + 1e-6); let vmax = 0, stop = "";
    for (let k = 0; k < 400; k++) {
      const F0 = val(F, x); if (Math.abs(F0) <= val(f, x)) break;
      const sg = Math.sign(F0); let K = 0, x1 = x; for (;;) { const q = x1 + sg * h; if (q < e || q > s.D - e) { stop = q < e ? "A" : "B"; break; } const d = (sg * val(F, q - sg * h / 2) - val(f, q - sg * h / 2)) * h; if (K + d <= 0) { x1 += sg * h * (d < 0 ? Math.max(0, K / -d) : 1); break; } K += d; x1 = q; vmax = Math.max(vmax, K); }
      if (turns.length < 40) turns.push(x1); if (Math.abs(x1 - x) < 1e-4) break; x = x1; if (stop) break;
    }
    let lo = null, hi = null; for (let i = 0; i <= N; i++) if (Math.abs(F[i]) <= f[i]) { lo ??= at(i); hi = at(i); }
    return { from: s.from, turns, rest: x, zone: [lo ?? x, hi ?? x], speed: Math.sqrt(2 * vmax * 1000 / s.mass), hits: stop, ground: on };
  }

  /* ---------- three dimensions: z across the plane of A and B, towards the anchor C of the guy ---------- */
  const anchors3 = s => ({ A: [0, s.hA, 0], B: [s.D, s.hB, 0], C: [s.xC, s.hC, s.zC] });
  const V3 = { sub: (a, b) => a.map((v, i) => v - b[i]), add: (a, b) => a.map((v, i) => v + b[i]), mul: (a, k) => a.map(v => v * k), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(...a) };
  V3.unit = a => V3.mul(a, 1 / Math.max(1e-12, V3.len(a)));
  const stiff = e => { if (!(e > 0)) return 0; let i = 1; while (i < N - 1 && e > pts[i][1]) i++; return (pts[i][0] - pts[i - 1][0]) / (pts[i][1] - pts[i - 1][1]); };
  function linear(M, b) { /* Gauss with pivots */
    const n = b.length, a = M.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j; [a[i], a[p]] = [a[p], a[i]]; if (Math.abs(a[i][i]) < 1e-14) return null; for (let j = i + 1; j < n; j++) { const k = a[j][i] / a[i][i]; if (k) for (let m = i; m <= n; m++) a[j][m] -= k * a[i][m]; } }
    const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let v = a[i][n]; for (let j = i + 1; j < n; j++) v -= a[i][j] * x[j]; x[i] = v / a[i][i]; } return x;
  }
  /* the plate P and the pulley V of the guy on the right rope: the least energy in six variables, Newton with the exact second derivatives */
  function solve3(s, n = load(s), h0) {
    const { A, B, C } = anchors3(s), W = s.mass * G, ropes = [[s.L.l, [["P", A]]], ...(h0 ? [[h0, [["P", "V"]]], [s.L.r - h0, [["V", B]]]] : [[s.L.r, [["P", "V"], ["V", B]]]]), [s.L.g, [["V", C]]]];
    const full = v => {
      const g = Array(6).fill(0), H = Array.from({ length: 6 }, () => Array(6).fill(0)), at = p => p === "P" ? v.slice(0, 3) : p === "V" ? v.slice(3) : p, off = p => p === "P" ? 0 : p === "V" ? 3 : -1; let E = W * v[1];
      const bend = (T, u, d, i, j) => { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const q = T * ((a === b ? 1 : 0) - u[a] * u[b]) / d; if (i >= 0) H[i + a][i + b] += q; if (j >= 0) H[j + a][j + b] += q; if (i >= 0 && j >= 0) { H[i + a][j + b] -= q; H[j + a][i + b] -= q; } } };
      for (const [L, segs] of ropes) {
        const dl = Array(6).fill(0), hold = []; let len = 0;
        for (const [p, q] of segs) { const e = V3.sub(at(p), at(q)), d = Math.max(1e-6, V3.len(e)), u = V3.mul(e, 1 / d), i = off(p), j = off(q); len += d; for (let a = 0; a < 3; a++) { if (i >= 0) dl[i + a] += u[a]; if (j >= 0) dl[j + a] -= u[a]; } hold.push([u, d, i, j]); }
        const e = len / L - 1; if (e <= 0) continue; const T = n * pull(e), K = n * stiff(e) / L; E += n * L * work(e);
        for (let a = 0; a < 6; a++) { g[a] += T * dl[a]; if (dl[a]) for (let b = 0; b < 6; b++) H[a][b] += K * dl[a] * dl[b]; } for (const h of hold) bend(T, ...h);
      }
      g[1] += W; if (v[1] < s.low) { const d = s.low - v[1]; E += GROUND * d * d / 2; g[1] -= GROUND * d; H[1][1] += GROUND; }
      /* the knot under the load keeps the pulley off */
      const e = V3.sub(v.slice(0, 3), v.slice(3)), d = Math.max(1e-6, V3.len(e)); if (d < KNOT) { const u = V3.mul(e, 1 / d), F = GROUND * (KNOT - d); E += F * F / GROUND / 2; for (let a = 0; a < 3; a++) { g[a] -= F * u[a]; g[3 + a] += F * u[a]; for (let b = 0; b < 3; b++) { const q = GROUND * u[a] * u[b]; H[a][b] += q; H[3 + a][3 + b] += q; H[a][3 + b] -= q; H[3 + a][b] -= q; } } }
      const mid = [s.D / 2, v[1], 0, (s.D / 2 + B[0]) / 2, v[4], 0]; for (let a = 0; a < 6; a++) { const r = v[a] - mid[a]; E += TINY * r * r / 2; g[a] += TINY * r; H[a][a] += TINY + 1e-9; }
      return { E, g, H };
    };
    let v = s._at ? [...s._at] : [s.D * 0.45, Math.max(s.low + 0.5, Math.min(s.hA, s.hB) * 0.5), 0.1 * s.zC, s.D * 0.72, Math.min(s.hA, s.hB) * 0.75, 0.15 * s.zC], q = full(v), mu = 1e-4;
    for (let i = 0; i < 300; i++) {
      if (Math.hypot(...q.g) < 1e-8) break;
      const M = q.H.map((r, a) => r.map((x, b) => a === b ? x + mu : x)), d = linear(M, q.g.map(x => -x)); if (!d) { mu *= 10; continue; }
      const big = Math.hypot(...d), k = big > 5 ? 5 / big : 1, next = v.map((x, a) => x + k * d[a]), w = full(next);
      if (w.E < q.E + 1e-13 * Math.abs(q.E)) { v = next; q = w; mu = Math.max(1e-10, mu / 5); if (big < 1e-10) break; } else { mu = Math.max(mu * 6, 1e-8); if (mu > 1e9) break; }
    }
    return read3(s, n, v.slice(0, 3), v.slice(3), h0);
  }
  /* energy of a metre of rope stretched by e */
  function work(e) { let a = 0; for (let i = 1; i < N; i++) { const [F0, e0] = pts[i - 1], [F1, e1] = pts[i], top = i === N - 1 ? e : Math.min(e, e1); if (top <= e0) break; a += (top - e0) * (F0 + F0 + (F1 - F0) * (top - e0) / (e1 - e0)) / 2; } return a; }
  function read3(s, n, P, V, h0) {
    const { A, B, C } = anchors3(s), d = (a, b) => V3.len(V3.sub(a, b)), u = (a, b) => V3.unit(V3.sub(b, a)), deg = 180 / Math.PI, o = { n, x: P[0], y: P[1], z: P[2], load: P, V, W: s.mass * G, ropes: {}, anchors: {} };
    const way = (k, len, at) => { const T = pull(len / s.L[k] - 1); o.ropes[k] = { T, L: s.L[k], len, at, slack: T < 0.005 }; return T; };
    o.anchors = { A: way("l", d(P, A), "A"), B: way("r", d(P, V) + d(V, B), "B"), C: way("g", d(V, C), "C") };
    if (h0) { const T = pull(d(V, B) / (s.L.r - h0) - 1); o.far = pull(d(P, V) / h0 - 1); o.ropes.r.T = o.anchors.B = T; o.ropes.r.slack = T < 0.005; } else { o.far = o.ropes.r.T; o.h0 = d(P, V) / (1 + strain(o.far)); }
    const up = (a, b) => Math.asin(Math.max(-1, Math.min(1, u(a, b)[1]))) * deg; o.rise = { l: up(P, A), r: up(V, B), g: up(V, C) };
    const v1 = u(V, P), v2 = u(V, B), between = Math.acos(Math.max(-1, Math.min(1, V3.dot(v1, v2)))); o.turn = 180 - between * deg;
    o.open = Math.acos(Math.max(-1, Math.min(1, V3.dot(u(P, A), u(P, V))))) * deg;
    const k = left(s.eta, Math.PI - between); o.haul = { l: o.anchors.A, r: o.far / k, g: o.anchors.C }; o.keep = { l: o.anchors.A, r: o.far * k, g: o.anchors.C };
    o.pulleys = { V: { T: V3.len(V3.add(V3.mul(v1, o.far), V3.mul(v2, o.anchors.B))) } }; down(s, o, { A: u(A, P), B: u(B, V), C: u(C, V) });
    o.jam = d(P, V) < KNOT + 1e-3 && !o.ropes.g.slack; { const q = P[0] / s.D; o.flat = (s.hA + (s.hB - s.hA) * q - P[1]) / s.D / evenly(q); } o.height = P[1] - s.low; o.down = o.height < 0.02; o.near = Math.min(d(P, A), d(V, B), d(V, C)) < 0.6; o.hand = key => o.haul[key] / (GAIN[s.gain] * s.men) / G;
    return o;
  }
  /* the lengths that bring the load to P. The plate, A and the vertical lie in one plane, the pulley, B and C in another through the plate: the right rope leaves along the line where
     they cross, and the pulley sits on it where the guy pulls along the bisector */
  function forces3(s, P) {
    const { A, B, C } = anchors3(s), W = s.mass * G / load(s), n1 = V3.cross(V3.sub(A, P), [0, 1, 0]), n2 = V3.cross(V3.sub(B, P), V3.sub(C, P)); let d = V3.cross(n1, n2); if (V3.len(d) < 1e-9) return null; d = V3.unit(d);
    if (V3.dot(d, V3.sub(B, P)) < 0) d = V3.mul(d, -1);
    /* in the plane of A: T_l·a + T_r·d = W up */
    const a = V3.unit(V3.sub(A, P)), h = V3.unit([A[0] - P[0], 0, A[2] - P[2]]), ah = V3.dot(a, h), dh = V3.dot(d, h), det = ah * d[1] - dh * a[1]; if (Math.abs(det) < 1e-9) return null;
    const l = -dh * W / det, r = ah * W / det; if (!(l >= -1e-9) || !(r >= 0)) return null;
    const far = 3 * (s.D + s.zC), side = t => { const V = V3.add(P, V3.mul(d, t)), f = V3.add(V3.unit(V3.sub(B, V)), V3.mul(d, -1)), c = V3.unit(V3.sub(C, V)), n = V3.unit(n2); return { V, v: V3.dot(V3.cross(f, c), n), pull: V3.dot(f, c), f: V3.len(f) }; };
    let was = side(KNOT), t0 = KNOT; for (let i = 1; i <= 400; i++) { const t = KNOT + (far - KNOT) * (i / 400) ** 2, q = side(t); if (was.v * q.v <= 0 && q.pull < 0) { let lo = t0, hi = t; for (let j = 0; j < 50; j++) { const c = (lo + hi) / 2; if (side(c).v * was.v > 0) lo = c; else hi = c; } const e = side((lo + hi) / 2); if (e.pull < 1e-9) return { V: e.V, l, r, g: r * e.f }; } was = q; t0 = t; }
    return null;
  }
  function place3(s, P) {
    const { A, B, C } = anchors3(s), d = (a, b) => V3.len(V3.sub(a, b)), len = (v, T) => v / (1 + strain(T)), ok = p => { const q = forces3(s, p); return q && Math.max(q.l, q.r, q.g) <= LIMITS.TMAX && Math.min(d(q.V, C), d(q.V, B), d(p, A)) > 0.6 ? q : null; }, edge = 0.02 * s.D;
    const x = clampTo(P[0], [edge, s.D - edge]), z = Math.max(0.002 * s.zC, P[2] ?? 0); let y = Math.max(s.low + 0.001, P[1]);
    /* not out of reach: the reachable point nearest to the one asked for, lower or nearer to the plane of A and B (review 23.12.2026: the first one lower was taken,
       1–2 m under a place that a little nearer to the plane could hold) */
    let best = null;
    /* 0: in the plane of A and B, the rope to C slack */
    for (const kz of [1, 0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.35, 0.2, 0.1, 0.03, 0]) {
      if (best && z * (1 - kz) >= best.miss) break;
      const at = Y => [x, Y, z * kz]; let Y = y, q = ok(at(Y)); if (!q) { let hi = Y, lo = null; for (let i = 1; i <= 30; i++) { const c = Y - (Y - s.low) * i / 30; if (ok(at(c))) { lo = c; break; } hi = c; } if (lo === null) continue; for (let i = 0; i < 30; i++) { const c = (lo + hi) / 2; if (ok(at(c))) lo = c; else hi = c; } Y = lo; q = ok(at(Y)); }
      const miss = Math.hypot(y - Y, z * (1 - kz));
      if (!best || miss < best.miss) best = { miss, P: at(Y), q };
      if (miss < 1e-9) break;
    }
    if (best) { const { P: p, q } = best; return { ...s, L: { l: len(d(p, A), q.l), r: len(d(p, q.V) + d(q.V, B), q.r), g: len(d(q.V, C), q.g) } }; }
    return s;
  }

  /* ---------- the rope runs through the device ---------- */
  /* the tension of this rope at which its device lets it run. Controlled from below, the pulley at the anchor takes a part of the pull off the device */
  const holds = (s, o, k) => s.slip ? s.hold / (Object.values(o.redir || {}).length && o.redir[k] ? o.redir[k].k : 1) : Infinity;
  /* the same state after the rope has run: every rope that is pulled harder than its device holds gets longer until it is not. What went out does not come back.
     out: { rope: { m: metres, want: the tension it would have had } }; fell: nothing held, the load stands on the ground */
  function creep(s, n = load(s)) {
    let o = solve(s, n), out = {}, to = s; if (!s.slip) return { to, o, out };
    const over = (q, k) => !q.down && q.ropes[k] && q.ropes[k].T > holds(s, q, k) * (1 + 1e-3);
    for (let i = 0; i < 80; i++) {
      /* all that are over the edge run together, as they do; when one of them holds again the others go on */
      const ks = Object.keys(o.ropes).filter(k => over(o, k)); if (!ks.length) break;
      const from = to.L, at = d => solve({ ...to, L: { ...from, ...Object.fromEntries(ks.map(k => [k, from[k] + d])) } }, n), still = q => ks.every(k => over(q, k));
      for (const k of ks) out[k] ||= { m: 0, want: o.ropes[k].T };
      let a = 0, b = Math.max(0.001, Math.min(...ks.map(k => o.ropes[k].len / (1 + strain(holds(s, o, k))) - from[k]))), q = at(b);
      for (let j = 0; j < 40 && still(q); j++) { a = b; b *= 2; q = at(b); }
      /* the least length at which one of them holds, or on which the load stands on the ground */
      for (let j = 0; j < 40 && b - a > 1e-4; j++) { const c = (a + b) / 2, p = at(c); if (still(p)) a = c; else { b = c; q = p; } }
      /* ropes that let each other go in turn, a hair at a time: not less than a step that grows, up to 3 cm */
      if (i > 8) { const step = Math.min(0.03, 0.0005 * 1.25 ** (i - 8)); if (b < step) q = at(b = step); }
      for (const k of ks) out[k].m += b; to = { ...to, L: { ...from, ...Object.fromEntries(ks.map(k => [k, from[k] + b])) } }; o = q;
    }
    return { to, o, out, fell: o.down && Object.keys(out).length > 0 };
  }
  /* the one contour that is left, at rest */
  const alone = s => creep(rest(s), 1).o;

  /* the sag of a load that hangs at the share q of the span, beside the sag in the middle at the same pull along the line */
  const evenly = q => Math.max(0.05, 4 * q * (1 - q));
  /* everything that follows from the place of the pulley or the plate */
  function read(s, n, x, y, cut) {
    const { A, B } = anchors(s), a = to(x, y, A), b = to(x, y, B), W = s.mass * G, deg = 180 / Math.PI, t = {}, o = { n, x, y, load: [x, y], W, ropes: {}, anchors: {} };
    const one = (len, L) => pull(len / L - 1), way = (k, len, at) => { t[k] = one(len, s.L[k]); o.ropes[k] = { T: t[k], L: s.L[k], len, at, slack: t[k] < 0.005 }; };
    if (s.sys === "cross") { way("l", a[2], "A"); way("r", b[2], "B"); o.anchors = { A: t.l, B: t.r }; }
    if (s.sys === "trolley") {
      way("m", a[2] + b[2], ""); if (s.left) way("l", a[2], "A"); if (s.right) way("r", b[2], "B");
      o.anchors = { A: t.m, B: t.m }; o.sag = (s.hA + (s.hB - s.hA) * x / s.D - y) / s.D; o.flat = ((s.hA + s.hB) / 2 - heightAt(s, s.D / 2, n)) / s.D;
      o.pulleys = { P: { T: t.m * Math.hypot(a[0] + b[0], a[1] + b[1]) } }; if (parked(s)) o.grip = grip(s, x, n);
    }
    if (s.sys === "skate") { way("m", 2 * a[2] + b[2], "B"); if (cut) t.m = o.ropes.m.T = cut.near; o.upT = cut ? cut.far : t.m; o.h0 = cut ? cut.h0 : 2 * a[2] / (1 + strain(t.m)); o.anchors = { A: 2 * o.upT, B: t.m }; o.lean = Math.atan2(x, s.hA - y) * deg; }
    if (s.sys === "guy") {
      const free = s.L.r * (1 + strain(W / n)), hang = cut ? cut.h0 * (1 + strain(W / n)) : Math.max(KNOT, Math.min(free - b[2], Math.max(KNOT, y - s.low)));
      way("l", a[2], "A"); way("r", b[2] + hang, "B"); if (cut) t.r = o.ropes.r.T = cut.near; o.load = [x, y - hang]; o.hang = hang; o.jam = !cut && free - b[2] < KNOT - 1e-4; o.h0 = cut ? cut.h0 : s.L.r - b[2] / (1 + strain(t.r));
      o.far = cut ? W / n : t.r; o.pulleys = { P: { T: Math.hypot(b[0] * t.r, b[1] * t.r - o.far) } };
      o.turn = 180 - Math.acos(Math.max(-1, Math.min(1, -b[1]))) * deg; /* how far the pulley turns the rope from straight on */
      o.anchors = { A: t.l, B: t.r };
    }
    if (s.sys === "cross" || o.jam) o.flat = (s.hA + (s.hB - s.hA) * x / s.D - y) / s.D / evenly(x / s.D);
    o.turnAt = [Math.atan2(a[1], -a[0]) * deg, Math.atan2(b[1], b[0]) * deg]; /* the ropes over the horizontal, to the left and to the right */
    o.open = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) * deg;
    o.height = o.load[1] - s.low; o.down = o.height < 0.02; o.near = Math.min(a[2], b[2]) < 0.6;
    /* at this place: what hauling a rope in takes at its descender, and what is left to hold while it is paid out */
    o.haul = { ...t }; o.keep = { ...t }; const open = o.open / deg, sq = (p, q) => Math.hypot(p[0] + q[0], p[1] + q[1]);
    if (s.sys === "guy" && !o.jam) { const turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, -b[1]))), k = left(s.eta, turn), T = o.far; o.haul.r = T / k; o.keep.r = T * k; o.haul.l = sq([0, -T], [b[0] * T / k, b[1] * T / k]); o.keep.l = sq([0, -T], [b[0] * T * k, b[1] * T * k]); }
    if (s.sys === "skate") { const k1 = left(s.eta, Math.PI - open), k2 = left(s.eta, Math.PI), f = k => W / n / (b[1] + k(k1) * (1 + k(k2)) * a[1]); o.haul.m = o.down ? t.m : f(k => k); o.keep.m = o.down ? t.m : f(k => 1 / k);
      /* the upper pulley carries two strands, the one on the block three; haul: while the rope is hauled in and every pulley takes its part */
      const H = o.haul.m * k1; o.pulleys = { A: { T: 2 * o.upT, haul: H * (1 + k2) }, P: { T: sq([b[0] * t.m, b[1] * t.m], [2 * a[0] * o.upT, 2 * a[1] * o.upT]), haul: sq([b[0] * o.haul.m, b[1] * o.haul.m], [a[0] * H * (1 + k2), a[1] * H * (1 + k2)]) } }; }
    if (s.sys === "trolley") { const e = s.eta / 100, R = t.m * sq(a, b), F = s.eta === CARABINER ? (k => 2 * t.m * (1 - k) / (1 + k))(left(s.eta, Math.PI - open)) : R * (1 - e) / (1 + e); /* held off its balance by friction: a part of it is already used up */
      for (const k of ["l", "r"]) if (k in t) { const T = t[k] + (cut ? cut.over : 0) * (k === "l" ? 1 : -1); o.haul[k] = Math.max(0, T + F); o.keep[k] = Math.max(0, T - F); } }
    down(s, o, { A: [-a[0], -a[1]], B: [-b[0], -b[1]] });
    o.hand = k => o.haul[k] / (GAIN[s.gain] * s.men) / G;
    return o;
  }

  /* ---------- backwards ---------- */
  const clampTo = (v, [a, b]) => Math.min(b, Math.max(a, v));
  /* the length with which this rope pulls T; the longer the rope the less it pulls. null: no length does that */
  function lengthFor(s, k, T, n) {
    s = kept(s, n); /* with the friction of the pulley, from where it is now */
    const at = L => { const q = solve({ ...s, L: { ...s.L, [k]: L } }, n).ropes[k]; return q ? q.T : 0; };
    let lo = 0.3, hi = 3 * (s.D + s.hA + s.hB);
    if (at(hi) > T || at(lo) < T) return null;
    for (let i = 0; i < 50; i++) { const c = (lo + hi) / 2; if (at(c) > T) lo = c; else hi = c; }
    const L = (lo + hi) / 2; return Math.abs(at(L) - T) < 0.02 + 0.01 * T ? L : null;
  }
  const TOP = LIMITS.TMAX;
  /* the lengths that bring the load to x, y, or as near to it as the system can; with the height of the load's own point */
  function place(s, x, y, z) { const next = put({ ...s, at: false, h0: undefined, x0: undefined }, x, y, z); return next; }
  function put(s, x, y, z) {
    if (s.sys === "tri") return place3(s, [x, y, z ?? solve(s).z]);
    const n = load(s), { A, B } = anchors(s), W = s.mass * G / n, L = { ...s.L }, len = (d, T) => d / (1 + strain(T)), edge = 0.02 * s.D;
    const chord = X => s.hA + (s.hB - s.hA) * X / s.D; y = Math.max(s.low + 0.001, y);
    if (s.sys === "skate") {
      /* one rope, one way: the place on it nearest to the one asked for. Pulled about, the load stops where the rope is as tight as Petzl allows, or at the block
         (user, 20.12.2026: it could be drawn into the upper pulley, to 15 kN); a load that takes more than that everywhere, where the others stop */
      const full = 2 * Math.hypot(0, s.hA - s.low) + Math.hypot(s.D, s.hA - s.hB) + 4, cost = l => { const q = solve({ ...s, L: { m: l } }); return q.ropes.m.T > cap || q.near ? Infinity : Math.hypot(q.x - x, q.y - y); };
      let best = [Infinity, full], cap = LIMITS.STIFF; { const q = solve({ ...s, L: { m: full * 0.8 } }); if (q.ropes.m.T > cap) cap = TOP; } const M = 60, d0 = Math.hypot(s.D, s.hA - s.hB) * 0.9; for (let i = 0; i <= M; i++) { const l = d0 + (full - d0) * i / M, c = cost(l); if (c < best[0]) best = [c, l]; }
      let h = (full - d0) / M; for (let i = 0; i < 24; i++) { for (const l of [best[1] - h, best[1] + h]) { const c = cost(l); if (c < best[0]) best = [c, l]; } h *= 0.7; }
      return { ...s, L: { m: best[1] } };
    }
    if (s.sys === "guy") {
      /* the rope with the weight in it turns over the pulley; its push has the direction of the bisector, and the guy must lie on it */
      x = clampTo(x, [edge, s.D - edge]);
      const side = Y => { const b = to(x, Y, B), a = to(x, Y, A), fx = b[0], fy = b[1] - 1; return fx * a[1] - fy * a[0]; }; /* zero where the guy is in line with that push */
      const top = Math.max(s.hA, s.hB) + s.D; let bestY = null, was = null;
      for (let i = 0; i <= 200; i++) { const Y = top - (top + 2 * s.D) * i / 200, v = side(Y), a = to(x, Y, A), b = to(x, Y, B); if (was && was[1] * v <= 0 && b[0] * a[0] + (b[1] - 1) * a[1] < 0) { let lo = was[0], hi = Y, f = was[1]; for (let k = 0; k < 50; k++) { const c = (lo + hi) / 2; if (side(c) * f > 0) lo = c; else hi = c; } bestY = (lo + hi) / 2; break; } was = [Y, v]; }
      if (bestY === null) return s;
      /* over the place of the pulley: the knot is against it and lifts it, both ropes hold the load, as in a cross haul */
      if (y > bestY - KNOT + 1e-6) {
        const at = Y => { const a = to(x, Y, A), b = to(x, Y, B), det = a[0] * b[1] - b[0] * a[1]; return { a, b, l: -b[0] * W / det, r: a[0] * W / det }; }, ok = Y => { const q = at(Y); return q.l >= 0 && q.r >= 0 && Math.max(q.l, q.r) <= TOP; };
        let Y = Math.min(y + KNOT, chord(x) - 0.001); if (!ok(Y)) { let lo = bestY, hi = Y; for (let i = 0; i < 40; i++) { const c = (lo + hi) / 2; if (ok(c)) lo = c; else hi = c; } Y = lo; }
        const q = at(Y); if (ok(Y) && q.r >= W) return { ...s, L: { l: len(q.a[2], q.l), r: len(q.b[2] + KNOT, q.r) } };
      }
      const a = to(x, bestY, A), b = to(x, bestY, B), T = W * Math.hypot(b[0], b[1] - 1), hang = Math.max(KNOT + 0.01, bestY - y);
      if (bestY - hang < s.low) return s;
      return { ...s, L: { l: len(a[2], T), r: len(b[2] + hang, W) } };
    }
    x = clampTo(x, [edge, s.D - edge]);
    if (s.sys === "cross") {
      const at = Y => { const a = to(x, Y, A), b = to(x, Y, B), det = a[0] * b[1] - b[0] * a[1]; return { a, b, l: -b[0] * W / det, r: a[0] * W / det }; };
      /* not higher than the ropes can hold, nor so low over an anchor that one of them would have to push */
      const ok = Y => { const q = at(Y); return q.l >= 0 && q.r >= 0 && Math.max(q.l, q.r) <= TOP; };
      let Y = Math.min(y, chord(x) - 0.001); if (!ok(Y)) { let lo = s.low, hi = Y; for (let i = 0; i < 40; i++) { const c = (lo + hi) / 2; if (ok(c)) lo = c; else hi = c; } Y = lo; }
      const q = at(Y); return { ...s, L: { l: len(q.a[2], q.l), r: len(q.b[2], q.r) } };
    }
    /* the trolley: the main rope pulls alike to both sides, one of the control ropes holds the rest; the other one is left slack */
    const at = (X, Y) => {
      const a = to(X, Y, A), b = to(X, Y, B), sx = a[0] + b[0], sy = a[1] + b[1], right = sx < 0, c = right ? b : a, det = sx * c[1] - c[0] * sy;
      return Math.abs(sx) < 1e-9 ? { a, b, m: W / sy, c: 0, right } : { a, b, m: -c[0] * W / det, c: sx * W / det, right };
    };
    const alone = y => { let lo = Math.max(s.low, Math.min(s.hA, s.hB) - 1.5 * s.D), hi = Math.min(y, chord(x) - 0.001); const T = Y => W / (to(x, Y, A)[1] + to(x, Y, B)[1]), far = Y => { const t = T(Y); return !(t > 0 && t <= TOP); }; if (far(hi)) { for (let i = 0; i < 40; i++) { const c = (lo + hi) / 2; if (far(c)) hi = c; else lo = c; } hi = lo; }      const a = to(x, hi, A)[2], b = to(x, hi, B)[2]; return { ...s, from: x, at: !free(s), L: { m: len(a + b, T(hi)), l: 1.05 * a + 0.3, r: 1.05 * b + 0.3 } }; };
    if (free(s)) return alone(y);
    /* on the side where the rope that would hold it is missing the friction and the hands hold it, or it rolls down (user, 19.12.2026) */
    const has = q => q.c < 1e-6 || (q.right ? s.right : s.left); if (!has(at(x, Math.min(y, chord(x) - 0.001)))) return alone(y);
    const tight = Y => { const q = at(x, Y); return !(q.m >= 0 && Math.max(q.m, q.c) <= TOP); };
    let Y = Math.min(y, chord(x) - 0.001); if (tight(Y)) { let lo = Math.max(s.low, Math.min(s.hA, s.hB) - 1.5 * s.D), hi = Y; for (let i = 0; i < 40; i++) { const c = (lo + hi) / 2; if (tight(c)) hi = c; else lo = c; } Y = lo; }
    const q = at(x, Y), slack = (d, on) => len(d, on) + (on > 1e-6 ? 0 : 0.02 * d + 0.1);
    return { ...s, L: { m: len(q.a[2] + q.b[2], q.m), l: slack(q.a[2], q.right ? 0 : q.c), r: slack(q.b[2], q.right ? q.c : 0) } };
  }
  /* another span, height or drop of the load: the load keeps its share of the span and its distance under the line between the anchors */
  function moved(s, patch) {
    if (s.sys === "tri") { const o = solve(s), next = { ...s, ...patch }, k = o.x / s.D, line = q => q.hA + (q.hB - q.hA) * k; return place3(next, [k * next.D, line(next) - (line(s) - o.y), o.z / s.zC * next.zC]); }
    if (parked(s)) { const next = { ...s, ...patch }, k = next.D / s.D, x = s.from * k, y = heightAt(s, s.from), line = (q, v) => q.hA + (q.hB - q.hA) * v / q.D; return place(next, x, line(next, x) - (line(s, s.from) - y)); }
    const o = solve(s), next = { ...s, ...patch }, line = (q, x) => q.hA + (q.hB - q.hA) * x / q.D, x = o.load[0] / s.D * next.D;
    return place(next, x, line(next, x) - (line(s, o.load[0]) - o.load[1]));
  }
  /* what this rope does: the places of the load while it is hauled in and paid out. over: the part where the knot has reached the pulley and lifts it (deviation) */
  function trail(s, k) {
    const L0 = s.L[k], o = solve(s), go = []; s = kept(s);
    const over = [], knot = s.sys === "guy" && k === "r", M = 18;
    /* on the ground it stops where the way meets it: what follows is the slack rope sliding about */
    const down = (a, first) => { const at = first ? 0 : a.length - 1, d = first ? 1 : -1, p = a[at + d], q = a[at + 2 * d]; if (!p) return; if (!q || Math.abs(p[1] - q[1]) < 1e-6) { a[at] = [p[0], s.low, ...p.slice(2)]; return; } const k = (p[1] - s.low) / (q[1] - p[1]); a[at] = p.map((v, i) => i === 1 ? s.low : v - (q[i] - v) * k); };
    const step = L => { if (L < 0.3) return null; const q = solve({ ...s, L: { ...s.L, [k]: L } }); return Object.values(q.ropes).some(r => r.T > TOP) ? null : q; };
    let meet = knot ? L0 - (o.hang - KNOT) / (1 + strain(o.W / o.n)) : 0; /* the length at which the knot comes to the pulley */
    /* with friction the pulley goes along, and more rope is hauled before the knot gets there */
    if (knot && !o.jam) { let a = L0, b = meet; for (let i = 0; i < 12; i++) { const q = step(b); if (!q || q.jam) break; a = b; b -= 0.1 + 0.15 * o.hang; } for (let i = 0; i < 12; i++) { const c = (a + b) / 2, q = step(c); if (!q || q.jam) b = c; else a = c; } meet = a; }
    if (!(knot && o.jam)) for (let i = 1; i <= M; i++) { const L = knot ? L0 - (L0 - meet) * i / M : L0 - s.D * 0.5 * (i / M) ** 1.6, q = step(L); if (!q) break; go.unshift(q.load); if (q.down) down(go, true); if (q.down || q.near || q.ropes[k].slack) break; }
    go.push(o.load);
    if (knot) { const L1 = o.jam ? L0 : meet; over.push(o.jam ? o.load : go[0]); for (let i = 1; i <= M; i++) { const q = step(L1 - 0.5 * s.D * (i / M) ** 1.8); if (!q || q.near) break; over.push(q.load); } }
    for (let i = 1; i <= M; i++) { const q = step(L0 + s.D * 0.5 * (i / M) ** 1.6); if (!q) break; go.push(q.load); if (q.down) down(go); if (q.down || q.ropes[k].slack) break; }
    return { go, over };
  }
  /* to the ground straight down from here: the rope each descender must still have */
  function lowering(s) {
    const o = solve(s), t = s.sys === "skate" ? null : place(s, o.load[0], s.low + 0.005, o.z), L = t ? { ...t.L } : { m: s.L.m };
    if (!t) { let a = s.L.m, b = a; while (!solve({ ...s, L: { m: b } }).down && b < 2000) { a = b; b += 2; } for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (solve({ ...s, L: { m: c } }).down) b = c; else a = c; } L.m = b; }
    return Object.fromEntries(Object.keys(o.ropes).map(k => [k, { now: s.L[k], more: Math.max(0, L[k] - s.L[k]), all: Math.max(s.L[k], L[k]) + LIMITS.KNOTS + (below(s) && o.ropes[k].at ? { A: s.hA, B: s.hB, C: s.hC }[o.ropes[k].at] : 0) }]));
  }
  /* the same job in another system: what both know goes over, the load stays where it is if the other system can hold it there */
  function convert(s, sys) {
    const d = defaults(sys), o = solve(s), next = { ...d }, skip = k => (sys === "skate" || s.sys === "skate") && k === "hB";
    for (const k of ["D", "hA", "hB", "mass", "low", "two", "loose", "spare", "gain", "men", "eta", "below", "slip", "hold"]) if (!skip(k) && s[k] !== undefined) next[k] = s[k];
    if (sys !== "skate" && s.sys === "skate") next.hB = s.hA;
    if (sys === "skate") next.hB = Math.min(d.hB, s.hA - 2 > 0.3 ? s.hA - 2 : 0.3);
    if (sys === "tri") {
      /* the guy goes over as the guy with its rope and its anchor, the trolley and the cross haul as the two ropes of the cross haul; the rope that is not in use hangs loose (user, 19.12.2026) */
      const far = (a, b) => 1.15 * V3.len(V3.sub(a, b)) + 1;
      if (s.sys === "guy") {
        Object.assign(next, { xC: 0.2 * s.D, zC: 0.6 * s.D, hC: s.hA, hA: s.hB, h0: s.h0 }); const { A, B, C } = anchors3(next), P = V3.add(C, V3.mul(V3.sub(B, C), o.load[0] / s.D)); P[1] = o.load[1];
        next.L = { l: far(A, P), r: s.L.r, g: s.L.l }; next._at = undefined; const q = solve(next); return { to: next, kept: Math.hypot(q.y - o.load[1], q.x - P[0], q.z - P[2]) < 0.1, skipped: false, loose: "l" };
      }
      Object.assign(next, { xC: 0.75 * s.D, zC: 0.6 * s.D, hC: s.hB }); const c = place({ ...next, sys: "cross", L: {} }, o.load[0], o.load[1]), { C } = anchors3(next); next.L = { l: c.L.l, r: c.L.r, g: far(C, [...o.load, 0]) };
      const q = solve(next); return { to: next, kept: Math.hypot(q.x - o.load[0], q.y - o.load[1]) < 0.1, skipped: skip("hB"), loose: "g" };
    }
    const to_ = place({ ...next, L: { ...d.L } }, o.load[0], o.load[1]); let q = solve(to_);
    /* a skate block cannot hold the load that far to the side: its nearest place is on the ground. Haul in until it hangs */
    if (sys === "skate" && !o.down) for (let i = 0; i < 80 && (q.down || q.height < 0.5) && to_.L.m > 1; i++) { to_.L.m *= 0.97; q = solve(to_); }
    return { to: to_, kept: Math.hypot(q.load[0] - o.load[0], q.load[1] - o.load[1]) < 0.1 && Math.abs((q.load[2] || 0) - (o.load[2] || 0)) < 0.1, skipped: skip("hB") };
  }

  /* ---------- the settings ---------- */
  const MORE = { loose: false, spare: 0.2, eta: 95, below: false, slip: false, hold: 6.4 };
  const start = {
    trolley: place({ sys: "trolley", D: 20, hA: 9, hB: 9, mass: 100, low: 1.5, two: true, ...MORE, left: true, right: true, from: 2, gain: 3, men: 1, L: {} }, 8, 6),
    guy: place({ sys: "guy", D: 8, hA: 9, hB: 10, mass: 100, low: 1.5, two: true, ...MORE, gain: 3, men: 1, L: {} }, 3.5, 3.5),
    cross: place({ sys: "cross", D: 12, hA: 9, hB: 9, mass: 100, low: 1.5, two: true, ...MORE, gain: 3, men: 1, L: {} }, 5, 5),
    skate: place({ sys: "skate", D: 10, hA: 12, hB: 1, mass: 100, low: 1.5, two: true, ...MORE, gain: 3, men: 1, L: {} }, 3, 6),
    tri: place3({ sys: "tri", D: 12, hA: 9, hB: 9, xC: 9, hC: 7, zC: 6, mass: 100, low: 1.5, two: true, ...MORE, gain: 3, men: 1, L: {} }, [5, 4, 1.5]),
  };
  const defaults = sys => structuredClone(start[sys]);

  /* ---------- what is wrong and what helps ---------- */
  const { ru } = typeof RJ_LANG !== "undefined" ? RJ_LANG : { ru: (t, ...v) => t.replace(/\{(\d+)\}/g, (a, i) => v[i] ?? a) }, dec = typeof RJ_LANG !== "undefined" ? RJ_LANG.dec : t => t;
  const fmt = (v, d = 1) => Number.isFinite(v) ? dec(v.toFixed(d).replace(".", ",").replace("-", "−")) : "—";
  const LEVEL = { severe: 3, fix: 2, minor: 1 }, score = list => list.reduce((a, i) => a + (i.level === "severe" ? 100 : i.level === "fix" ? 10 : 1), 0);
  /* The peak when one contour breaks (user, 21.12.2026): the whole load falls on the other one at once, through its slack if it hung free.
     Energy: the load sinks until the work of the ropes left, ∫F·dδ, takes all the height it lost, W·δ. F(δ) is the statics of the contour left
     under λ·W: at λ the load stands δ lower. Friction, the mass of the ropes and the swing aside are left out, so the peak is an upper bound */
  const LAMS = [0.02, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.3, 2.7, 3.2, 4, 5, 6.5, 8], shocks = new Map();
  function shock(s, o = solve(s)) {
    if (!s.two) return null;
    const id = JSON.stringify(s); if (shocks.has(id)) return shocks.get(id); if (shocks.size > 400) shocks.clear();
    if (s.slip) { const out = shockSlip(s, o); shocks.set(id, out); return out; }
    const r = rest(s), W = s.mass * G, H0 = o.load[1], at = lam => solve({ ...r, mass: s.mass * lam }, 1);
    let prev = null, E = 0, low = false, out = null;
    for (const lam of LAMS) {
      const q = at(lam), d = H0 - q.load[1], p = { d, F: lam * W, lam, q };
      if (q.down) { out = { ground: true, lam, sink: Math.max(0, d), q }; break; }
      if (prev && d > prev.d && d > 0) {
        /* from the start (δ = 0) or from the last point: the force goes linearly between the points */
        const a = prev.d < 0 ? { d: 0, F: prev.F + (p.F - prev.F) * (0 - prev.d) / (d - prev.d), lam: prev.lam + (lam - prev.lam) * (0 - prev.d) / (d - prev.d) } : prev;
        const e1 = E + (a.F + p.F) / 2 * (d - a.d) - W * (d - a.d); if (e1 < 0) low = true;
        if (low && e1 >= 0) {
          /* the root inside: E(x) = E + F_a·x + (F_p − F_a)·x²/(2·Δ) − W·x */
          const D = d - a.d, k2 = (p.F - a.F) / (2 * D), k1 = a.F - W, x = k2 > 1e-12 ? (-k1 + Math.sqrt(Math.max(0, k1 * k1 - 4 * k2 * E))) / (2 * k2) : -E / k1, t = Math.min(1, Math.max(0, x / D)), lm = a.lam + (lam - a.lam) * t;
          out = { lam: lm, sink: a.d + x, q: at(lm) }; break;
        }
        E = e1;
      }
      prev = p;
    }
    if (!out) out = { beyond: true, lam: LAMS[LAMS.length - 1], sink: prev?.d ?? 0, q: prev?.q };
    out.height = o.height - out.sink; shocks.set(id, out); return out;
  }
  /* The same when the ropes may run through their devices (user, 23.12.2026: the energy spent on it lessens the jerk). F(δ) is again the statics under λ·W, now with the ropes that
     have run: the work of the devices, their force times the rope that went through, is inside ∫F·dδ. Where no λ is held any more the load goes on down against the greatest force that was.
     The forces shown: PEAK times the slow pull, never more than without running. The way down is counted by the slow pull itself */
  function shockSlip(s, o) {
    const plain = shock({ ...s, slip: false }, o), r = rest(s), W = s.mass * G, H0 = o.load[1]; let L = r.L, seen = {};
    const at = (lam, from) => { const c = creep({ ...r, L: from, mass: s.mass * lam }, 1); return { d: H0 - c.o.load[1], F: lam * W, lam, q: c.o, L: c.to.L, fell: c.fell, ran: Object.keys(c.out).length > 0 }; };
    /* the devices hold the whole jerk: nothing runs, nothing more to count */
    if (plain.q && !plain.ground && !plain.beyond && Object.entries(plain.q.ropes).every(([k, x]) => x.T <= holds(s, plain.q, k))) return plain;
    const height = o.height, ground = p => ({ ground: true, runs: true, lam: p?.lam ?? 0, sink: height, q: p?.q, height: 0, slid: ran(p?.L || L) }), ran = l => Object.fromEntries(Object.keys(l).map(k => [k, l[k] - r.L[k]]).filter(x => x[1] > 0.001));
    const E1 = (a, p) => (a.F + p.F) / 2 * (p.d - a.d) - W * (p.d - a.d);
    let prev = null, E = 0, low = false; const list = [...LAMS];
    while (list.length) {
      const lam = list.shift(), p = at(lam, prev ? prev.L : L);
      if (p.q.down && !p.fell && !p.ran) return plain.ground ? plain : ground(prev);
      if (p.q.down) {
        /* between the last λ and this one the devices stop holding: the greatest load they hold */
        let a = prev, lo = prev ? prev.lam : 0, hi = lam; for (let i = 0; i < 8 && hi - lo > 0.01; i++) { const c = (lo + hi) / 2, x = at(c, prev ? prev.L : L); if (x.q.down) hi = c; else { lo = c; a = x; } }
        if (!a || a.lam <= 1.0001) return ground(a);
        const e = E + (prev && a !== prev ? E1(prev, a) : 0); if (e >= 0) { list.unshift(a.lam); if (prev && a.lam - prev.lam < 1e-6) return ground(a); continue; }
        const sink = a.d - e / (a.F - W); return sink >= height ? ground(a) : done(a, sink);
      }
      /* small steps where the rope starts to run: there the way down turns sharply */
      if (prev && (p.d - prev.d > 0.2 && lam - prev.lam > 0.03 || p.ran && lam - prev.lam > 0.02)) { list.unshift((lam + prev.lam) / 2, lam); continue; }
      if (prev && p.d > prev.d && p.d > 0) {
        const a = prev.d < 0 ? { d: 0, F: prev.F + (p.F - prev.F) * (0 - prev.d) / (p.d - prev.d) } : prev, e1 = E + E1(a, p); if (e1 < 0) low = true;
        if (low && e1 >= 0) { const D = p.d - a.d, k2 = (p.F - a.F) / (2 * D), k1 = a.F - W, x = k2 > 1e-12 ? (-k1 + Math.sqrt(Math.max(0, k1 * k1 - 4 * k2 * E))) / (2 * k2) : -E / k1, t = Math.min(1, Math.max(0, x / D)); const sink = a.d + x; if (!p.ran) return done(at(prev.lam + (lam - prev.lam) * t, prev.L), sink);
          /* the state that has come down as far: near the edge of the device the load hardly grows while the rope runs */
          let lo = prev.lam, hi = lam, c = p; for (let i = 0; i < 16 && Math.abs(c.d - sink) > 0.003; i++) { const l = (lo + hi) / 2; c = at(l, prev.L); if (c.d > sink) hi = l; else lo = l; } return done(c, sink); }
        E = e1;
      }
      prev = p;
    }
    return { beyond: true, lam: LAMS[LAMS.length - 1], sink: prev?.d ?? 0, q: prev?.q, height: height - (prev?.d ?? 0), slid: ran(prev?.L || L) };
    function done(p, sink) {
      const slid = ran(p.L); if (!Object.keys(slid).length) return plain; /* it did not run: the jerk is the one counted without it */
      const top = (v, w) => Math.min(PEAK * v, Number.isFinite(w) ? w : Infinity), q = p.q, w = plain.ground ? null : plain.q, part = (a, b) => Object.fromEntries(Object.entries(a || {}).map(([k, x]) => [k, { ...x, T: top(x.T, b?.[k]?.T) }]));
      return { lam: p.lam, sink, height: height - sink, slid, plain, q: { ...q, ropes: part(q.ropes, w?.ropes), pulleys: q.pulleys && part(q.pulleys, w?.pulleys), ...(q.redir ? { redir: part(q.redir, w?.redir) } : {}), anchors: Object.fromEntries(Object.entries(q.anchors).map(([k, v]) => [k, top(v, w?.anchors[k])])) } };
    }
  }
  /* how far one contour may still swing down when the other one breaks */
  const shockOf = shock, lowest = (o, b, s, moving) => { const k = s && !(moving && s.slip) && shock(s, o); return k ? k.ground ? -1 : o.height - k.sink : o.height - 2 * Math.max(0, o.height - b.height); };
  function issues(s, o = solve(s), b = s.two ? alone(s) : null, moving = false) {
    /* moving: something is being dragged, the jerk when a contour breaks is left for later: with running ropes it takes up to a second */
    const shock = moving && s.slip ? () => null : shockOf;
    const out = [], add = (key, level, title, text) => out.push({ key, level, title, text }), top = Object.values(o.ropes).reduce((a, r) => r.T > a.T ? r : a), L = LIMITS;
    if (o.near) add("near", "fix", ru("Груз подтянут к самому анкеру"), ru("Дальше тянуть нельзя: узел или блочок упрётся в анкер, и натяжение вырастет рывком."));
    const edge = s.slip && !o.down && Object.entries(o.ropes).find(([k, r]) => r.T > 0.98 * holds(s, o, k));
    if (edge) add("edge", "fix", ru("Верёвка на пределе устройства"), ru("В ней {0} кН, и устройство держит столько же. Сильнее не натянуть: верёвка пойдёт через него.", fmt(edge[1].T)));
    else if (!s.slip && top.T > L.SLIP) add("tight", "severe", ru("Верёвка перетянута"), ru("В ней {0} кН. В тестах Petzl новая верёвка 11 мм начинала ползти через I'D S с {1} кН, а более тонкая или мягкая раньше.", fmt(top.T), fmt(L.SLIP)));
    else if (top.T > L.STIFF) add("tight", "fix", ru("Верёвка натянута слишком туго"), ru("В ней {0} кН. Petzl не советует больше {1} кН: ручку спускового устройства трудно провернуть.", fmt(top.T), fmt(L.STIFF, 0)));
    if (o.flat !== undefined && !o.down && o.flat < L.SAG - 1e-3 && !(s.sys === "tri" && o.ropes.l.slack)) add("sag", "fix", ru("Соотношение провиса к длине меньше 1:10"), o.flat > 0.002 ? ru("Сейчас 1:{0}, если считать для груза посередине. Чем меньше провис, тем быстрее растёт натяжение: при 1:10 каждая верёвка уже тянет в 2,5 раза сильнее веса.", fmt(1 / o.flat, 0)) : ru("Провиса почти нет. Чем он меньше, тем быстрее растёт натяжение: при 1:10 каждая верёвка уже тянет в 2,5 раза сильнее веса."));
    if (o.jam) add("jam", "minor", ru("Груз поднят до самого блочка"), s.sys === "tri" ? ru("Блочок оттяжки прижат к узлу на грузе. Дальше он уходит вверх вместе с грузом.") : ru("Дальше блочок уходит вверх вместе с грузом. Теперь груз держат обе верёвки, как при перекрёстном вытягивании: сила в каждой зависит от угла и растёт, пока груз приближается к прямой между анкерами."));
    if (s.mass > L.TWO) add("heavy", "severe", ru("Груз тяжелее, чем держит спусковое устройство"), ru("У I'D S рабочая нагрузка {0} кг, а при обрыве одного контура весь груз останется на втором.", L.TWO));
    else if (s.mass > L.ONE) add("heavy", "minor", ru("Груз тяжелее одного человека"), ru("От {0} до {1} кг на I'D S опускают только с дополнительным трением: верёвку пускают ещё через карабин.", L.ONE, L.TWO));
    if (s.gain * s.men > 6) add("crew", "fix", ru("Слишком сильная тяга"), ru("Полиспаст {0}:1 и людей {1}: вместе {2}. В ICOP верёвки троллея натягивают с произведением не больше 6, иначе систему легко перетянуть.", s.gain, s.men, s.gain * s.men));
    /* the rope of the trolley that carries is tightened before the load is on it */
    const hard = Object.keys(o.ropes).filter(k => !o.ropes[k].slack && !(s.sys === "trolley" && k === "m")).map(k => [o.hand(k), k]).sort((p, q) => q[0] - p[0])[0];
    if (hard && hard[0] > L.HAND && !o.down) add("hand", "fix", ru("Столько не вытянуть"), ru("«{0}»: полиспаст {1}:1, тянет людей: {2}. Чтобы выбрать верёвку здесь, каждому нужна сила {3} кг, а двумя руками человек тянет 20–40 кг.", ru(SYS[s.sys].ropes[hard[1]]), s.gain, s.men, fmt(hard[0], 0)));
    const r = parked(s) && !o.down ? roll(s) : null, g = o.grip, kg = v => fmt(v / G, 0), goes = r && !r.hits ? " " + ru("Если отпустить, груз покатится сам: до {0} м от левого анкера, потом обратно, и встанет в {1} м. Наибольшая скорость {2} км/ч.", fmt(r.turns[0] ?? r.rest), fmt(r.rest), fmt(r.speed * 3.6, 0)) : "";
    if (r && g.pull > g.fric + L.GRIP * G) add("rolls", "fix", ru("Груз скатится вниз"), ru("Здесь его тянет вдоль троллея с силой {0} кг. Трение блочка держит {1} кг, руками человек удержит ещё около {2} кг. Нужна управляющая верёвка {3}.", kg(g.pull), kg(g.fric), L.GRIP, g.side === "r" ? ru("слева") : ru("справа")) + goes);
    else if (r && g.pull > g.fric) add("grip", "minor", ru("Здесь нужно держаться руками"), ru("Вниз тянет {0} кг, трение блочка держит {1} кг. Остальные {2} кг человек держит руками; больше {3} кг долго не удержать.", kg(g.pull), kg(g.fric), fmt(Math.max(1, (g.pull - g.fric) / G), 0), L.GRIP) + goes);
    if (r?.hits) add("hits", "severe", ru("Троллей доедет до анкера"), ru("Если его отпустить, у {0} анкера у него ещё есть скорость. Нужна управляющая верёвка.", r.hits === "A" ? ru("левого") : ru("правого")));
    if (o.shift > 0.15 && s.sys === "trolley") add("stuck", "minor", ru("Трение держит троллей на месте"), ru("Без трения он откатился бы ещё на {0} м. Держит только то, что {1} плохо скользит по верёвке: от рывка или толчка груз может поехать, пока его не остановит управляющая верёвка.", fmt(o.shift, 2), s.eta === CARABINER ? ru("карабин") : ru("блочок")));
    else if (o.shift > 0.15) add("stuck", "minor", ru("Трение держит блочок в стороне"), ru("Верёвка не побежала через блочок, а потащила его за собой: он в {0} м от места, где встал бы без трения, груз в {1} м. Верёвка у спускового устройства натянута на {2} кН, за блочком на {3} кН.", fmt(o.shift, 2), fmt(o.moved, 2), fmt(s.sys === "skate" ? o.ropes.m.T : o.ropes.r.T, 2), fmt(s.sys === "skate" ? o.upT : o.far, 2)));
    if (s.sys === "skate" && !o.down && !o.near && o.lean > 27) add("lean", "minor", ru("Дальше вбок почти не сдвинуть"), ru("Верх отклонён на {0}° из 30° возможных. Если выдать ещё верёвки, груз пойдёт почти прямо вниз.", fmt(o.lean, 0)));
    if (o.down) add("down", "minor", ru("Груз стоит на земле"), ru("Верёвки его не держат или держат не полностью."));
    if (s.two && s.loose && !o.down) add("loose", "minor", ru("Второй контур не натянут"), ru("Весь груз держит первый. Если он порвётся, груз сначала пролетит слабину, а потом его поймает второй."));
    if (!s.two) add("single", "fix", ru("Нет второго контура"), ru("Если верёвка или анкер не выдержат, груз упадёт. Эти схемы собирают в два одинаковых контура."));
    else if (!o.down && s.slip && shock(s, o)?.runs) add("runs", "severe", ru("При обрыве контура устройство не удержит груз"), ru("Весь груз придётся на второй контур. Устройство держит {0} кН, верёвка пойдёт через него, пока груз не встанет на землю: до неё {1} м.", fmt(s.hold), fmt(o.height, 2)));
    else if (!o.down && lowest(o, b, s, moving) < 0) add("fall", "fix", ru("При обрыве контура груз достанет до земли"), ru("Он просядет на {0} м, в рывке до {1} м, а до земли {2} м.", fmt(o.height - b.height, 2), fmt(Math.min(o.height, shock(s, o)?.sink ?? o.height), 2), fmt(o.height, 2)));
    { const k = s.slip && !o.down ? shock(s, o) : null, l = k && !k.ground ? Object.entries(k.slid || {}).sort((x, y) => y[1] - x[1])[0] : null; if (l) add("slides", "minor", ru("При обрыве контура верёвка пойдёт через устройство"), ru("«{0}»: выйдет {1} м, и груз остановится. Просядет он на {2} м вместо {3} м. Petzl предупреждает: рассчитывать на проскальзывание как на защиту нельзя.", ru(SYS[s.sys].ropes[l[0]]), fmt(l[1], 2), fmt(k.sink, 2), k.plain.ground ? "—" : fmt(k.plain.sink, 2))); }
    { const k = shock(s, o), T = k && !k.ground && k.q ? Math.max(...Object.values(k.q.ropes).map(r => r.T)) : 0; if (!o.down && T > L.KNOTTED) add("shock", "severe", ru("Рывок при обрыве контура больше прочности верёвки с узлом"), ru("Если один контур порвётся, во втором верёвка в рывке натянется до {0} кН, а с узлом она держит около {1} кН.", fmt(T), fmt(L.KNOTTED))); }
    return out.sort((a, c) => LEVEL[c.level] - LEVEL[a.level]);
  }
  /* for each remark the nearest change that takes it away and brings no new one */
  function advise(s, list = issues(s)) {
    const o = solve(s), was = score(list), [x, y] = o.load, drops = [0.02, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8].map(k => k * Math.max(0.5, y - s.low));
    const go = (dx, dy) => place(s, x + dx, y + dy), mid = (s.D / 2 - x);
    const lower = () => drops.map(d => [ru("Опустить груз на {0} м", fmt(d, d < 1 ? 2 : 1)), () => go(0, -d), d]), higher = () => drops.map(d => [ru("Поднять груз на {0} м", fmt(d, d < 1 ? 2 : 1)), () => go(0, d), d]), middle = () => [0.1, 0.25, 0.5, 0.75, 1].map(k => [ru("Сдвинуть груз к середине на {0} м", fmt(Math.abs(k * mid))), () => go(k * mid, 0), Math.abs(k * mid)]);
    const set = (text, patch) => [[text, { ...s, ...patch }, 0]], tries = {
      near: () => [lower()], tight: () => [lower(), middle()], edge: () => [lower(), middle()], runs: () => [higher()], sag: () => [lower()], rolls: () => tries.grip(), stuck: () => [set(ru("Качнуть верёвку, чтобы блочок встал на место"), { h0: undefined, x0: undefined })], jam: () => [[0.2, 0.5, 1, 2].map(d => [ru("Выдать {0} м рабочей верёвки", fmt(d)), { ...s, L: { ...s.L, r: s.L.r + d } }, d])],
      grip: () => [set(ru("Добавить управляющие верёвки"), {})].map(() => [[ru("Добавить управляющие верёвки"), () => { const t = { ...s, left: true, right: true, L: { ...s.L, l: 1, r: 1 } }; return place(t, o.load[0], o.load[1]); }, 0]]),
      hits: () => tries.grip(), loose: () => [set(ru("Натянуть оба контура одинаково"), { loose: false })], heavy: () => [],
      crew: () => [...(s.men > 1 ? [set(ru("Людей на верёвке: {0}", Math.max(1, Math.floor(6 / s.gain))), { men: Math.max(1, Math.floor(6 / s.gain)) })] : []), ...(s.gain > 3 ? [set(ru("Полиспаст {0}:1", 3), { gain: 3 })] : [])],
      hand: () => [...(s.gain < 6 ? [set(ru("Полиспаст {0}:1", s.gain < 3 ? 3 : 6), { gain: s.gain < 3 ? 3 : 6 })] : []), set(ru("Людей на верёвке: {0}", s.men + 1), { men: s.men + 1 })], lean: () => [], down: () => [higher()], single: () => [set(ru("Добавить второй контур"), { two: true })], fall: () => [higher(), middle()],
    };
    return list.map(i => ({ ...i, fixes: (tries[i.key]?.() || []).map(ladder => {
      for (const [text, make, size] of ladder) {
        const next = typeof make === "function" ? make() : make;
        if (next === s || size < 0.015 && size > 0 || !Object.values(next.L).every(Number.isFinite)) continue;
        const q = solve(next), now = issues(next, q); if (now.some(k => k.key === i.key) || score(now) >= was) continue;
        /* the load really went there: it may not reach the place asked for */
        if (/^(near|tight|sag|down|fall)$/.test(i.key) && Math.abs(Math.hypot(q.load[0] - x, q.load[1] - y) - size) > 0.15 * size + 0.02) continue;
        return { text, to: next };
      }
      return null;
    }).filter(Boolean) }));
  }
  /* the shortest and the longest this rope can sensibly be, the others left as they are: to the tension at which it slips or to the anchor, and to the ground or till it is slack */
  function span(s, k) {
    const L0 = s.L[k], end = (sg, over) => { let a = L0, b = L0, st = 0.02 * (s.D + s.hA); for (let i = 0; i < 80; i++) { b = a + sg * st; if (b < 0.4 || over(solve({ ...s, L: { ...s.L, [k]: b } }))) break; a = b; } b = Math.max(0.4, b); for (let i = 0; i < 14; i++) { const c = (a + b) / 2; if (over(solve({ ...s, L: { ...s.L, [k]: c } }))) b = c; else a = c; } return a; };
    return [end(-1, o => o.near || Object.values(o.ropes).some(r => r.T > (s.slip ? s.hold : LIMITS.SLIP))), end(1, o => o.down || o.ropes[k].slack)];
  }

  return { shock, creep, alone, holds, GRIPS, PEAK, BELOW, below, PULLEYS, CARABINER, left, load, rest, free, parked, grip, run, stuck, roll, heightAt, solve3, forces3, anchors3, work, lowering, convert, issues, advise, score, LEVEL, span, lowest, fmt, G, SYS, LIMITS, GAIN, KNOT, pull, strain, settle, solve, read, lengthFor, place, moved, trail, defaults, anchors };
})();
if (typeof module !== "undefined") module.exports = IND;
