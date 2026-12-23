"use strict";
/* Cases of a review of 0.1.1 that gave a wrong answer or none, through the interface: node test/review.js */
const { H, ok, near, refuses, sound, done } = require("./check.js");
const titles = r => r.remarks.map(x => x.title);

/* rope jumping: fixed in the model (physics 0.1.2) */
{ const r = H.ropeJump({ system: "inclined", rig: { attachment: "knot", exitToKnot_m: 30 } });
  refuses("a knot on inclined bases farther than the jump rope reaches, not a jump of 39 G", r, "rig"); ok("and it names the jump rope and the knot", r.errors[0].concerns.includes("rig.jumpRope") && r.errors[0].concerns.includes("rig.exitToKnot_m")); }
{ const r = sound("inclined, knot, anchor A farther than the knot", H.ropeJump({ system: "inclined", rig: { attachment: "knot", exitToA_m: 40, exitToB_m: 90, jumpRope: [{ material: "dynSoft", length_m: 30 }] } }));
  ok("the knot is found down the base", r && r.jumps[0].peak_g > 1 && r.jumps[0].peak_g < 10); }
{ const r = sound("a run-up of 0 m/s", H.ropeJump({ system: "pendulum", rig: { runUp_mps: 0 } })), j = r.jumps[r.jumps.length - 1];
  ok("a run-up of 0 m/s stays 0", j.id === "runup" && /0[.,]0/.test(j.name) && near(j.peak_g, r.jumps[0].peak_g, 0.01)); }
{ const r = sound("horizontal with tracking", H.ropeJump({ system: "horizontal", rig: { glideRatio: 1.9, clearance_m: 12, clearanceFailure_m: 5 } })), t = r.jumps.find(j => j.id === "track");
  ok("the jump with tracking is held to the room of a normal jump", t.clearance_m < 12 && r.remarks.some(x => x.level === "danger" && /tracking/.test(x.title) && /ground/.test(x.title)));
  ok("and it is not called a failure", !r.remarks.some(x => /fail/i.test(x.title) && x.text.includes(t.name))); }

done("review");
