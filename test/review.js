"use strict";
/* Cases of a review of 0.1.1 that gave a wrong answer or none, through the interface: node test/review.js */
const { H, ok, near, J, refuses, sound, done } = require("./check.js");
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

/* rope jumping: what the interface adds to the model */
{ const P = lang => H.ropeJump({ system: "pendulum", lang, rig: { exitToAnchor_m: 12, anchorAAboveExit_m: 10, pendulumExtension: null, jumpRope: [{ material: "dyn", length_m: 25 }] } });
  const r = sound("a pendulum that swings back to the wall", P()), n = r.jumps[0], w = r.remarks.find(x => x.todo === "wall");
  ok("back to the wall in a normal jump: closer than 1.5 m", n.backToWall_m < 1.5);
  ok("is a remark, a dangerous one", w && w.level === "danger" && w.title === (n.backToWall_m <= 0 ? "Hit on the wall" : "Close to the wall") && w.text.includes(n.name) && (n.backToWall_m <= 0 ? /hits the wall/ : /1\.5 m/).test(w.text));
  ok("in Spanish and Russian", /pared/.test(P("es").result.remarks.find(x => x.todo === "wall")?.title) && /стен/.test(P("ru").result.remarks.find(x => x.todo === "wall")?.title));
  const far = sound("a pendulum far from the wall", H.ropeJump({ system: "pendulum" }));
  ok("no such remark when the jumper stays away from the wall", far.jumps[0].backToWall_m > 1.5 && !far.remarks.some(x => x.todo === "wall")); }

{ const P = lang => H.ropeJump({ system: "pendulum", lang, rig: { exitHeight_m: 20, exitToAnchor_m: 8, anchorAAboveExit_m: 2, pendulumExtension: null, jumpRope: [{ material: "m", length_m: 12 }] }, materials: [{ id: "m", kind: "rope", curve: [[100, 0.1]], weight_g_per_m: 1 }] });
  const r = sound("a rope far too light for its stiffness", P()), u = r.remarks[0];
  ok("the calculation diverges", r.jumps[0].unstable === true);
  ok("and the first remark says not to trust the numbers", u && u.level === "danger" && u.todo === "unstable" && /diverged/.test(u.title) && u.text.includes(r.jumps[0].name));
  ok("in Spanish and Russian", P("es").result.remarks[0].todo === "unstable" && /[А-Яа-я]/.test(P("ru").result.remarks[0].text));
  ok("not in a sound jump", !H.ropeJump({ system: "pendulum" }).result.remarks.some(x => x.todo === "unstable")); }

for (const attachment of ["pulley", "knot"]) { const r = sound("the Polish rig, " + attachment, H.ropeJump({ system: "polish", rig: { attachment } })), n = r.jumps[0];
  ok(`Polish rig, ${attachment}: the load on Q and on R of every jump`, r.jumps.every(j => j.pulleyQ_kN > 0 && j.pulleyR_kN > 0 && near(j.pulley_kN, Math.max(j.pulleyQ_kN, j.pulleyR_kN))));
  if (attachment === "knot") ok("Polish rig, knot: the pulley Q carries much less than the knot R", n.pulleyQ_kN < 0.5 * n.pulleyR_kN); }
ok("only the Polish rig has them", !("pulleyQ_kN" in H.ropeJump({ system: "pendulum" }).result.jumps[0]));

/* highline */
{ const L = (tension_kN, lang) => H.highline({ tension_kN, lang, segments: [{ length_m: 500, main: "avg:flat" }] });
  const a = sound("a highline slacker than its weight allows", L(0.1)), b = L(0.3).result, w = a.remarks?.[0];
  ok("a tension below the least the line can have is counted as that least one", a.line.leastAnchor_kN > 0.3 && b.standing.anchor_kN.max === a.standing.anchor_kN.max);
  ok("and says so", w && w.level === "caution" && w.todo === "tension" && w.text.includes("0.1 kN") && w.text.includes(a.line.leastAnchor_kN.toFixed(2) + " kN"));
  ok("in Spanish and Russian", /0,1 kN/.test(L(0.1, "es").result.remarks[0].text) && /[А-Яа-я]/.test(L(0.1, "ru").result.remarks[0].text));
  const c = sound("a highline tensioned", L(1)); ok("a tension it can have: no remark", c.line.leastAnchor_kN === null && Array.isArray(c.remarks) && !c.remarks.length); }

/* the rise of the force: a spring from standing to the lowest point, both on the same webbing (the force standing is counted on a stiffer one) */
for (const [D, main, mass] of [[60, "avg:soft", 80], [50, "avg:flat", 80], [100, "avg:hard", 120]]) {
  const r = sound(`a highline of ${D} m ${main}`, H.highline({ tension_kN: 2, mass_kg: mass, segments: [{ length_m: D, main }] })), W = mass * 9.81 / 1000;
  const on = (P, low, stand) => (P - W) / W / (Math.PI / 2 * Math.sqrt(mass * (low - stand) / (1000 * (P - W))));
  const f = r.leashFall, want = [on(f.person_kN.min, f.depth_m.max, r.standing.depth_m.max), on(f.person_kN.max, f.depth_m.min, r.standing.depth_m.min)];
  ok(`${D} m ${main}: onset of a leash fall from standing on the same webbing`, near(f.onset_g_per_s.min, Math.min(...want), 1e-9) && near(f.onset_g_per_s.max, Math.max(...want), 1e-9)); }

