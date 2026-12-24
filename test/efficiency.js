"use strict";
/* The rule for pulley efficiency (README, «Pulley efficiency»): node test/efficiency.js. A wheel: rope jumping and rope access give the same,
   0.85 at 180°, nothing for a straight rope; a carabiner follows Euler; a descender has no angle. */
const { RJE, IND } = require("../dist/height-physics.js").engines;
let bad = 0, n = 0; const ok = (name, v, why = "") => { n++; if (!v) { bad++; console.log("FAIL", name, why); } }, near = (a, b, e) => Math.abs(a - b) <= e;
const SAMPLE = { 97: [1, 0.9884, 0.9787, 0.9723, 0.97], 85: [1, 0.9396, 0.8914, 0.8606, 0.85], 71: [1, 0.8767, 0.7845, 0.7286, 0.71] }, ANG = [0, 45, 90, 135, 180];
for (const [eta, want] of Object.entries(SAMPLE)) ANG.forEach((d, i) => {
  const th = d * Math.PI / 180, rj = 1 / RJE.wheel(-Math.log(eta / 100) / Math.PI, Math.cos(th)), ind = IND.left(+eta, th);
  ok(`wheel ${eta} % at ${d}°`, near(rj, want[i], 5e-5) && near(rj, ind, 1e-6), `${rj} ${ind}`);
});
ANG.forEach(d => ok(`carabiner at ${d}°: Euler`, near(IND.left(IND.CARABINER, d * Math.PI / 180), 0.42 ** (d / 180), 1e-12)));
ok("a descender is always as at 180°: I'D S 33 % in the 3:1", IND.GAIN[1] === 0.33);
console.log(`efficiency: ${n - bad} of ${n}`);
process.exit(bad ? 1 : 0);
