"use strict";
/* The physics both calculators share: the highline (calc/engine.js) and the rope jumping tab (calc/rj). One number in one place, so that
   the two models make the same assumptions. What each number means, where it comes from and which engine uses it: PHYSICS.md at the root.
   The page puts this file before each engine (build.py, rj/assemble.py); node scripts get it with require. `var`: the page loads it twice. */
var PHYS = {
  G: 9.81,
  /* air, kg/m³ */
  RHO: 1.2,
  /* drag area of a person, m²: free fall in the book of Seregin (45 m/s after 250 m) and timed long rope jumps (200 m in 8,0 s, 317 m
     in 10,2 s, 388 m in 11,8 s) all give 40–45 m/s at the most (15.12.2026); a skydiver lying flat 0,7–0,8 */
  BODY_CDA: 0.7,
  /* the same body without a rope: 0,5 m² gives the BASE freefall chart (base-book.com, 120 mph) and the GPS tracks of BASE jumps without a suit
     (skyderby.io, studies/track_gps.js). The rest up to BODY_CDA is what a rope adds beyond its own drag as counted: with 0,7 and the rope counted the
     long rope jumps still fall no slower than timed */
  BODY_FREE: 0.5,
  /* tracking (22.12.2026): [glide ratio, drag area CdA m²] without a rope, fitted to the medians of GPS tracks of BASE jumps from the exit to 600 m down
     (skyderby.io): no suit 23 jumps, tracking suit 22, wingsuit 10 (one model); 88 kg with the gear, 1,1 kg/m³. The glide while the speed builds up: in the steady flight
     a wingsuit reaches about 2,3 */
  TRACK: [[0.7, 0.5], [1.1, 0.42], [1.9, 0.48]],
  /* the body in its harness: a spring between the harness and the rest of the body, N/m, with damping of this share of critical
     (review/jolt.js; it takes away the spikes of the waves, as a body does) */
  BODY_K: 40000,
  BODY_DAMP: 0.3,
  /* drag coefficient of a rope or a webbing across the flow */
  CD_ROPE: 1.2,
  /* dynamic rope 10–11 mm, loading branch: F = k1·e + k3·e³ kN at the strain e (Edelrid Cobra 10.3, EN 892 drop, Leuthäusser 2017) */
  DYN: { k1: 15.38, k3: 28.47 },
  /* a highline leash, m (of dynamic rope: see DYN) */
  LEASH: 1.5
};
if (typeof module !== "undefined") module.exports = PHYS;
