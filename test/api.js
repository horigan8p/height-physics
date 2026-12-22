"use strict";
/* The interface: units and names, refusals, JSON in and out, no traces left between calls */
const before = Object.getOwnPropertyNames(globalThis).join(), { H, ok, near, J, refuses, sound, done } = require("./check.js");
ok("nothing left among the globals", Object.getOwnPropertyNames(globalThis).join() === before);

/* highline */
const line = H.defaults("highline"), base = sound("highline", H.highline(line)), L = p => H.highline({ ...line, ...p }), seg = p => L({ segments: [{ ...line.segments[0], ...p }] });
ok("the anchors of a person in the middle carry half each, with half of the moving line", near(base.standing.anchorA.vertical_kN.max, base.standing.anchorB.vertical_kN.max, 1e-6) && base.standing.anchorA.vertical_kN.max > 0.39);
ok("a person standing weighs 1 g", near(base.standing.person_g.max, 1, 1e-6));
ok("margins", near(base.leashFall.anchor_kN.withMargin, 1.3 * base.leashFall.anchor_kN.max) && near(base.leashFall.depth_m.withMargin, 4 / 3 * base.leashFall.depth_m.max));
ok("without a backup nothing holds", J(seg({ backup: "none" }).result.noBackup) === "[0]" && seg({ backup: "none" }).result.mainBreaks.length === 0);
{ const f = H.materials().highline.find(m => m.id === "avg:flat"), own = L({ materials: [{ id: "mine", curve: f.curve, weight_g_per_m: f.weight_g_per_m, width_mm: f.width_mm, strength_kN: f.strength_kN }], segments: [{ length_m: 50, main: "mine" }] });
  ok("a material of one's own with the same numbers gives the same", near(own.result.leashFall.anchor_kN.max, base.leashFall.anchor_kN.max, 1e-6)); refuses("it in the next call", seg({ main: "mine" }), "segments[0].main");
  const soft = L({ materials: [{ id: "mine", curve: [[5, 30]] }], segments: [{ length_m: 50, main: "mine" }] }); ok("another curve under the same name is not mixed up with it", soft.ok && soft.result.leashFall.anchor_kN.max < base.leashFall.anchor_kN.max);
  const two = L({ segments: [{ length_m: 50, main: [{ material: "avg:flat", length_m: 25 }, { material: "avg:dy", length_m: 25 }] }] }); ok("pieces: between the two webbings", two.ok && two.result.leashFall.anchor_kN.max > base.leashFall.anchor_kN.max && two.result.leashFall.anchor_kN.max < seg({ main: "avg:dy" }).result.leashFall.anchor_kN.max); }
refuses("a text for a number", L({ mass_kg: "80" }), "mass_kg"); refuses("NaN", L({ mass_kg: NaN }), "mass_kg"); refuses("an unknown name", L({ mass: 80 }), "mass"); refuses("a mass out of range", L({ mass_kg: 5 }), "mass_kg"); refuses("no segments", H.highline({ tension_kN: 1 }), "segments");
refuses("an unknown webbing", seg({ main: "nylon" }), "segments[0].main"); refuses("a line of 1 m", seg({ length_m: 1 }), "segments"); refuses("a bungee as its own backup", seg({ main: "bun:s2" }), "segments[0].backup"); refuses("a falling curve", L({ materials: [{ id: "x", curve: [[2, 5], [1, 6]] }] }), "materials[0].curve[1]");
refuses("a name of the prototype", L({ constructor: 1 }), "constructor"); refuses("nothing at all", H.calculate("highline", null), "(input)"); refuses("another kind", H.calculate("bungee", {}), "kind");

/* zipline */
const Z = sound("zipline", H.zipline({})); ok("the ride: three riders, in order", Z.riders.map(r => r.mass_kg).join() === "40,80,120"); ok("its defaults give the same", J(H.zipline(H.defaults("zipline")).result) === J(Z));
{ const r = sound("zipline on ropes", H.zipline({ span_m: 80, cable: "static", startHeight_m: 22, endHeight_m: 8 })); ok("two ropes: one may break", r.lines === 2 && r.ropeBreaks && r.input.endStrength_pct === 65); ok("steel: no second one", Z.lines === 1 && Z.ropeBreaks === null); }
ok("friction brake", H.zipline({ brake: "friction" }).result.input.brake === "friction"); ok("no brake", H.zipline({ brake: "none" }).result.brakeStrength === null); refuses("a strength without a brake", H.zipline({ brake: "none", brakeStrength: 5 }), "brakeStrength"); refuses("too little tension", H.zipline({ span_m: 1000, startHeight_m: 100, tension_kN: 0.3 }), "tension_kN"); refuses("own trolley without its numbers", H.zipline({ trolley: "own" }), "rolling_pct");

/* rope access */
for (const system of ["trolley", "deviation", "crossHaul", "skateblock", "offPlane"]) { const r = sound("rope access, " + system, H.ropeAccess({ system })), again = H.ropeAccess(H.defaults("ropeAccess", system)).result; ok(system + ": the load is where it was asked for", r.atAsked); ok(system + ": the same by the lengths of its ropes", near(again.load_m.x, r.load_m.x, 1e-3) && near(again.load_m.y, r.load_m.y, 1e-3)); }
{ const r = H.ropeAccess({ system: "crossHaul", span_m: 20, heightA_m: 20, heightB_m: 20, contours: "one", load: { x_m: 10, y_m: 20 - 10 / Math.sqrt(3) } }).result; ok("two ropes at 120° pull as much as the load weighs", near(r.ropes.left.tension_kN, 0.981, 2e-3) && near(r.ropes.right.tension_kN, 0.981, 2e-3) && r.contourBreaks === null); }
refuses("a guy on a trolley", H.ropeAccess({ system: "trolley", anchorCOut_m: 3 }), "anchorCOut_m"); refuses("place and lengths together", H.ropeAccess({ system: "trolley", load: { x_m: 5, y_m: 5 }, ropes_m: { left: 5 } }), "load"); refuses("a rope it has not", H.ropeAccess({ system: "crossHaul", ropes_m: { carrying: 5 } }), "ropes_m.carrying");

/* the schemas say what the functions take */
for (const [k, s] of Object.entries(H.schemas)) { const walk = (x, at) => { if (x.type && x.type !== "null" && x.type !== "object" && x.type !== "array" && !x.description) ok(`${k}: ${at} has a description`, false); for (const [q, y] of Object.entries(x.properties || {})) walk(y, at + "." + q); if (x.items) walk(x.items, at + "[]"); for (const y of x.anyOf || []) walk(y, at); }; walk(s, k); ok(`${k}: the written schema is the same`, J(require(`../schema/${k}.json`)) === J(s)); }
done("api");
