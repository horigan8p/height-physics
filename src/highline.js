"use strict";
const { HL, RJ } = require("./engines.js"), { say } = require("./text.js"), { hlKey, extras, extraOf, check, entry } = require("./materials.js");
const span = (a, f) => { const v = a.map(f); return { min: Math.min(...v), max: Math.max(...v) }; };

function highline(input) {
  const own = new Map((input.materials || []).map((m, i) => [m.id, `own|${i}`])), errors = check(input.materials, id => hlKey(id) || extraOf(id, 0)), M = HL.MODELS, more = extras(input, 0);
  const key = (id, path) => { const k = own.get(id) || hlKey(id); if (!k) errors.push({ path, message: `unknown material "${id}"` }); return k; };
  const drop = () => { for (const k of own.values()) { delete M[k]; for (const s of Object.keys(HL.curveCache)) if (s.startsWith(k + "@")) delete HL.curveCache[s]; } for (const k of Object.getOwnPropertyNames(M)) if (k.startsWith("mix|") && k.includes('"own|')) delete M[k]; };
  for (const m of input.materials || []) M[own.get(m.id)] = { ...entry(m), brand: "own", kind: m.kind === "rope" ? "rope" : "web" };
  for (const m of more) { own.set(m.id, "own|" + m.id); M["own|" + m.id] = { ...m.entry, brand: "own", kind: m.rope ? "rope" : "web" }; }
  try {
    const whole = (v, path) => {
      if (typeof v === "string") return key(v, path);
      const list = v.map((p, i) => [key(p.material, `${path}[${i}].material`), p.length_m, i]); if (list.some(p => !p[0])) return null;
      for (const [k, , i] of list) if (HL.isBun(k)) { errors.push({ path: `${path}[${i}].material`, message: "a shock absorber cannot be a piece: make it a segment of its own" }); return null; }
      return HL.mixKey(list.map(([k, l]) => [k, l]));
    };
    const segs = input.segments.map((s, i) => {
      /* the first piece is the backup "same": its error, if any, is told by whole() already */
      const at = `segments[${i}]`, main = whole(s.main, at + ".main"), first = typeof s.main === "string" ? main : main ? own.get(s.main[0].material) || hlKey(s.main[0].material) : null, want = s.backup ?? "same";
      const back = want === "none" ? null : want === "same" ? first : whole(want, at + ".backup"), bun = !!main && HL.isBun(main);
      if (bun && want === "same") errors.push({ path: at + ".backup", message: "a shock absorber needs a backup of webbing or rope, or \"none\"" });
      else if (back && HL.isBun(back)) errors.push({ path: at + ".backup", message: "a shock absorber cannot be a backup" });
      /* a shock absorber needs a backup much longer than it is, as on the page (newAbsorber: 150 %); 8 % would hold it still */
      return { len: s.length_m, main, back, extra: back ? s.backupExtra_pct ?? (bun ? 150 : 8) : 0, bun };
    });
    const D = segs.reduce((a, s) => a + s.len, 0); if (!(D >= 3 && D <= 5000)) errors.push({ path: "segments", message: `the line must be 3 to 5000 m long, this one is ${+D.toFixed(2)} m` });
    /* the webbing is what the model stretches to the tension: shock absorbers keep their length (model/highline.js, buildSegments) */
    if (segs.length && segs.every(s => s.bun)) errors.push({ path: "segments", message: "a line of shock absorbers only cannot be brought to a tension: add a segment of webbing or rope" });
    if (errors.length) return { ok: false, errors };
    /* the same values as expertConfig() of the page */
    const cfg = { T0: input.tension_kN, mass: input.mass_kg ?? 80, bounce: input.bounce_m ?? 1, pos: (input.position_pct ?? 50) / 100, drop: HL.LEASH_M + HL.BODY_M, dyn: input.dynamicLeash ?? true, segs, D }; cfg.rise = cfg.bounce / 2;
    const res = HL.STIFF.map(k => HL.simulate(cfg, k));
    if (res.some(r => !r)) return { ok: false, errors: [{ path: "tension_kN", message: "these segments do not reach this tension on this length: lower the tension or look at the shock absorbers" }] };
    const W = cfg.mass * HL.G / 1000, F = HL.SPARE.FORCE, S = HL.SPARE.SAG;
    const forces = (v, cut) => {
      const end = i => ({ total_kN: span(v, o => o.ends[i].total), horizontal_kN: span(v, o => o.ends[i].side), vertical_kN: span(v, o => o.ends[i].down) }), k = HL.weakest(cfg, cut), a = span(v, o => o.anchor), l = span(v, o => o.leash);
      return { anchor_kN: { ...a, withMargin: a.max * F }, anchorA: end(0), anchorB: end(1), person_kN: { ...l, withMargin: l.max * F }, person_g: span(v, o => o.leash / W), weakestStrength_kN: k ? HL.MODELS[k].s : null, strengthRatio: k ? HL.MODELS[k].s / a.max : null };
    };
    const depth = v => { const s = span(v, o => o.sag); return { ...s, withMargin: s.max * S }; };
    /* the rise of the force: a spring from standing to the lowest point, both on the same webbing; the force standing (res.force) is that of a stiffer one */
    const fall = (pick, cut) => { const v = res.map(pick), on = v.map((o, i) => HL.onsetOf(cfg, o, res[i].stand)); return { ...forces(v, cut), depth_m: depth(v), onset_g_per_s: on.every(Number.isFinite) ? span(on, x => x) : null }; };
    const tight = HL.STIFF.map(k => HL.backupLoad(cfg, k)), broken = segs.map((s, i) => s.back ? { segment: i, standing: fall(r => r.cut[i].stand, i), fromBounce: fall(r => r.cut[i].bounce, i) } : null).filter(Boolean);
    const out = {
      span_m: D, line: { weight_kg: span(res, r => r.lineKg), emptySag_m: span(res, r => r.emptySag), leastAnchor_kN: Math.max(...res.map(r => r.floor)) || null },
      standing: { ...forces(res.map(r => r.force), -1), depth_m: depth(res.map(r => r.stand)) },
      leashFall: fall(r => r.leash, -1), leashFallFromBounce: fall(r => r.leashBounce, -1),
      mainBreaks: broken, allMainsBreak: res[0].all ? { standing: fall(r => r.all.stand, "all"), fromBounce: fall(r => r.all.bounce, "all") } : null,
      noBackup: segs.map((s, i) => s.back ? -1 : i).filter(i => i >= 0),
      backup: segs.map((s, i) => { const t = tight.map(x => x[i]); return t[0] ? { segment: i, tightFrom_kN: span(t, x => x.limit), walking_kN: span(t, x => x.walkMax), tightWhileWalking: t.some(x => x.from !== null) } : null; }).filter(Boolean),
      wind: { speed_mps: HL.WIND.SPEED, extraAnchor_kN: span(res, r => HL.windLoad(cfg, r)), matters: D >= HL.WIND.FROM },
      person: { feetBelowLine_m: HL.FEET_M, margin: { force: F, depth: S } },
    };
    /* the line is heavier than the tension asked for: the model counts with its weight instead (model/engine.js, emptyTension) */
    const least = out.line.leastAnchor_kN;
    out.remarks = least ? [{ level: "caution", title: say("Линия провисает под своим весом"), text: say("Линия весит {0} кг и сама натягивает анкер не меньше чем на {1} кН, а задано {2} кН. Всё посчитано для {1} кН.", RJ.fmt(out.line.weight_kg.max, 0), RJ.fmt(least, 2), RJ.fmt(input.tension_kN, 2).replace(/[.,]?0+$/, "")), todo: "tension" }] : [];
    return { ok: true, result: out };
  } finally { drop(); HL.forgetMixes(); }
}
module.exports = highline;
