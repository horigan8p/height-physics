"use strict";
const { RJ, DATA } = require("./engines.js"), { say } = require("./text.js"), { RIG, RJ_SYSTEMS } = require("./schema.js"), { rjKey, extras, extraOf, check, entry } = require("./materials.js");
const has = (k, sys) => RIG[k][2].split(" ").includes(sys), str = v => String(v), LEVEL = ["note", "caution", "serious", "danger"], plain = s => String(s ?? "").replace(/<[^>]+>/g, "");
const num = v => { const t = String(v ?? "").trim(); return t === "" ? null : RJ.num(t); };
const sections = l => (l || []).map(t => ({ material: t.mat.replace(/^db:own /, ""), ...(num(t.len) ? { length_m: num(t.len) } : {}), ...(t.mat.startsWith("bun:") ? { bungeeLimit_pct: num(t.limit) || 150 } : {}) }));
/* the state of the calculator as the rig of this interface */
function show(st) {
  const out = {};
  for (const [k, [key]] of Object.entries(RIG)) {
    if (!has(k, st.sys)) continue;
    let v;
    if (["base", "base2", "jump", "stop", "sec"].includes(key)) v = st.sys === "i" && key === "stop" && st.stopAuto && !num(st.stop?.[0]?.len) ? undefined : sections(st[key]);
    else if (key === "ext.P") { const x = st.ext.P; v = x ? x.at ? { material: x.mat, to: x.at, side_m: num(x.side) ?? 0 } : { material: x.mat, to: "angle", length_m: num(x.len), angle_deg: num(x.ang) ?? 0 } : null; }
    else if (key === "ext.J") { const x = st.att === "jx" ? st.ext.J : null; if (x) v = { material: x.mat, length_m: num(x.len), angle_deg: num(x.ang), ...(x.across === false ? { planAngle_deg: num(x.az) } : {}) }; }
    else if (key.startsWith("ext.")) { const x = st.ext[key.slice(4)]; if (x) v = { material: x.mat, length_m: num(x.len), angle_deg: num(x.ang) ?? 0 }; }
    else if (key === "att") v = { pulley: "pulley", knot: "knot", jx: "extended" }[st.att];
    else if (key === "side") v = st.side === "r" ? "right" : "left";
    else if (key === "kn") v = st.kn !== false;
    else if (key === "spiderDyn") v = !!st.spiderDyn;
    else if (key === "glide") v = st.track ? num(st.glide) : undefined;
    else if (key === "medusaD") v = st.medusa ? num(st.medusaD) : undefined;
    else if (key === "sSide") v = (num(st.sSide) || 0) * (st.sDir === "away" ? -1 : 1);
    else if (key === "dist" && st.sys === "i") v = st.att === "knot" && !st.distAuto ? num(st.dist) : undefined;
    else v = num(st[key]) ?? undefined;
    if (v !== undefined) out[k] = v;
  }
  return out;
}
const defaults = system => ({ system, rig: show(RJ.defaults(RJ_SYSTEMS[system])) });

