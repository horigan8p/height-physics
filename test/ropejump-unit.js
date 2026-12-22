"use strict";
/* The calculator's own unit tests of rope jumping (model/rj/tests/unit.js) on the built library: node test/ropejump-unit.js [part parts].
   One check does not apply here: it counts the models of the makers' catalogue, which is not in this repository (DATA.md). The packing of ready results for the page
   (rj/pre.js) is no physics either: its checks are left out by the tests themselves.
   In parts: the body of run() is cut into whole statements; declarations go to every part, the rest is dealt out in turn. The pieces must join to the very same text. */
const fs = require("fs"), path = require("path"), vm = require("vm"), Module = require("module"), { RJ, RJE } = require("../dist/height-physics.js").engines;
const FILE = path.join(__dirname, "../model/rj/tests/unit.js"), SKIP = "menu: every model of the base once", part = +(process.argv[2] || 0), parts = +(process.argv[3] || 1);
const src = fs.readFileSync(FILE, "utf8"), HEAD = "function run(RJ, RJE, RJPre) {\n", from = src.indexOf(HEAD) + HEAD.length, to = src.indexOf("\n  return out;\n}\n", from);
if (from < HEAD.length || to < 0) { console.log("run() is not where it was"); process.exit(1); }
const body = src.slice(from, to), pieces = []; let hold = "";
for (const l of body.split(/(?<=\n)/)) { hold += l; try { new vm.Script(`(function () {${hold}\n})`); pieces.push(hold); hold = ""; } catch { /* the statement goes on in the next line */ } }
if (hold || pieces.join("") !== body) { console.log("run() cannot be cut into statements"); process.exit(1); }
let n = 0; const mine = pieces.filter(p => /^\s*(?:\/\*[^]*?\*\/\s*)*(?:const|let)\b/.test(p) || !p.replace(/\/\*[^]*?\*\//g, "").trim() || n++ % parts === part);
const m = new Module(FILE); m.filename = FILE; m._compile(src.slice(0, from) + mine.join("") + src.slice(to), FILE);
const r = m.exports.run(RJ, RJE), bad = r.filter(([k, ok]) => !ok && k !== SKIP), skipped = r.filter(([k]) => k === SKIP).length;
for (const [k] of bad) console.log("FAIL", k);
console.log(`ropejump unit${parts > 1 ? `, part ${part + 1} of ${parts}` : ""}: ${r.length - skipped - bad.length} of ${r.length - skipped}${skipped ? ", 1 skipped" : ""}`);
process.exit(bad.length || !r.length ? 1 : 0);
