"use strict";
/* The haul systems against answers known beforehand, and at random: node calc/ind/tests/unit.js [random systems 1500] [seed 1] */
const I = require("../engine.js"), Z = require("../../zip/engine.js"), G = I.G, rad = Math.PI / 180;
let n = 0, bad = 0, seed = +(process.argv[3] || 1) * 7919;
const ok = (name, got, want, tol) => { n++; const pass = typeof want === "boolean" ? got === want : Math.abs(got - want) <= tol; if (!pass) { bad++; if (bad < 30) console.log("FAILED", name, "got", got, "want", want, "±", tol); } };
const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, U = (a, b) => a + (b - a) * R();
const base = (sys, p) => ({ ...I.defaults(sys), two: false, ...p });

/* ---------- forces from the books ---------- */
/* two ropes at 120° pull as much as the load weighs, at 90° 71 %, at 60° 58 % */
for (const [open, k] of [[120, 1], [90, Math.SQRT1_2], [60, 1 / Math.sqrt(3)]]) {
  const s = base("cross", { D: 10, hA: 20, hB: 20 }), o = I.solve(I.place(s, 5, 20 - 5 / Math.tan(open / 2 * rad))), W = 100 * G;
  ok(`cross haul at ${open}°`, o.open, open, 0.01); ok(`its left rope at ${open}°`, o.ropes.l.T / W, k, 1e-3); ok(`its right rope at ${open}°`, o.ropes.r.T / W, k, 1e-3);
}
/* the deviation: the guy pulls 2·W·sin(turn/2): 141 % at 90°, 135 % at 85°; the working rope always the load */
for (const turn of [30, 60, 85]) {
  /* the working rope leaves the pulley at this angle from the vertical, the guy on the bisector */
  const s = base("guy", { D: 30, hA: 40, hB: 40 }); let lo = 1, hi = 29, o; for (let i = 0; i < 50; i++) { const c = (lo + hi) / 2; o = I.solve(I.place(s, c, 5)); if (o.turn > turn) lo = c; else hi = c; }
  if (Math.abs(o.turn - turn) < 0.5) { ok(`guy at ${turn}°`, o.ropes.l.T / (100 * G), 2 * Math.sin(o.turn / 2 * rad), 2e-3); ok(`working rope at ${turn}°`, o.ropes.r.T / (100 * G), 1, 1e-3); ok("it lies on the bisector", Math.abs(90 - o.turnAt[0]), Math.abs(90 - o.turn / 2), 0.05); }
  else ok("the turn can be had " + turn, o.turn, turn, 0.5);
}
/* the skate block: across 2T·sin α = T·cos β; the load never leans more than 30° from the upper anchor, and gets 0,577 of the height away */
{
  const s = base("skate", { D: 40, hA: 12, hB: 1.5, low: 0 }); let far = 0, lean = 0;
  for (let L = 44; L < 60; L += 0.25) { const o = I.solve({ ...s, L: { m: L } }); if (o.down) break; far = Math.max(far, o.x / (s.hA - o.y)); lean = Math.max(lean, o.lean); ok("skate block across", 2 * Math.sin(o.lean * rad), Math.cos(o.turnAt[1] * rad), 1e-3); ok("skate block up", o.ropes.m.T * (2 * Math.cos(o.lean * rad) + Math.sin(o.turnAt[1] * rad)), 100 * G, 2e-3); }
  ok("skate block leans to 30° at the most", lean <= 30.05 && lean > 28, true); ok("and goes 0,577 of the height", far, 1 / Math.sqrt(3), 0.03);
}

