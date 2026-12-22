"use strict";
/* height-physics: the physics of the rope calculators behind four functions. Input and output are plain JSON; the units stand in the names.
   Every function answers { ok: true, kind, model, notice, result } or { ok: false, kind, errors: [{ path, message }] } and does not throw on bad input. */
const engines = require("./engines.js"), { schemas, RJ_SYSTEMS, IND_SYSTEMS } = require("./schema.js"), validate = require("./validate.js"), { materials } = require("./materials.js"), SOURCE = require("../model/SOURCE.json"), VERSION = require("../package.json").version;
const RJA = require("./ropejump.js"), ZA = require("./zipline.js"), IA = require("./ropeaccess.js"), RUN = { highline: require("./highline.js"), ropeJump: RJA.ropeJump, zipline: ZA.zipline, ropeAccess: IA.ropeAccess };
const NOTICE = "An estimate, not a safety device: it does not replace a load cell, a test with a dead weight or a competent person on the spot.";
const model = Object.freeze({ version: VERSION, sourceCommit: SOURCE.commit, sourceHadUncommittedChanges: SOURCE.uncommitted.length > 0, synced: SOURCE.synced });
/* no Infinity, NaN or typed arrays in the answer: it must survive JSON */
const clean = v => typeof v === "number" ? Number.isFinite(v) ? v : null : Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v, clean) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && typeof x !== "function").map(([k, x]) => [k, clean(x)])) : v;
function calculate(kind, input = {}) {
  if (!Object.prototype.hasOwnProperty.call(RUN, kind)) return { ok: false, kind, errors: [{ path: "kind", message: `expected one of ${Object.keys(RUN).join(", ")}` }] };
  const errors = validate(schemas[kind], input); if (errors.length) return { ok: false, kind, errors };
  try {
    const r = engines.speak(input.lang ?? "en", () => RUN[kind](input));
    return r.ok ? { ok: true, kind, model, notice: NOTICE, result: clean(r.result) } : { ok: false, kind, errors: r.errors };
  } catch (e) { return { ok: false, kind, errors: [{ path: "(model)", message: "the model failed on this input: " + (e && e.message) }] }; }
}
/* an input that can be counted as it is */
function defaults(kind, system) {
  if (kind === "highline") return { tension_kN: 1.5, mass_kg: 80, position_pct: 50, bounce_m: 1, dynamicLeash: true, segments: [{ length_m: 50, main: "avg:flat", backup: "same", backupExtra_pct: 8 }] };
  if (kind === "ropeJump" && RJ_SYSTEMS[system]) return RJA.defaults(system);
  if (kind === "zipline") return ZA.defaults();
  if (kind === "ropeAccess" && IND_SYSTEMS[system]) return IA.defaults(system);
  throw new Error(`defaults(kind, system): highline; zipline; ropeJump with ${Object.keys(RJ_SYSTEMS).join(", ")}; ropeAccess with ${Object.keys(IND_SYSTEMS).join(", ")}`);
}
module.exports = {
  highline: x => calculate("highline", x), ropeJump: x => calculate("ropeJump", x), zipline: x => calculate("zipline", x), ropeAccess: x => calculate("ropeAccess", x),
  calculate, defaults, materials, schemas, model, notice: NOTICE,
  /* the engines themselves, for the calculators and the tests; they change with the model, without a new major version */
  engines,
};
