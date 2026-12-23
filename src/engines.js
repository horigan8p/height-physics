"use strict";
/* The engines of model/, loaded in the order and with the names they expect. RJE, RJ_ROPES… are variables of the bundle (tools/build.js), not globals of the page. */
const TEXT = require("../model/text.json"), DATA = require("../model/data.json");
({ RJ_ROPES, RJ_ROPE_ORDER, RJ_WEB_LOSS, RJ_WEB_NAMES } = require("../model/rj/materials.js"));
RJ_TEXT = TEXT;
RJ_LANG = require("../model/rj/lang.js");
RJE = require("../model/rj/engine.js");
const RJ = require("../model/rj/rig.js"), ZIP = require("../model/zip/engine.js"), ZIPM = require("../model/zip/model.js"), IND = require("../model/ind/engine.js"), PHYS = require("../model/phys.js");
RJ.setData(DATA);
/* f in the language of the texts asked for */
const speak = (lang, f) => { const was = RJ_LANG.lang; RJ_LANG.set(lang); try { return f(); } finally { RJ_LANG.set(was); } };
module.exports = { PHYS, DATA, RJE, RJ, RJ_ROPES, RJ_ROPE_ORDER, RJ_WEB_NAMES, ZIP, ZIPM, IND, HL: require("../model/highline.js")(DATA), HLE: require("../model/engine.js"), speak, lang: () => RJ_LANG.lang };