/* ---------- measured ---------- */
/* bergundsteigen 3/05: a span of 25 m, 80 kg, static 11 mm pulled to 3 kN: 1,5 m and 3,3 kN; on two ropes 0,8 m and 3,1 kN in each */
{
  const s = { ...base("trolley", { D: 25, hA: 10, hB: 10, mass: 80, left: false, right: false, from: 12.5 }), L: { m: 25 / (1 + I.strain(3)) } }, o = I.solve(s, 1), q = I.solve(s, 2);
  ok("bergundsteigen: one rope sags", 10 - o.y, 1.5, 0.15); ok("bergundsteigen: one rope pulls", o.ropes.m.T, 3.3, 0.35); ok("two ropes sag", 10 - q.y, 0.8, 0.06); ok("two ropes pull", q.ropes.m.T, 3.1, 0.15);
  /* the same line in the trolley tab, which also knows the weight of the rope */
  const z = { ...Z.DEFAULTS, D: 25, hA: 10, hB: 10, dip: 0, cable: "static", T: 3 }, l = Z.Line(z, 80).solve(12.5), l1 = Z.Line(z, 80, 1).solve(12.5); ok("as in the trolley tab, two ropes", q.y, l.y, 0.03); ok("as in the trolley tab, one rope", o.y, l1.y, 0.03); ok("its tension", q.ropes.m.T, l.T / 2000, 0.04);
  /* Petzl: the pull on the anchor grows by 100–130 % of the weight, started at 1–2 kN, one person of 85 kg */
  for (const T0 of [1, 1.5]) { const p = I.solve({ ...s, mass: 85, L: { m: 25 / (1 + I.strain(T0)) } }, 1); ok("Petzl: what a person adds at " + T0, (p.ropes.m.T - T0) / (85 * G), 1.3, 0.2); } /* on a loose rope the curve is stiffer than the ropes they had: more force, less sag */
}
ok("3:1 through an I'D", I.GAIN[3], 2.197, 1e-9); ok("strain and pull are one curve", I.pull(I.strain(4.4)), 4.4, 1e-9);

/* ---------- the losses of the pulleys ---------- */
for (const e of [97, 91, 71, 42]) { ok("efficiency at 180°", I.left(e, Math.PI), e / 100, 1e-6); ok("nothing is lost without a turn", I.left(e, 0), 1, 1e-6); ok("less at a smaller turn", I.left(e, 1) > I.left(e, 2), true); }
{ const s = { ...I.defaults("trolley"), left: false, right: false }; let far = 0; for (const eta of [42, 65, 71, 91, 95, 97]) { const r = I.roll({ ...s, eta }); ok("a better pulley rolls farther " + eta, r.turns[0] >= far, true); far = r.turns[0]; ok("it rests where the slope no longer moves it", r.rest >= r.zone[0] - 0.1 && r.rest <= r.zone[1] + 0.1, true); }
  /* without losses it would come as high as it was let go */
  const r = I.roll({ ...s, eta: 99 }); ok("energy of the roll", I.heightAt(s, r.turns[0]), I.heightAt(s, 2), 0.12); }
