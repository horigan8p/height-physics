"use strict";
/* The materials the calculations know, and those a caller brings along */
const MORE = require("../model/averages.json"), { DATA, RJ, RJ_ROPES, RJ_ROPE_ORDER, HL, speak } = require("./engines.js");
const EN = { dyn: "Dynamic rope (PMI 10.6 mm, slow pull)", static: "Static rope, median of three", flat: "Flat nylon webbing, median of four", tub: "Tubular nylon webbing, median of eight", soft: "Soft polyester webbing, median of three", hard: "Stiff polyester webbing, median of five", dy: "Dyneema or Vectran webbing, median of two" };
/* averages of the library only: id in the highline, id in rope jumping, name */
const EXTRA = { nylon: ["avg:nylon", "web:nylon", "Nylon webbing of any weave"], polyester: ["avg:polyester", "web:polyester", "Polyester webbing of any kind"], nylonPolyester: ["avg:nylonPolyester", "web:nylonPolyester", "Webbing of nylon and polyester"], dyneema: ["avg:dyneema", "web:dyneema", "Dyneema webbing"], dyneemaPolyester: ["avg:dyneemaPolyester", "web:dyneemaPolyester", "Webbing of Dyneema and polyester"], vectran: ["avg:vectran", "web:vectran", "Webbing of Dyneema and Vectran"], semistatic: ["avg:semistatic", "semistatic", "Semi-static rope 10-13 mm"] };
const MODELS_OF = { dyn: 1, static: 3, flat: 4, tub: 8, soft: 3, hard: 5, dy: 2 }, COUNT = { 3: "three", 4: "four", 5: "five" }, title = k => `${EXTRA[k][2]}, median of ${COUNT[MORE[k].models] || MORE[k].models}`;
const extraOf = (id, i) => Object.keys(EXTRA).find(k => EXTRA[k][i] === id);
/* the engines get them the way they get a material of the caller: those named in the input, as entries of the catalogue */
function extras(input, i) { const ids = new Set(); (function walk(v) { if (typeof v === "string") { if (extraOf(v, i)) ids.add(v); } else if (v && typeof v === "object") Object.values(v).forEach(walk); })(i ? input.rig : input.segments); return [...ids].map(id => { const { m, k, p, w, s, d } = MORE[extraOf(id, i)]; return { id, rope: !!k, entry: { b: "own", n: id, m, k, w, s, p, q: "c", x: "", d } }; }); }
const listed = i => Object.keys(EXTRA).map(k => { const m = MORE[k]; return { id: EXTRA[k][i], name: title(k), kind: m.k ? "rope" : "web", curve: pct(m.p), weight_g_per_m: m.w, width_mm: m.d, strength_kN: m.s, models: m.models, ...(i ? { source: "medians of published elongation tables, DATA.md" } : {}) }; });
const BUN = "Amortiguador|", pct = p => p.map(([f, e]) => [f, +(100 * e).toFixed(3)]);
/* public id -> key of the highline model */
/* own keys only: "avg:constructor" is no material (Object.hasOwn) */
const hlKey = id => id.startsWith("avg:") && Object.hasOwn(DATA.mat, id.slice(4)) ? "avg|" + id.slice(4) : id.startsWith("bun:") && Object.hasOwn(DATA.bun, id.slice(4)) ? BUN + DATA.bun[id.slice(4)].name : null;
const rjKey = id => Object.hasOwn(RJ_ROPES, id) || id.startsWith("web:") && Object.hasOwn(DATA.mat, id.slice(4)) && !["dyn", "static"].includes(id.slice(4)) || id.startsWith("bun:") && Object.hasOwn(DATA.bun, id.slice(4)) ? id : null;
/* { highline: […], ropeJump: […] }: id, name, curve [[kN, % of length]], weight, width, strength, of how many models it is the median */
function materials(lang = "en") {
  return speak(lang, () => {
    const hl = [...Object.keys(DATA.mat).map(k => ["avg:" + k, EN[k]]), ...Object.keys(DATA.bun).map(k => ["bun:" + k, RJ.matDef("bun:" + k).name])].map(([id, name]) => { const m = HL.MODELS[hlKey(id)]; return { id, name, kind: m.kind === "bun" ? "bungee" : /^avg:(dyn|static)$/.test(id) ? "rope" : "web", curve: pct([...m.p, ...(m.tail || [])]), weight_g_per_m: m.w ?? null, width_mm: m.d ?? null, strength_kN: m.s ?? null, ...(id.startsWith("avg:") ? { models: MODELS_OF[id.slice(4)] } : {}) }; });
    const rj = [...RJ_ROPE_ORDER, ...["flat", "tub", "soft", "hard", "dy"].map(k => "web:" + k), ...Object.keys(DATA.bun).map(k => "bun:" + k)].map(id => { const m = RJ.matDef(id); return { id, name: m.name, kind: m.kind === "bun" ? "bungee" : m.kind, curve: pct(m.pts), weight_g_per_m: m.gm, width_mm: m.d, strength_kN: m.mbs, source: m.src }; });
    return { highline: [...hl, ...listed(0)], ropeJump: [...rj, ...listed(1)] };
  });
}
/* the caller's own: checks beyond the schema; [{ path, message }] */
function check(list = [], known) {
  const out = [], seen = new Set();
  list.forEach((m, i) => {
    const at = `materials[${i}]`;
    if (!m.id.trim() || known(m.id) || seen.has(m.id) || ["same", "none"].includes(m.id)) out.push({ path: at + ".id", message: "empty, used twice, or the id of a built-in material" }); seen.add(m.id);
    m.curve.forEach((q, j) => { const w = m.curve[j - 1] || [0, 0]; if (!(q[0] > w[0]) || !(q[1] > w[1])) out.push({ path: `${at}.curve[${j}]`, message: "force and elongation must rise from point to point, from above 0" }); });
  });
  return out;
}
/* as an entry of the catalogue, in the form the engines read */
const FIBRE = { nylon: "PA", polyester: "PES", hmpe: "HMPE" };
const entry = m => ({ b: "own", n: m.id, m: FIBRE[m.fibre || "nylon"], k: m.kind === "rope" ? m.dynamic ? "dynamic" : "static" : "", w: m.weight_g_per_m ?? null, s: m.strength_kN ?? null, p: m.curve.map(([f, e]) => [f, e / 100]), q: "c", x: "", d: m.width_mm ?? (m.kind === "rope" ? 10 : 25) });
module.exports = { materials, hlKey, rjKey, extras, extraOf, check, entry };
