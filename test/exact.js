"use strict";
/* The highline of this library against the calculator page itself: random lines the page counted when the model was copied (model/fixtures.json), all digits.
   The page and the library run the same code, so the difference must be nothing but the last digits of another version of Node. */
const H = require("../dist/height-physics.js"), { cases } = require("../model/fixtures.json"), { DATA, HL } = H.engines, TOL = 1e-9;
const id = k => k.startsWith("avg|") ? "avg:" + k.slice(4) : "bun:" + Object.keys(DATA.bun).find(b => k === "Amortiguador|" + DATA.bun[b].name);
let n = 0, bad = 0, worst = 0;
const same = (name, got, want) => { n++; const d = Math.abs(got - want) / Math.max(1, Math.abs(want)); worst = Math.max(worst, d); if (!(d <= TOL)) { if (bad++ < 20) console.log("OFF", name, got, "instead of", want); } };
const both = (name, got, want) => { same(name + " min", got.min, Math.min(...want)); same(name + " max", got.max, Math.max(...want)); };
cases.forEach(({ x, res }, i) => {
  const r = H.highline({ tension_kN: +x.pre, mass_kg: +x.mass, bounce_m: +x.bounce, position_pct: x.pos, dynamicLeash: x.dyn,
    segments: x.segs.map(s => ({ length_m: +s.len, main: s.mains ? s.mains.map(p => ({ material: id(p.mat), length_m: +p.len })) : id(s.main), backup: s.back === "=" ? "same" : s.back === "-" ? "none" : id(s.back), backupExtra_pct: +s.extra })) });
  const name = "line " + i;
  if (res.some(q => !q)) { n++; if (r.ok) { bad++; console.log("OFF", name, "the page refuses it"); } return; }
  if (!r.ok) { bad++; console.log("OFF", name, JSON.stringify(r.errors)); return; }
  const o = r.result, fall = (at, got, f) => { both(at + " anchor", got.anchor_kN, res.map(q => f(q).anchor)); both(at + " person", got.person_kN, res.map(q => f(q).leash)); both(at + " depth", got.depth_m, res.map(q => f(q).sag)); };
  both(name + " standing anchor", o.standing.anchor_kN, res.map(q => q.force.anchor)); both(name + " standing depth", o.standing.depth_m, res.map(q => q.stand.sag));
  fall(name + " leash fall", o.leashFall, q => q.leash); fall(name + " leash fall from a bounce", o.leashFallFromBounce, q => q.leashBounce);
  for (const b of o.mainBreaks) { fall(`${name} main ${b.segment}`, b.standing, q => q.cut[b.segment].stand); fall(`${name} main ${b.segment} from a bounce`, b.fromBounce, q => q.cut[b.segment].bounce); }
  n++; if (o.mainBreaks.length !== res[0].cut.filter(Boolean).length) { bad++; console.log("OFF", name, "number of breaks"); }
  if (res[0].all) fall(name + " all mains", o.allMainsBreak.standing, q => q.all.stand);
  both(name + " wind", o.wind.extraAnchor_kN, res.map(q => q.wind)); both(name + " own sag", o.line.emptySag_m, res.map(q => q.emptySag));
  /* the page takes the rise of the force from standing on the stiffer webbing (q.force): the library from standing on the same one (q.stand) */
  if (o.leashFall.onset_g_per_s) both(name + " onset", o.leashFall.onset_g_per_s, res.map(q => HL.onsetOf({ mass: +x.mass }, q.leash, q.stand)));
  for (const b of o.backup) both(`${name} backup ${b.segment}`, b.tightFrom_kN, res.map(q => q.backup[b.segment].limit));
});
console.log(`exact: ${cases.length} lines, ${n - bad} of ${n} values the same as on the page, largest difference ${worst.toExponential(1)}`);
process.exit(bad ? 1 : 0);