/* a slack second contour: the first one carries all, then the other one */
{ const s = { ...I.defaults("cross"), loose: true, spare: 0.3 }, one = I.solve({ ...s, two: false }), q = I.solve(s), b = I.solve(I.rest(s), 1); ok("the slack contour carries nothing", q.ropes.l.T, one.ropes.l.T, 1e-9); ok("and catches lower", b.height < q.height - 0.25, true); }
/* ---------- friction keeps the pulley off its balance ---------- */
for (const [sys, k] of [["guy", "r"], ["skate", "m"], ["tri", "r"]]) for (const eta of [97, 71, 42]) {
  const d = { ...I.defaults(sys), eta, two: false }, up = I.run(d, { [k]: d.L[k] - 0.8 }), o = I.solve(up), e = o.even, say = " " + sys + " " + eta;
  ok("hauled, the pulley stays off the balance" + say, o.shift > 0.01, true); const near = o.ropes[k].T, far = sys === "skate" ? o.upT : o.far; ok("the descender side is the tighter one" + say, near > far, true);
  if (eta === 97) ok("with a good pulley by little" + say, o.shift < 0.15, true);
  /* in two steps or in one: the same place; hauled and paid out again: not the same one */
  const b = I.solve(I.run(I.run(d, { [k]: d.L[k] - 0.3 }), { [k]: d.L[k] - 0.8 })); ok("in two steps the same x" + say, b.load[0], o.load[0], 5e-3); ok("in two steps the same y" + say, b.load[1], o.load[1], 5e-3);
  const back = I.solve(I.run(up, { [k]: d.L[k] })); ok("paid out again the rope is slacker at the descender" + say, back.ropes[k].T < near, true);
  ok("shaken it goes to the balance" + say, I.solve({ ...up, h0: undefined }).load[0], e.load[0], 1e-6);
}
/* the force on the guy: 2·T·sin(turn / 2), the same as the tension at 60° */
{ const s = I.place(base("guy", { D: 20, hA: 9, hB: 9 }), 10, 1.9), o = I.solve(s); ok("the pulley multiplies", o.pulleys.P.T / o.far, 2 * Math.sin(o.turn / 2 * rad), 2e-3); ok("the guy carries it", o.ropes.l.T, o.pulleys.P.T, 2e-3); }
/* everything let go: the pulley does not stay in the air */
{ const o = I.solve(I.run(I.defaults("guy"), { l: 12, r: 14 })); ok("slack ropes let the pulley down to the load", o.hang, I.KNOT, 0.02); ok("on the ground", o.down, true); }
/* ---------- a trolley past the middle without its rope ---------- */
{ const d = I.defaults("trolley"), s = I.place({ ...d, left: false, right: false }, 14, 6), o = I.solve(s), g = o.grip, t = I.solve(I.place(d, 14, 6));
  ok("it stays where it was put", o.load[0], 14, 1e-9); ok("pulled to the middle", g.side === "l", true); const keys = p => I.issues(I.place({ ...d, left: false, right: false, ...p }, 14, 6)).map(i => i.key);
  /* what pulls along the rope: what the control rope has to hold, seen along the way of the trolley */
  const slope = (I.heightAt(s, 14.01) - I.heightAt(s, 13.99)) / 0.02, b = [20 - o.x, 9 - o.y], along = (b[0] + b[1] * slope) / Math.hypot(...b) / Math.hypot(1, slope); ok("the pull and the control rope", g.pull, t.ropes.r.T * t.n * along, 0.02);
  ok("light: hands are enough", keys({}).includes("grip"), true); ok("heavier: it rolls", keys({ mass: 240 }).includes("rolls"), true); ok("a carabiner holds more", I.solve({ ...s, eta: 42 }).grip.fric > 5 * g.fric, true);
  const one = I.place({ ...d, right: false }, 14, 6), was = I.solve(one).load[0], q = I.run(one, { l: one.L.l - 2 }); ok("the rope it has takes it along", I.solve(q).load[0] < was - 0.5, true); }
/* ---------- the trolley is held by its friction when a control rope is paid out (20.12.2026) ---------- */
{ const pay = (eta, d) => { const a = I.place({ ...I.defaults("trolley"), eta }, 8, 6); return I.run(a, { l: a.L.l + d, r: a.L.r + d }); }, at = (eta, d) => I.solve(pay(eta, d));
  ok("a carabiner stays where it is", at(42, 2.5).x, 8, 0.02); ok("a pulley goes after the rope", at(95, 0.5).x, 8.52, 0.05); ok("and stops before the middle", at(95, 4).x, 9.09, 0.1); ok("without friction it would be in the middle", at(95, 4).even.x, 10, 0.02);
  const o = at(95, 4), s = pay(95, 4), slope = (I.heightAt(s, o.x + 0.01) - I.heightAt(s, o.x - 0.01)) / 0.02, g = I.grip({ ...s, from: o.x }); ok("it stands where the slope pulls as much as the axle holds", g.pull, g.fric, 0.01); ok("the slope is there", slope < 0, true);
  ok("steep: even a carabiner rolls off when nothing holds it", I.solve((a => I.run(a, { l: a.L.l + 30, r: a.L.r + 30 }))(I.place({ ...I.defaults("trolley"), eta: 42 }, 0.8, 6))).x > 1, true);
  const held = pay(42, 2.5), back = I.solve(I.run(held, { l: held.L.l - 3.5 })); ok("the rope on its side brings it back", back.x < 7.2, true); ok("hauling takes the friction as well", back.ropes.l.T > I.solve(I.place(I.defaults("trolley"), back.x, back.y)).ropes.l.T, true);
  const fix = I.advise(held).find(i => i.key === "stuck"); ok("said, with a way out", I.solve(fix.fixes[0].to).x, 10, 0.02); ok("put by hand it is in balance", I.place(held, 8, 6).x0 === undefined, true); }
