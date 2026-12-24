"use strict";
/* Slip through descenders and belay devices in rope access (README, «ropeAccess»): node test/slip.js.
   deviceHolds_kN given: a rope pulled harder runs until its pull falls to it, at rest and after a contour breaks. */
const { ropeAccess, schemas, engines: { IND } } = require("../dist/height-physics.js");
let bad = 0, n = 0; const ok = (name, v, why = "") => { n++; if (!v) { bad++; console.log("FAIL", name, why); } };
const run = x => { const r = ropeAccess(x); if (!r.ok) throw new Error(JSON.stringify(r.errors)); return r.result; }, max = o => Math.max(...Object.values(o));
const T = x => Object.fromEntries(Object.entries(x.ropes).map(([k, v]) => [k, v.tension_kN]));

/* the schema */
const p = schemas.ropeAccess.properties.deviceHolds_kN;
ok("schema: deviceHolds_kN 0.5 to 15", p && p.minimum === 0.5 && p.maximum === 15, JSON.stringify(p));
ok("out of range is refused", !ropeAccess({ system: "crossHaul", deviceHolds_kN: 20 }).ok);

/* not given: nothing runs, nothing new in the answer */
const SYS = ["trolley", "deviation", "crossHaul", "skateblock", "offPlane"];
for (const system of SYS) {
  const a = run({ system, mass_kg: 200 });
  ok(`${system}: without deviceHolds_kN no ranThrough and no deviceHolds_kN`, a.ranThrough === undefined && a.input.deviceHolds_kN === undefined);
  /* the devices hold far more than the ropes carry: the same as without */
  const b = run({ system, mass_kg: 200, deviceHolds_kN: 15 });
  ok(`${system}: 15 kN holds at rest, the same place`, Object.keys(b.ranThrough.ropes_m).length === 0 && Math.abs(b.height_m - a.height_m) < 1e-9 && b.input.deviceHolds_kN === 15);
}

/* one contour, 300 kg on a cross haul: from 2.75 kN the left rope runs */
const plain = run({ system: "crossHaul", mass_kg: 300, contours: "one" });
for (const h of [2, 2.5]) {
  const x = run({ system: "crossHaul", mass_kg: 300, contours: "one", deviceHolds_kN: h });
  ok(`cross haul ${h} kN: the left rope ran`, x.ranThrough.ropes_m.left > 0.1 && !x.ranThrough.fell, JSON.stringify(x.ranThrough));
  ok(`cross haul ${h} kN: it asked more than the device holds`, x.ranThrough.wanted_kN.left > h);
  ok(`cross haul ${h} kN: no rope above the device afterwards`, max(T(x)) <= h * 1.002, JSON.stringify(T(x)));
  ok(`cross haul ${h} kN: it hangs lower`, x.height_m < plain.height_m - 0.1 && x.atAsked === false);
}
/* too weak: it goes down to the ground */
for (const system of SYS) {
  const x = run({ system, mass_kg: 300, contours: "one", deviceHolds_kN: 1.2 });
  ok(`${system} 1.2 kN: down to the ground`, x.ranThrough.fell && x.onGround, JSON.stringify(x.ranThrough));
}

/* two contours: the jerk after a break is less, the load sinks further and the ropes run */
const two = run({ system: "crossHaul", mass_kg: 200 }).contourBreaks.peak, slip = run({ system: "crossHaul", mass_kg: 200, deviceHolds_kN: 2 }).contourBreaks.peak;
ok("break: the rope runs", slip.ranThrough_m?.left > 0.1 && slip.sink_m > 0, JSON.stringify(slip));
ok("break: the jerk is less", slip.times < two.times - 0.1, `${slip.times} ${two.times}`);
ok("break: it stops lower", slip.lowestHeight_m < two.lowestHeight_m);
ok("break: the forces shown are not above PEAK times the device, nor above those without running",
  Object.entries(slip.ropes_kN).every(([k, v]) => v <= IND.PEAK * 2 + 1e-9 && v <= two.ropes_kN[k] + 1e-9), JSON.stringify(slip.ropes_kN));
ok("break: nothing runs when the devices hold the jerk", run({ system: "crossHaul", mass_kg: 200, deviceHolds_kN: 6.4 }).contourBreaks.peak.ranThrough_m === undefined);
/* a deviation: the working rope runs to the ground */
const dev = run({ system: "deviation", mass_kg: 200, deviceHolds_kN: 2 }).contourBreaks;
ok("deviation: it runs down to the ground", dev.hitsGround && dev.runsToGround && dev.peak === null, JSON.stringify(dev));
ok("deviation: without slip no runsToGround", run({ system: "deviation", mass_kg: 200 }).contourBreaks.runsToGround === undefined);

/* a skate block near the edge of its device: the rope runs a little and the load stops a little lower (physics 0.7.0; before it, the answer came without running) */
const sk = h => run({ system: "skateblock", mass_kg: 90, deviceHolds_kN: h }).contourBreaks.peak, s85 = sk(0.85), s90 = sk(0.9), s20 = sk(2);
ok("skate block 0.85 kN: the rope runs", s85.ranThrough_m?.carrying > 0.08 && s85.sink_m > 0.22, JSON.stringify(s85));
ok("skate block: a weaker device lets more run", s85.ranThrough_m.carrying > s90.ranThrough_m.carrying && s85.sink_m > s90.sink_m);
ok("skate block 2 kN: nothing runs", s20.ranThrough_m === undefined);
console.log(`slip: ${n - bad} of ${n}`);
process.exit(bad ? 1 : 0);
