"use strict";
/* The trolley against answers known beforehand. node calc/zip/tests/unit.js */
const Z = require("../engine.js"), M = require("../model.js"), P = require("../../phys.js"), G = P.G;
/* cables that are not in the list any more but stand in the papers these tests compare with; one line each */
Object.assign(Z.CABLES, { s8: Z.steel("8", 8, 257, 43.6), s16: Z.steel("16", 16, 1020, 161), s19: Z.steel("19", 19, 1450, 228), hm13: { ...Z.rope("hmpe", "13", 12.7, 1) }, one: Z.rope("static", "one", 10.5, 1) });
{ const c = Z.CABLES.hm13; c.gm *= 4; c.mbs *= 4; c.pts = c.pts.map(([F, e]) => [F * 4, e]); }
let n = 0, bad = 0;
const ok = (name, got, want, tol) => { n++; const pass = typeof want === "boolean" ? got === want : Math.abs(got - want) <= tol; if (!pass) { bad++; console.log("FAILED", name, "got", got, "want", want, "±", tol); } };
const set = p => ({ ...Z.DEFAULTS, brake: "none", bStart: 5, bTravel: 1, ...p });
/* without air and rolling, on demand */
const bare = f => { const keep = P.RHO; P.RHO = 0; try { return f(); } finally { P.RHO = keep; } };

