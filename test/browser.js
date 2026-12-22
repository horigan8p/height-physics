"use strict";
/* The library as a page sees it: a plain script that finds no require, module and process; and as a module. Both must answer as in Node */
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), DIST = path.join(__dirname, "../dist"), H = require("../dist/height-physics.js");
const ask = L => JSON.stringify([L.highline(L.defaults("highline")), L.zipline({}), L.ropeAccess({ system: "offPlane" }), L.ropeJump({ system: "horizontal" })].map(r => [r.ok, r.result]));
(async () => {
  const page = {}, before = Object.getOwnPropertyNames(globalThis).join();
  new Function("self", "require", "module", "exports", "process", "global", "Buffer", fs.readFileSync(path.join(DIST, "height-physics.js"), "utf8"))(page);
  const want = ask(H), esm = await import(pathToFileURL(path.join(DIST, "height-physics.mjs")).href);
  const checks = { "only HeightPhysics is added to the page": Object.keys(page).join() === "HeightPhysics" && Object.getOwnPropertyNames(globalThis).join() === before, "script: the same answers": ask(page.HeightPhysics) === want && want.startsWith("[[true"), "module: the same answers": ask(esm) === want, "module: the same names": Object.keys(H).every(k => k in esm) };
  for (const [k, ok] of Object.entries(checks)) if (!ok) console.log("FAILED", k);
  const bad = Object.values(checks).filter(v => !v).length; console.log(`browser: ${4 - bad} of 4`); process.exit(bad ? 1 : 0);
})();
