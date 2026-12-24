"use strict";
/* The reference values of the calculator (calc/reference.js, copied as model/reference.json): 6 highline cases through highline(), 14 jumps, 6 rides on a trolley and 5 haul systems through the engines, set up as there.
   The tolerances are those of the calculator. */
const H = require("../dist/height-physics.js"), { RJ, RJE, ZIP, ZIPM, IND } = H.engines, REF = require("../model/reference.json"), TOL = REF.tolerance, METRES = new Set(["ff", "low", "sag", "x", "y", "sink", "ran"]), tolOf = k => TOL[k.split(" ")[0]], now = {};
const LINES = {
  "50 m nylon 1,5 kN": { tension_kN: 1.5, dynamicLeash: false, segments: [{ length_m: 50, main: "avg:flat", backupExtra_pct: 8 }] },
  "100 m polyester 2 kN, dynamic leash": { tension_kN: 2, dynamicLeash: true, segments: [1, 2].map(() => ({ length_m: 50, main: "avg:soft", backupExtra_pct: 6 })) },
  "500 m Dyneema 1 kN": { tension_kN: 1, dynamicLeash: false, segments: [1, 2].map(() => ({ length_m: 250, main: "avg:dy", backupExtra_pct: 5 })) },
};
/* reference.js takes the published curve only (stiffness 1): the smaller force and the greater depth of the range */
for (const [k, x] of Object.entries(LINES)) { const r = H.highline({ mass_kg: 80, bounce_m: 1, position_pct: 50, ...x }).result, of = f => ({ leash: f.person_kN.min, anchor: f.anchor_kN.min, sag: f.depth_m.max }); now["hl " + k] = of(r.leashFall); now[`hl ${k}, main cut`] = of(r.mainBreaks[0].standing); }
for (const sys of ["p", "h", "i", "b", "s", "a", "pl"]) {
  const st = RJ.defaults(sys), g = RJ.geometry(st); if (g.errors.length) { now["rj " + sys] = { error: g.errors[0] }; continue; }
  for (const sc of RJ.situations(st).slice(0, 2)) { const r = RJE.run(RJ.config(st, g, { ...sc, h: 1 })), kn = p => Math.max(0, ...Object.entries(r.peaks).filter(([k]) => k.startsWith(p)).map(([, v]) => v / 1000)); now[`rj ${sys} ${sc.id}`] = { G: r.peakG, onset: r.onset, ff: r.freeFall ?? 0, low: -r.lowZ, base: kn("base"), jump: kn("jump"), stop: kn("stop"), sec: kn("sec") }; }
}
for (const [name, x] of Object.entries({ defaults: {}, "steel 12 mm, 300 m, no brake": { D: "300", hA: "40", hB: "10", cable: "s12", T: "12", brake: "none" } })) ZIPM.evaluate(ZIPM.read({ ...ZIP.DEFAULTS, ...x }).s, false, true).riders.forEach((q, i) => { now[`zip ${name}, rider ${i + 1}`] = { T: q.TA, v: q.top, t: q.t, sag: q.sag }; });
for (const sys of Object.keys(IND.SYS)) { const o = IND.solve(IND.defaults(sys)); now["ind " + sys] = { ...Object.fromEntries(Object.entries(o.ropes).map(([k, q]) => ["rope " + k, q.T])), x: o.x, y: o.y }; }
/* a rope that runs through its device when one contour breaks */
for (const [sys, hold] of [["trolley", 2.3], ["cross", 2.3]]) { const s = { ...IND.defaults(sys), mass: 250, slip: true, hold }, k = IND.shock(s); now["ind slip " + sys] = { sink: k.sink, ran: Math.max(...Object.values(k.slid)), peak: Math.max(...Object.values(k.q.ropes).map(q => q.T)) }; }
let bad = 0, worst = 0, at = "";
for (const [id, want] of Object.entries(REF.values)) for (const [k, w] of Object.entries(want)) {
  const g = now[id]?.[k], off = METRES.has(k) ? Math.abs(g - w) : Math.abs(g - w) / Math.max(Math.abs(w), 1e-3), share = off / tolOf(k);
  if (!(off <= tolOf(k))) { bad++; console.log(`OFF  ${id} ${k}: ${g} instead of ${w}`); } if (share > worst) { worst = share; at = `${id} ${k}`; }
}
for (const id of Object.keys(now)) if (!REF.values[id]) { bad++; console.log("NEW ", id); }
console.log(`reference: ${Object.keys(REF.values).length} cases of ${REF.written}, ${bad ? bad + " values off" : "all within tolerance"}; the farthest uses ${(100 * worst).toFixed(0)} % of its tolerance (${at})`);
process.exit(bad ? 1 : 0);
