"use strict";
/* What the tests of the interface share */
const H = require("../dist/height-physics.js");
let n = 0, bad = 0; const ok = (name, v) => { n++; if (!v) { bad++; console.log("FAILED", name); } }, near = (a, b, e = 1e-9) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), J = JSON.stringify;
const refuses = (name, r, path) => ok(`refuses ${name}`, r.ok === false && r.errors.length && r.errors.some(e => e.path === path && e.message));
const texts = v => typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(texts) : [];
const sound = (name, r) => { ok(`${name}: counted${r.ok ? "" : " " + J(r.errors)}`, r.ok); if (r.ok) { ok(`${name}: survives JSON`, J(JSON.parse(J(r))) === J(r)); ok(`${name}: no Russian in English`, !texts(r).some(t => /[А-Яа-яЁё]/.test(t))); ok(`${name}: says it is an estimate`, /not a safety device/.test(r.notice)); } return r.result; };
const done = name => { console.log(`${name}: ${n - bad} of ${n}`); process.exit(bad ? 1 : 0); };
module.exports = { H, ok, near, J, refuses, sound, done };