/* ---------- a skate block cannot be dragged tighter than the descender is made for (20.12.2026) ---------- */
for (const mass of [60, 100, 250]) for (const [x, y] of [[0, 12], [0, 40], [10, 12], [-5, 11], [10, 1]]) { const o = I.solve(I.place({ ...I.defaults("skate"), mass }, x, y)); ok(`skate dragged to ${x} ${y}, ${mass} kg`, o.ropes.m.T <= I.LIMITS.STIFF && !o.near, true); }
ok("a very heavy load still hangs where it is put", I.solve(I.place({ ...I.defaults("skate"), mass: 500, two: false }, 3, 6)).y, 5.9, 0.2);
/* ---------- into the pull out of the plane ---------- */
for (const [from, loose] of [["trolley", "g"], ["cross", "g"], ["guy", "l"]]) { const d = I.defaults(from), o = I.solve(d), c = I.convert(d, "tri"), q = I.solve(c.to); ok("the load stays, from " + from, c.kept, true); ok("the rope not in use is slack, from " + from, q.ropes[loose].T, 0, 1e-3); ok("which one", c.loose === loose, true); if (from === "guy") { ok("the guy is the guy", q.ropes.g.T, o.ropes.l.T, 5e-3); ok("the working rope the working rope", q.ropes.r.T, o.ropes.r.T, 5e-3); } }
/* ---------- three dimensions ---------- */
{
  const d = I.defaults("tri"), V = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a), un = a => a.map(v => v / len(a));
  /* with the guy slack it is the plane cross haul */
  const f = I.solve({ ...d, L: { ...d.L, g: 50 } }), c = I.solve({ ...I.defaults("cross"), L: { l: d.L.l, r: d.L.r } }); ok("no guy: the plane system, x", f.x, c.x, 5e-3); ok("y", f.y, c.y, 5e-3); ok("z", f.z, 0, 5e-3);
  let got = 0; for (let i = 0; i < 150; i++) {
    const s0 = { ...d, D: U(5, 30), hA: U(8, 30), hB: U(8, 30), zC: U(2, 15), hC: U(3, 25), mass: U(50, 200), two: R() < 0.5 }; s0.xC = U(0.2, 1) * s0.D; const P = [U(0.2, 0.8) * s0.D, U(0.2, 0.6) * Math.min(s0.hA, s0.hB) + 1.6, U(0.05, 0.6) * s0.zC], s = I.place(s0, ...P); if (s === s0) continue;
    const o = I.solve(s), { A, B, C } = I.anchors3(s), T = k => o.ropes[k].T * o.n, W = s.mass * G; if (o.down || o.jam) continue;
    const sum = (...v) => [0, 1, 2].map(i => v.reduce((a, [k, u]) => a + k * u[i], 0)), a = sum([T("l"), un(V(A, o.load))], [T("r"), un(V(o.V, o.load))], [-W, [0, 1, 0]]), b = sum([T("r"), un(V(o.load, o.V))], [T("r"), un(V(B, o.V))], [T("g"), un(V(C, o.V))]);
    ok("balance of the plate in 3D", len(a) / W, 0, 3e-3); ok("balance of the pulley in 3D", len(b) / W, 0, 3e-3); if (len(V(o.load, P)) < 0.02) got++;
  }
  ok("most places in 3D can be had " + got, got > 70, true);
}
/* ---------- another system, the rope for lowering ---------- */
for (const a of Object.keys(I.SYS)) for (const b of Object.keys(I.SYS)) if (a !== b) { const s = I.defaults(a), c = I.convert(s, b); ok(`${a} to ${b}`, c.to.sys === b && c.to.mass === s.mass && Object.values(c.to.L).every(v => v > 0.3) && Object.values(I.solve(c.to).ropes).every(r => r.T < 12), true); }
for (const k of Object.keys(I.SYS)) { const s = I.defaults(k), q = I.lowering(s), o = I.solve({ ...s, L: Object.fromEntries(Object.entries(q).map(([i, v]) => [i, v.now + v.more + 0.02])) }); ok("the rope for lowering reaches the ground: " + k, o.height < 0.05, true); }

