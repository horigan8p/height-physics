#!/usr/bin/env node
"use strict";
/* An MCP server over stdio: the four calculations as tools for a language model. It only counts: no files, no network, no state.
     node mcp/server.js
   One JSON-RPC message per line. Both generations of the protocol: 2026-07-28 (every request says its version in _meta) and the older ones (initialize).
   Every calculation runs in a thread of its own, so that a long jump can be cancelled and does not hold up the rest. */
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads"), H = require("../dist/height-physics.js");

/* ---------- the thread: one calculation ---------- */
if (!isMainThread) return void parentPort.postMessage(H.calculate(workerData.kind, workerData.input));

/* ---------- the tools ---------- */
const KINDS = { highline: "highline", rope_jump: "ropeJump", zipline: "zipline", rope_access: "ropeAccess" };
const schemaOf = kind => { const { $id, title, description, ...s } = H.schemas[kind], { series, ...properties } = s.properties; return { ...s, properties }; };
const systemsOf = kind => H.schemas[kind].properties.system.enum, LAST = " Returns { ok, model, notice, result } with the units in the names of the fields.";
const DESCRIPTION = {
  highline: "Loads and depths on a slackline highline: a person standing, a leash fall, a fall from a bounce, a broken main caught by the backup. `min` and `max` come from two stiffnesses of the webbing and are not error bounds; `withMargin` is the upper number with a margin taken from field tests: compare that one with a limit. `depth_m` is how far the line goes down below the anchors, not the person: the feet are `person.feetBelowLine_m` lower, add it for the clearance. A tension below what the weight of the line allows is counted as that least one, and `remarks` says so." + LAST,
  rope_jump: "Rope jumping (rope swing, pendulum jump; not bungee): one jump on one of seven rigs, stepped through time, with the failures of single parts and a jump with a run-up. Gives the load on the jumper in g, the fall, the room left above the ground, the way back to the wall and the force in every rope. What is not given comes from a default rig with an exit 50 m up and is listed in `fromDefaults`. Takes seconds; \"aBases\" one to two minutes." + LAST,
  zipline: "Zipline (tyrolean): the ride of the lightest, the given and the heaviest person along one steel cable or two ropes: speed, where it stops, braking, clearance, tension, strength. A default that does not suit the line given takes the nearest value that does and is listed in `fittedDefaults`." + LAST,
  rope_access: "Rope access: a load held by ropes between anchors at rest: tensions, forces on the anchors, the pull to haul and to lower, and what happens when one of two systems fails." + LAST,
};
const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const TOOLS = [
  ...Object.entries(KINDS).map(([name, kind]) => ({ name, title: H.schemas[kind].title, description: DESCRIPTION[name], inputSchema: schemaOf(kind), annotations: READ })),
  { name: "list_materials", title: "Built-in ropes and webbings", description: "The ids that `highline` and `rope_jump` take as a material, with weight, strength and elongation [kN, %]. They are averages of several products and estimates; for a real rig give the curve of the actual webbing in `materials`.", inputSchema: { type: "object", properties: { for: { type: "string", enum: ["highline", "rope_jump"], description: "Which calculation: their ids differ." }, lang: { type: "string", enum: ["en", "es", "ru"], default: "en", description: "Language of the names of the ropes for rope_jump." } }, required: ["for"], additionalProperties: false }, annotations: READ },
  { name: "example_input", title: "A complete input to start from", description: "A complete input that can be counted as it is; for rope_jump and rope_access the default rig of a system. A starting point to change, not a recommended rig.", inputSchema: { type: "object", properties: { calculation: { type: "string", enum: Object.keys(KINDS), description: "The tool the input is for." }, system: { type: "string", enum: [...systemsOf("ropeJump"), ...systemsOf("ropeAccess").filter(s => !systemsOf("ropeJump").includes(s))], description: `Required for rope_jump (${systemsOf("ropeJump").join(", ")}) and rope_access (${systemsOf("ropeAccess").join(", ")}).` } }, required: ["calculation"], additionalProperties: false }, annotations: READ },
];
const INSTRUCTIONS = `Estimates of loads on highlines, rope jumping rigs, ziplines and rope access systems.
- ${H.notice} Say so whenever you give the numbers. Never tell the user that a rig is safe: the absence of remarks does not mean it.
- The numbers can be wrong by a third and more in either direction. No measured loads of rope jumping were found, so that part is checked only against other calculations.
- Ask for the values that decide the result (lengths, heights, tension, mass, ropes) instead of filling them in. Name every value you assumed and everything in \`fromDefaults\`.
- The built-in materials are averages. Ask for the elongation table of the real webbing or rope and pass it in \`materials\`.
- Do not work the numbers out yourself where a tool can: call it again with the changed value.`;

/* five digits are more than the model knows, and they save half of the text */
const short = v => typeof v === "number" ? +v.toPrecision(5) : Array.isArray(v) ? v.map(short) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, short(x)])) : v;
const text = (v, isError = false) => ({ content: [{ type: "text", text: JSON.stringify(short(v)) }], isError });
const wrong = (path, message) => text({ ok: false, errors: [{ path, message }] }, true);
/* a small tool: only the values its schema names */
function misfit(tool, args) { const { properties, required } = tool.inputSchema; for (const k of Object.keys(args)) { if (!Object.prototype.hasOwnProperty.call(properties, k)) return [k, "unknown name"]; if (!properties[k].enum.includes(args[k])) return [k, `expected one of ${properties[k].enum.join(", ")}`]; } for (const k of required) if (!(k in args)) return [k, "is required"]; return null; }

