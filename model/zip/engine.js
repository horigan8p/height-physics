"use strict";
/* The trolley (zipline) tab: the cable, the trolley on it, the air and the brake. Physics and sources: ../../PHYSICS.md, «Троллей».
   Plane x (from the exit to the landing), y up, 0 = the ground at the landing. Forces in N, masses in kg, lengths in m; kN only in the settings.
   The cable is quasi-static: at every place of the trolley it hangs in balance (the waves in it are faster than the trolley). The path of the
   trolley is therefore not given, it follows from the weight. Along that path the speed is counted in time: gravity, the support of the cable,
   air, rolling, brake. */
var ZIP = (() => {
  const P = typeof PHYS !== "undefined" ? PHYS : require("../phys.js"), ruN = s => s;
  const ROPES = typeof RJ_ROPES !== "undefined" ? RJ_ROPES : require("../rj/materials.js").RJ_ROPES;
  const G = P.G, KMH = 3.6, NECK = 2, CREEP = 0.7; /* the trolley starts and ends so far from the anchors, m: at the anchor itself the cable makes a kink */

  /* ---------- what can be chosen ---------- */
  /* steel: gm g/m, mbs kN (class 1770); stiffness from the metal in a metre: E 100 GPa of a worked-in rope (90–110) */
  const steel = (name, d, gm, mbs) => ({ name, kind: "steel", d, gm, mbs, EA: 100e9 * gm / 1000 / 7850 / 1.03 });
  /* ropes always come in twos, each with its own trolley and its own anchors (user, 19.12.2026); all the numbers here are of one of them */
  const rope = (key, name, d, n = 2) => { const r = ROPES[key]; return { name, kind: key, d, n, gm: r.gm, mbs: r.mbs, pts: [[0, 0], ...r.pts.map(([F, e]) => [F * 1000, e])] }; };
  const CABLES = {
    s10: steel(ruN("Сталь 10 мм, 6×19"), 10, 400, 63), s12: steel(ruN("Сталь 12 мм, 6×19"), 12, 576, 90.7),
    static: rope("static", ruN("Статика 10–11 мм, две верёвки"), 10.5), htp: rope("htp", ruN("Суперстатика 9 мм, две верёвки"), 9),
  };
  /* how many lines carry the person, and these lines as one: the same tension in each, so weight, stiffness and force go by their number */
  const lines = s => CABLES[s.cable].n || 1;
  const bundle = (c, n) => n === 1 ? c : { ...c, gm: c.gm * n, pts: c.pts.map(([F, e]) => [F * n, e]) };
  /* what is left of the strength where the line is fixed, %: clamps on steel, knots on a rope */
  const ENDS = { steel: 80, rope: 65 }, endsOf = cable => CABLES[cable].kind === "steel" ? ENDS.steel : ENDS.rope;
  /* mu: rolling resistance as a share of the force on the trolley; vmax km/h; wll: working load, kN */
  const TROLLEYS = {
    small: { name: "Petzl Tandem Speed", kg: 0.27, mu: 4, vmax: 72, wll: 10, dmax: 13 },
    trac: { name: "Petzl TRAC", kg: 0.49, mu: 3, vmax: 90, wll: 1.4, dmax: 13 },
    big: { name: ruN("Каретка 100 мм"), kg: 2.5, mu: 1.6, vmax: 140, wll: 5, dmax: 22, steel: true },
  };
  /* the drag area of a person of 80 kg, m²; low: how far the lowest point of the body is under the harness point, m */
  const POSES = {
    sit: { name: ruN("Сидя, ноги вперёд"), cda: 0.35, low: 1 }, tuck: { name: ruN("Полулёжа, поджав ноги"), cda: 0.25, low: 0.6 },
    prone: { name: ruN("Лёжа, головой вперёд"), cda: 0.17, low: 0.4 }, star: { name: ruN("Сидя, руки и ноги в стороны"), cda: 0.5, low: 1 },
  };
  /* share: which part of the given travel the heaviest one may use when the strength is chosen by itself */
  const BRAKES = {
    none: { name: ruN("Без тормоза") }, magnet: { name: ruN("Магнитный"), unit: ruN("Н на м/с"), vmax: 72 },
    spring: { name: ruN("Пружина или банджи"), unit: ruN("Н/м") }, rub: { name: ruN("Трение"), unit: ruN("Н") },
  };
  const LIMITS = { D: [10, 3000], hA: [1, 1500], hB: [0.5, 1000], gA: [-500, 1500], dip: [-200, 1000], T: [0.2, 200], mass: [20, 200], mMin: [20, 200], mMax: [20, 200], wind: [-20, 20], lan: [0.1, 5], tm: [0.1, 30], mu: [0.1, 15], vmax: [10, 250], wll: [0.5, 100],
    bStart: [2, 200], bTravel: [1, 200], bK: [1, 1e5], need: [0, 100], sf: [1, 20], eff: [20, 100], gmax: [0.2, 6] };
  const SAG_MAX = 0.12; /* the deepest sag of the empty cable, share of the span: the parabola is exact to 0,1 % of the length there */
  const DEFAULTS = { D: 150, hA: 17, hB: 4, gA: 0, dip: 8, cable: "s12", T: 2, mass: 80, mMin: 40, mMax: 120, pose: "sit", wind: 0, lan: 0.5, trolley: "trac", tm: 0.49, mu: 3, vmax: 90, wll: 1.4,
    brake: "magnet", bStart: 27, bTravel: 25, bK: "", need: 1, sf: 5, eff: 80, gmax: 2.5 };

  /* ---------- the cable ---------- */
  function strainOf(c) {
    if (c.EA) return F => F / c.EA;
    const p = c.pts, last = p[p.length - 1], prev = p[p.length - 2], k = (last[1] - prev[1]) / (last[0] - prev[0]);
    return F => { if (F >= last[0]) return last[1] + k * (F - last[0]); for (let i = 1; i < p.length; i++) if (F <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (Math.max(F, 0) - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); };
  }
  /* a hanging piece: l across, h down from one end to the other, horizontal force H: its length (a parabola over the chord) */
  const arc = (l, h, H, w) => { const c = Math.hypot(l, h); return c + w * w * l ** 4 / (24 * H * H * c); };
  /* rising root of f between lo and hi: false position with a bisection every third step */
  function root(f, lo, hi, tol) {
    let a = f(lo), b = f(hi), side = 0;
    for (let i = 0; i < 100 && hi - lo > tol; i++) {
      const x = i % 3 === 2 || !(b > a) ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, (lo * b - hi * a) / (b - a))), v = f(x);
      if (v < 0) { lo = x; a = v; if (side < 0) b /= 2; side = -1; } else { hi = x; b = v; if (side > 0) a /= 2; side = 1; }
    }
    return (lo + hi) / 2;
  }
  /* the empty cable: T at the upper anchor. null: no balance with this tension (the cable is heavier than that) */
  function empty(c, D, h, T) {
    const w = c.gm / 1000 * G, chord = Math.hypot(D, h), ww = w * chord / D, top = H => Math.hypot(H, H * Math.abs(h) / D + ww * D / 2);
    const low = ww * D / (8 * SAG_MAX); /* the horizontal force of the deepest sag allowed */
    if (!(top(low) <= T)) return null;
    const H = root(x => top(x) - T, low, T, 1e-7 * T), mean = T - w * Math.abs(h) / 2;
    return { H, w, sag: ww * D * D / (8 * H), chord, L0: arc(D, h, H, w) / (1 + strainOf(c)(mean)), T };
  }
  /* least tension that this function takes, N */
  const leastT = (c, D, h) => { const w = c.gm / 1000 * G * Math.hypot(D, h) / D, H = w * D / (8 * SAG_MAX); return Math.hypot(H, H * Math.abs(h) / D + w * D / 2); };

  /* the tension at the upper anchor with which the empty cable sags so much, N */
  const tensionFor = (c, D, h, sag) => { const ww = c.gm / 1000 * G * Math.hypot(D, h) / D, H = ww * D * D / (8 * sag); return Math.hypot(H, H * Math.abs(h) / D + ww * D / 2); };

  /* heights are given over the ground at each end; everything is counted from the ground at the landing */
  const topOf = s => s.gA + s.hA;
  /* the ground at x: from the exit to the landing, with a hollow (or a hill, dip < 0) between them */
  const ground = (s, x) => { const k = Math.min(1, Math.max(0, x / s.D)); return s.gA * (1 - k) - 4 * s.dip * k * (1 - k); };
  /* the line with the trolley at x: y of the trolley, T of the cable at it, N: the force of the cable on the trolley, and its direction.
     Without friction in the trolley both sides pull alike and the support lies on the bisector; the weight along the cable is what drives. */
  function Line(s, M, n = lines(s)) { /* n: how many of the lines hold; T is given for each */
    const c = bundle(CABLES[s.cable], n), D = s.D, A = topOf(s), e = empty(c, D, A - s.hB, s.T * 1000 * n), w = e.w, strain = strainOf(c), L0 = e.L0, W = M * G;
    const side = (l, h, T) => { let H = T; const ww = w * Math.hypot(l, h) / l; let t = h / l; for (let i = 0; i < 4; i++) { t = (h / l) - ww * l / (2 * H); H = T / Math.hypot(1, t); } return [1 / Math.hypot(1, t), t / Math.hypot(1, t), H]; };
    const at = (x, y, T) => {
      const a = side(x, A - y, T), b = side(D - x, s.hB - y, T), tx = b[0] + a[0], ty = b[1] - a[1], k = Math.hypot(tx, ty);
      const nx = -ty / k, ny = tx / k; /* across the bisector, up */
      return { nx, ny, N: T * ((b[0] - a[0]) * nx + (a[1] + b[1]) * ny), H1: a[2], H2: b[2] };
    };
    const yOf = (x, T) => {
      const f = y => { const q = at(x, y, T); return W * q.ny - q.N; }; /* rises with y: higher, the cable holds less */
      let hi = A + (s.hB - A) * x / D + 1e-6, step = (W + w * D) * D / (4 * T) + 0.01, lo = hi - step;
      for (let i = 0; i < 40 && f(lo) > 0; i++) { hi = lo; step *= 2; lo -= step; }
      return root(f, lo, hi, 1e-7 * D);
    };
    const need = (x, y, T) => {
      const q = at(x, y, T), l1 = arc(x, A - y, q.H1, w), l2 = arc(D - x, s.hB - y, q.H2, w);
      return l1 / (1 + strain(T + w * (A - y) / 2)) + l2 / (1 + strain(T + w * (s.hB - y) / 2));
    };
    let last = e.T, lastY = null, lastX = 0, rate = 0;
    const result = (x, y, T) => { const q = at(x, y, T); if (lastY !== null && x > lastX) rate = (y - lastY) / (x - lastX); last = T; lastY = y; lastX = x; return { x, y, T, N: q.N, nx: q.nx, ny: q.ny, TA: T + w * (A - y), TB: T + w * (s.hB - y) }; };
    /* Newton for both unknowns from the place before; null where it does not settle */
    function quick(x) {
      if (lastY === null) return null;
      const res = (y, lg) => { const T = Math.exp(lg), q = at(x, y, T); return [(W * q.ny - q.N) / W, (L0 - need(x, y, T)) / L0 * 100]; };
      let y = lastY + rate * (x - lastX), lg = Math.log(last);
      for (let i = 0; i < 12; i++) {
        const f = res(y, lg), dy = 1e-6 * D, a = res(y + dy, lg), b = res(y, lg + 1e-6), a1 = (a[0] - f[0]) / dy, a2 = (a[1] - f[1]) / dy, b1 = (b[0] - f[0]) / 1e-6, b2 = (b[1] - f[1]) / 1e-6, det = a1 * b2 - a2 * b1;
        const sy = (f[0] * b2 - f[1] * b1) / det, sl = (a1 * f[1] - a2 * f[0]) / det;
        if (!(Math.abs(sl) < 2) || !Number.isFinite(sy)) return null;
        y -= sy; lg -= sl;
        if (Math.abs(sy) < 1e-8 * D && Math.abs(sl) < 1e-8) return lg > 0 && y < A + (s.hB - A) * x / D + 1e-6 * D ? result(x, y, Math.exp(lg)) : null;
      }
      return null;
    }
    function solve(x) {
      const fast = quick(x); if (fast) return fast;
      const f = lg => { const T = Math.exp(lg); return L0 - need(x, yOf(x, T), T); }; /* rises with T */
      let lo = Math.log(last / 1.05), hi = Math.log(last * 1.05);
      for (let i = 0; i < 60 && f(lo) > 0; i++) lo -= 0.1 * 1.3 ** i; for (let i = 0; i < 60 && f(hi) < 0; i++) hi += 0.1 * 1.3 ** i;
      const T = Math.exp(root(f, lo, hi, 1e-6));
      return result(x, yOf(x, T), T);
    }
    /* the trolley held at x and y, lower than its balance: the tension and the force up */
    const hold = (x, y, from) => {
      const f = lg => L0 - need(x, y, Math.exp(lg)); let lo = Math.log(from) - 0.02, hi = lo + 0.1;
      for (let i = 0; i < 40 && f(lo) > 0; i++) lo -= 0.1; for (let i = 0; i < 60 && f(hi) < 0; i++) hi += 0.1 * 1.3 ** i;
      const T = Math.exp(root(f, lo, hi, 1e-6)), a = side(x, A - y, T), b = side(D - x, s.hB - y, T);
      return { T, F: T * (a[1] + b[1]), TA: T + w * (A - y), TB: T + w * (s.hB - y) };
    };
    return { solve, hold, empty: e, slow: x => { lastY = null; return solve(x); } };
  }
  /* one of two ropes breaks with the person at x: they drop onto the other one, which keeps its length. The lowest point and the greatest pull by
     energy: the weight works all the way down, the rope takes it back; nothing is lost, so this is the upper edge. Only up and down */
  function snap(s, M, x) {
    const two = Line(s, M).slow(x), one = Line(s, M, 1), y1 = one.slow(x).y, W = M * G, dy = Math.max(0.005, (two.y - y1) / 12);
    let y = two.y, q = one.hold(x, y, two.T / 2), E = 0;
    for (let i = 0; i < 400; i++) {
      const p = one.hold(x, y - dy, q.T), dE = (W - (q.F + p.F) / 2) * dy;
      if (E + dE < 0) { const k = E / -dE; y -= k * dy; q = one.hold(x, y, q.T); break; }
      E += dE; y -= dy; q = p;
    }
    return { x, y0: two.y, y, still: y1, T: Math.max(q.TA, q.TB), g: q.F / W };
  }
  /* the path: places from one end to the other, closer together at the ends, with the pull along the path (per kg) and its slope */
  function track(s, M, n = 121) {
    const line = Line(s, M), x0 = NECK, x1 = s.D - NECK, p = [];
    for (let i = 0; i < n; i++) p.push(line.solve(x0 + (x1 - x0) * (0.5 - 0.5 * Math.cos(Math.PI * i / (n - 1)))));
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[Math.min(n - 1, i + 1)];
      const d1 = i ? (b.y - a.y) / (b.x - a.x) : NaN, d2 = i < n - 1 ? (c.y - b.y) / (c.x - b.x) : NaN, h1 = b.x - a.x, h2 = c.x - b.x;
      b.dy = i === 0 ? d2 : i === n - 1 ? d1 : (d1 * h2 + d2 * h1) / (h1 + h2);
      b.bend = i === 0 || i === n - 1 ? 0 : 2 * (d2 - d1) / (h1 + h2) / (1 + b.dy ** 2) ** 1.5;
    }
    if (n > 2) { p[0].dy += (p[0].dy - p[1].dy); p[n - 1].dy += (p[n - 1].dy - p[n - 2].dy); p[0].bend = p[1].bend; p[n - 1].bend = p[n - 2].bend; }
    for (const q of p) { const c = Math.hypot(1, q.dy); q.pull = -G * q.dy / c + q.N / M * (q.nx + q.ny * q.dy) / c; }
    return { p, M, empty: line.empty };
  }
  /* the values of the path at x */
  function look(tr, x) {
    const p = tr.p; let lo = 0, hi = p.length - 1;
    while (hi - lo > 1) { const m = lo + hi >> 1; if (p[m].x <= x) lo = m; else hi = m; }
    const a = p[lo], b = p[hi], k = Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x))), mix = f => a[f] + (b[f] - a[f]) * k;
    /* the height by the slopes at both ends, so that the picture has no corners */
    const h = b.x - a.x, y = a.y * (1 + 2 * k) * (1 - k) ** 2 + h * a.dy * k * (1 - k) ** 2 + b.y * k * k * (3 - 2 * k) - h * b.dy * k * k * (1 - k);
    return { x, y, dy: mix("dy"), T: mix("T"), N: mix("N"), pull: mix("pull"), bend: mix("bend"), TA: mix("TA"), TB: mix("TB") };
  }

  /* the waves: on a loose cable a fast heavy rider pulls more than the balance says. Share to add to the tension, from the chain of masses
     (studies/waves.js, studies/tension.js): 11·(v/c)²·W/T0, c the speed of the wave in the empty cable; it fits 26 rides within 0,12 */
  const bounce = (s, M, v) => { const n = lines(s), T0 = s.T * 1000 * n, c2 = T0 / (CABLES[s.cable].gm * n / 1000); return 0.01 + 11 * v * v / c2 * M * G / T0; };

  /* ---------- the ride ---------- */
  const area = (pose, m) => POSES[pose].cda * (m / 80) ** (2 / 3);
  function brakeForce(s, k, into, v) {
    if (into <= 0 || into > s.bTravel || s.brake === "none" || !(k > 0)) return 0;
    return s.brake === "magnet" ? k * v : s.brake === "spring" ? k * into : k;
  }
  /* where the ground is watched: from 6 m after the exit to 3 m before the end, where the platforms are */
  const watched = s => [Math.min(6, s.D / 4), s.D - 3];
  const lowOf = s => s.lan + POSES[s.pose].low;
  /* from x0 with the speed v0 to a stop or to the end of the line; with from.ground also to the place where the body meets the ground. m: the person; tr: the path of that weight */
  function ride(s, tr, m, k, from = {}, film) {
    const M = tr.M, cda = area(s.pose, m), mu = s.mu / 100, end = s.D - NECK, bx = s.D - s.bStart, len = s.lan + 0.4, wind = s.wind, low = lowOf(s), [g0, g1] = watched(s);
    let x = from.x ?? NECK, v = from.v ?? 0, t = 0, th = 0, om = 0, top = 0, topX = x, dec = 0, swing = 0, sup = 0, out = "", into = 0, vb = null, next = 0;
    const acc = (x, v, dir) => {
      const q = look(tr, x), air = v + wind, N = q.N + M * v * v * q.bend, b = v > 0 ? brakeForce(s, k, x - bx, v) / M : s.brake === "spring" && v < 0 ? 0.6 * brakeForce(s, k, x - bx, v) / M : 0;
      const drag = 0.5 * P.RHO * cda * air * Math.abs(air) / M, rub = mu * Math.max(0, N) / M;
      return { q, N, b, drag, rub, a: q.pull - drag - b - dir * rub };
    };
    const tMax = 60 + 8 * s.D / 3;
    for (let i = 0; i < 4e5 && t < tMax; i++) {
      const now = acc(x, v, v >= 0 ? 1 : -1);
      if (film && t >= next) { film.push({ t, x, y: now.q.y, v, T: now.q.T, b: now.b, th }); next += s.D > 600 ? 0.1 : 0.05; }
      /* steps short against the brake and the swing: 0,02 s on the way, down to 0,5 ms in a hard brake */
      const inB = s.brake !== "none" && x > bx - Math.max(0.5, v * 0.05), dt = inB ? Math.min(0.004, 0.02 * Math.max(0.2, s.brake === "magnet" ? Math.max(0.005, 5 * M / k) : 1), 0.1 / Math.max(1, v), s.brake === "magnet" ? 0.3 * M / k : 1) : Math.min(0.02, 0.4 / Math.max(1, v));
      const mid = acc(x + v * dt / 2 / Math.hypot(1, now.q.dy), v + now.a * dt / 2, 1), v1 = v + mid.a * dt;
      /* a stop; also the endless creep to the place where the wind and the slope are equal */
      if (v1 <= 0 && (v > 0 || now.a <= 0) || v < 0.05 && t > 5 && now.a <= 0) { out = "stop"; break; }
      const at = -mid.a - (mid.drag); /* the body swings: forward when the trolley slows down, back in the wind */
      om += (-(G / len) * Math.sin(th) + at / len * Math.cos(th) - 0.6 * om) * dt; th += om * dt;
      x += (v + v1) / 2 * dt / Math.hypot(1, mid.q.dy); v = v1; t += dt;
      if (mid.N > sup) sup = mid.N;
      if (v > top) { top = v; topX = x; }
      if (vb === null && x >= bx) vb = v;
      /* a magnetic brake only slows: the last creep down the slope is for the instructor or the end stop */
      if (s.brake === "magnet" && mid.b > 0 && v < CREEP) { v = 0; out = "stop"; into = Math.max(into, x - bx); break; }
      if (mid.b > 0) { dec = Math.max(dec, mid.b / G); into = Math.max(into, Math.min(s.bTravel, x - bx)); swing = Math.max(swing, Math.abs(th)); }
      if (s.brake !== "none" && x - bx >= s.bTravel) { x = bx + s.bTravel; out = "end"; break; }
      if (from.ground && x >= g0 && x <= g1 && look(tr, x).y - low <= ground(s, x)) { out = "ground"; break; }
      if (from.until !== undefined && x >= from.until) { out = "until"; break; }
      if (x >= end) { x = end; out = "end"; break; }
    }
    if (film) film.push({ t, x, y: look(tr, x).y, v: out === "end" || out === "ground" ? v : 0, T: look(tr, x).T, b: 0, th });
    return { m, x, t, v: out && out !== "stop" ? v : 0, out: out || "stop", top, topX, sup, dec, swing: swing * 180 / Math.PI, into, vb };
  }
  /* the speed at the brake; null: does not get there */
  function arrival(s, tr, m) {
    const r = ride(s, tr, m, 0, { until: s.D - s.bStart });
    return r.out === "until" ? r.v : null;
  }
  /* the strength of the brake with which the heaviest one uses 85 % of the travel */
  function autoBrake(s, tr, m) {
    if (s.brake === "none") return 0;
    const v = arrival(s, tr, m) ?? 3, used = k => { const r = ride(s, tr, m, k, { x: s.D - s.bStart, v }); return r.out === "end" ? Infinity : r.into; };
    let lo = 0.1, hi = 10;
    while (used(hi) > 0.85 * s.bTravel && hi < 1e6) { lo = hi; hi *= 3; }
    for (let i = 0; i < 24 && hi / lo > 1.005; i++) { const c = Math.sqrt(lo * hi); if (used(c) > 0.85 * s.bTravel) lo = c; else hi = c; }
    return hi;
  }

  return { G, KMH, NECK, CREEP, SAG_MAX, ENDS, endsOf, steel, rope, lines, tensionFor, snap, watched, lowOf, topOf, ground, CABLES, TROLLEYS, POSES, BRAKES, LIMITS, DEFAULTS, strainOf, arc, root, empty, leastT, Line, track, look, ride, autoBrake, arrival, bounce, area, brakeForce };
})();
if (typeof module !== "undefined") module.exports = ZIP;
