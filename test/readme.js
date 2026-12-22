"use strict";
/* The examples of README.md are run, and what they print must be what the comments next to them say (numbers to three digits) */
const fs = require("fs"), path = require("path"), util = require("util"), ROOT = path.join(__dirname, ".."), text = fs.readFileSync(path.join(ROOT, "README.md"), "utf8").replace(/\r\n/g, "\n");
let n = 0, bad = 0; const short = v => typeof v === "number" ? +v.toPrecision(3) : Array.isArray(v) ? v.map(short) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, short(x)])) : v;
for (const [, code] of text.matchAll(/```js\n([^]*?)```/g)) {
  const want = [...code.matchAll(/console\.log\(.*\);\s*\/\/ (.*)|^\/\/ (.*)$/gm)].map(m => (m[1] || m[2]).trim()), got = [];
  new Function("require", "console", code)(p => require(path.join(ROOT, p)), { log: (...a) => got.push(a.map(v => typeof v === "string" ? v : util.inspect(short(v), { breakLength: Infinity })).join(" ")) });
  if (!want.length || want.length !== got.length) { bad++; console.log("OFF: an example prints", got.length, "lines and tells", want.length); }
  want.forEach((w, i) => { n++; if (w !== got[i]) { bad++; console.log(`OFF: "${got[i]}" instead of "${w}"`); } });
}
/* links inside the repository */
for (const f of ["README.md", "DATA.md", "LICENSE-DATA.md"]) for (const [, to] of fs.readFileSync(path.join(ROOT, f), "utf8").matchAll(/\]\((?!https?:|#)([^)#]+)/g)) { n++; if (!fs.existsSync(path.join(ROOT, to))) { bad++; console.log("OFF: no", to, "for", f); } }
console.log(`readme: ${n - bad} of ${n}`); process.exit(bad ? 1 : 0);