/* ---------- at random: the forces are in balance, no place near has less energy, and the way back gives the same place ---------- */
const Phi = e => { if (!(e > 0)) return 0; let a = 0; const N = 400; for (let i = 0; i < N; i++) a += I.pull(e * (i + 0.5) / N) * e / N; return a; };
const energy = (s, c, x, y) => {
  const d = a => Math.hypot(a[0] - x, a[1] - y), { A, B } = I.anchors(s), W = s.mass * G, r = (k, len) => c * s.L[k] * Phi(len / s.L[k] - 1), g = y => y < s.low ? 150 * (s.low - y) ** 2 : 0;
  if (s.sys === "cross") return r("l", d(A)) + r("r", d(B)) + W * y + g(y);
  if (s.sys === "trolley") return r("m", d(A) + d(B)) + (s.left ? r("l", d(A)) : 0) + (s.right ? r("r", d(B)) : 0) + W * y + g(y);
  if (s.sys === "skate") return r("m", 2 * d(A) + d(B)) + W * y + g(y);
  /* the deviation: the best drop of the load for this place of the pulley, by trial */
  let best = Infinity; const e = h => r("l", d(A)) + r("r", d(B) + h) + W * (y - h) + g(y - h), f = s.L.r * (1 + I.strain(W / c)) - d(B);
  for (const h of [f, I.KNOT, y - s.low, y - s.low + 0.005]) if (h >= I.KNOT - 1e-9) best = Math.min(best, e(h));
  for (let h = I.KNOT; h < I.KNOT + 0.4; h += 0.002) best = Math.min(best, e(h));
  return best;
};
/* ---------- the remarks and their buttons ---------- */
const has = (s, k) => I.issues(s).some(i => i.key === k);
for (const sys of Object.keys(I.SYS)) ok("nothing to mend on the default " + sys, I.issues(I.defaults(sys)).every(i => i.level === "minor"), true);
ok("a tight trolley", has(I.place(I.defaults("trolley"), 10, 8.2), "sag"), true); ok("a wide cross haul", has(I.place(I.defaults("cross"), 6, 8.1), "sag"), true); ok("one contour", has({ ...I.defaults("guy"), two: false }, "single"), true);
{ const s = I.defaults("guy"); ok("the knot at the pulley", has({ ...s, L: { ...s.L, r: s.L.r - 3.6 } }, "jam"), true);
  /* over the pulley it is a cross haul: the same place, the same forces */
  for (const y of [7, 7.8, 8.4]) { const a = I.solve(I.place(s, 3.5, y)), b = I.solve(I.place({ ...I.defaults("cross"), D: s.D, hA: s.hA, hB: s.hB }, 3.5, y + I.KNOT)); ok("lifted to " + y, a.load[1], y, 2e-3); ok("guy as in a cross haul", a.ropes.l.T, b.ropes.l.T, 5e-3); ok("working rope as in a cross haul", a.ropes.r.T, b.ropes.r.T, 5e-3); } }
