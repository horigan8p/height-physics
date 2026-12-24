"use strict";
/* All the tests, several at once, each in its own process: node test/run.js [how many at once]. The library must be built (tools/build.js). */
const { spawn } = require("child_process"), path = require("path"), os = require("os"), ROOT = path.join(__dirname, "..");
/* the longest first */
const PARTS = 5, JOBS = [...Array.from({ length: PARTS }, (_, i) => ["test/ropejump-unit.js", String(i), String(PARTS)]), ["test/reference.js"], ["test/efficiency.js"], ["test/slip.js"], ...["aBases", "skateblock", "polish", "block", "inclined", "horizontal"].map(s => ["test/api-jump.js", s]), ["test/api-jump.js"], ["model/zip/tests/unit.js"], ["model/ind/tests/unit.js"], ["test/exact.js"], ["test/api.js"], ["test/readme.js"], ["test/browser.js"], ["test/materials.js"], ["test/mcp.js"], ["test/review.js"]];
let left = JOBS.length, bad = 0; const queue = [...JOBS];
function next() {
  const job = queue.shift(); if (!job) return;
  const t0 = Date.now(), p = spawn(process.execPath, [path.join(ROOT, job[0]), ...job.slice(1)]); let out = "";
  p.stdout.on("data", d => out += d); p.stderr.on("data", d => out += d);
  p.on("close", code => { if (code !== 0) bad++; console.log(`${code === 0 ? "ok    " : "FAILED"} ${job.join(" ")}, ${((Date.now() - t0) / 1000).toFixed(1)} s\n${out.trimEnd().replace(/^/gm, "       ")}`); if (--left) next(); else { console.log(bad ? `${bad} of ${JOBS.length} failed` : `all ${JOBS.length} passed`); process.exit(bad ? 1 : 0); } });
}
for (let i = 0; i < (+process.argv[2] || Math.max(2, os.cpus().length - 3)); i++) next();
