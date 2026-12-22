"use strict";
/* The MCP server as a client sees it: a process of its own, lines in and out, both generations of the protocol */
const { spawn } = require("child_process"), path = require("path"), { H, ok, J, done } = require("./check.js"), FILE = path.join(__dirname, "..", "mcp", "server.js");
function open() {
  const p = spawn(process.execPath, [FILE], { stdio: ["pipe", "pipe", "inherit"] }), seen = [], wait = []; let rest = "", n = 0;
  p.stdout.setEncoding("utf8"); p.stdout.on("data", d => { const l = (rest + d).split("\n"); rest = l.pop(); for (const x of l) { seen.push(JSON.parse(x)); for (const w of [...wait]) w(); } });
  const until = (f, ms = 60000) => new Promise((yes, no) => { const t = setTimeout(() => no(new Error("no answer: " + f)), ms), look = () => { const m = seen.find(f); if (m) { clearTimeout(t); wait.splice(wait.indexOf(look), 1); yes(m); } }; wait.push(look); look(); });
  const raw = s => p.stdin.write(s), post = m => raw(J({ jsonrpc: "2.0", ...m }) + "\n");
  return { p, seen, until, raw, post, ask: (method, params, id = ++n) => { post({ id, method, params }); return until(m => m.id === id); }, end: () => new Promise(r => { p.on("exit", r); p.stdin.end(); }) };
}
const META = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} }, five = v => JSON.parse(J(v), (k, x) => typeof x === "number" ? +x.toPrecision(5) : x), body = r => JSON.parse(r.result.content[0].text);
const old = async () => {
  const c = open();
  ok("before initialize nothing is served", (await c.ask("tools/list", {})).error.code === -32602);
  const hi = (await c.ask("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } })).result; c.post({ method: "notifications/initialized" });
  ok("initialize: the version asked for", hi.protocolVersion === "2025-06-18" && hi.serverInfo.name === "height-physics" && /not a safety device/.test(hi.instructions));
  ok("an unknown version: the newest of the older ones", (await c.ask("initialize", { protocolVersion: "2099-01-01", capabilities: {} })).result.protocolVersion === "2025-11-25");
  const { tools } = (await c.ask("tools/list", {})).result, tool = n => tools.find(t => t.name === n);
  ok("six tools, each with a schema of an object", tools.length === 6 && tools.every(t => t.description && t.inputSchema.type === "object" && t.annotations.readOnlyHint)); ok("no curves in time", !("series" in tool("rope_jump").inputSchema.properties)); ok("the schema of the library", J(tool("zipline").inputSchema.properties) === J(H.schemas.zipline.properties));
  ok("ping", J((await c.ask("ping")).result) === "{}"); ok("an unknown method", (await c.ask("resources/list")).error.code === -32601); ok("an unknown tool", (await c.ask("tools/call", { name: "bungee" })).error.code === -32602);
  const call = (name, args) => c.ask("tools/call", { name, arguments: args });
  for (const [name, kind, system] of [["highline", "highline"], ["zipline", "zipline"], ["rope_access", "ropeAccess", "trolley"], ["rope_jump", "ropeJump", "horizontal"]]) {
    const input = body(await call("example_input", { calculation: name, ...(system ? { system } : {}) })), r = await call(name, input);
    ok(`${name}: the numbers of the library`, r.result.isError === false && J(body(r)) === J(five(H.calculate(kind, input)))); ok(`${name}: with the notice`, /not a safety device/.test(body(r).notice));
  }
  const bad = await call("highline", { tension_kN: 2, segments: [{ length_m: 60, main: "nylon" }] }); ok("a mistake in the input is told, not thrown", bad.result.isError === true && body(bad).errors[0].path === "segments[0].main");
  ok("no series", (await call("rope_jump", { system: "pendulum", series: true })).result.isError); ok("a system it has not", (await call("example_input", { calculation: "rope_jump", system: "trolley" })).result.isError && (await call("example_input", { calculation: "highline", system: "pendulum" })).result.isError); ok("no arguments", (await call("list_materials", {})).result.isError && (await call("list_materials", { for: "constructor" })).result.isError);
  for (const [name, k] of [["highline", "highline"], ["rope_jump", "ropeJump"]]) ok(`materials of ${name}`, J(body(await call("list_materials", { for: name })).map(m => m.id)) === J(H.materials()[k].map(m => m.id)));
  /* broken input, a letter cut in two, two messages in one piece */
  c.raw("{oops\n"); ok("a broken line", (await c.until(m => m.error?.code === -32700)).id === undefined); c.raw("[]\n"); await c.until(m => m.error?.code === -32600);
  const line = Buffer.from(J({ jsonrpc: "2.0", id: "ж", method: "ping" }) + "\n" + J({ jsonrpc: "2.0", id: "z", method: "ping" }) + "\n"), cut = line.indexOf(Buffer.from("ж")) + 1; c.raw(line.subarray(0, cut)); await new Promise(r => setTimeout(r, 100)); c.raw(line.subarray(cut)); await c.until(m => m.id === "ж"); await c.until(m => m.id === "z"); ok("lines are put together", true);
  ok("ends with its client", await c.end() === 0);
};
const modern = async () => {
  const c = open(), ask = (method, params = {}, id) => c.ask(method, { ...params, _meta: { ...META, ...params._meta } }, id);
  const d = (await ask("server/discover")).result; ok("discover", d.resultType === "complete" && d.supportedVersions.includes("2026-07-28") && d.capabilities.tools && d.ttlMs > 0 && d._meta["io.modelcontextprotocol/serverInfo"].name === "height-physics");
  const e = (await ask("tools/list", { _meta: { "io.modelcontextprotocol/protocolVersion": "1900-01-01" } })).error; ok("an unknown version is refused with the known ones", e.code === -32022 && e.data.supported.includes("2026-07-28") && e.data.requested === "1900-01-01");
  ok("capabilities are required", (await c.ask("tools/list", { _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28" } })).error.code === -32602);
  const l = (await ask("tools/list")).result; ok("the list may be kept", l.tools.length === 6 && l.cacheScope === "public" && l.resultType === "complete");
  /* a long jump: it tells that it is alive, others are served meanwhile, and it can be stopped */
  c.post({ id: "long", method: "tools/call", params: { name: "rope_jump", arguments: { system: "aBases" }, _meta: { ...META, progressToken: "p" } } });
  const r = await ask("tools/call", { name: "highline", arguments: H.defaults("highline") }); ok("a short one does not wait for a long one", r.result.isError === false && r.result.resultType === "complete" && !c.seen.some(m => m.id === "long"));
  ok("the id of a running one is not taken twice", (await ask("ping", {}, "long")).error.code === -32600); c.seen.splice(c.seen.findIndex(m => m.id === "long"), 1);
  await c.until(m => m.method === "notifications/progress" && m.params.progressToken === "p" && m.params.progress >= 5); ok("progress", true);
  c.post({ method: "notifications/cancelled", params: { requestId: "long" } }); await new Promise(r => setTimeout(r, 7000)); ok("cancelled: no answer and no more progress", !c.seen.some(m => m.id === "long") && c.seen.filter(m => m.method === "notifications/progress").length === 1);
  c.post({ id: "left", method: "tools/call", params: { name: "rope_jump", arguments: { system: "aBases" }, _meta: META } }); await new Promise(r => setTimeout(r, 1000)); const t = Date.now(); ok("ends with its client in the middle of a jump", await c.end() === 0 && Date.now() - t < 5000);
};
Promise.all([old(), modern()]).then(() => done("mcp"), e => { console.log("FAILED", e); process.exit(1); });
