"use strict";
/* Checks of single parts with a known answer (node tests/unit.js [dir], seconds). The fuzz says nothing breaks, the mutants say whether a
   change is noticed; here the answer is written by hand. Exit code 1 if any fails. Also used by oracle.js: run(RJ, RJE) → [name, ok] */
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
function run(RJ, RJE, RJPre) {
  const out = [], ok = (name, v) => out.push([name, !!v]);
  /* ---------- contacts: made-up frames ---------- */
  const line = (g, a, b, n = 10, c = 0) => ({ g, c, T: 0, p: Array.from({ length: n + 1 }, (_, i) => a.map((v, k) => v + (b[k] - v) * i / n)).flat() });
  const film = (...chains) => ({ frames: chains.map((c, i) => ({ t: i * 0.04, g: 1, J: c.J || [0, 100, 0], chains: c.chains || c })) });
  const far = z => [line("base", [-20, 0, 0], [20, 0, 0]), line("jump", [0, -20, z], [0, 20, z])];
  const hits = r => RJ.contacts(r).map(c => `${c.a}|${c.b}`).join();
  ok("ropes 1 m apart: none", hits(film(far(1), far(1))) === "");
  ok("ropes 0,05 m apart", hits(film(far(1), far(0.05))) === "base|jump");
  ok("ropes 0,11 m apart: none", hits(film(far(1), far(0.11))) === "");
  ok("a rope through another between two frames", hits(film(far(0.3), far(-0.3))) === "base|jump");
  ok("a rope past another, not through", hits(film(far(0.3), far(0.2))) === "");
  ok("a jump of 2 m between frames is not taken for a pass", hits(film(far(1), far(-1))) === "");
  ok("already touching before the jump: left out", hits(film(far(0.05), far(0.05))) === "");
  { const c = RJ.contacts(film(far(1), far(1), far(0.05)))[0]; ok("time, frame and place", c && near(c.t, 0.08) && c.f === 2 && dist(c.at, [0, 0, 0.025]) < 0.01); }
  ok("first contact of a pair only", RJ.contacts(film(far(1), far(0.05), far(1), far(0.05))).length === 1);
  /* near a joint of two ropes: two bases meet in the pulley, the jump rope hangs from it */
  const V = d => [line("base", [-20, 0, 0], [0, 0, 0]), line("base", [0, 0, 0], [20, 0, 0]), line("jump", [0, 0, 0], [d, 0.05, 0.02])];
  ok("within 3 m of the pulley nothing counts", hits(film(V(2), V(2.9))) === "");
  ok("beyond 3 m of the pulley it counts", hits(film([V(2)[0], V(2)[1], line("jump", [0, 0, 0], [8, 8, -8])], V(8))) === "base|jump");
  for (const [a, b] of [["extP", "jump"], ["extJ", "jump"], ["extS", "stop"], ["extA", "base"], ["extB", "base"]])
    ok(`${a} and the rope it extends: never`, hits(film([line(a, [-20, 0, 0], [20, 0, 0]), line(b, [0, -20, 1], [0, 20, 1])], [line(a, [-20, 0, 0], [20, 0, 0]), line(b, [0, -20, 0], [0, 20, 0])])) === "");
  ok("another extension: yes", hits(film([line("extA", [-20, 0, 0], [20, 0, 0]), line("jump", [0, -20, 1], [0, 20, 1])], [line("extA", [-20, 0, 0], [20, 0, 0]), line("jump", [0, -20, 0], [0, 20, 0])])) === "extA|jump");
  /* the stopper on its sling: counted right up to the pulley, and at 0 s */
  const L = (z, y = 0) => [line("base", [-20, 0, 0], [0, 0, 0]), line("base", [0, 0, 0], [20, 0, 0]), line("leg", [0, 0, 0], [0, y, z], 1), line("stop", [0, y, z], [-20, y, 20 * z]), line("jump", [0, y, z], [0, 9, -9])];
  ok("stopper 0,5 m under the base: none", hits(film(L(-0.5), L(-0.5))) === "");
  ok("stopper at the base by the pulley", hits(film(L(-0.5), L(-0.01))) === "base|stop");
  { const c = RJ.contacts(film(L(-0.004), L(-0.004)))[0]; ok("stopper on the base before the jump: at 0 s", c && c.t === 0 && c.a === "base" && c.b === "stop"); }
  /* the jumper: the body 1,5 m down from the harness, closer than 0,3 m */
  const man = (y, z) => ({ J: [0, y, z], chains: [line("base", [-20, 0, 0], [20, 0, 0]), line("jump", [0, 90, 50], [0, y, z])] });
  ok("the body 0,2 m from a base", hits(film(man(5, 1), man(0.2, 1))) === "base|body");
  ok("the feet at the base", hits(film(man(5, 1.6), man(0.1, 1.6))) === "base|body");
  ok("the feet 0,5 m over the base: none", hits(film(man(5, 2), man(0.1, 2))) === "");
  ok("the body 0,5 m aside: none", hits(film(man(5, 1), man(0.5, 1))) === "");
  ok("the body through a base between frames", hits(film(man(1, 0), man(-1, 0))) === "base|body");
  ok("his own jump rope never", hits(film({ J: [0, 0, 0], chains: [line("jump", [0, 0, 9], [0, 0, 0])] }, { J: [0, 0, 0], chains: [line("jump", [0, 0, 9], [0, 0, 0])] })) === "");
  ok("no frames", hits({ frames: [] }) === "" && hits({}) === "");
  /* ---------- the extension of the pendulum ---------- */
  const p = { ...RJ.defaults("p"), H: "50", dist: "30", hA: "5" }, A = [0, 30, 5], ext = x => ({ ...p, ext: { ...p.ext, P: x } });
  { const x = RJ.extFar(ext({ mat: "dyn", at: "ground", side: "12" }), "P", A, [0, 0, 0], 50); ok("extension to the ground", dist(x.far, [12, 30, -50]) < 1e-9 && near(x.len, Math.hypot(12, 55))); }
  { const x = RJ.extFar(ext({ mat: "dyn", at: "exit", side: "-6" }), "P", A, [0, 0, 0], 50); ok("extension to the exit", dist(x.far, [-6, 0, 0]) < 1e-9 && near(x.len, Math.hypot(6, 30, 5))); }
  { const x = RJ.extFar(ext({ mat: "dyn", len: "20", ang: "90" }), "P", [0, 30, 0], [0, 0, 0], 50); ok("extension at 90°: straight down", dist(x.far, [0, 30, -20]) < 1e-6 && x.len === 20); }
  ok("no extension", RJ.extFar(ext(null), "P", A, [0, 0, 0], 50) === null && RJ.extFar(ext({ mat: "dyn", len: "0", ang: "90" }), "P", A, [0, 0, 0], 50) === null);
  ok("no side: an error", RJ.geometry(ext({ mat: "dyn", at: "ground", side: "" })).errors.length === 1);
  { const s = ext({ mat: "dyn", at: "ground", side: "12" }), g = RJ.geometry(s), c = RJ.config(s, g); ok("the model takes the extension", dist(c.contours[0].ext.far, [12, 30, -50]) < 1e-9 && near(c.contours[0].ext.tramos[0].len, Math.hypot(12, 55), 1e-6)); }
  /* ---------- the sling under the pulley ---------- */
  const inc = (leg, more = {}) => ({ ...RJ.defaults("i"), leg, ...more }), G = leg => RJ.geometry(inc(leg));
  ok("sling by default 0,2 m", RJ.defaults("i").leg === "0,2" && RJ.legOf({}) === 0.2 && RJ.legOf({ leg: "" }) === 0.2 && RJ.legOf({ leg: "0" }) === 0);
  ok("sling out of range", G("-1").errors.length === 1 && G("5,1").errors.length === 1 && !G("5").errors.length);
  { const g = G("1,5"), P = g.A.map((v, k) => v + (g.B[k] - v) * g.tS); ok("tight: the stopper and the sling reach the pulley", near(dist(P, g.S), g.stopLen + 1.5, 1e-4)); }
  { const s = inc("1,5"), c = RJ.config(s, RJ.geometry(s)), S = RJE.prepare(c), l = S.links[0]; ok("one sling, the two ropes tied to its end", S.links.length === 1 && near(l.L, 1.5) && S.chains.filter(q => ["jump", "stop"].includes(q.group)).every(q => q.nodes[0] === l.b) && S.contours[0].P === l.a);
    const d = Math.hypot(S.x[l.a] - S.x[l.b], S.y[l.a] - S.y[l.b], S.z[l.a] - S.z[l.b]); ok("the sling is no longer than it is", d < 1.52); }
  { const s = inc("0"), S = RJE.prepare(RJ.config(s, RJ.geometry(s))); ok("no sling at 0", S.links.length === 0); }
  { const s = inc("1"), g = RJ.geometry(s), sc = RJ.situations(s).find(x => x.id === "stop"), cfg = RJ.config(s, g, { ...sc, h: 2 }); cfg.tEnd = 6; const r = RJE.run(cfg); ok("two contours: each with its sling", r.peaks["leg 1"] > 0.2 * r.peaks["jump 1"] && r.peaks["leg 2"] > 0.2 * r.peaks["jump 2"]); }
  /* ---------- a rig that cannot be built: the ways out (user, 19.12.2026) ---------- */
  {
    const rope = (mat, len) => [{ mat, len }], mend = (sys, more) => { const st = { ...RJ.defaults(sys), ...more }, g = RJ.geometry(st); return { st, g, f: RJ.fixes(st, g) }; };
    const builds = x => x.g.errors.length > 0 && x.f.length >= 1 && x.f.length <= 5 && x.f.every(q => !RJ.geometry({ ...x.st, ...q.patch }).errors.length);
    for (const [name, sys, more, first] of [
      ["bases shorter than the difference of heights: longer bases first", "i", { AB: "40" }, "AB"], ["the same, level bases", "h", { AB: "20", hA: "30" }, "AB"],
      ["bases too long for the triangle", "i", { AB: "400" }, "AB"], ["the exit too near both anchors", "i", { EB: "20" }, "AB"], ["a short jump rope", "h", { jump: rope("dyn", "10") }, "jump"],
      ["the stopper too far aside", "i", { sSide: "40" }, "sSide"], ["a short secondary", "pl", { sec: rope("dyn", "5") }, "sec"], ["a half-base longer than the bases", "b", { up: "95" }, "up"], ["A-bases shorter than their height", "a", { AB: "40" }, "AB"],
      ["no triangle of the A-bases", "a", { BB: "200" }, "BB"], ["too wide a spider", "a", { span: "90" }, "span"], ["a pendulum out of reach", "p", { jump: rope("dyn", "12") }, "jump"],
      ["no tension", "h", { T0: "" }, "T0"], ["no weight", "p", { mass: "" }, "mass"], ["too heavy", "a", { mass: "400" }, "mass"], ["no height of C", "pl", { hC: "" }, "hC"], ["no base", "h", { base: [] }, "base"], ["no distance", "i", { EA: "" }, "EA"],
      ["a run-up of 50 m/s", "h", { runup: "50" }, "runup"], ["an exit 3 m up", "p", { H: "3" }, "H"],
    ]) { const x = mend(sys, more); ok("fix: " + name, builds(x) && x.f[0].key === first); }
    { const x = mend("h", { T0: "", mass: "", hA: "x", AB: "" }); ok("fix: several fields empty at once", builds(x) && x.f[0].changes.length >= 4); }
    { const x = mend("i", { AB: "40" }); ok("fix: one change first, then more; the text names each", x.f[0].n === 1 && x.f[1].n > 1 && x.f[1].text.split("; ").length === x.f[1].n && /40/.test(x.f[0].text)); }
    { const st = { ...RJ.defaults("h"), AB: "20", hA: "30" }, before = JSON.stringify(st); RJ.fixes(st); ok("fix: nothing is changed in the rig itself", JSON.stringify(st) === before); }
  }
  /* ---------- the rig for another exit ---------- */
  for (const sys of ["p", "h", "i", "b", "s", "a", "pl"]) for (const H of [30, 100]) {
    const a = RJ.defaults(sys), b = RJ.scaleTo(a, H), k = H / 50, ga = RJ.geometry(a), gb = RJ.geometry(b), P = ["A", "B", "S", "P0", "A2", "B2"].filter(q => Array.isArray(ga[q]));
    ok(`scaled ${sys} to ${H} m`, !gb.errors.length && near(gb.Lj, k * ga.Lj, 0.02) && P.every(q => dist(gb[q], ga[q].map(v => v * k)) < (sys === "s" && q === "P0" ? 1.5 * k : 0.35)) /* the weight of the block does not grow with the height, so it hangs a little otherwise */ && b.T0 === a.T0 && b.leg === a.leg && near(RJ.num(b.H), H));
  }
  { const a = { ...RJ.defaults("i"), ext: { ...RJ.defaults("i").ext, A: { mat: "dyn", len: "20", ang: "90" } } }, b = RJ.scaleTo(RJ.scaleTo(a, 100), 50); ok("scaled there and back", b.ext.A.len === "20" && b.AB === a.AB && b.EA === a.EA && b.sH === a.sH); }
  /* ---------- the count in parts (the pool of the page) is the count in one ---------- */
  /* the remark about the ground says «hits» only under the ground (user, 19.12.2026) */
  { const st = RJ.defaults("h"), c = RJ.evaluate(st).runs[0].clear, says = H => { const o = RJ.evaluate({ ...st, H: String(+st.H + H) }); return [o.runs[0].clear, o.rate.issues.map(i => i.title).filter(t => /земл/.test(t)).join("; ")]; };
    const [lo, a] = says(1 - c), [un, b] = says(-1 - c);
    ok("1 m left: a small clearance, and the failure is told apart", near(lo, 1, 0.05) && /^Мало запаса до земли(; При обрыве|$)/.test(a)); ok("1 m short: hits the ground", near(un, -1, 0.05) && b === "Прыгун ударится о землю"); if (process.env.SHOW) console.log(a, "|", b); }
  for (const sys of ["h", "i"]) { const st = RJ.defaults(sys), bare = o => JSON.stringify(o, (k, v) => k === "ms" ? 0 : v), one = RJ.evaluate(st), parts = RJ.join(st, RJ.jumpsOf(st).map((_, i) => structuredClone(RJ.runOf(st, i))));
    ok(`parts as one: ${sys}`, JSON.stringify(one.rate) === JSON.stringify(parts.rate) && bare(one.runs.map(r => [r.G, r.clear, r.onset, r.series, r.frames])) === bare(parts.runs.map(r => [r.G, r.clear, r.onset, r.series, r.frames])) && one.runup.G === parts.runup.G);
    const w = RJ.wallRisk(st, 4), ws = [0, 1, 2, 3].map(i => RJ.wallRisk(st, 4, undefined, i, i + 1)); ok(`wall in parts: ${sys}`, Math.min(...ws.map(x => x.closest)) === w.closest && ws.reduce((q, x) => q + x.hits, 0) === w.hits); }
  /* ---------- the user's own room to the ground ---------- */
  /* the page writes the distance to B2 itself, to 0,1 m: a default written otherwise is never "the default", and its ready count is not shown */
  /* ---------- the skate block (user, 19.12.2026) ---------- */
  /* the rest of a long static inclined base: the search for it blew up, 10²¹ G (19.12.2026) */
  for (const p of [{ AB: "140,6", hB: "10", EB: "130,19" }, { AB: "143,86", hB: "30", EB: "130,19", sH: "-16" }]) {
    const st = { ...RJ.defaults("i"), T0: "1,8", hA: "3", EA: "12,21", sH: "-8", sAlong: "3", base: [{ mat: "static", len: "" }], stop: [{ mat: "static", len: "" }], jump: [{ mat: "static", len: "17,22" }], ...p }, a = RJ.runOf(st, 0), b = RJ.runOf(st, 2);
    ok("the rest of a long static base is found, the same for one contour and for two", a.setupPre < 0.02 && b.setupPre < 0.02 && a.G > 3 && a.G < 5 && near(a.G, b.G, 0.25) && near(a.clear, b.clear, 1), [a.G, b.G, a.clear, b.clear, a.setupPre]); }
  /* a turn just under the largest strain made the reloading almost rigid and the damping read 11 kN in a base that holds 2 (19.12.2026) */
  { const r = (m, len = "") => [{ mat: m, len }], o = RJ.runOf({ ...RJ.defaults("pl"), H: "50", AB: "111,4", T0: "1,2", hA: "28", hB: "44", EA: "9,12", EB: "76,01", sAlong: "8", hC: "1", base: r("dyn"), sec: r("static", "26"), jump: r("dyn", "18,5") }, 0);
    ok("no false peak in the base of the Polish rig", o.ropes.base < 2.6 && o.ropes.base > 1.5, o.ropes); }
  /* the knot above the pulley: the default */
  { const st = RJ.defaults("s"), g = RJ.geometry(st), o = RJ.evaluate(st), n = o.runs[0], old = { ...st, AB: "118,5", hB: "45", EA: "11,18", EB: "103,59", up: "20", T0: "0,3", jump: [{ mat: "dynSoft", len: "21,25" }] };
    ok("knot: the block hangs as far from the upper anchor as given", near(Math.hypot(...g.skate.P.map((v, i) => v - g.A[i])), g.skate.up, 1e-6));
    ok("knot: the model keeps that place and the tension", n.setupPre < 0.03, n.setupPre);
    ok("knot: it stays off the upper pulley in every jump", o.runs.every(r => r.knotTop > 0.5 && r.knotTop <= 2 * g.skate.up + 0.01), o.runs.map(r => r.knotTop));
    ok("knot: the jumper can be lowered to the ground", o.rate.descent.len > 0 && o.rate.descent.knotLeft > 0.5, o.rate.descent);
    ok("knot: the upper pulley carries two strands, less the friction, the one on the block its own share", n.pulleyA > 1.2 * n.ropes.base && n.pulleyA < 2 * n.ropes.base + 0.01 && near(n.pulleyA, n.anchors.A, 0.05) && n.pulleyP > 0, [n.pulleyA, n.pulleyP, n.ropes, n.anchors]);
    ok("knot: a block hung too high cannot be lowered, and it is said", RJ.evaluate(old).rate.issues.some(i => /мешает узел/.test(i.title)));
    ok("knot: too little tension is refused", RJ.geometry({ ...st, T0: "0,02" }).errors.length === 1);
    ok("knot: more tension, the block is hauled nearer to the line of the anchors", RJ.geometry({ ...st, T0: "2" }).skate.lean > g.skate.lean); }
  { const was = { ...RJ.defaults("s"), kn: false, AB: "118,5", hB: "45", EA: "11,18", EB: "103,59", up: "20", wt: "99", jump: [{ mat: "dynSoft", len: "21,25" }] }, st = { ...was, wt: String(RJ.geometry(was).skate.least) }, g = RJ.geometry(st), k = g.skate, gm = 9.81, A = g.A, B = g.B, ang = Math.PI / 180 * k.lean;
    /* the rope above the block (two strands) and the one to the lower anchor pull the same; sideways 2·sin a = cos b */
    const b = Math.acos(2 * Math.sin(ang)), chord = Math.atan2(k.P[2] - B[2], Math.hypot(B[0] - k.P[0], B[1] - k.P[1]));
    ok("skate: the rope leaves the block steeper than the straight line to the lower anchor", b > chord && b < chord + 0.35, [b, chord]);
    ok("skate: the rope is longer than the straight line, by a little", k.ln > Math.hypot(...k.P.map((v, i) => v - B[i])) && k.ln < 1.03 * Math.hypot(...k.P.map((v, i) => v - B[i])));
    ok("skate: the block hangs as far from the upper anchor as given", near(Math.hypot(...k.P.map((v, i) => v - A[i])), k.up, 1e-6));
    ok("skate: a light block is refused, the needed weight is told", RJ.geometry({ ...st, wt: "1" }).errors.length === 1 && RJ.geometry({ ...st, wt: RJ.num(String(k.least)) + "" }).errors.length === 0);
    ok("skate: the farther the lower anchor, the more weight", RJ.geometry({ ...st, AB: "150", EB: "135", wt: "99" }).skate.least > k.least);
    const o = RJ.evaluate(st), n = o.runs[0];
    ok("skate: the model hangs the block in the same place", !o.rate.issues.some(i => /Блок не удалось|не нашла/.test(i.title)), o.rate.issues.map(i => i.title));
    ok("skate: the upper anchor takes both strands, the lower one a single one", n.anchors.A > 1.3 * n.anchors.B && n.anchors.A < 2 * n.ropes.base, [n.anchors, n.ropes]); }
  /* the jump rope and the returning end of the rope on a sling from the pulley of the block */
  { const g = RJ.geometry(RJ.defaults("s")), run = leg => RJ.runOf({ ...RJ.defaults("s"), leg }, 0), o = run("1"), q = run("0"), at = f => { const c = f.chains.find(c => c.g === "leg"), [a, b] = [c.p.slice(0, 3), c.p.slice(3)]; return { L: dist(a, b), side: b.reduce((s, v, k) => s + (v - a[k]) * (g.A[k] - a[k]), 0) }; }, a = at(o.frames[0]), b = at(o.frames[o.frames.length - 1]);
    ok("sling of the skate block: the knot beside the pulley, on the side of the upper anchor", near(a.L, 1, 0.03) && a.side > 0.5 && near(b.L, 1, 0.03) && b.side > 0.5, [a, b]);
    ok("sling of the skate block: it carries what the jump rope has over the returning strand", o.ropes.leg > 0.5 && o.ropes.leg < o.ropes.jump, o.ropes); ok("without it there is none", q.ropes.leg === undefined, q.ropes);
    ok("sling of the skate block: not longer than the place above", RJ.geometry({ ...RJ.defaults("s"), leg: "4", up: "7" }).errors.length === 1); }
  /* a redirect: its pulley carries both strands, as its anchor does, and is held against its working load */
  { const d = RJ.defaults("h"), o = RJ.evaluate({ ...d, ext: { ...d.ext, A: { mat: "dyn", len: "20", ang: "180", at: "ground", side: "10" } } }), n = o.runs[0], row = o.rate.rows.find(x => /перенаправлении/.test(x.name));
    ok("redirect: two strands pull on it", n.anchors.A > 1.8 * Math.min(n.ropes.base, n.ropes.extA), [n.anchors, n.ropes]); ok("redirect: its pulley has the load of the anchor and a working load", row && near(row.load, n.anchors.A, 1e-9) && row.wll && row.mbs === 10, row); }
  { const D = RJ.defaults("a"); ok("A-bases: the distance to B2 as the page writes it", RJ.num(D.wB2) === Math.round(RJ.geometry(D).wB2 * 10) / 10, D.wB2); }
  for (const sys of ["p", "h", "i", "b", "s", "a", "pl"]) { const g = RJ.geometry(RJ.defaults(sys)), D = RJ.defaults(sys), L = [D.AB, D.AB2].map(RJ.num).filter(Number.isFinite), up = RJ.num(D.up);
    const long = [[D.base, sys === "b" ? up : L[0]], [D.stop, sys === "b" ? L[0] - up : 0], [D.base2, L[1]], [g.xP ? [D.ext.P] : null, g.xP?.len]].filter(([t, l]) => t && l > 60);
    ok(`default ${sys}: ropes longer than 60 m are static`, long.every(([t]) => t.every(x => x.mat === "static")), long); }
  { const st = RJ.defaults("h"); ok("room: 15 % of the height, at least 5 m", RJ.needOf(st, 50) === 7.5 && RJ.needOf(st, 20, true) === 5); const s2 = { ...st, needN: "12", needF: "3,5", needFp: "0" }; ok("room: the user's own", RJ.needOf(s2, 50) === 12 && RJ.needOf(s2, 50, true) === 3.5 && RJ.needOf({ ...st, needN: "x" }, 50) === 7.5);
    ok("room: metres and per cent apart, the larger counts", RJ.needOf({ ...st, needN: "8", needNp: "10" }, 50) === 8 && RJ.needOf({ ...st, needN: "8", needNp: "10" }, 100) === 10 && RJ.needOf({ ...st, needN: "3" }, 50) === 7.5);
    ok("room: an old file had one limit", RJ.needOf({ ...st, ...RJ.oldRoom({ needN: "12%", needF: "3" }) }, 50) === 6 && RJ.needOf({ ...st, ...RJ.oldRoom({ needN: "12%", needF: "3" }) }, 50, true) === 3 && RJ.needOf({ ...st, ...RJ.oldRoom({ needN: "" }) }, 50) === 7.5); }
  /* ---------- the menu of ropes ---------- */
  { const k = (a, b) => RJ.menu(a, b).map(x => x[0]); ok("menu: Dyneema rope only with all of them", !k(false, false).includes("hmpe") && !k(true, false).includes("hmpe") && !k(false, true).includes("hmpe") && k(true, true).includes("hmpe"));
    const all = k(true, true); ok("menu: every model of the base once", all.filter(x => x.startsWith("db:")).length === 73 && new Set(all).size === all.length);
    ok("menu: every one can be counted", all.every(x => { const d = RJ.matDef(x); return d.pts.length && d.mbs > 5 && d.gm > 10 && d.d > 5 && d.pts.every((q, i) => !i || q[1] > d.pts[i - 1][1]); })); }
  /* ---------- the results packed for the page ---------- */
  if (RJPre) {
    const st = RJ.defaults("h"), o = RJ.evaluate(st), issues = JSON.stringify(o.rate.issues), q = RJPre.unpack(JSON.parse(JSON.stringify(RJPre.pack({ st, out: o, adv: {}, wall: { closest: Infinity } }))));
    const a = o.runs[0], b = q.out.runs[0], drawn = a.frames.map(x => x.chains.filter(c => !c.c));
    ok("packed: the same frames", b.frames.length === a.frames.length && b.frames.every((x, i) => dist(x.J, a.frames[i].J) < 0.01 && near(x.t, a.frames[i].t, 1e-3) && x.chains.length === drawn[i].length));
    ok("packed: the ends of the ropes to 1 cm", b.frames.every((x, i) => x.chains.every((c, k) => dist(c.p.slice(0, 3), drawn[i][k].p.slice(0, 3)) < 0.02 && dist(c.p.slice(-3), drawn[i][k].p.slice(-3)) < 0.02)));
    ok("packed: the curves", Math.abs(Math.max(...b.series.map(x => x[1])) - a.G) < 0.05 && near(b.series[b.series.length - 1][0], a.series[a.series.length - 1][0], 1e-3));
    ok("packed: infinities come back", q.wall.closest === Infinity && q.out.runs.every((r, i) => r.wall === o.runs[i].wall || near(r.wall, o.runs[i].wall, 1e-4)));
    RJ.relabel(st, q.out); ok("packed: the same remarks", JSON.stringify(q.out.rate.issues) === issues);
    { const c = (g, x) => ({ g, c: 0, p: [x, 0, 0, x, 0, -10] }), run = { tPeak: 1, series: [[0, 1, 0, 0, 0]], frames: [{ t: 0, g: 1, J: [0, 0, 0], chains: [c("base", 1), c("base", 1), c("base", 5), c("jump", 2)] }, { t: 0.04, g: 1, J: [0, 0, 0], chains: [c("base", 1), c("base", 2), c("base", 5), c("jump", 2)] }] };
      const w = RJPre.unpack(RJPre.pack({ st: { sys: "a" }, out: { runs: [run], runup: run } })).out.runs[0].frames;
      ok("packed: two ropes on one place keep their order", w.every((x, i) => x.chains.map(q => q.g + q.p[0]).join() === run.frames[i].chains.map(q => q.g + q.p[0]).join())); }
    ok("thinning keeps a straight rope's ends", RJPre.thin([0, 0, 0, 1, 0, 0.001, 2, 0, 0], 0.02).length === 6 && RJPre.thin([0, 0, 0, 1, 0, 0.5, 2, 0, 0], 0.02).length === 9);
  }
  /* a pair of the A-bases straight down from its upper anchor (user, 20.12.2026) */
  { const d = RJ.defaults("a"), at = p => RJ.geometry({ ...d, ...p }), g = at({ AB: "51", wB1: "0", BB: "68" }), h = at({ AB: "85", wB1: "0", BB: "68", AB2: "51", wB2: "0" });
    ok("the first pair vertical", !g.errors.length && Math.hypot(g.B[0] - g.A[0], g.B[1] - g.A[1]) < 0.01 && g.n && Number.isFinite(g.P0[2]));
    ok("the second pair vertical", !h.errors.length && Math.hypot(h.B2[0] - h.A2[0], h.B2[1] - h.A2[1]) < 0.3);
    ok("a centimetre short is a measure, ten are not", !at({ AB: "50,99", wB1: "0", BB: "68" }).errors.length && at({ AB: "50,9", wB1: "0", BB: "68" }).errors.length > 0);
    const o = RJ.evaluate({ ...d, AB: "51", wB1: "0", BB: "68" }); ok("the whole fall, the body and the gap make the height", near(RJ.fallOf(o.runs[0]) + 1.5 + o.runs[0].clear, 50, 1e-6) && near(RJ.fallOf(o.runs[0]), -o.runs[0].lowAt[2], 1e-6) && RJ.fallOf(o.runs[0]) > o.runs[0].freeFall); ok("it jumps", !o.errors && o.runs.every(r => r.G > 2 && r.G < 6 && !r.blowup)); }
  { /* the width of the pendulum: a circle of 10 m round the pivot, the catch on its side, the farthest point on the other side */
    const at = t => [10 * Math.cos(t), 0, -10 * Math.sin(t)], F = n => ({ taut: 0.5, frames: Array.from({ length: n }, (_, i) => ({ t: 0.1 * i, J: i < 5 ? [at(0.5)[0], 0, at(0.5)[2] + 50 * (0.5 - 0.1 * i)] : at(0.1 * i) })) });
    const w = RJ.swingOf(F(60)), P = at(0.5); ok("the swing: across the circle", near(w.w, 20, 2e-3) && near(w.t, 0.5 + Math.PI, 2e-2) && !w.open); ok("its horizontal part", near(w.side, 2 * P[0], 0.2));
    const s = RJ.swingOf(F(20)); ok("the count ended before the far point", s.open && near(s.w, dist(at(1.9), P), 1e-6)); ok("no catch or no frames: no width", RJ.swingOf({ taut: null, frames: F(20).frames }) === null && RJ.swingOf({ taut: 1 }) === null); }
  /* the wall turned under the exit (user, 22.12.2026) */
  { const d = RJ.defaults("a"), g = RJ.geometry(d), n2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), at = v => ({ ...d, ...RJ.turnA(d, v) }), q = at(20), h = RJ.geometry(q);
    ok("A-bases: right is to the right of one looking out (-y)", RJ.triA({ ...d, side: "r" }).B1[1] < 0 && RJ.triA({ ...d, side: "l" }).B1[1] > 0 && RJ.triA({ ...d, yA: "3" }).A1[1] === -3);
    ok("A-bases: the turn asked is the turn got", near(RJ.wallA(q), 20, 0.1) && near(RJ.wallA(at(-15)), -15, 0.1));
    ok("A-bases turned: the lower anchors keep their places", !h.errors.length && near(n2(h.B, h.B2), n2(g.B, g.B2), 0.02) && near(Math.hypot(h.B[0], h.B[1]), Math.hypot(g.B[0], g.B[1]), 0.02) && q.AB === d.AB);
    ok("A-bases: never behind the wall", (t => t.B1[0] >= -0.01 && t.B2[0] >= -0.01 && !t.errors.length)(RJ.triA(at(90))) && (t => t.B1[0] >= -0.01 && t.B2[0] >= -0.01 && !t.errors.length)(RJ.triA(at(-90))));
    const p = RJ.defaults("p"), a = RJ.geometry({ ...p, jAng: "30" }), b = RJ.geometry({ ...p, jAng: "-30" }), w = v => RJ.runOf({ ...p, jAng: v }, 0);
    ok("pendulum turned: plus to the left, the anchor in its place", near(a.n[0], -0.5) && near(b.n[0], 0.5) && a.A[1] === b.A[1]);
    ok("the wind of 90° blows to the left of one looking out", (w => near(w[0], -5) && near(w[1], 0))(((s, g) => RJ.config(s, g, { share: 1, h: 2 }).wind)({ ...p, jAng: "0", windV: "5", windDir: "90" }, RJ.geometry({ ...p, jAng: "0", windV: "5", windDir: "90" }))));
    ok("pendulum turned: the anchor behind the wall is an error", RJ.geometry({ ...p, jAng: "120" }).errors.length === 1);
  }
  /* tracking without a rope against the GPS tracks of BASE jumps: inside the middle half of the jumps, 8 % more allowed */
  { const { GPS, fall, at } = require("../studies/track_gps.js"), m = require("../../phys.js"), PH = m.PHYS || m;
    for (const [k, d] of Object.entries(GPS)) { const r = fall(RJ, RJE, PH, d.glide).r;
      ok(`tracking, ${k}: the way out from the wall as on GPS`, d.rows.filter(q => q[0] >= 100 && q[0] <= 400).every(q => { const x = at(r, q[0]); return x && x[0] > 0.92 * q[1] && x[0] < 1.08 * q[3] && Math.abs(x[1] / q[5] - 1) < 0.08; })); }
    const f = fall(RJ, RJE, PH, 1.1).r, b = fall(RJ, RJE, PH, 1.1, { rope: true }).r, n = fall(RJ, RJE, PH, 0, { cda: RJ.cdaOf(1.1) }).r;
    ok("the rope slows the tracking down", at(b, 200)[0] < 0.9 * at(f, 200)[0] && at(b, 300)[1] > at(f, 300)[1]);
    ok("tracking grows with the air flow: next to nothing in the first 20 m, a lot by 200", at(f, 20)[0] - at(n, 20)[0] < 1 && at(f, 200)[0] - at(n, 200)[0] > 25);
    ok("tracking goes on through a short jerk of the slack rope and ends when the rope holds", (() => { const p = { ...RJ.defaults("p"), H: "404", dist: "176", hA: "5", jump: [{ mat: "dynSoft", len: "220" }], track: true, glide: "1,1" }, g = RJ.geometry(p), r = RJE.run(RJ.config(p, g, { ...RJ.jumpsOf(p).find(j => j.id === "track"), h: 4 })); return r.trackEnd > 6 && r.trackEnd < r.tPeak; })()); }
  /* ---------- the review of 23.12.2026 (height-physics 0.1.1): each case gave a wrong answer before ---------- */
  { const st = { ...RJ.defaults("i"), att: "knot", distAuto: false, dist: "30", jump: [{ mat: "dynSoft", len: "16,75" }] }, g = RJ.geometry(st);
    ok("review: inclined, knot further than the jump rope reaches: refused, not 39 G", g.errors.length === 1 && g.fixJump >= 30 / 0.98); }
  { const st = { ...RJ.defaults("i"), att: "knot", EA: "40", EB: "90", jump: [{ mat: "dynSoft", len: "30" }] }, g = RJ.geometry(st);
    ok("review: inclined, knot, anchor A further than the knot: the point is found down the base", !g.errors.length && near(g.dist, 25.5, 1e-9) && g.tP > 0); }
  { const st = { ...RJ.defaults("i"), att: "knot", EA: "70", EB: "120", jump: [{ mat: "dynSoft", len: "30" }] }, g = RJ.geometry(st);
    ok("review: inclined, knot, the base too far: the longer jump rope asked for reaches its nearest point", g.errors.length === 1 && 0.85 * g.fixJump >= 66 && g.fixJump < 0.85 * 120); }
  { const st = { ...RJ.defaults("h"), runup: "0" }, j = RJ.jumpsOf(st);
    ok("review: a run-up of 0 m/s stays 0, empty is 3", j[j.length - 1].v0 === 0 && RJ.jumpsOf({ ...st, runup: "" }).slice(-1)[0].v0 === 3); }
  { const st = RJ.defaults("p"), g = RJ.geometry(st), c = RJ.config(st, g, RJ.jumpsOf(st)[0]), m = c.contours[0].jump.tramos[0].mat;
    c.contours[0].jump.tramos[0].mat = { ...m, gm: 1e-6 }; c.tEnd = 1;
    ok("review: a rope far too light for its stiffness is a run that went wrong, not a number", RJE.run(c).blowup === true); }
  { const st = { ...RJ.defaults("h"), track: true, glide: "1,9", needN: "12", needNp: "0", needF: "5", needFp: "0" }, o = RJ.evaluate(st), t = o.runs.find(r => r.id === "track"), n = o.runs[0];
    ok("review: the jump with tracking is not a failure", t && !o.rate.issues.some(i => /обрыв/i.test(i.title) && i.text.includes(t.name)));
    ok("review: the jump with tracking needs the room of a normal jump: 10,3 m against 12", t.clear < 12 && n.clear > 12 && o.rate.issues.some(i => i.level === 3 && i.title === "Мало запаса до земли в прыжке с тречкой"));
    ok("review: the loads of the jump with tracking are held to the margins of a normal jump", o.rate.rows.find(r => r.name === "База").load >= t.ropes.base - 1e-9); }
  { const st = { ...RJ.defaults("pl"), att: "knot" }, o = RJ.evaluate(st), n = o.runs[0], row = o.rate.rows.find(r => r.name === "Блочок на основной");
    ok("review: Polish rig, knot: the pulley on the main base carries what Q does, not the knot R", row && n.pulleyQ < n.pulleyR && near(row.load, n.pulleyQ, 1e-9));
    const W = RJ.num(st.mass) * require("../../phys.js").G / 1000, runs = o.runs.map(r => ({ ...r, rq: r === n ? { gap: 0, hit: { v: 2, F: 0.8 * W, t: 3, after: 0.8 * W } } : null }));
    ok("review: Polish rig: the hit of the pulley is in G of the half of the jumper a normal jump counts", RJ.join(st, [...runs, o.runup]).rate.issues.some(i => i.todo === "rq" && i.title === "Блочок прыжковой бьёт в узел вторичной")); }
  return out;
}
module.exports = { run };
if (require.main === module) {
  const dir = process.argv[2], RJ = require("./load.js")(dir), r = run(RJ, RJE, require(require("path").join(__dirname, "..", "pre.js"))), bad = r.filter(x => !x[1]);
  for (const [n] of bad) console.log("FAIL", n);
  console.log(`unit: ${r.length - bad.length} of ${r.length}`);
  process.exit(bad.length ? 1 : 0);
}