let pressed = 0;
for (let i = 0; i < 200; i++) {
  const sys = Object.keys(I.SYS)[i % 5], s0 = { ...I.defaults(sys), D: U(5, 40), hA: U(8, 30), hB: sys === "skate" ? U(0.5, 4) : U(8, 30), mass: U(50, 280), two: R() < 0.8, men: 1 + Math.floor(R() * 3), gain: [1, 3, 6][i % 3] }, s = I.place(s0, U(0.1, 0.9) * s0.D, U(0.2, 1) * s0.hA), list = I.issues(s);
  for (const q of I.advise(s, list)) for (const f of q.fixes) { pressed++; const now = I.issues(f.to); ok("the button «" + f.text + "» helps " + JSON.stringify(s), !now.some(k => k.key === q.key) && I.score(now) < I.score(list), true); }
  for (const k of Object.keys(I.solve(s).ropes)) { const [a, b] = I.span(s, k); ok("span of a rope " + k, a <= s.L[k] + 1e-9 && b >= s.L[k] - 1e-9 && a > 0.3, true); }
}
ok("buttons were there", pressed > 100, true);
const many = +(process.argv[2] || 1500); let grounded = 0, held = 0, worst = 0, t0 = performance.now();
for (let i = 0; i < many; i++) {
  const sys = Object.keys(I.SYS)[i % 4], s0 = { ...I.defaults(sys), D: U(3, 60), hA: U(5, 60), hB: sys === "skate" ? U(0.5, 4) : U(5, 60), mass: U(30, 280), two: R() < 0.5, low: U(0, 2) };
  if (sys === "trolley") { s0.left = R() < 0.7; s0.right = R() < 0.7; }
  const X = U(0.1, 0.9) * s0.D, Y = U(0.1, 0.95) * Math.min(s0.hA, sys === "skate" ? s0.hA : s0.hB), s = I.place(s0, X, Y), o = I.solve(s), c = s.two ? 2 : 1, say = JSON.stringify({ ...s, gain: 0 });
  if (s === s0) continue;
  if (![o.x, o.y, o.load[0], o.load[1], ...Object.values(o.ropes).map(r => r.T)].every(Number.isFinite)) { ok("numbers " + say, false, true); continue; }
  if (o.down) grounded++; else if (!I.parked(s)) {
    /* the balance, counted from the results and not by the gradient */
    const { A, B } = I.anchors(s), e = p => { const d = Math.hypot(p[0] - o.x, p[1] - o.y); return [(p[0] - o.x) / d, (p[1] - o.y) / d]; }, a = e(A), b = e(B), T = k => o.ropes[k] ? o.ropes[k].T * c : 0, W = s.mass * G;
    const F = sys === "cross" ? [T("l"), T("r"), W] : sys === "trolley" ? [T("m") + T("l"), T("m") + T("r"), W] : sys === "skate" ? [2 * T("m"), T("m"), W] : [T("l"), T("r"), o.jam ? W : T("r")];
    const off = Math.hypot(F[0] * a[0] + F[1] * b[0], F[0] * a[1] + F[1] * b[1] - F[2]) / W; worst = Math.max(worst, off); ok("balance " + say, off, 0, 4e-3);
    if (sys === "guy" && !o.jam) ok("the working rope carries the load " + say, T("r") / W, 1, 2e-3);
    /* the inverse: the place asked for, unless it is out of reach */
    if (sys === "cross" || sys === "guy") { if (Math.abs(o.load[0] - X) < 0.05 && Math.abs(o.load[1] - Math.max(Y, s.low)) < 0.05) held++; }
  }
  if (I.parked(s)) continue;
  const E0 = energy(s, c, o.x, o.y); if (i % 5 === 0) for (let k = 0; k < 8; k++) { const r = 10 ** U(-2, 0); ok("least energy " + say, energy(s, c, o.x + r * Math.cos(k), o.y + r * Math.sin(k)) > E0 - 2e-5 * s.mass * G * s.D, true); }
  /* a longer rope pulls less, and the length for a tension gives this tension */
  if (i % 10 === 0) { const k = Object.keys(o.ropes)[0], more = I.solve({ ...s, L: { ...s.L, [k]: s.L[k] * 1.01 } }); ok("longer pulls less " + say, more.ropes[k].T <= o.ropes[k].T + 1e-3, true); const L = I.lengthFor(s, k, 2); if (L) ok("length for 2 kN " + say, I.solve(I.run(s, { [k]: L })).ropes[k].T, 2, 0.05); }
}
/* control from below: the pulley at the anchor carries T·√(2 − 2·sin), the haul grows by its loss, the ropes and the place stay as they were */
for (const sys of I.BELOW) {
  const s = base(sys), o = I.solve(s), q = I.solve({ ...s, below: true }), A = I.anchors(s).A;
  ok(`${sys}: the place does not change from below`, Math.hypot(q.x - o.x, q.y - o.y), 0, 1e-9);
  for (const [k, r] of Object.entries(q.redir)) {
    const p = sys === "tri" ? null : sys === "guy" || sys === "trolley" ? [o.x, o.y] : o.load, at = I.anchors(s)[r.at], sin = p ? (p[1] - at[1]) / Math.hypot(p[0] - at[0], p[1] - at[1]) : Math.cos(r.turn * rad);
    ok(`${sys}/${k}: force on the pulley at the anchor`, r.T, q.ropes[k].T * Math.sqrt(2 - 2 * sin), 1e-6);
    ok(`${sys}/${k}: turn of the rope`, Math.cos(r.turn * rad), sin, 1e-9);
    ok(`${sys}/${k}: the haul grows by the loss of the pulley`, q.haul[k] * r.k, o.haul[k], 1e-9);
    ok(`${sys}/${k}: straight down: turn 90°..180°`, r.turn >= 90 - 1e-9 && r.turn <= 180, true);
  }
  if (sys !== "trolley") ok(`${sys}: the anchor holds the pulley`, q.anchors.A, q.redir[Object.keys(q.redir).find(k => q.redir[k].at === "A")].T, 1e-9);
  ok(`${sys}: off by default`, !o.redir && !s.below, true);
  const need = I.lowering({ ...s, below: true }), was = I.lowering(s), k = Object.keys(q.redir)[0];
  ok(`${sys}: rope for lowering grows by the height of the anchor`, need[k].all - was[k].all, { A: s.hA, B: s.hB, C: s.hC }[q.redir[k].at], 1e-9);
}
{ const s = base("cross", { below: true, eta: 97 }), o = I.solve(s), r = o.redir.l; ok("pulley under a rope straight down to the load takes twice", I.left(97, Math.PI), 0.97, 1e-9); ok("cross: below with a 97 % pulley", r.k, I.left(97, r.turn * rad), 1e-12); }
ok("most places can be had", held / (many / 2) > 0.5, true);
/* the review of 23.12.2026: out of reach, the load goes to the reachable place nearest to the one asked for, not to the first one lower */
{ const t = I.place({ ...I.defaults("tri"), D: 18.7, hA: 13, hB: 9.2, xC: 6.3, zC: 10.1, hC: 11.3 }, 14.99, 6.19, 0.48), o = I.solve(t); ok("off plane out of reach: as high as asked, in the plane of A and B", o.load[1], 6.19, 0.01); ok("off plane out of reach: moved 0,48 m aside, not 1,8 m down", Math.hypot(o.load[1] - 6.19, o.load[2] - 0.48), 0.48, 0.01); }
{ let worse = 0; for (let i = 0; i < 60; i++) { const r = k => ((i * 7919 + k * 104729) % 1000) / 1000, s = { ...I.defaults("tri"), D: 10 + 15 * r(1), hA: 6 + 8 * r(2), hB: 6 + 8 * r(3), xC: 2 + 10 * r(4), zC: 3 + 8 * r(5), hC: 4 + 8 * r(6) }, P = [s.D * (0.2 + 0.6 * r(7)), 2 + 6 * r(8), 0.2 + 2 * r(9)], t = I.place(s, ...P), o = I.solve(t); if (o.down || o.near) continue;
  const miss = Math.hypot(o.load[1] - P[1], o.load[2] - P[2]); for (const z of [P[2], P[2] / 2, 0]) { const q = I.solve(I.place(s, P[0], P[1], z)); if (!q.down && Math.hypot(q.load[1] - P[1], q.load[2] - P[2]) < miss - 0.05) worse++; } }
  ok("off plane: no nearer place asked another way", worse, 0, 0); }
console.log(`ind unit: ${n - bad} of ${n}; buttons ${pressed}; random ${many}, on the ground ${grounded}, worst balance ${worst.toExponential(1)}, ${((performance.now() - t0) / many).toFixed(1)} ms each`);
process.exit(bad ? 1 : 0);
