"use strict";
/* The tracking of the engine against GPS records of BASE jumps (22.12.2026): node studies/track_gps.js, seconds.
   Source: public tracks of skyderby.io (points 5 times a second), read 22.12.2026. The time and the distance from the exit when the jumper is z metres
   below it: [z, 25 %, median, 75 % of the distance, 25 %, median, 75 % of the time]. The exit is where the vertical speed starts to grow. Speeds over the ground:
   the wind of each jump is not taken off. Left out: two flights that are not a free fall, two with the start not found.
   steady: jumps from a plane, the best 10 s with an even speed: glide 25 % / median / 75 %, sink and horizontal speed, m/s (at height the air is thinner) */
const GPS = {
  none: { glide: 0.7, n: 23, push: 2, rows: [[20, 7, 9, 9.5, 2, 2.2, 2.35], [50, 13.5, 16, 16, 3.2, 3.4, 3.65], [100, 23, 26, 27, 4.7, 5, 5.15], [150, 34.5, 38, 40, 5.95, 6.2, 6.4], [200, 48.5, 52, 55, 7.1, 7.4, 7.6], [300, 81.5, 89, 92.5, 9.2, 9.5, 9.75], [400, 126, 138, 143, 11.2, 11.6, 12], [600, 266.5, 275, 277.5, 15.4, 15.9, 17]],
    steady: { n: 7, glide: [0.54, 0.66, 0.8], v: 52, h: 33 } },
  suit: { glide: 1.1, n: 22, push: 3.65, rows: [[20, 7, 8, 9, 2, 2.05, 2.27], [50, 13, 13, 15.75, 3.2, 3.3, 3.5], [100, 23.25, 25, 29, 4.8, 4.8, 5.07], [150, 37.25, 40, 44.75, 6, 6.1, 6.4], [200, 52, 60, 64, 7, 7.3, 7.57], [300, 98, 110, 118.75, 9.1, 9.5, 9.8], [400, 162.5, 176, 190.5, 11.1, 11.7, 12.1], [600, 349.75, 381, 401.5, 15.82, 16.4, 17.35]],
    steady: { n: 15, glide: [0.8, 0.95, 1.04], v: 40, h: 38 } },
  wing: { glide: 1.9, n: 10, push: 3.55, rows: [[20, 7, 7, 8, 2.1, 2.1, 2.3], [50, 14, 15, 15, 3.32, 3.4, 3.5], [100, 28.75, 32.5, 34.75, 4.8, 4.9, 5.17], [150, 55.75, 61, 64.25, 6.2, 6.25, 6.63], [200, 98, 104, 110.5, 7.5, 7.8, 8.28], [300, 229.5, 248.5, 274.5, 11.13, 11.65, 12.6], [400, 419.75, 434.5, 461.5, 15.25, 16.55, 16.82], [600, 838, 891, 982, 25.4, 28.3, 28.6]] },
};
/* the engine with the jumper let go: a rig too long to matter, every rope without weight and air (rope: false), or as it is */
function fall(RJ, RJE, PHYS, glide, { rope = false, mass = 88 * 1.2 / 1.1, v0 = 4, L = 650, mat = "dynSoft", cda = null, wind = 0 } = {}) {
  const st = { ...RJ.defaults("p"), H: "990", dist: "1", hA: "5", mass: String(mass), jump: [{ mat, len: String(L) }], ext: { A: null, B: null, S: null, P: null }, track: true, glide: String(glide), windV: String(wind) };
  const g = RJ.geometry(st); if (g.errors.length) throw new Error(g.errors[0]);
  const free = RJ.cdaOf(glide), cfg = RJ.config(st, g, { share: 1, h: rope ? 4 : 30, frames: true, v0, lift: glide * free, cda: cda ?? (rope ? free + PHYS.BODY_CDA - PHYS.BODY_FREE : free) });
  cfg.tEnd = 32; if (!rope) for (const c of cfg.contours) for (const t of c.jump.tramos) t.mat = { ...t.mat, gm: 0.001, d: 0.001 };
  return { r: RJE.run(cfg), st, cfg };
}
/* null once the jumper is near the end of the rope of 650 m: from there on it is no free flight */
function at(r, z, L = 650) {
  const f = r.frames; for (let i = 1; i < f.length && Math.hypot(...f[i].J) < 0.97 * L; i++) if (-f[i].J[2] >= z) { const p = f[i - 1], q = f[i], k = (z + p.J[2]) / (p.J[2] - q.J[2]), x = a => Math.hypot(a.J[0], a.J[1]); return [x(p) + k * (x(q) - x(p)), p.t + k * (q.t - p.t)]; }
  return null;
}
module.exports = { GPS, fall, at };
if (require.main === module) {
  const RJ = require("../tests/load.js")(), m = require("../../phys.js"), PHYS = m.PHYS || m;
  for (const [k, d] of Object.entries(GPS)) {
    const a = fall(RJ, RJE, PHYS, d.glide), b = fall(RJ, RJE, PHYS, d.glide, { rope: true });
    console.log(`\n${k}, glide ${d.glide}: metres down | GPS m, s | engine without a rope | with a rope`);
    for (const q of d.rows) { const x = at(a.r, q[0]), y = at(b.r, q[0]), s = v => v ? `${v[0].toFixed(0)} m ${v[1].toFixed(1)} s` : "-"; console.log(`${q[0]} | ${q[2]} m (${q[1]}–${q[3]}) ${q[5]} s | ${s(x)} | ${s(y)}`); }
  }
}