/* names of the prototype of an object are no materials */
for (const id of ["avg:constructor", "avg:toString", "avg:__proto__", "bun:constructor", "bun:valueOf"]) {
  const r = H.highline({ tension_kN: 1, segments: [{ length_m: 50, main: id, backup: "avg:flat" }] });
  ok(`highline: ${id} is an unknown material`, r.ok === false && r.errors.some(e => e.path === "segments[0].main" && /unknown material/.test(e.message))); }
for (const id of ["constructor", "toString", "web:constructor", "bun:hasOwnProperty"]) {
  const r = H.ropeJump({ system: "pendulum", rig: { jumpRope: [{ material: id, length_m: 43 }] } });
  ok(`rope jumping: ${id} is an unknown material`, r.ok === false && r.errors.some(e => e.path === "rig.jumpRope[0].material" && /unknown material/.test(e.message))); }
{ const rope = H.materials().ropeJump.find(m => m.id === "dyn"), r = H.ropeJump({ system: "pendulum", rig: { jumpRope: [{ material: "constructor", length_m: 43 }] }, materials: [{ id: "constructor", kind: "rope", curve: rope.curve }] });
  ok("a rope of one's own may be called constructor", r.ok); }

/* highline: shock absorbers */
{ const r = H.highline({ tension_kN: 1, segments: [{ length_m: 3, main: "bun:s1", backup: "avg:flat", backupExtra_pct: 150 }] });
  ok("a line of shock absorbers only is refused for what it is", r.ok === false && r.errors.length === 1 && r.errors[0].path === "segments" && /webbing/.test(r.errors[0].message) && !/tension/.test(r.errors[0].path)); }
{ const L = extra => H.highline({ tension_kN: 1.5, segments: [{ length_m: 2, main: "bun:s2", backup: "avg:flat", ...(extra === undefined ? {} : { backupExtra_pct: extra }) }, { length_m: 50, main: "avg:flat" }] }).result;
  const a = L(), b = L(150), c = L(8);
  ok("the backup of a shock absorber is 150 % longer unless told", a.backup[0].tightFrom_kN.max === b.backup[0].tightFrom_kN.max && a.leashFall.anchor_kN.max === b.leashFall.anchor_kN.max && c.backup[0].tightFrom_kN.max < 2);
  ok("and of the webbing beside it still 8 %", a.backup[1].tightFrom_kN.max === c.backup[1].tightFrom_kN.max); }
{ const r = H.highline({ tension_kN: 1, segments: [{ length_m: 50, main: [{ material: "zz", length_m: 1 }, { material: "avg:flat", length_m: 1 }] }] });
  ok("an unknown piece is told once", r.ok === false && r.errors.length === 1 && r.errors[0].path === "segments[0].main[0].material"); }

/* zipline */
{ const a = sound("a zipline of 30 m", H.zipline({ span_m: 30 }));
  ok("a default that does not fit the line is fitted to it, and said", a.input.brakeStart_m <= 18 && a.input.brakeTravel_m <= a.input.brakeStart_m - 2 && a.fittedDefaults.includes("brakeStart_m") && a.fittedDefaults.includes("brakeTravel_m"));
  const b = sound("a zipline of 600 m", H.zipline({ span_m: 600 })); ok("the tension too", b.input.tension_kN > 4 && b.fittedDefaults.join() === "tension_kN");
  ok("a value given is never fitted", H.zipline({ span_m: 30, brakeStart_m: 27 }).errors?.[0].path === "brakeStart_m" && H.zipline({ span_m: 600, tension_kN: 2 }).errors?.[0].path === "tension_kN");
  ok("nothing to fit, nothing said", J(H.zipline({}).result.fittedDefaults) === "[]"); }
{ const r = sound("a zipline without a brake", H.zipline({ brake: "none" }));
  ok("without a brake no speed at the brake", r.riders.every(q => q.speedAtBrake_kmh === null)); }
for (const mass_kg of [150, 30]) { const r = sound(`a zipline with a person of ${mass_kg} kg`, H.zipline({ mass_kg })), m = r.riders.map(q => q.mass_kg);
  ok(`${mass_kg} kg: the lightest is the lightest, the heaviest the heaviest`, r.riders[0].who === "lightest" && m[0] === Math.min(...m) && r.riders[2].who === "heaviest" && m[2] === Math.max(...m) && r.fittedDefaults.length === 1); }
refuses("a person heavier than the heaviest given", H.zipline({ mass_kg: 150, massMax_kg: 120 }), "mass_kg");

/* src/ itself, without the bundle: Node can load it, and it counts as the bundle does */
{ const { execFileSync } = require("child_process"), path = require("path");
  let out = ""; try { out = execFileSync(process.execPath, ["-e", `const S = require(${JSON.stringify(path.join(__dirname, "../src/index.js"))}); process.stdout.write(JSON.stringify(S.highline(S.defaults("highline")).result.leashFall.anchor_kN))`], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); } catch (e) { out = String(e.stderr || e); }
  ok("src/index.js loads in Node and counts as dist does", out === J(H.highline(H.defaults("highline")).result.leashFall.anchor_kN)); }

done("review");
