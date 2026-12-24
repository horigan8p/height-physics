"use strict";
/* The engines of model/, loaded in the order and with the names they expect. RJE, RJ_ROPES… are variables of the bundle (tools/build.js), not globals of the page. */
const TEXT = require("../model/text.json"), DATA = require("../model/data.json");
/* src/ loaded by Node itself has no such variables: there they are globals, which the model reads the same way (strict mode refuses to make them by assignment) */
const put = (set, name, v) => { try { set(v); } catch (e) { if (!(e instanceof ReferenceError)) throw e; globalThis[name] = v; } };
{ const m = require("../model/rj/materials.js"); put(v => RJ_ROPES = v, "RJ_ROPES", m.RJ_ROPES); put(v => RJ_ROPE_ORDER = v, "RJ_ROPE_ORDER", m.RJ_ROPE_ORDER); put(v => RJ_WEB_LOSS = v, "RJ_WEB_LOSS", m.RJ_WEB_LOSS); put(v => RJ_WEB_NAMES = v, "RJ_WEB_NAMES", m.RJ_WEB_NAMES); }
put(v => RJ_TEXT = v, "RJ_TEXT", TEXT);
/* lang.js is a script of the page and exports nothing: the bundle exports it (tools/build.js), Node itself reads it as the page would */
const lang = (m => typeof m.set === "function" ? m : new Function(process.getBuiltinModule("fs").readFileSync(__dirname + "/../model/rj/lang.js", "utf8") + "\nreturn RJ_LANG;")())(require("../model/rj/lang.js"));
put(v => RJ_LANG = v, "RJ_LANG", lang);
put(v => RJE = v, "RJE", require("../model/rj/engine.js"));
const RJ = require("../model/rj/rig.js"), ZIP = require("../model/zip/engine.js"), ZIPM = require("../model/zip/model.js"), IND = require("../model/ind/engine.js"), PHYS = require("../model/phys.js");
RJ.setData(DATA);
/* f in the language of the texts asked for */
const speak = (to, f) => { const was = RJ_LANG.lang; RJ_LANG.set(to); try { return f(); } finally { RJ_LANG.set(was); } };
module.exports = { PHYS, DATA, RJE, RJ, RJ_ROPES, RJ_ROPE_ORDER, RJ_WEB_NAMES, ZIP, ZIPM, IND, HL: require("../model/highline.js")(DATA), HLE: require("../model/engine.js"), speak, lang: () => RJ_LANG.lang };
