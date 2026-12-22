"use strict";
/* One file out of model/ and src/, for Node (dist/height-physics.js, also <script> as the global HeightPhysics) and as a module (dist/height-physics.mjs), and schema/*.json.
     node tools/build.js           writes them
     node tools/build.js --check   compares with what is written; exit code 1 if it is old, or if a file of model/ is not the one of SOURCE.json
   Every file keeps its own scope; the names the engines look for as globals are variables of the bundle, so nothing leaks into the page and nothing of the page gets in. */
const fs = require("fs"), path = require("path"), crypto = require("crypto"), ROOT = path.join(__dirname, ".."), check = process.argv.includes("--check"); let bad = 0;
const say = m => { bad++; console.log("OLD ", m); };
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "model/SOURCE.json"), "utf8"));
for (const [f, { sha256 }] of Object.entries(S.files)) if (crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "model", f))).digest("hex") !== sha256) { console.log(`CHANGED BY HAND  model/${f}`); process.exit(1); }
if (JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version !== S.physics.version) { console.log(`package.json is not of the physics ${S.physics.version}: node tools/sync.js`); process.exit(1); }
const mods = new Map(), key = f => path.relative(ROOT, f).replace(/\\/g, "/");
(function add(file) {
  const id = key(file); if (mods.has(id)) return; let src = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n"); const map = {}; mods.set(id, null);
  if (id === "package.json") src = JSON.stringify({ version: JSON.parse(src).version });
  /* of the record of the source only what the library tells */
  if (id === "model/SOURCE.json") { const { commit, uncommitted, synced } = JSON.parse(src); src = JSON.stringify({ commit, uncommitted, synced }); }
  if (id.endsWith(".json")) src = "module.exports = " + JSON.stringify(JSON.parse(src)) + ";";
  if (id === "model/rj/lang.js") src += "\nmodule.exports = RJ_LANG;"; /* a script of the page: it exports nothing */
  if (!id.endsWith(".json")) for (const m of src.matchAll(/\brequire\("(\.[^"]+)"\)/g)) { const to = path.join(path.dirname(file), m[1]); map[m[1]] = key(to); add(to); }
  mods.set(id, { src, map });
})(path.join(ROOT, "src/index.js"));
const head = `/* height-physics ${JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version}. Built by tools/build.js, not edited by hand. An estimate, not a safety device.
   https://github.com/horigan8p/height-physics. MIT licence, copyright (c) 2026 horigan8p; the data: CC BY 4.0. */\n`;
const body = `"use strict";
var RJ_ROPES, RJ_ROPE_ORDER, RJ_WEB_LOSS, RJ_WEB_NAMES, RJ_TEXT, RJ_LANG, RJE, PHYS, ZIP;
var cache = {}, defs = {
${[...mods].map(([id, { src, map }]) => `${JSON.stringify(id)}: [${JSON.stringify(map)}, function (module, exports, require) {\n${src.trimEnd()}\n}]`).join(",\n")}
};
function load(id) { if (!cache[id]) { var m = cache[id] = { exports: {} }; defs[id][1].call(m.exports, m, m.exports, function (r) { return load(defs[id][0][r]); }); } return cache[id].exports; }
`;
const names = ["highline", "ropeJump", "zipline", "ropeAccess", "calculate", "defaults", "materials", "schemas", "model", "notice", "engines"];
const { schemas } = require("../src/schema.js"), out = {
  "dist/height-physics.js": `${head}(function (root, make) { if (typeof module === "object" && module.exports) module.exports = make(); else root.HeightPhysics = make(); })(typeof self !== "undefined" ? self : this, function () {\n${body}return load("src/index.js");\n});\n`,
  "dist/height-physics.mjs": `${head}const api = (function () {\n${body}return load("src/index.js");\n})();\nexport const { ${names.join(", ")} } = api;\nexport default api;\n`,
  ...Object.fromEntries(Object.entries(schemas).map(([k, s]) => [`schema/${k}.json`, JSON.stringify(s, null, 2) + "\n"])),
};
for (const [f, text] of Object.entries(out)) { const file = path.join(ROOT, f); if (check) { if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text) say(f); } else { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); } }
console.log(check ? bad ? "run: node tools/build.js" : "dist and schema are up to date" : `${mods.size} files in the bundle, ${(out["dist/height-physics.js"].length / 1024).toFixed(0)} KB`);
process.exit(bad ? 1 : 0);