/* ---------- the calculations, a few at a time ---------- */
const MOST = Math.max(1, Math.min(4, require("os").cpus().length - 1)), running = new Map(), waiting = [];
function next() {
  while (running.size < MOST && waiting.length) {
    const job = waiting.shift(), w = new Worker(__filename, { workerData: { kind: job.kind, input: job.input } }), t0 = Date.now(); let over = false;
    const beat = job.beat && setInterval(() => job.beat((Date.now() - t0) / 1000), 5000), end = f => { if (over) return; over = true; clearInterval(beat); running.delete(job.id); f(); next(); };
    running.set(job.id, { stop: () => end(() => w.terminate()) });
    w.on("message", r => end(() => job.done(r))); w.on("error", e => end(() => job.fail(e))); w.on("exit", () => end(() => job.fail(new Error("the calculation stopped"))));
  }
}
function cancel(id) { const i = waiting.findIndex(j => j.id === id); if (i >= 0) waiting.splice(i, 1); else running.get(id)?.stop(); }

/* ---------- the protocol ---------- */
const NEW = ["2026-07-28"], OLD = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"], META = "io.modelcontextprotocol/", ME = { name: "height-physics", title: "height-physics", version: H.model.version };
const send = m => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n"), fail = (id, code, message, data) => send({ ...(id === undefined ? {} : { id }), error: { code, message, ...(data ? { data } : {}) } });
let greeted = false; /* an older client has said initialize */
function call(id, params, reply) {
  const tool = TOOLS.find(t => t.name === params.name), args = params.arguments ?? {}, token = params._meta?.progressToken;
  if (!tool) return fail(id, -32602, `Unknown tool: ${params.name}`);
  if (typeof args !== "object" || Array.isArray(args)) return fail(id, -32602, "arguments must be an object");
  const kind = KINDS[tool.name];
  if (kind) {
    if ("series" in args) return reply(wrong("series", "not available here: use the library for the curves in time"));
    waiting.push({ id, kind, input: args, done: r => reply(text(r, !r.ok)), fail: e => fail(id, -32603, "The calculation failed: " + e.message), beat: token === undefined ? null : s => send({ method: "notifications/progress", params: { progressToken: token, progress: Math.round(s), message: `counting, ${Math.round(s)} s` } }) });
    return next();
  }
  const bad = misfit(tool, args); if (bad) return reply(wrong(...bad));
  if (tool.name === "list_materials") return reply(text(H.materials(args.lang)[KINDS[args.for]]));
  const k = KINDS[args.calculation], needs = H.schemas[k].properties.system;
  if (needs && !needs.enum.includes(args.system)) return reply(wrong("system", `expected one of ${needs.enum.join(", ")}`));
  if (!needs && args.system !== undefined) return reply(wrong("system", `${args.calculation} has no systems`));
  reply(text(H.defaults(k, args.system)));
}
function take(line) {
  let m; try { m = JSON.parse(line); } catch (e) { return fail(undefined, -32700, "Parse error"); }
  if (!m || typeof m !== "object" || Array.isArray(m) || m.jsonrpc !== "2.0") return fail(undefined, -32600, "Invalid request");
  if (typeof m.method !== "string") return "id" in m && ("result" in m || "error" in m) ? undefined : fail(undefined, -32600, "Invalid request");
  const params = m.params && typeof m.params === "object" ? m.params : {}, id = m.id;
  if (id === undefined) { if (m.method === "notifications/cancelled") cancel(params.requestId); return; }
  if (typeof id !== "string" && !Number.isInteger(id)) return fail(undefined, -32600, "Invalid request: the id must be a string or an integer");
  if (running.has(id) || waiting.some(j => j.id === id)) return fail(id, -32600, "This id is still in use");
  const meta = params._meta || {}, version = meta[META + "protocolVersion"];
  if (m.method === "initialize") { greeted = true; return send({ id, result: { protocolVersion: OLD.includes(params.protocolVersion) ? params.protocolVersion : OLD[0], capabilities: { tools: {} }, serverInfo: ME, instructions: INSTRUCTIONS } }); }
  const modern = version !== undefined;
  if (modern && !NEW.includes(version)) return fail(id, -32022, "Unsupported protocol version", { supported: [...NEW, ...OLD], requested: version });
  if (modern && (typeof meta[META + "clientCapabilities"] !== "object" || !meta[META + "clientCapabilities"])) return fail(id, -32602, `_meta["${META}clientCapabilities"] is required`);
  if (!modern && !greeted) return fail(id, -32602, `Say which version you speak: _meta["${META}protocolVersion"] (${NEW.join(", ")}), or initialize (${OLD.join(", ")})`);
  const reply = r => send({ id, result: modern ? { resultType: "complete", ...r, _meta: { [META + "serverInfo"]: ME } } : r }), kept = modern ? { ttlMs: 3600000, cacheScope: "public" } : {};
  if (m.method === "tools/list") return reply({ tools: TOOLS, ...kept });
  if (m.method === "tools/call") return call(id, params, reply);
  if (m.method === "server/discover" && modern) return reply({ supportedVersions: [...NEW, ...OLD], capabilities: { tools: {} }, instructions: INSTRUCTIONS, ...kept });
  if (m.method === "ping" && !modern) return reply({});
  fail(id, -32601, `Method not found: ${m.method}`);
}
/* whole lines only; bytes are joined before they are read as text, a letter may be cut in two */
let rest = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", d => { const lines = (rest + d).split("\n"); rest = lines.pop(); for (const l of lines) if (l.trim()) take(l); });
/* the client is gone: stop counting; the process ends by itself when nothing is left to write */
process.stdin.on("end", () => { waiting.length = 0; for (const j of [...running.values()]) j.stop(); });
process.stdout.on("error", () => process.exit(0));
