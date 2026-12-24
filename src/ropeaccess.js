"use strict";
const { IND: I } = require("./engines.js"), { INDF, IND_SYSTEMS } = require("./schema.js");
const LEVEL = { severe: "danger", fix: "serious", minor: "caution" }, ROPE = { m: "carrying", l: "left", r: "right", g: "guy" }, KEY = { carrying: "m", left: "l", right: "r", guy: "g" }, has = (k, sys) => INDF[k][2].split(" ").includes(sys);
const show = (system, s) => ({ system, ...Object.fromEntries(Object.entries(INDF).filter(([k]) => has(k, s.sys) && (k !== "deviceHolds_kN" || s.slip)).map(([k, [key]]) => [k, s[key]])), contours: s.two ? s.loose ? "twoLoose" : "two" : "one", ...(s.loose ? { slack_m: s.spare } : {}) });
const names = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [ROPE[k], v]));
/* the ropes this state has */
const ropesOf = s => Object.keys(s.L).filter(k => !(s.sys === "trolley" && (k === "l" && !s.left || k === "r" && !s.right)));

function ropeAccess(input) {
  const sys = IND_SYSTEMS[input.system], errors = [], d = I.defaults(sys), at0 = I.solve(d).load; let s = { ...d, L: { ...d.L } };
  for (const [k, [key]] of Object.entries(INDF)) if (input[k] !== undefined) { if (!has(k, sys)) errors.push({ path: k, message: `the system "${input.system}" has no such value` }); else s[key] = input[k]; }
  if (input.deviceHolds_kN !== undefined) s.slip = true;
  s.two = (input.contours ?? "two") !== "one"; s.loose = input.contours === "twoLoose"; if (input.slack_m !== undefined) { if (!s.loose) errors.push({ path: "slack_m", message: "only with contours \"twoLoose\"" }); s.spare = input.slack_m; }
  if (input.load && input.ropes_m) errors.push({ path: "load", message: "give either load or ropes_m" });
  if (input.load?.z_m !== undefined && sys !== "tri") errors.push({ path: "load.z_m", message: "only for offPlane" });
  if (input.ropes_m) for (const [k, v] of Object.entries(input.ropes_m)) if (v !== undefined) { if (!ropesOf(s).includes(KEY[k])) errors.push({ path: "ropes_m." + k, message: `this rig has the ropes ${ropesOf(s).map(x => ROPE[x]).join(", ")}` }); else s.L[KEY[k]] = v; }
  if (errors.length) return { ok: false, errors };
  const want = input.load ? [input.load.x_m, input.load.y_m, ...(sys === "tri" ? [input.load.z_m ?? at0[2]] : [])] : input.ropes_m ? null : at0;
  if (want) s = I.place(s, ...want);
  if (!Object.values(s.L).every(Number.isFinite)) return { ok: false, errors: [{ path: "load", message: "the load cannot hang there" }] };
  /* slip: the ropes pulled harder than their devices hold run through them first; the lengths that follow are the ones at rest */
  const c = s.slip ? I.creep(s) : null; if (c) s = c.to;
  const o = I.solve(s), one = s.two ? s.slip ? I.alone(s) : I.solve(I.rest(s), 1) : null, k = I.shock(s, o), off = want ? Math.hypot(...want.map((v, i) => v - o.load[i])) : 0;
  const tension = q => names(Object.fromEntries(Object.entries(q.ropes).map(([x, r]) => [x, r.T])));
  return { ok: true, result: {
    input: { ...show(input.system, s), ropes_m: names(Object.fromEntries(ropesOf(s).map(x => [x, s.L[x]]))) },
    ...(c ? { ranThrough: { ropes_m: names(Object.fromEntries(Object.entries(c.out).map(([x, v]) => [x, v.m]))), wanted_kN: names(Object.fromEntries(Object.entries(c.out).map(([x, v]) => [x, v.want]))), fell: !!c.fell } } : {}),
    load_m: { x: o.load[0], y: o.load[1], ...(sys === "tri" ? { z: o.load[2] } : {}) }, ...(want ? { atAsked: off < 0.05 } : {}), height_m: o.height, onGround: !!o.down, contoursCarrying: o.n,
    ropes: names(Object.fromEntries(Object.entries(o.ropes).map(([x, r]) => [x, { tension_kN: r.T, unloaded_m: r.L, slack: r.slack, ...(Number.isFinite(o.haul?.[x]) ? { toHaul_kN: o.haul[x], toLower_kN: o.keep[x], perPerson_kg: o.hand(x) } : {}) }]))),
    anchors_kN: o.anchors, pulleys_kN: Object.fromEntries(Object.entries(o.pulleys || {}).map(([x, p]) => [x === "V" ? "P" : x, p.T])), ...(o.redir ? { anchorPulleys_kN: Object.fromEntries(Object.values(o.redir).map(r => [r.at, r.T])) } : {}),
    contourBreaks: s.two ? { afterwards: { height_m: one.height, onGround: !!one.down, ropes_kN: tension(one), anchors_kN: one.anchors }, peak: k && k.q && !k.ground ? { lowestHeight_m: k.height, times: k.lam, ropes_kN: tension(k.q), ...(k.beyond ? { atLeast: true } : {}), ...(k.slid && Object.keys(k.slid).length ? { ranThrough_m: names(k.slid), sink_m: k.sink } : {}) } : null, hitsGround: !!k?.ground, ...(s.slip && k?.ground && k.runs ? { runsToGround: true } : {}) } : null,
    remarks: I.issues(s, o).map(i => ({ level: LEVEL[i.level], title: i.title, text: i.text })),
  } };
}
module.exports = { ropeAccess, defaults: system => { const s = I.defaults(IND_SYSTEMS[system]); return { ...show(system, s), ropes_m: names(s.L) }; } };