function ropeJump(input) {
  const sys = RJ_SYSTEMS[input.system], more = extras(input, 1), own = new Set([...(input.materials || []), ...more].map(m => m.id)), errors = check(input.materials, id => rjKey(id) || extraOf(id, 1)), rig = input.rig || {}, st = RJ.defaults(sys);
  st.ext = { ...st.ext };
  const mat = (id, path) => { if (own.has(id)) return "db:own " + id; if (!rjKey(id)) errors.push({ path, message: `unknown material "${id}"` }); return id; };
  for (const [k, v] of Object.entries(rig)) {
    if (v === undefined) continue;
    const path = "rig." + k, key = RIG[k][0];
    if (!has(k, sys)) { errors.push({ path, message: `the system "${input.system}" has no such value` }); continue; }
    if (["base", "base2", "jump", "stop", "sec"].includes(key)) {
      /* only a part that fills a known distance may leave its last length open */
      const open = key !== "jump" && key !== "sec";
      st[key] = v.map((t, i) => { if (t.length_m === undefined && !(open && i === v.length - 1)) errors.push({ path: `${path}[${i}].length_m`, message: open ? "only the last section may go without a length" : "is required" }); if (t.bungeeLimit_pct !== undefined && !t.material.startsWith("bun:")) errors.push({ path: `${path}[${i}].bungeeLimit_pct`, message: "only for a bungee" }); return { mat: mat(t.material, `${path}[${i}].material`), len: t.length_m === undefined ? "" : str(t.length_m), ...(t.bungeeLimit_pct !== undefined ? { limit: str(t.bungeeLimit_pct) } : {}) }; });
      if (key === "stop") st.stopAuto = v[v.length - 1].length_m === undefined;
    } else if (key === "ext.P") {
      if (v === null) { st.ext.P = null; continue; }
      const to = v.to ?? "ground"; if (to === "angle" && v.length_m === undefined) errors.push({ path: path + ".length_m", message: "is required with \"angle\"" });
      st.ext.P = { mat: mat(v.material, path + ".material"), len: str(v.length_m ?? ""), ang: str(v.angle_deg ?? 0), ...(to === "angle" ? {} : { at: to, side: str(v.side_m ?? 0) }) };
    } else if (key === "ext.J") st.ext.J = { mat: mat(v.material, path + ".material"), len: str(v.length_m), ang: str(v.angle_deg ?? 90), az: str(v.planAngle_deg ?? 90), across: v.planAngle_deg === undefined };
    else if (key.startsWith("ext.")) st.ext[key.slice(4)] = { mat: mat(v.material, path + ".material"), len: str(v.length_m), ang: str(v.angle_deg ?? 0) };
    else if (key === "att") st.att = { pulley: "pulley", knot: "knot", extended: "jx" }[v];
    else if (key === "side") st.side = v[0];
    else if (key === "kn" || key === "spiderDyn") st[key] = v;
    else if (key === "glide") { st.track = true; st.glide = str(v); }
    else if (key === "medusaD") { st.medusa = true; st.medusaD = str(v); }
    else if (key === "sSide") { st.sDir = "to"; st.sSide = str(v); }
    else { st[key] = str(v); if (key === "dist") st.distAuto = false; }
  }
  if (rig.jumpExtension && st.att !== "jx") errors.push({ path: "rig.jumpExtension", message: "only with attachment \"extended\"" });
  if (st.att === "jx" && !rig.jumpExtension) errors.push({ path: "rig.jumpExtension", message: "is required with attachment \"extended\"" });
  if (rig.knotAt_pct !== undefined && st.att !== "jx") errors.push({ path: "rig.knotAt_pct", message: "only with attachment \"extended\"" });
  if (rig.exitToKnot_m !== undefined && st.att !== "knot") errors.push({ path: "rig.exitToKnot_m", message: "only with attachment \"knot\"" });
  if (sys === "i" && st.att !== "pulley") for (const k of ["stopper", "extensionStopper"]) if (rig[k]) errors.push({ path: "rig." + k, message: "there is a stopper only with attachment \"pulley\"" });
  if (errors.length) return { ok: false, errors };
  const mine = [...(input.materials || []).map(m => [m.kind === "rope", entry(m)]), ...more.map(m => [m.rope, m.entry])];
  if (mine.length) RJ.setData({ ...DATA, web: mine.filter(x => !x[0]).map(x => x[1]), ropes: mine.filter(x => x[0]).map(x => x[1]) });
  try {
    const o = RJ.evaluate(st);
    if (o.errors) { const back = Object.fromEntries(Object.entries(RIG).filter(([k]) => has(k, sys)).map(([k, [key]]) => [key, k])); return { ok: false, errors: o.errors.map(message => ({ path: "rig", message: plain(message), concerns: [...new Set((o.keys || []).map(k => back[k] || back[k.split(".").slice(0, 2).join(".")]).filter(Boolean))].map(k => "rig." + k) })) }; }
    const run = r => {
      const sw = RJ.swingOf(r);
      return {
        id: r.id, name: r.name, ...(r.what ? { what: r.what } : {}), peak_g: r.G, peak_kN: r.kN, peakAt_s: r.tPeak, onset_g_per_s: r.onset, freeFall_m: r.freeFall, fall_m: RJ.fallOf(r), clearance_m: r.clear,
        swing_m: sw ? sw.w : null, backToWall_m: Number.isFinite(r.wall) ? r.wall : null, ...(Number.isFinite(r.wall) ? { backToWall_mps: r.wallV, backToWallAt_s: r.wallT } : {}), ropes_kN: r.ropes, anchors_kN: r.anchors, pulley_kN: r.pulley, ...(r.pulleyQ !== undefined ? { pulleyQ_kN: r.pulleyQ, pulleyR_kN: r.pulleyR } : {}), ...(r.blowup ? { unstable: true } : {}),
        ...(input.series ? { series: { columns: ["t_s", "g", "base_kN", "stopper_kN", "jumpRope_kN", "speed_mps"], rows: r.series }, path: { columns: ["t_s", "x_m", "y_m", "z_m"], rows: r.frames.map(f => [f.t, ...f.J]) } } : {}),
      };
    };
    /* back to the wall in the normal jump: the limit of the page (LIMITS.WALL), which the model only uses for its advice */
    const n = o.runs[0], near = Math.max(RJ.LIMITS.WALL[0], RJ.LIMITS.WALL[1] * o.g.Lj), fmt = RJ.fmt;
    const wall = Number.isFinite(n.wall) && n.wall < near ? [{ level: "danger", title: say(n.wall <= 0 ? "Удар о стену" : "Близко к стене"), text: n.wall <= 0 ? say("{0}: через {1} с после прыжка прыгун возвращается к стене под экзитом и бьётся о неё со скоростью {2} м/с.", n.name, fmt(n.wallT), fmt(n.wallV || 0))
      : say("{0}: через {1} с после прыжка прыгун проходит в {2} м от стены под экзитом со скоростью {3} м/с. Ближе {4} м мы считаем возвратом к стене.", n.name, fmt(n.wallT), fmt(n.wall), fmt(n.wallV || 0), fmt(near)), todo: "wall" }] : [];
    /* a run that diverged (blowup): its numbers mean nothing, and the remarks made from them neither */
    const lost = [...o.runs, o.runup].filter(r => r.blowup), unstable = lost.length ? [{ level: "danger", title: say("Расчёт разошёлся"), text: say("{0}: модель не справилась с этой навеской, числам не верьте. Так бывает, когда своя верёвка слишком лёгкая для своей жёсткости: проверьте её вес и кривую.", lost.map(r => r.name).join(", ")), todo: "unstable" }] : [];
    return { ok: true, result: {
      rig: { system: input.system, ...show(st) }, fromDefaults: Object.keys(show(st)).filter(k => !(k in rig)),
      jumps: [...o.runs, o.runup].map(run),
      remarks: [...unstable, ...o.rate.issues.map(i => ({ level: LEVEL[i.level] ?? "danger", title: plain(i.title), text: plain(i.text), ...(i.todo ? { todo: plain(i.todo) } : {}) })), ...wall, ...(o.g.warn || []).map(w => ({ level: "caution", title: plain(w.title), text: plain(w.text) })).filter(w => !o.rate.issues.some(i => plain(i.title) === w.title))],
      clearanceAsked_m: { normal: o.rate.needN, failure: o.rate.needF },
    } };
  } finally { if (mine.length) RJ.setData(DATA); }
}
module.exports = { ropeJump, defaults, state: show };
