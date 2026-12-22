"use strict";
const { ZIP: Z, ZIPM: M } = require("./engines.js"), { ZIPF } = require("./schema.js");
const CABLE = { steel10: "s10", steel12: "s12", static: "static", superstatic: "htp" }, LEVEL = { severe: "danger", fix: "serious", minor: "caution" }, FREE = ["trolleyMass_kg", "rolling_pct", "trolleyMaxSpeed_kmh", "trolleyLoad_kN"];
const val = (key, v) => key === "cable" ? CABLE[v] : key === "brake" && v === "friction" ? "rub" : v, back = (key, v) => key === "cable" ? Object.keys(CABLE).find(k => CABLE[k] === v) : v === "rub" ? "friction" : v;
const show = s => Object.fromEntries(Object.entries(ZIPF).map(([k, [key]]) => [k, back(key, s[key])]).filter(([k, v]) => v !== "" && !(s.brake === "none" && /^brake./.test(k))));

function zipline(input) {
  const raw = {}, trolley = input.trolley ?? "trac", errors = [];
  if (trolley === "own") { for (const k of FREE) if (input[k] === undefined) errors.push({ path: k, message: "is required with trolley \"own\"" }); raw.trolley = "own"; }
  else { Object.assign(raw, M.trolleyPatch(trolley)); if (FREE.some(k => input[k] !== undefined && input[k] !== raw[ZIPF[k][0]])) raw.trolley = "own"; }
  if (input.brake === "none") for (const k of ["brakeStart_m", "brakeTravel_m", "brakeStrength"]) if (input[k] !== undefined) errors.push({ path: k, message: "there is no brake" });
  if (errors.length) return { ok: false, errors };
  for (const [k, [key]] of Object.entries(ZIPF)) if (input[k] !== undefined && key !== "trolley") raw[key] = val(key, input[k]);
  if (input.endStrength_pct === undefined) raw.eff = Z.endsOf(raw.cable || Z.DEFAULTS.cable);
  const { s, err, ok } = M.read(raw), name = Object.fromEntries(Object.entries(ZIPF).map(([k, [key]]) => [key, k]));
  if (!ok) return { ok: false, errors: Object.entries(err).map(([k, message]) => ({ path: name[k] || k, message })) };
  const e = M.evaluate(s), END = { end: "end", stop: "stopped", ground: "ground" };
  return { ok: true, result: {
    input: show(s), lines: e.lines, slope_pct: e.slope, emptySag_m: e.sag0, unloadedLength_m: e.L0, greatestTension_kN: e.force, safetyFactor: e.sf, brakeStrength: s.brake === "none" ? null : e.k, tension20CColder_kN: e.cold,
    riders: e.riders.map((r, i) => ({ who: ["lightest", "person", "heaviest"][i], mass_kg: r.m, reachesBrake: r.got, endsAs: END[r.out] || r.out, endsAt_m: r.x, time_s: r.t, topSpeed_kmh: r.top * Z.KMH, topSpeedAt_m: r.topX, speedAtBrake_kmh: r.vb === null ? null : r.vb * Z.KMH, speedAtEnd_kmh: r.v * Z.KMH, speedAtEndWithoutBrake_kmh: r.noBrake * Z.KMH, braking_g: r.dec, brakeUsed_m: r.into, swing_deg: r.swing, clearance_m: Number.isFinite(r.clear) ? r.clear : null, clearanceAt_m: r.clearX, trolley_kN: r.N, tensionA_kN: r.TA, tensionB_kN: r.TB })),
    ropeBreaks: e.broken ? { clearance_m: e.broken.clear, at_m: e.broken.x, tension_kN: e.broken.T, safetyFactor: e.broken.sf, peak_g: e.broken.g, drop_m: e.broken.drop } : null,
    remarks: M.issues(e).map(i => ({ level: LEVEL[i.level], title: i.title, text: i.text })),
  } };
}
module.exports = { zipline, defaults: () => { const s = M.read({}).s; return show(s); } };