/* the cable */
{
  /* a piece of a catenary y = a·cosh(x/a) over 100 m with a = 100 and 400 m: its length against the parabola of arc() */
  for (const a of [110, 400]) { const x0 = 20, x1 = 120, w = 5, len = a * (Math.sinh(x1 / a) - Math.sinh(x0 / a)), h = a * (Math.cosh(x1 / a) - Math.cosh(x0 / a)), f = a * Math.cosh(x0 / a) + h / 2 - a * Math.cosh((x0 + x1) / 2 / a); void f; ok("catenary " + a, Z.arc(100, h, w * a, w) / len, 1, 0.002); }
  const c = Z.CABLES.s12, e = Z.empty(c, 100, 0, 5000), w = c.gm / 1000 * G;
  ok("sag of an empty level cable w·L²/8H", e.sag, w * 1e4 / 8 / e.H, 1e-9); ok("tension at the anchor", Math.hypot(e.H, w * 50), 5000, 0.1);
  ok("strain of steel", Z.strainOf(c)(10000), 10000 / (100e9 * 0.576 / 7850 / 1.03), 1e-9);
  /* 1 kN in the middle of 10 m with 1 m of sag pulls 2,55 kN (RopeLab): the triangle F/2 : sag/side, here with the sag that comes out */
  const s = set({ D: 10, hA: 5, hB: 5, dip: 0, cable: "one", T: 1 }), q = Z.Line(s, 1000 / G).solve(5), tri = y => 0.5 * Math.hypot(5, y) / y;
  ok("RopeLab: 2,55 kN", tri(1), 2.55, 0.005); ok("force by the triangle", q.T / 1000 / tri(5 - q.y), 1, 0.005);
  /* the sum over a stiff tight cable: (W·L/4 + w·L²/8)/H */
  const t = set({ D: 200, hA: 30, hB: 30, cable: "s16", T: 60 }), r = Z.Line(t, 100).solve(100), w16 = 1.02 * G;
  ok("sag in the middle by the formula", 30 - r.y, (100 * G * 200 / 4 + w16 * 4e4 / 8) / r.T, 0.02);
  /* the length without load stays the same wherever the person is */
  const L = Z.Line(t, 100), a1 = L.solve(40), a2 = Z.Line(t, 100).slow(40); ok("fast and sure solver", a1.y, a2.y, 1e-4); ok("fast and sure tension", a1.T / a2.T, 1, 1e-5);
  ok("heavier sinks deeper", Z.Line(t, 120).solve(90).y < Z.Line(t, 60).solve(90).y, true);
}
/* the ride on a very tight light cable is a ride on a slope */
bare(() => {
  const s = set({ D: 300, hA: 63, hB: 3, cable: "hm13", T: 130, mu: 0 }), tr = Z.track(s, 80, 161), r = Z.ride(s, tr, 79.5, 0), y0 = tr.p[0].y, y1 = tr.p.at(-1).y, sin = (y0 - y1) / Math.hypot(296, y0 - y1);
  ok("speed at the end √(2gh)", r.v, Math.sqrt(2 * G * (y0 - y1)), 0.15); ok("time on a slope", r.t, Math.sqrt(2 * Math.hypot(296, y0 - y1) / (G * sin)), 0.25);
  const mu = Z.ride({ ...s, mu: 5 }, tr, 79.5, 0); ok("rolling takes μ·cos of the way", mu.v, Math.sqrt(2 * G * (y0 - y1 - 0.05 * 296)), 0.2);
  /* a loose steel cable: the energy comes back */
  const d = set({ mu: 0 }), td = Z.track(d, 80.5, 241), rd = Z.ride(d, td, 80, 0), h = td.p[0].y - td.p.at(-1).y, dT = td.p.at(-1).T - td.p[0].T; void dT;
  ok("energy on a loose cable", rd.v ** 2 / 2 / G, h, 0.35);
});
/* terminal speed: m·g·sin = ½ρ·CdA·v² */
{
  const s = set({ D: 3000, hA: 1200, hB: 3, cable: "hm13", T: 30, mu: 0.1, trolley: "own" }), tr = Z.track(s, 80.5, 161), r = Z.ride(s, tr, 80, 0), q = Z.look(tr, 1500), v = Math.sqrt(2 * 80.5 * q.pull * 1 / (P.RHO * Z.area("sit", 80)));
  const at = Z.ride(s, tr, 80, 0, { until: 1500 }); ok("terminal speed on a long slope", at.v / v, 1, 0.03); ok("arrives", r.out === "end", true);
}
/* brakes on a level straight piece: m·v/c, v·√(m/k), v²·m/2F */
bare(() => {
  const s = set({ D: 200, hA: 50, hB: 50, cable: "hm13", T: 140, mu: 0.0001, bStart: 100, bTravel: 98 }), tr = Z.track(s, 100, 161), flat = { ...tr, p: tr.p.map(p => ({ ...p, pull: 0, bend: 0, dy: 0 })) }, go = (brake, k, v) => Z.ride({ ...s, brake }, flat, 100, k, { x: 100, v });
  ok("magnet: m(v − creep)/c", go("magnet", 50, 10).into, 100 * (10 - Z.CREEP) / 50, 0.1); ok("spring: v√(m/k)", go("spring", 100, 10).into, 10, 0.1); ok("friction: mv²/2F", go("rub", 500, 10).into, 10, 0.1);
  ok("friction in G", go("rub", 500, 10).dec, 500 / 100 / G, 0.002); ok("spring pushes most at the end", go("spring", 100, 10).dec, 10 * 100 / 100 / G, 0.01);
  /* the twice heavier one needs twice the way in a magnet and √2 in a spring */
  const two = { ...flat, M: 200 }; ok("magnet, twice the weight", Z.ride({ ...s, brake: "magnet" }, two, 200, 50, { x: 100, v: 10 }).into / go("magnet", 50, 10).into, 2, 0.03); ok("spring, twice the weight", Z.ride({ ...s, brake: "spring" }, two, 200, 100, { x: 100, v: 10 }).into / go("spring", 100, 10).into, Math.SQRT2, 0.02);
});
/* the line of Vladić and others (2020): 1467 m, 99 m down, 16 mm cable, 62,5 kN across: persons of 50–150 kg sitting did not arrive */
for (const m of [50, 100, 150]) { const s = set({ D: 1467, hA: 104, hB: 5, dip: 0, cable: "s16", T: 63.5, ...M.trolleyPatch("big") }), r = Z.ride(s, Z.track(s, m + 2.5), m, 0); ok(`Vladić ${m} kg stops on the way`, r.out === "stop" && r.x > 900 && r.x < 1400, true); }
/* known big lines: the announced speed within a third (pose, wind and tension are not published) */
for (const [name, D, h, pose, v] of [["ZipFlyer Nepal", 1850, 600, "sit", 120], ["Stoderzinken", 2500, 700, "sit", 115], ["Monster Puerto Rico", 2530, 380, "prone", 150]]) { const s = set({ D, hA: h + 10, hB: 10, dip: 0, cable: "s19", T: 110, pose, ...M.trolleyPatch("big") }), r = Z.ride(s, Z.track(s, 92), 90, 0); ok(name, r.top * 3.6 / v, 1, 0.34); }
/* the settings */
{
  const d = M.read({}); ok("the default line is right", d.ok, true); const o = M.evaluate(d.s), l = M.issues(o);
  ok("nothing yellow or red on it", l.every(i => i.level === "minor"), true); ok("the weights ride alike, km/h", Math.abs(o.riders[2].top - o.riders[0].top) * 3.6, 0, 3); ok("all stop in the brake", o.riders.every(r => r.got && r.out === "stop"), true);
  ok("heaviest uses 85 % of the travel", o.riders[2].into / d.s.bTravel, 0.85, 0.03);
  for (const [p, k] of [[{ D: "" }, "D"], [{ D: "3001" }, "D"], [{ T: "0,5" }, "T"], [{ T: "150" }, "T"], [{ hA: "300" }, "hA"], [{ mMin: "130" }, "mMax"], [{ bTravel: "26" }, "bTravel"], [{ bStart: "100" }, "bStart"], [{ bStart: "2" }, "bStart"], [{ mass: "1e3" }, "mass"], [{ sf: "-3" }, "sf"]]) {
    const r = M.read(p); ok("error at " + k + " " + JSON.stringify(p), !!r.err[k], true); if (r.mend[k] !== undefined) ok("its remedy " + JSON.stringify(p), !!M.read({ ...p, [k]: r.mend[k] }).err[k], false);
  }
  ok("comma and minus", M.num("−2,5"), -2.5, 0); ok("not a number", Number.isNaN(M.num("2.5.1")), true);
  const key = (p, k) => M.issues(M.evaluate(M.read(p).s)).some(i => i.key === k && i.level !== "minor");
  ok("no brake on a slope: hit", key({ brake: "none", hA: 30 }, "hit"), true); ok("too low: stall", key({ hA: 5 }, "stall"), true); ok("tight thin cable: strength", key({ cable: "s8", T: 15 }, "sf"), true); ok("low landing: ground", key({ hB: 1 }, "clear"), true);
  ok("small trolley fast", key({ ...M.trolleyPatch("small"), hA: 90, T: 8, brake: "none" }, "fast"), true); ok("thick cable: trolley", key({ cable: "s16" }, "fit"), true); ok("friction on a rope", key({ cable: "static", brake: "rub", T: 3 }, "heat"), true); ok("a carriage for steel on a rope", key({ cable: "static", T: 3, ...M.trolleyPatch("big") }, "fit"), true);
  /* sums that go straight to the page */
  ok("strength with the ends", o.sf, 90.7 * 0.8 / o.force, 1e-9); ok("area of a person of 160 kg", Z.area("sit", 160), 0.35 * 2 ** (2 / 3), 1e-9); ok("area at 80 kg", Z.area("sit", 80), 0.35, 1e-9);
  { const r = o.riders[2], p = r.track.p.filter(p => p.x >= 6 && p.x <= 147).map(p => p.y - 1.5 - Z.ground(d.s, p.x)); ok("room to the ground", r.clear, Math.min(...p), 1e-9); ok("the hollow in the middle", Z.ground(d.s, 75), -8, 1e-9); }
  { const e = M.read({ need: M.num(String(o.riders[2].clear + 0.3)) }); ok("less room than asked for", M.issues(M.evaluate(e.s)).some(i => i.key === "clear"), true); }
  for (const brake of ["magnet", "spring", "rub"]) { const q = M.evaluate(M.read({ brake }).s); ok("85 % of the travel: " + brake, q.riders[2].into / 25, 0.85, 0.015); }
  /* a steep heavy cable: the strain goes by the mean tension, the length with the person is that without */
  { const t = M.read({ D: 1000, hA: 800, hB: 5, dip: 0, cable: "s16", T: 60, bStart: 40, bTravel: 30 }).s, c2 = Z.CABLES.s16, w = 1.02 * G, q = Z.Line(t, 100).solve(500), e = Z.empty(c2, 1000, 795, 60000), half = (l, h, T) => { let H = T; for (let i = 0; i < 50; i++) { const ww = w * Math.hypot(l, h) / l; H = T / Math.hypot(1, h / l - ww * l / (2 * H)); } return Z.arc(l, h, H, w) / (1 + (T + w * h / 2) / c2.EA); };
    ok("length kept on a steep line", half(500, 800 - q.y, q.T) + half(500, 5 - q.y, q.T), e.L0, 0.002); }
  { const t = set({ D: 400, hA: 304, hB: 4, dip: 0, cable: "hm13", T: 100, mu: 0 }), tr = Z.track(t, 100, 161), r = bare(() => Z.ride(t, tr, 100, 0)), L = Math.hypot(396, tr.p[0].y - tr.p.at(-1).y); ok("time on a steep slope", r.t, Math.sqrt(2 * L * L / (G * (tr.p[0].y - tr.p.at(-1).y))), 0.1); }
  /* cold: 20 °C take α·ΔT·EA of a tight cable */
  const c = M.evaluate(M.read({ cable: "s12", T: 12, D: 100, hA: 12 }).s); ok("cold tightens by almost α·ΔT·EA", c.cold - 12, 12e-6 * 20 * Z.CABLES.s12.EA / 1000, 0.25);
  /* the waves (studies/waves.js, 19.12.2026): chain / balance */
  for (const [p, m, q] of [[{}, 120, 1.33], [{}, 80, 1.21], [{}, 40, 1.06], [{ T: 1.5, hA: 18 }, 120, 1.82], [{ T: 5 }, 120, 1.014], [{ cable: "s16", T: 4 }, 120, 1.125]]) { const s = set({ hA: 16, hB: 3, dip: 6, ...p }), r = Z.ride(s, Z.track(s, m + s.tm), m, 0); ok("waves " + JSON.stringify(p) + m, 1 + Z.bounce(s, m + s.tm, r.top), q, 0.12); }
}
/* the sag and the tension are one thing told twice */
{ const c = Z.CABLES.s12; for (const [D, h, T] of [[150, 13, 2000], [400, -20, 9000], [50, 0, 1500]]) ok("tension from the sag " + D, Z.tensionFor(c, D, h, Z.empty(c, D, h, T).sag), T, 0.5); }
/* two ropes */
{
  const p = { D: 25, hA: 10, hB: 10, dip: 0, brake: "none", bStart: 5, bTravel: 1 }, s = set({ ...p, cable: "static", T: 3 }), two = Z.Line(s, 80).solve(12.5), one = Z.Line(s, 80, 1).solve(12.5);
  /* bergundsteigen 3/05: 25 m, 80 kg, static 11 mm, 3 kN before: 1,5 m and 3,3 kN on one rope, 0,8 m and 3,1 kN in each of two */
  ok("bergundsteigen: sag on one", 10 - one.y, 1.5, 0.15); ok("bergundsteigen: pull on one", one.TA / 1000, 3.3, 0.35); ok("bergundsteigen: sag on two", 10 - two.y, 0.8, 0.05); ok("bergundsteigen: pull in each of two", two.TA / 2000, 3.1, 0.15);
  /* two ropes with a person are one rope with half of the person */
  const half = Z.Line(set({ ...p, cable: "one", T: 3 }), 40).solve(12.5); ok("two ropes share alike", two.y, half.y, 1e-5); ok("and pull alike", two.T / 2, half.T, 0.1);
  /* a rope breaks: the energy at the lowest point is that at the start: M·g·drop = work of the rope left, here summed finely */
  const q = Z.snap(s, 80, 12.5), L = Z.Line(s, 80, 1); L.slow(12.5); let W = 0, T = two.T / 2; const N = 2000, dy = (q.y0 - q.y) / N; for (let i = 0; i < N; i++) { const h = L.hold(12.5, q.y0 - (i + 0.5) * dy, T); T = h.T; W += h.F * dy; }
  ok("energy of the drop", W / (80 * G * (q.y0 - q.y)), 1, 0.002); ok("the drop goes on past the new balance", q.y < q.still && q.still < q.y0, true); ok("no more than 2 G on a line that was half loaded", q.g > 1.2 && q.g < 2.2, true);
  const held = L.hold(12.5, one.y, one.T); ok("held at the balance: the weight", held.F, 80 * G, 0.5); ok("held at the balance: the tension", held.T, one.T, 0.5);
  const o = M.evaluate(M.read({ cable: "static", eff: 65, T: 3 }).s), st = M.evaluate(M.read({}).s); ok("steel has no second line", st.broken === null && st.lines === 1, true); ok("the force of each rope", o.force < 4 && o.force > 3, true); ok("strength of one rope with its knots", o.sf, 22 * 0.65 / o.force, 1e-9); ok("each trolley has half", o.riders[2].N < 0.75, true);
  ok("a break over the ground", key1({ cable: "static", eff: 65 }, "snap"), true); ok("high enough: no remark", key1({ cable: "static", eff: 65, hA: 40, hB: 27, T: 2 }, "snap"), false);
}
function key1(p, k) { return M.issues(M.evaluate(M.read(p).s)).some(i => i.key === k); }
/* the ground: the ride ends there, with the speed at that place */
{ const s = M.read({ hB: 1, hA: 10 }).s, o = M.evaluate(s, false, true); for (const r of o.riders) { const q = Z.look(r.track, r.x); ok("ends on the ground " + r.m, r.out === "ground" && Math.abs(q.y - r.low - Z.ground(s, r.x)) < 0.05 && r.v > 5 && !r.got, true); ok("the film ends there too " + r.m, r.frames.at(-1).x, r.x, 1e-9); } }
console.log(`unit: ${n - bad} of ${n}`);
process.exit(bad ? 1 : 0);
