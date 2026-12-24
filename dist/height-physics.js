/* height-physics 0.7.0. Built by tools/build.js, not edited by hand. An estimate, not a safety device.
   https://github.com/horigan8p/height-physics. MIT licence, copyright (c) 2026 horigan8p; the data: CC BY 4.0. */
(function (root, make) { if (typeof module === "object" && module.exports) module.exports = make(); else root.HeightPhysics = make(); })(typeof self !== "undefined" ? self : this, function () {
"use strict";
var RJ_ROPES, RJ_ROPE_ORDER, RJ_WEB_LOSS, RJ_WEB_NAMES, RJ_TEXT, RJ_LANG, RJE, PHYS, ZIP;
var cache = {}, defs = {
"src/index.js": [{"./engines.js":"src/engines.js","./schema.js":"src/schema.js","./validate.js":"src/validate.js","./materials.js":"src/materials.js","../model/SOURCE.json":"model/SOURCE.json","../package.json":"package.json","./ropejump.js":"src/ropejump.js","./zipline.js":"src/zipline.js","./ropeaccess.js":"src/ropeaccess.js","./highline.js":"src/highline.js"}, function (module, exports, require) {
"use strict";
/* height-physics: the physics of the rope calculators behind four functions. Input and output are plain JSON; the units stand in the names.
   Every function answers { ok: true, kind, model, notice, result } or { ok: false, kind, errors: [{ path, message }] } and does not throw on bad input. */
const engines = require("./engines.js"), { schemas, RJ_SYSTEMS, IND_SYSTEMS } = require("./schema.js"), validate = require("./validate.js"), { materials } = require("./materials.js"), SOURCE = require("../model/SOURCE.json"), VERSION = require("../package.json").version;
const RJA = require("./ropejump.js"), ZA = require("./zipline.js"), IA = require("./ropeaccess.js"), RUN = { highline: require("./highline.js"), ropeJump: RJA.ropeJump, zipline: ZA.zipline, ropeAccess: IA.ropeAccess };
const NOTICE = "An estimate, not a safety device: it does not replace a load cell, a test with a dead weight or a competent person on the spot.";
const model = Object.freeze({ version: VERSION, sourceCommit: SOURCE.commit, sourceHadUncommittedChanges: SOURCE.uncommitted.length > 0, synced: SOURCE.synced });
/* no Infinity, NaN or typed arrays in the answer: it must survive JSON */
const clean = v => typeof v === "number" ? Number.isFinite(v) ? v : null : Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v, clean) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && typeof x !== "function").map(([k, x]) => [k, clean(x)])) : v;
function calculate(kind, input = {}) {
  if (!Object.prototype.hasOwnProperty.call(RUN, kind)) return { ok: false, kind, errors: [{ path: "kind", message: `expected one of ${Object.keys(RUN).join(", ")}` }] };
  const errors = validate(schemas[kind], input); if (errors.length) return { ok: false, kind, errors };
  try {
    const r = engines.speak(input.lang ?? "en", () => RUN[kind](input));
    return r.ok ? { ok: true, kind, model, notice: NOTICE, result: clean(r.result) } : { ok: false, kind, errors: r.errors };
  } catch (e) { return { ok: false, kind, errors: [{ path: "(model)", message: "the model failed on this input: " + (e && e.message) }] }; }
}
/* an input that can be counted as it is */
function defaults(kind, system) {
  if (kind === "highline") return { tension_kN: 1.5, mass_kg: 80, position_pct: 50, bounce_m: 1, dynamicLeash: true, segments: [{ length_m: 50, main: "avg:flat", backup: "same", backupExtra_pct: 8 }] };
  if (kind === "ropeJump" && RJ_SYSTEMS[system]) return RJA.defaults(system);
  if (kind === "zipline") return ZA.defaults();
  if (kind === "ropeAccess" && IND_SYSTEMS[system]) return IA.defaults(system);
  throw new Error(`defaults(kind, system): highline; zipline; ropeJump with ${Object.keys(RJ_SYSTEMS).join(", ")}; ropeAccess with ${Object.keys(IND_SYSTEMS).join(", ")}`);
}
module.exports = {
  highline: x => calculate("highline", x), ropeJump: x => calculate("ropeJump", x), zipline: x => calculate("zipline", x), ropeAccess: x => calculate("ropeAccess", x),
  calculate, defaults, materials, schemas, model, notice: NOTICE,
  /* the engines themselves, for the calculators and the tests; they change with the model, without a new major version */
  engines,
};
}],
"src/engines.js": [{"../model/text.json":"model/text.json","../model/data.json":"model/data.json","../model/rj/materials.js":"model/rj/materials.js","../model/rj/lang.js":"model/rj/lang.js","../model/rj/engine.js":"model/rj/engine.js","../model/rj/rig.js":"model/rj/rig.js","../model/zip/engine.js":"model/zip/engine.js","../model/zip/model.js":"model/zip/model.js","../model/ind/engine.js":"model/ind/engine.js","../model/phys.js":"model/phys.js","../model/highline.js":"model/highline.js","../model/engine.js":"model/engine.js"}, function (module, exports, require) {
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
}],
"model/text.json": [{}, function (module, exports, require) {
module.exports = {"en":{"кривая из калькулятора хайлайна":"curve from the highline calculator","кривая модели из базы калькулятора хайлайна":"model curve from the highline calculator's data","; прочность — оценка":"; the strength is an estimate","Банджи: {0}":"Bungee: {0}","в параллель":"in parallel","буквой V":"in V","одиночный":"single","петли":"loops","нити":"strands","оценка":"estimate","данные амортизатора из калькулятора хайлайна":"shock cord data from the highline calculator","Натяжение баз {0} кН меньше, чем бывает у такой базы: от одного своего веса она тянет верхний анкер не меньше чем на {1} кН, как бы она ни провисала.":"The base tension of {0} kN is lower than such a base can have: by its own weight alone it pulls the upper anchor with at least {1} kN, however much it sags.","Натяжение пары {0} {1} кН меньше, чем бывает у такой базы: от одного своего веса она тянет верхний анкер не меньше чем на {2} кН, как бы она ни провисала.":"The tension of pair {0}, {1} kN, is lower than such a base can have: by its own weight alone it pulls the upper anchor with at least {2} kN, however much it sags.","В нижней полубазе нет ни одной секции: добавьте секцию.":"The lower half-base has no sections: add a section.","В базе нет ни одной секции: добавьте секцию.":"The base has no sections: add a section.","Не задано натяжение базы {0}.":"The tension of base {0} is not set.","Не задано натяжение баз.":"The tension of the bases is not set.","Вес меньше {0} кг: калькулятор такие прыжки не считает.":"Weight is below {0} kg: the calculator does not compute such jumps.","Скорость разбега от 0 до {0} м/с.":"The run-up speed is from 0 to {0} m/s.","Экзит выше {0} м: калькулятор такие прыжки не считает.":"The exit is higher than {0} m: the calculator does not compute such jumps.","Натяжение больше {0} кН: калькулятор такие базы не считает.":"Tension above {0} kN: the calculator does not compute such bases.","Прыжковая":"Jump rope","База":"Base","Вторая база":"Second base","Стоповая":"Stopper","Нижняя полубаза":"Lower half-base","Вторичная":"Secondary base","{0} длиннее {1} м: калькулятор такие верёвки не считает.":"{0}: longer than {1} m. The calculator does not compute such ropes.","Удлинение длиннее {0} м: калькулятор такие верёвки не считает.":"The extension is longer than {0} m: the calculator does not compute such ropes.","Экзит должен быть не ниже {0} м над землёй.":"The exit must be at least {0} m above the ground.","Длина баз должна быть больше нуля.":"The length of the bases must be above zero.","Не задана высота анкера.":"The height of the anchor is not set.","Не задана высота анкеров баз.":"The height of the base anchors is not set.","Прыжковая должна быть не короче {0} м.":"The jump rope must be at least {0} m long.","Не задан вес прыгуна.":"The weight of the jumper is not set.","Вес больше {0} кг: калькулятор такие прыжки не считает.":"Weight is above {0} kg: the calculator does not compute such jumps.","{0} ниже земли под экзитом":"{0}: below the ground under the exit","{0} на {1} м ниже экзита, а экзит на {2} м над землёй. Так бывает, когда земля уходит вниз по склону. Калькулятор считает землю ровной на уровне под экзитом: проверьте, что под прыгуном она не выше.":"{0}: {1} m below the exit, while the exit is {2} m above the ground. This happens when the ground falls away down a slope. The calculator takes the ground as level at the height under the exit: check that under the jumper it is not higher.","Не задано, на сколько метров анкер удлинения отнесён в сторону от прыжка.":"It is not set how many metres to the side of the jump the anchor of the extension is.","Не задано расстояние от экзита до анкера.":"The distance from the exit to the anchor is not set.","От экзита до анкера {0} м по прямой, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте экзит ближе к анкеру.":"From the exit to the anchor it is {0} m in a straight line, and the jump rope is {1} m: the jumper cannot hold it at the exit. Make the jump rope longer or put the exit closer to the anchor.","Анкер":"Anchor","При таком повороте стены анкер оказывается за ней. Поверните стену к анкеру.":"With the wall turned like this the anchor ends up behind it. Turn the wall towards the anchor.","Длина баз меньше разницы высот анкеров: так не бывает.":"The length of the bases is less than the height difference of the anchors: that is impossible.","Не задано расстояние от экзита до анкера A.":"The distance from the exit to anchor A is not set.","Не задано расстояние от экзита до анкера B.":"The distance from the exit to anchor B is not set.","От экзита до анкеров {0} и {1} м, в сумме меньше, чем между анкерами в плане ({2} м). Такого треугольника не бывает.":"From the exit to the anchors it is {0} and {1} m, together less than between the anchors in plan ({2} m). Such a triangle does not exist.","От экзита до анкеров {0} и {1} м: разница больше, чем между анкерами в плане ({2} м). Такого треугольника не бывает.":"From the exit to the anchors it is {0} and {1} m: the difference is greater than between the anchors in plan ({2} m). Such a triangle does not exist.","Анкеры A и B":"Anchors A and B","Анкер A":"Anchor A","Анкер B":"Anchor B","Не задана высота анкера вторичной базы.":"The height of the anchor of the secondary base is not set.","Анкер вторичной C":"Secondary base anchor C","Вторичная база должна быть не короче {0} м.":"The secondary base must be at least {0} m long.","Анкер вторичной в {0} м от основной базы, а вторичная {1} м: она не достаёт до блочков. Удлините вторичную или поставьте её анкер ближе к основной базе.":"The anchor of the secondary is {0} m from the main base, and the secondary is {1} m: it does not reach the pulleys. Make the secondary longer or put its anchor closer to the main base.","Вторичная {0} м длиннее, чем от её анкера до нижнего конца основной базы: блочок уедет до анкера B. Укоротите вторичную или передвиньте её анкер.":"The secondary, {0} m, is longer than the distance from its anchor to the lower end of the main base: the pulley would run all the way to anchor B. Shorten the secondary or move its anchor.","Ближе всего вторичная база проходит в {0} м от экзита, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или передвиньте анкер вторичной.":"The nearest the secondary base gets to the exit is {0} m, and the jump rope is {1} m: the jumper cannot hold it at the exit. Make the jump rope longer or move the anchor of the secondary.","От экзита до узла на базе {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или передвиньте узел ближе к экзиту.":"From the exit to the knot on the base it is {0} m, and the jump rope is {1} m: the jumper cannot hold it at the exit. Make the jump rope longer or move the knot closer to the exit.","От экзита до базы {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте экзит ближе к базе.":"From the exit to the base it is {0} m, and the jump rope is {1} m: the jumper cannot hold it at the exit. Make the jump rope longer or put the exit closer to the base.","Не задано, насколько блок ниже верхнего анкера.":"It is not set how far the block hangs below the upper anchor.","От блочка до узла прыжковой — от 0 до {0} м.":"From the pulley to the knot of the jump rope: from 0 to {0} m.","От блочка до узла прыжковой {0} м, а блок висит всего в {1} м от верхнего анкера. Укоротите стропу.":"The knot of the jump rope is {0} m from the pulley, and the block hangs only {1} m from the upper anchor. Shorten the sling.","Нижний анкер должен быть ниже верхнего хотя бы на метр: иначе блок уедет к нему.":"The lower anchor has to be at least a metre below the upper one: otherwise the block will slide to it.","Блок в {0} м от верхнего анкера, а нижний анкер ниже верхнего всего на {1} м: блок повиснет у нижнего анкера.":"The block is {0} m from the upper anchor, and the lower anchor is only {1} m below the upper one: the block will hang by the lower anchor.","Нижний анкер почти под верхним: верёвка скейтблока висит отвесно. Отодвиньте нижний анкер.":"The lower anchor is almost under the upper one: the skate block rope hangs plumb. Move the lower anchor away.","Груз на блоке {0} кг, а нужно не меньше {1} кг. Пока прыгун не повис, верёвка к нижнему анкеру своим весом утянет лёгкий блок вверх, к верхнему анкеру.":"The weight on the block is {0} kg, and at least {1} kg is needed. Until the jumper hangs on the ropes, the rope to the lower anchor will pull a light block up to the upper anchor by its own weight.","От экзита до блока {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте блок ближе к экзиту.":"From the exit to the block it is {0} m, and the jump rope is {1} m: the jumper cannot hold it at the exit. Make the jump rope longer or put the block closer to the exit.","Не задана длина верхней полубазы.":"The length of the upper half-base is not set.","Верхняя полубаза {0} м, а длина баз {1} м: на нижнюю полубазу не остаётся длины.":"The upper half-base is {0} m and the length of the bases is {1} m: there is no length left for the lower half-base.","Не задано расстояние от экзита до узла.":"The distance from the exit to the knot is not set.","На базе нет точки в {0} м от экзита. Измените длину прыжковой или геометрию.":"There is no point on the base {0} m from the exit. Change the length of the jump rope or the geometry.","Анкер стоповой S":"Stopper rope anchor S","От блочка до узла стоповой — от 0 до {0} м.":"From the pulley to the knot of the stopper rope: from 0 to {0} m.","Стоповая должна быть не короче {0} м.":"The stopper rope must be at least {0} m long.","Анкер стоповой в {0} м от базы, а стоповая {1} м: она не достаёт до блочков. Поставьте анкер стоповой ближе к базе или удлините прыжковую.":"The anchor of the stopper rope is {0} m from the base, and the stopper rope is {1} m: it does not reach the pulleys. Put the anchor of the stopper rope closer to the base or make the jump rope longer.","Анкер стоповой в {0} м от базы, а стоповая {1} м: она не достаёт до блочков. Поставьте анкер стоповой ближе к базе или удлините стоповую.":"The anchor of the stopper rope is {0} m from the base, and the stopper rope is {1} m: it does not reach the pulleys. Put the anchor of the stopper rope closer to the base or make the stopper rope longer.","Стоповая {0} м длиннее, чем от её анкера до нижнего конца базы: она не остановит блочки. Укоротите стоповую или отнесите её анкер.":"The stopper rope, {0} m, is longer than the distance from its anchor to the lower end of the base: it will not stop the pulleys. Shorten the stopper rope or move its anchor away.","Ближе всего блочки подходят к экзиту на {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте экзит ближе к базе.":"The nearest the pulleys get to the exit is {0} m, and the jump rope is {1} m: the jumper cannot hold it at the exit. Make the jump rope longer or put the exit closer to the base.","При таком направлении прыжка блок оказывается за стеной экзита. Поверните прыжок к базе.":"With this direction of the jump the block ends up behind the wall of the exit. Turn the jump towards the base.","При таком направлении прыжка блочки оказываются за стеной экзита. Поверните прыжок к базе.":"With this direction of the jump the pulleys end up behind the wall of the exit. Turn the jump towards the base.","Не задана длина удлинения прыжковой.":"The length of the extension of the jump rope is not set.","Угол удлинения от вертикали — от 0° (вверх) до 180° (вниз).":"The angle of the extension from the vertical is from 0° (up) to 180° (down).","При угле от вертикали {0}° на базе с наклоном {1}° нагрузку на узел нельзя направить поперёк базы. Возьмите угол ближе к 90° или задайте угол в плане сами.":"At an angle of {0}° from the vertical, on a base inclined at {1}°, the load on the knot cannot be directed across the base. Take an angle closer to 90° or set the angle in plan yourself.","Анкер удлинения прыжковой":"Jump rope extension anchor","Не задана высота анкера A1.":"The height of anchor A1 is not set.","Не задана длина баз одной из пар.":"The length of the bases of one of the pairs is not set.","Не задана высота нижнего анкера одной из пар.":"The height of the lower anchor of one of the pairs is not set.","Не задано расстояние между нижними анкерами.":"The distance between the lower anchors is not set.","Не задано расстояние от стены до B1.":"The distance from the wall to B1 is not set.","База 1 короче, чем перепад высот от A1 до B1: так не бывает.":"Base 1 is shorter than the height difference from A1 to B1: that is impossible.","База 2 короче, чем перепад высот от A2 до B2: так не бывает.":"Base 2 is shorter than the height difference from A2 to B2: that is impossible.","B1 не может быть в {0} м от стены: при длине баз {1} м и перепаде высот он не дальше {2} м.":"B1 cannot be {0} m from the wall: with bases {1} m long and this height difference it is at most {2} m away.","Расстояние между нижними анкерами меньше разницы их высот: так не бывает.":"The distance between the lower anchors is less than the difference of their heights: that is impossible.","Треугольник баз не сходится: при длинах баз {0} и {1} м, высотах анкеров и {2} м от стены до B1 нижние анкеры не могут быть в {3} м друг от друга. Проверьте замеры.":"The triangle of the bases does not close: with base lengths of {0} and {1} m, the heights of the anchors and {2} m from the wall to B1, the lower anchors cannot be {3} m apart. Check the measurements.","Нижний анкер базы 2 получается за стеной: проверьте замеры.":"The lower anchor of base 2 comes out behind the wall: check the measurements.","Нижний анкер B1":"Lower anchor B1","Нижний анкер B2":"Lower anchor B2","Не задан размах лапок паука.":"The leg span of the spider is not set.","Паук с размахом лапок {0} м не садится на базы: пары расходятся сразу шире или нигде не расходятся до {0} м. Проверьте размах и анкеры.":"A spider with a leg span of {0} m does not sit on the bases: the pairs are already wider apart than that from the top, or nowhere spread as far as {0} m. Check the span and the anchors.","Паук с размахом лапок {0} м сползает до нижних анкеров: пары нигде не расходятся на столько. Уменьшите размах или разнесите нижние анкеры.":"A spider with a leg span of {0} m slides down to the lower anchors: the pairs nowhere spread that far. Reduce the span or move the lower anchors further apart.","Прыжковая {0} м не достаёт до паука, даже если подтянуть его к верхним анкерам ({1} м от экзита). Удлините прыжковую или уменьшите размах лапок.":"The jump rope, {0} m, does not reach the spider even if it is pulled up to the upper anchors ({1} m from the exit). Make the jump rope longer or reduce the leg span.","Высота экзита":"Exit height","м":"m","Длина баз":"Length of the bases","Длина базы 2":"Base 2 length","От экзита до A":"Exit to A","От экзита до B":"Exit to B","От блочка до узла стоповой":"Pulley to the knot of the stopper rope","Анкер A выше экзита":"Anchor A above the exit","Анкер B выше экзита":"Anchor B above the exit","Анкер B ниже экзита":"Anchor B below the exit","B2 ниже экзита":"B2 below the exit","A2 выше A1":"A2 above A1","От экзита до анкера":"Exit to the anchor","Верхняя полубаза":"Upper half-base","Груз на блоке":"Weight on the block","кг":"kg","Анкер вдоль базы от A":"Anchor along the base from A","Анкер в сторону от базы":"Anchor to the side of the base","Анкер стоповой выше экзита":"Anchor of the stopper rope above the exit","Анкер C ниже экзита":"Anchor C below the exit","Между B1 и B2":"Between B1 and B2","B1 от стены":"B1 from the wall","B2 от стены":"B2 from the wall","Размах лапок паука":"Spider leg span","Направление прыжка":"Jump direction","Узел на базе":"Knot on the base","Удлинение прыжковой":"Extension of the jump rope","Угол удлинения от вертикали":"Angle of the extension from the vertical","Вторичная база":"Secondary base","Секции базы":"Base sections","Секции базы 2":"Base 2 sections","Вес прыгуна":"Jumper's weight","Скорость разбега":"Run-up speed","м/с":"m/s","Ветер":"Wind","Своё качество":"Own glide ratio","Натяжение баз":"Tension of the bases","кН":"kN","Натяжение базы 2":"Base 2 tension","Анкер удлинения в стороне":"Extension anchor to the side","Удлинение у A":"Extension at A","Удлинение у B":"Extension at B","Удлинение стоповой":"Extension of the stopper rope","Длина стоповой: подогнать под прыжковую":"Stopper rope length: fit it to the jump rope","Без удлинения прыжковой":"Without the jump rope extension","Угол удлинения в плане: как задан, а не поперёк базы":"Extension angle in plan: as set, not across the base","Длина базы 1":"Base 1 length","A1 выше экзита":"A1 above the exit","B1 ниже экзита":"B1 below the exit","Натяжение базы 1":"Base 1 tension","Секции базы 1":"Base 1 sections","Анкер стоповой вдоль базы от A":"Stopper anchor along the base from A","Анкер стоповой в сторону от базы":"Stopper anchor to the side of the base","Анкер C вдоль базы от A":"Anchor C along the base from A","Анкер C в сторону от базы":"Anchor C to the side of the base","Длина основных баз":"Length of the main bases","Анкер выше экзита":"Anchor above the exit","Между анкерами":"Between anchors","Блок от верхнего анкера":"Block from the upper anchor","Верхний анкер выше экзита":"Upper anchor above exit","Нижний анкер ниже экзита":"Lower anchor below the exit","Секции верёвки":"Rope sections","{0}: добавить секцию «{1}»":"{0}: add a section of “{1}”","Взять стандартную навеску под экзит {0} м":"Take the standard rig for an exit {0} m high","Разбег {0} м/с":"Run-up {0} m/s","Обычный прыжок":"Normal jump","Обрыв базы 1":"Base 1 failure","одна из двух баз 1 рвётся в начале подхвата":"one of the two bases 1 breaks at the start of the catch","Обрыв базы 2":"Base 2 failure","одна из двух баз 2 рвётся в начале подхвата":"one of the two bases 2 breaks at the start of the catch","Обрыв прыжковой":"Jump rope failure","одна из двух прыжковых рвётся в начале подхвата":"one of the two jump ropes breaks at the start of the catch","Обрыв контура":"One system fails","верёвка скейтблока или прыжковая одного контура рвётся в начале подхвата":"the skate block rope or the jump rope of one system breaks at the start of the catch","верхняя или нижняя полубаза или прыжковая одного контура рвётся в начале подхвата":"the upper or lower half-base or the jump rope of one circuit breaks at the start of the catch","основная база, вторичная или прыжковая одного контура рвётся в начале подхвата":"the main base, the secondary or the jump rope of one circuit breaks at the start of the catch","база, прыжковая или её удлинение одного контура рвётся в начале подхвата":"the base, the jump rope or its extension of one circuit breaks at the start of the catch","Обрыв стоповой":"Stopper failure","блочок второго контура свободно едет по базе":"the pulley of the second circuit runs freely along the base","Прыжок с тречкой, качество {0}":"Jump with tracking, glide {0}","База 1":"Base 1","База 2":"Base 2","Стропа паука":"Spider sling","Верёвка скейтблока":"Skate block rope","Удлинение базы у A":"Base extension at A","Удлинение базы у B":"Base extension at B","Стропа от блочка до узла":"Sling from the pulley to the knot","чем сильнее рывок, тем больше нагрузка на спину, шею и обвязку.":"the harder the jerk, the greater the load on the back, the neck and the harness.","резкий рост тело переносит хуже той же перегрузки, набранной плавно.":"the body tolerates a sudden rise worse than the same load reached smoothly.","глубина зависит от натяжения, веса и состояния верёвок, нужен запас на их разброс и на неточность расчёта.":"the depth depends on the tension, the weight and the condition of the ropes; a margin is needed for their spread and for the inaccuracy of the calculation.","узлы, износ и перегибы снижают прочность верёвок и анкеров, запас это покрывает.":"knots, wear and bends reduce the strength of ropes and anchors; the safety factor covers that.","если одна часть порвётся, её нагрузка перейдёт на оставшиеся.":"if one part breaks, its load passes to the ones that remain.","выше рабочей нагрузки производитель блочок не допускает.":"the manufacturer does not allow a pulley to be loaded above its working load.","узел останавливает блочок, и рывок приходит резко.":"a knot stops the pulley, and the jerk comes suddenly.","прыгун подходит к стене или к земле, а длина стоповой — первое, что поправляют.":"the jumper gets close to the wall or the ground, and the length of the stopper rope is the first thing to adjust.","спуск по базе — обычный способ снять прыгуна после прыжка.":"lowering along the base is the usual way to get the jumper down after the jump.","Анкер {0}":"Anchor {0}","Верхний анкер":"Upper anchor","Нижний анкер":"Lower anchor","Анкер верхней полубазы":"Anchor of the upper half-base","Анкер нижней полубазы":"Anchor of the lower half-base","Анкер вторичной":"Anchor of the secondary","Анкер стоповой":"Anchor of the stopper rope","Блочок на перенаправлении, {0}":"Redirect pulley, {0}","Блок":"Block","Блочок паука":"Spider pulley","Блочок на основной":"Pulley on the main base","Блочки на основной и на узле":"Pulleys on the main base and on the knot","Блочки на основной и вторичной":"Pulleys on the main and secondary bases","Блочок на узле":"Pulley on the knot","Блочок на базе":"Pulley on the base","Верхний блочок, у анкера A":"Upper pulley, at anchor A","Блочок на блоке":"Pulley on the block","Рывок опасный":"Dangerous peak load","Жёсткий рывок":"Hard jerk","Рывок выше комфортного":"Peak load above comfortable","На прыгуна приходит {0} G ({1} кН). Предел, который мы держим: {2} G, жёсткий рывок с {3}, опасный с {4}.":"The jumper takes {0} G ({1} kN). The limit we keep to: {2} G; a hard jerk from {3}, dangerous from {4}.","Рывок в прыжке с тречкой":"Peak load in the jump with tracking","Рывок в прыжке с разбегом":"Peak load in the jump with a run-up","{0}: на прыгуна приходит {1} G ({2} кН), в обычном прыжке {3} G. Предел, который мы держим: {4} G, жёсткий рывок с {5}, опасный с {6}.":"{0}: the jumper takes {1} G ({2} kN), {3} G in a normal jump. The limit we keep to: {4} G; a hard jerk from {5}, dangerous from {6}.","Перегрузка нарастает резко":"The load rises sharply","От 1 G до пика {0} G/с, за {1} с. Жёлтая граница {2} G/с, красная {3}.":"From 1 G to the peak at {0} G/s, over {1} s. The yellow limit is {2} G/s, the red one {3}.","Прыгун ударится о землю":"The jumper will hit the ground","Мало запаса до земли":"Little ground clearance","Уже в обычном прыжке высоты не хватает на {0} м, а нужен запас не меньше {1} м.":"Already in a normal jump the height is {0} m short, and a clearance of at least {1} m is needed.","Низ тела проходит в {0} м над землёй уже в обычном прыжке, а нужно не меньше {1} м.":"The bottom of the body passes {0} m above the ground even in a normal jump, and at least {1} m is needed.","В прыжке с тречкой прыгун ударится о землю":"In the jump with tracking the jumper will hit the ground","При обрыве прыгун ударится о землю":"The jumper will hit the ground at a failure","Мало запаса до земли в прыжке с тречкой":"Little ground clearance in the jump with tracking","Мало запаса до земли при обрыве":"Little ground clearance at a failure","{0}: высоты не хватает на {1} м, а нужен запас не меньше {2} м.":"{0}: the height is {1} m short, and a clearance of at least {2} m is needed.","{0}: низ тела проходит в {1} м над землёй. Нужно не меньше {2} м ({3} % высоты, но не меньше {4} м).":"{0}: the bottom of the body passes {1} m above the ground. At least {2} m is needed ({3} % of the height, but not less than {4} m).","Блочок нагружен сильнее нормы":"The pulley is loaded above the norm","{0}: мало запаса прочности":"{0}: low safety factor","{0} кН на блочке при рабочей нагрузке {1} кН (Petzl Tandem Speed). Мы хотим не больше половины рабочей.":"{0} kN on the pulley with a working load of {1} kN (Petzl Tandem Speed). We want no more than half of the working load.","{0} кН при прочности {1} кН, запас {2} раза. В обычном прыжке нужен запас не меньше {3} раз, а меньше {4} раз уже опасно.":"{0} kN against a strength of {1} kN, a safety factor of {2}. A normal jump needs a factor of at least {3}; below {4} is already dangerous.","{0}: может не выдержать обрыва":"{0}: may not survive a failure","{0}: {1} кН на блочке, больше двух рабочих нагрузок ({2} кН).":"{0}: {1} kN on the pulley, more than two working loads ({2} kN).","{0}: {1} кН при прочности {2} кН, запас {3} раза. После обрыва мы допускаем запас от {4} раз.":"{0}: {1} kN against a strength of {2} kN, a safety factor of {3}. After a failure we allow a factor from {4}.","{0}: банджи перерастянуто":"{0}: bungee overstretched","{0}: банджи «{1}» тянется на {2} %, а его рабочий ход — до {3} % ({4} кН). Почему предупреждаю: дальше банджи рвётся или теряет упругость, а весь рывок уходит в бэкап. Возьмите банджи длиннее или мощнее, или бэкап короче.":"{0}: the bungee «{1}» stretches by {2} %, and its working range is up to {3} % ({4} kN). Why I warn: beyond that the bungee breaks or loses its elasticity, and the whole jerk goes into the backup. Use a longer or stronger bungee, or a shorter backup.","Есть запас до земли":"There is ground clearance to spare","При самом глубоком обрыве ({0}) до земли остаётся {1} м, нужно {2} м. Прыжковую можно удлинить и выиграть свободное падение.":"In the deepest failure ({0}) {1} m remains to the ground, {2} m is needed. The jump rope can be made longer to gain free fall.","Подхват ранний и мягкий":"The catch is early and soft","Свободное падение {0} м из {1} м общего, рывок {2} G. Верёвки тянутся больше, чем нужно: с более жёсткими можно падать свободно дольше в тех же пределах.":"Free fall is {0} m out of a total fall of {1} m, peak load {2} G. The ropes stretch more than needed: with stiffer ones you can free-fall for longer within the same limits.","Блочки подходят к узлу":"The pulleys come near a knot","Во время прыжка блочок подходит к узлу между секциями базы на {0} м (в обычном прыжке). Узел через блочок не проходит и остановит его рывком. Держите узлы дальше 10 м от хода блочков.":"During the jump a pulley comes within {0} m of a knot between the sections of the base (in a normal jump). A knot does not pass through a pulley and will stop it with a jerk. Keep knots more than 10 m from the path of the pulleys.","Во время прыжка блочок подходит к узлу между секциями базы на {0} м (при обрыве). Узел через блочок не проходит и остановит его рывком. Держите узлы дальше 10 м от хода блочков.":"During the jump a pulley comes within {0} m of a knot between the sections of the base (at a failure). A knot does not pass through a pulley and will stop it with a jerk. Keep knots more than 10 m from the path of the pulleys.","Узел скейтблока упирается в верхний блочок":"The skate block knot hits the upper pulley","В прыжке блок опускается так далеко, что узел доходит до блочка у анкера A и останавливает верёвку рывком. Опустите блок ниже анкера A: до блочка узлу столько же, сколько от блока до анкера.":"In the jump the block goes down so far that the knot reaches the pulley at anchor A and stops the rope with a jerk. Hang the block lower below anchor A: the knot has as far to go to the pulley as there is from the block to the anchor.","При обрыве узел доходит до блочка у анкера A и останавливает верёвку рывком. Опустите блок ниже анкера A.":"In a failure the knot reaches the pulley at anchor A and stops the rope with a jerk. Hang the block lower below anchor A.","Прыгуна не спустить: мешает узел":"The jumper cannot be lowered: the knot is in the way","Когда выдадите верёвку, узел упрётся в блочок у анкера A раньше, чем прыгун встанет на землю: не хватит {0} м. Опустите блок ниже анкера A, удлините прыжковую или уберите узел и повесьте на блок груз.":"When you pay out the rope, the knot will hit the pulley at anchor A before the jumper stands on the ground: {0} m are missing. Hang the block lower below anchor A, lengthen the jump rope, or remove the knot and hang a weight on the block.","Модель не нашла место блока":"The model did not find the place of the block","Блок не удалось подвесить в {0} м от верхнего анкера, ошибка {1} %. Цифрам прыжка верьте с осторожностью.":"The block could not be hung {0} m from the upper anchor, the error is {1} %. Treat the numbers of the jump with caution.","Модель не натянула базу до заданного":"The model did not tension the base to the set value","Натяжение баз {0} кН близко к самому малому, какое бывает у такой базы от её веса: модель не смогла его подобрать, ошибка {1} %. Цифрам прыжка верьте с осторожностью.":"The base tension of {0} kN is close to the least such a base can have from its weight: the model could not match it, an error of {1} %. Treat the figures of the jump with caution.","Нагрузка на узел идёт наискось":"The load on the knot is oblique","В висе нагрузка на узел идёт под {0}° к базе, а не поперёк: по разные стороны узла база натянута по-разному. Нагрузки на базу и анкеры посчитаны с учётом этого.":"When hanging, the load on the knot acts at {0}° to the base, not across it: on the two sides of the knot the base is tensioned differently. The loads on the base and the anchors are calculated with this taken into account.","Прыжковая привязана к базе узлом":"The jump rope is tied to the base with a knot","Опытные роупджамперы так не делают: узел держит базу в одной точке, там она перегибается и мнётся, а прыжковая не катится и весь рывок приходит на короткий кусок базы. На блочке подхват мягче.":"Experienced rope swing jumpers do not do this: a knot holds the base at one point, where it bends and gets crushed, the jump rope does not roll, and the whole jerk lands on a short piece of the base. A pulley gives a softer catch.","Стоповая почти вдоль базы":"The stopper rope is almost along the base","Натянутая стоповая идёт к базе под углом {0}°. Почему предупреждаю: почти параллельная стоповая в рывке ложится на базу, трётся о неё и может намотаться. Опустите анкер стоповой ниже или отнесите вдоль базы так, чтобы угол был хотя бы {1}°.":"The taut stopper rope meets the base at an angle of {0}°. Why I warn: an almost parallel stopper rope lies on the base in the jerk, rubs against it and may wrap around it. Put the anchor of the stopper rope lower, or move it along the base so that the angle is at least {1}°.","Стоповая {0} длины прыжковой":"Stopper rope is {0} of the jump rope length","На объектах до 50 м советуют стоповую в {0}–{1} длины прыжковой (форум ropejumping.ru).":"On objects up to 50 m a stopper rope of {0}–{1} of the jump rope length is advised (forum ropejumping.ru).","Короче — блочки останавливаются близко к экзиту, и обратный маятник несёт прыгуна к стене.":"Shorter: the pulleys stop close to the exit, and the return swing carries the jumper to the wall.","Длиннее — блочки дольше разгоняются по базе и сильнее дёргают стоповую, а прыгун падает ниже.":"Longer: the pulleys accelerate along the base for longer and jerk the stopper rope harder, and the jumper falls lower.","Стоповая и прыжковая длиннее высоты":"The stopper rope and the jump rope are longer than the height","Стоповая {0} м и прыжковая {1} м вместе не меньше высоты экзита ({2} м). Выше 50 м советуют, чтобы их сумма была меньше высоты (форум ropejumping.ru).":"The stopper rope, {0} m, and the jump rope, {1} m, together are not shorter than the height of the exit ({2} m). Above 50 m their sum is advised to be less than the height (forum ropejumping.ru).","При спуске блочки упрутся в узел":"On lowering the pulleys will run into a knot","Чтобы спустить прыгуна по базе до земли, стоповую выдают, и блочки едут от {0} до {1} м от анкера A. На {2} м от анкера A узел между секциями базы: блочки в него упрутся. Соберите базу так, чтобы на этом участке не было узлов.":"To lower the jumper along the base to the ground, the stopper rope is paid out and the pulleys travel from {0} to {1} m from anchor A. At {2} m from anchor A there is a knot between the sections of the base: the pulleys will run into it. Build the base so that there are no knots on this stretch.","По базе до земли не спустить":"Cannot lower along the base to the ground","Если выдавать стоповую, у нижнего анкера ноги прыгуна будут в {0} м над землёй. Продумайте, как снимать прыгуна.":"If the stopper rope is paid out, at the lower anchor the jumper's feet will be {0} m above the ground. Think how to get the jumper down.","Блочок прыжковой бьёт в узел вторичной":"The jump rope pulley hits the knot of the secondary","{0}: через {1} с блочок прыжковой под нагрузкой {2} G влетает в узел у блочка основной со скоростью {3} м/с. Почему предупреждаю: удар блочка в узел дёргает прыгуна и бьёт по железу. Лучше, чтобы блочок оставался в провисе вторичной или не доезжал до её конца.":"{0}: after {1} s the jump rope pulley, under a load of {2} G, flies into the knot at the pulley of the main base at {3} m/s. Why I warn: a pulley hitting a knot jerks the jumper and hits the hardware. It is better for the pulley to stay in the sag of the secondary or stop short of its end.","Блочок прыжковой доезжает до конца вторичной":"The jump rope pulley reaches the end of the secondary","{0}: через {1} с, когда прыгун подлетает вверх и прыжковая провисает, её блочок скатывается по вторичной до узла у блочка основной ({2} м/с, прыжковая почти не нагружена: {3} G). Ударом под нагрузкой мы считаем от {4} G.":"{0}: after {1} s, when the jumper flies up and the jump rope goes slack, its pulley rolls down the secondary to the knot at the pulley of the main base ({2} m/s, the jump rope is almost unloaded: {3} G). We count a hit under load from {4} G.","Вторичная почти вдоль основной":"The secondary is almost along the main base","Натянутая вторичная идёт к основной базе под углом {0}°. Почему предупреждаю: в рывке она ложится на основную, трётся о неё и может намотаться. Отнесите анкер вторичной в сторону.":"The taut secondary meets the main base at an angle of {0}°. Why I warn: in the jerk it lies on the main base, rubs against it and may wrap around it. Move the anchor of the secondary aside.","{0} задевает: {1}":"{0} touches: {1}","{0} задевает прыгуна":"{0} touches the jumper","{0}: через {1} с после прыжка стоповая ложится на базу (место отмечено на сцене). Почему предупреждаю: в рывке верёвка по верёвке плавится и перетирается, а стоповая может захлестнуть базу. {2}":"{0}: {1} s after the jump the stopper rope lies on the base (the place is marked in the scene). Why I warn: in the jerk rope melts and abrades on rope, and the stopper rope may whip over the base. {2}","Увеличьте расстояние от блочка до узла стоповой и прыжковой, сейчас {0} м, вплоть до {1} м, или поставьте анкер стоповой ближе к A и ниже, под базу.":"Increase the distance from the pulley to the knot of the stopper and jump ropes, now {0} m, up to {1} m, or put the anchor of the stopper rope closer to A and lower, under the base.","От блочка до узла уже {0} м: опустите анкер стоповой ниже под базы или отнесите его в сторону.":"The pulley to the knot is already {0} m: put the anchor of the stopper rope lower, under the bases, or move it aside.","{0}: через {1} с после прыжка верёвки сходятся ближе {2} м (место отмечено на сцене). Почему предупреждаю: верёвка по верёвке в рывке плавится и перетирается, а петля может захлестнуть. Измените направление прыжка или передвиньте анкеры.":"{0}: {1} s after the jump the ropes come closer than {2} m (the place is marked in the scene). Why I warn: rope on rope melts and abrades in the jerk, and a loop may whip around. Change the direction of the jump or move the anchors.","{0}: через {1} с после прыжка прыгун проходит ближе {2} м от верёвки (место отмечено на сцене). Почему предупреждаю: удар о натянутую верёвку или петля вокруг тела опасны. Измените направление прыжка или передвиньте анкеры.":"{0}: {1} s after the jump the jumper passes closer than {2} m to a rope (the place is marked in the scene). Why I warn: hitting a taut rope or a loop around the body is dangerous. Change the direction of the jump or move the anchors.","прыжковую (маятник)":"the jump rope (pendulum)","удлинение прыжковой у его анкера":"the extension of the jump rope at its anchor","каждую базу":"each base","стоповые":"the stopper ropes","по базе до земли не спустить":"cannot lower along the base to the ground","каждую стоповую":"each stopper rope","блочки упрутся в узел базы в {0} м от A":"the pulleys will run into a knot of the base {0} m from A","верёвку скейтблока":"the skate block rope","до земли не спустить: блок доходит до нижнего анкера":"can not be lowered to the ground: the block reaches the lower anchor","до земли не спустить: узел упрётся в верхний блочок, не хватит {0} м. Опустите блок ниже анкера A хотя бы на {1} м или уберите узел":"cannot be lowered to the ground: the knot will hit the upper pulley, {0} m are missing. Hang the block at least {1} m lower below anchor A or remove the knot","верёвку скейтблока у нижнего анкера":"the skate block rope at the lower anchor","прыгун при этом уедет к нижнему анкеру на {0} м":"the jumper will move {0} m towards the lower anchor","каждую нижнюю полубазу":"each lower half-base","вторичные":"the secondaries","вторичной до земли не спустить: блочок доходит до анкера B":"cannot lower with the secondary: the pulley reaches anchor B","каждую вторичную у её анкера":"each secondary at its anchor","Подбираю навеску: вариант {0} из {1}":"Picking a rig: option {0} of {1}","Подбираю стоповую: {0} длины прыжковой":"Picking the stopper rope: {0} of the jump rope length","Мягче всего":"Softest","Мягче всего; дольше всего свободное падение":"Softest; longest free fall","Дольше всего свободное падение":"Longest free fall","Прыжковую можно удлинить до {0} м":"The jump rope can be made longer, up to {0} m","Укоротите прыжковую до {0} м":"Shorten the jump rope to {0} m","Свободное падение {0} → {1} м, рывок {2} G, нарастание {3} G/с, при худшем обрыве до земли {4} м (нужно {5}).":"Free fall {0} → {1} m, peak load {2} G, rise {3} G/s, ground clearance at the worst failure {4} m (need {5}).","Узел при этом остаётся на 15 % ближе длины прыжковой.":"The knot stays 15 % closer than the length of the jump rope.","Экзит не двигается.":"The exit does not move.","Длиной прыжковой это не исправить":"The length of the jump rope cannot fix this","Ни при какой длине прыжковой все пределы не выполняются одновременно. Нужны другие верёвки или другая геометрия: см. советы ниже.":"At no length of the jump rope are all the limits met at once. Other ropes or another geometry are needed: see the tips below.","{0} Рывок {1} → {2} G, нарастание {3} → {4} G/с, при худшем обрыве до земли {5} м (нужно {6}).":"{0} Peak load {1} → {2} G, rise {3} → {4} G/s, ground clearance at the worst failure {5} m (need {6}).","Прыжковая из мягкой динамики":"Jump rope of soft dynamic rope","Прыжковая тянется больше и дольше тормозит.":"The jump rope stretches more and brakes for longer.","Натяжение баз вдвое меньше":"Half the tension of the bases","Слабее натянутые базы легче сводятся пауком и мягче ловят.":"Bases with less tension are drawn together by the spider more easily and catch more softly.","Натяжение баз {0} кН":"Tension of the bases {0} kN","Слабее натянутая база дальше проседает и мягче ловит.":"A base with less tension sags more and catches more softly.","Удлинить прыжковую за анкером на 20 м динамики":"Extend the jump rope behind the anchor by 20 m of dynamic rope","Удлинение тянется вместе с прыжковой.":"The extension stretches together with the jump rope.","Удлинить базу у A на 20 м динамики через блочок":"Extend the base at A by 20 m of dynamic rope through a pulley","Удлинение тянется вместе с базой.":"The extension stretches together with the base.","Нижние анкеры дальше друг от друга: {0} м":"Lower anchors further apart: {0} m","Нижние анкеры ближе друг к другу: {0} м":"Lower anchors closer together: {0} m","Пары сильнее расходятся, паук сводит их на больший угол.":"The pairs spread more, and the spider draws them together through a larger angle.","Пары ближе, паук садится ниже и тянет базы дольше.":"The pairs are closer, the spider sits lower and pulls the bases for longer.","Размах лапок паука {0} м":"Spider leg span {0} m","Шире паук садится ниже по базам.":"A wider spider sits lower on the bases.","Уже паук садится выше по базам.":"A narrower spider sits higher on the bases.","Часть падения уходит в маятник.":"Part of the fall goes into the pendulum.","{0} Нагрузка на {1}: в обычном прыжке {2} → {3} кН, при обрыве {4} → {5} кН. Рывок {6} → {7} G, при худшем обрыве до земли {8} м (нужно {9}).":"{0} Load on {1}: in a normal jump {2} → {3} kN, at a failure {4} → {5} kN. Peak load {6} → {7} G, ground clearance at the worst failure {8} m (need {9}).","{0} из динамики":"{0} made of dynamic rope","Динамика тянется больше и мягче держит рывок.":"Dynamic rope stretches more and takes the jerk more softly.","Удлинить стоповые за анкером на 20 м динамики":"Extend the stopper ropes behind the anchor by 20 m of dynamic rope","Замена верёвки не помогает: удлинение тянется вместе со стоповой.":"Changing the rope does not help: the extension stretches together with the stopper rope.","Замена верёвки не помогает: удлинение тянется вместе с прыжковой.":"Changing the rope does not help: the extension stretches together with the jump rope.","Удлинить базы у A на 20 м динамики через блочок":"Extend the bases at A by 20 m of dynamic rope through a pulley","Замена верёвки не помогает: удлинение тянется вместе с базой и смягчает весь подхват.":"Changing the rope does not help: the extension stretches together with the base and softens the whole catch.","Стоповая ложится на базу реже, но в части случаев всё ещё ложится. Рывок {0} → {1} G, при худшем обрыве до земли {2} м.":"The stopper rope lies on the base less often, but in some cases it still does. Peak load {0} → {1} G, ground clearance at the worst failure {2} m.","Стоповая больше не ложится на базу ни в обычном прыжке, ни при обрывах. Рывок {0} → {1} G, при худшем обрыве до земли {2} м.":"The stopper rope no longer lies on the base, neither in the normal jump nor in the failures. Peak load {0} → {1} G, ground clearance at the worst failure {2} m.","От блочка до узла стоповой {0} м вместо {1}":"Pulley to the knot of the stopper rope: {0} m instead of {1}","Анкер стоповой в 3 м от A, на {0} м ниже экзита":"Stopper rope anchor 3 m from A, {0} m below the exit","Прыжковая жёстче ({0}) и длиной {1} м":"Stiffer jump rope ({0}), {1} m long","Свободное падение {0} → {1} м, рывок {2} G, нарастание {3} G/с, при худшем обрыве до земли {4} м.":"Free fall {0} → {1} m, peak load {2} G, rise {3} G/s, ground clearance at the worst failure {4} m.","Удлинение прыжковой за анкером: динамика до земли":"Jump rope extension behind the anchor: dynamic rope to the ground","Удлинение стоповой за анкером: 20 м динамики":"Stopper extension behind the anchor: 20 m of dynamic rope","Удлинение базы у A: 20 м динамики через блочок":"Base extension at A: 20 m of dynamic rope through a pulley","{0}: одной верёвкой, без узла":"{0}: one rope, without a knot","Узел базы в {0} м от A вместо {1}":"Knot of the base {0} m from A instead of {1}","Стропы паука из динамики":"Spider slings of dynamic rope","Бэкап банджи короче: {0} % вместо {1}":"Shorter bungee backup: {0} % instead of {1}","Банджи длиннее: {0} м вместо {1}":"Longer bungee: {0} m instead of {1}","Прыжковую на блочок":"Put the jump rope on a pulley","Узел с блочком и удлинение прыжковой":"A knot with a pulley and an extension of the jump rope","Стоповая: {0} м вместо {1}":"Stopper rope: {0} m instead of {1}","вторичную":"the secondary base","базу":"the base","базу 2":"base 2","стоповую":"the stopper rope","прыжковую":"the jump rope","Экзит дальше от анкера: {0} м по горизонтали":"Exit further from the anchor: {0} m horizontally","Экзит дальше от базы: {0} м вместо {1}":"Exit further from the base: {0} m instead of {1}","Динамика 10–11 мм":"Dynamic 10–11 mm","кривая рывка Edelrid Cobra 10.3 (Leuthäusser 2017); вес — медиана Petzl/Beal 10–10,5 мм; прочность — оценка, производители её не публикуют":"peak-load curve of the Edelrid Cobra 10.3 (Leuthäusser 2017); weight: median of Petzl/Beal 10–10.5 mm; strength: an estimate, manufacturers do not publish it","Динамика 9–9,5 мм (мягкая)":"Dynamic 9–9.5 mm (soft)","кривая рывка Beal Joker 9.1 (Leuthäusser 2017); прочность — оценка":"peak-load curve of the Beal Joker 9.1 (Leuthäusser 2017); strength: an estimate","Статика 10–11 мм":"Static 10–11 mm","статика PMI 2001, та же кривая, что в калькуляторе хайлайна; прочность — минимум EN 1891 A":"PMI 2001 static rope, the same curve as in the highline calculator; strength: the EN 1891 A minimum","Суперстатика полиэстер 9 мм":"Super-static polyester 9 mm","Sterling HTP 9 мм: 1,6 % при 1,33 кН и 2,6 % при 2,31 кН; дальше наклон полиэстера Samson (оценка)":"Sterling HTP 9 mm: 1.6 % at 1.33 kN and 2.6 % at 2.31 kN; beyond that the slope of Samson polyester (an estimate)","Суперстатика Dyneema (HMPE) 6 мм":"Super-static Dyneema (HMPE) 6 mm","Samson AmSteel-Blue 1/4″: 0,46 / 0,70 / 0,96 % при 10 / 20 / 30 % прочности; точка 1 кН — по прямой":"Samson AmSteel-Blue 1/4″: 0.46 / 0.70 / 0.96 % at 10 / 20 / 30 % of strength; the 1 kN point is on a straight line","Стропа: плоский нейлон":"Webbing: flat nylon","Стропа: трубчатый нейлон":"Webbing: tubular nylon","Стропа: мягкий полиэстер":"Webbing: soft polyester","Стропа: жёсткий полиэстер":"Webbing: stiff polyester","Стропа: Dyneema":"Webbing: Dyneema","Сталь 10 мм, 6×19":"Steel 10 mm, 6×19","Сталь 12 мм, 6×19":"Steel 12 mm, 6×19","Статика 10–11 мм, две верёвки":"Static rope 10–11 mm, two ropes","Суперстатика 9 мм, две верёвки":"Superstatic rope 9 mm, two ropes","Каретка 100 мм":"Trolley with 100 mm wheels","Сидя, ноги вперёд":"Sitting, feet first","Полулёжа, поджав ноги":"Reclined, legs tucked","Лёжа, головой вперёд":"Lying, head first","Сидя, руки и ноги в стороны":"Sitting, arms and legs spread","Без тормоза":"No brake","Магнитный":"Magnetic","Н на м/с":"N per m/s","Пружина или банджи":"Spring or bungee","Н/м":"N/m","Трение":"Friction","Н":"N","Расстояние":"Distance","Высота старта":"Height at the start","Высота остановки":"Height at the stop","Перепад земли":"Ground drop","Глубина низины":"Hollow depth","Преднатяжение":"Tension with nobody on it","Вес человека":"Weight of the person","Самый лёгкий":"Lightest","Самый тяжёлый":"Heaviest","Встречный ветер":"Headwind","От троса до обвязки":"From the cable to the harness","Вес блочка":"Weight of the trolley","Сопротивление качению":"Rolling resistance","Предел скорости":"Speed limit","км/ч":"km/h","Рабочая нагрузка":"Working load","От тормоза до финиша":"Brake to finish","Ход тормоза":"Brake travel","Сила тормоза":"Brake strength","Запас до земли":"Ground clearance","Запас прочности от":"Min. safety factor","Прочность концов троса":"Strength left at the cable ends","Торможение до":"Max. braking","Провис без человека":"Sag without a rider","Нужно число":"A number is needed","От {0} до {1}":"From {0} to {1}","Меньше, чем самый лёгкий":"Less than the lightest","Не больше {0} м: 60 % линии":"At most {0} m: 60 % of the line","Нужно больше 2 м: ближе к анкеру блочок не подъезжает":"More than 2 m is needed: the trolley does not get closer to the anchor","Не больше {0} м: последние 2 м до анкера блочок не проходит":"At most {0} m: the trolley does not cover the last 2 m before the anchor","Линия круче 45°: такие троллеи калькулятор не считает":"The line is steeper than 45°: the calculator does not handle such ziplines","Нужно больше {0} кН: иначе трос под своим весом провиснет больше чем на {1} % длины":"More than {0} kN is needed: otherwise the cable sags under its own weight by more than {1} % of the length","Больше прочности троса ({0} кН)":"More than the strength of the cable ({0} kN)","Трос тянет до {0} кН, запас {1} при нужном {2}. Прочность троса {3} кН, на концах остаётся {4} %.":"The cable pulls up to {0} kN, a safety factor of {1} with {2} needed. The cable strength is {3} kN, and {4} % of it is left at the ends.","Каждая верёвка тянет до {0} кН, запас {1} при нужном {2}. Прочность верёвки {3} кН, на концах остаётся {4} %.":"Each rope pulls up to {0} kN, a safety factor of {1} with {2} needed. The rope strength is {3} kN, and {4} % of it is left at the ends.","{0} кг":"{0} kg","Доедут не все":"Not everyone arrives","Человек не доедет до конца":"The person does not reach the end","{0}: остановка за {1} м до конца линии, дальше человек откатится к самому низкому месту. Его придётся вытаскивать.":"{0}: stops {1} m before the end of the line, then rolls back to the lowest place. Someone will have to pull the person out.","Доедет на пределе":"Arrives with nothing to spare","{0}: у тормоза остаётся {1} км/ч. Встречный ветер или тугой блочок остановят раньше.":"{0}: only {1} km/h left at the brake. A headwind or a stiff trolley will stop the ride earlier.","Удар в конце линии":"Impact at the end of the line","Тормозу не хватает хода":"The brake runs out of travel","{0}: к концу линии скорость {1} км/ч. Ногами такую не погасить, нужен тормоз.":"{0}: the speed at the end of the line is {1} km/h. Feet cannot stop that, a brake is needed.","{0}: тормоз кончился, а скорость ещё {1} км/ч. Дальше удар об упор.":"{0}: the brake has run out and the speed is still {1} km/h. After that comes the impact on the end stop.","Придётся тормозить ногами":"The feet will have to brake","{0}: к концу линии скорость {1} км/ч, её гасят ногами о площадку или руками инструктора.":"{0}: the speed at the end of the line is {1} km/h; it is stopped with the feet on the platform or by the instructor's hands.","Слишком резкое торможение":"Braking is too hard","{0}: {1} G при вашем пределе {2} G.":"{0}: {1} G, and your limit is {2} G.","На тормозе сильно раскачает вперёд":"The brake swings the person far forward","{0}: до {1}° от вертикали. Человек достанет до троса.":"{0}: up to {1}° from the vertical. The person will reach the cable.","{0}: до {1}° от вертикали. Пусть держится за стропу, а не за трос.":"{0}: up to {1}° from the vertical. Hold the lanyard, not the cable.","Человек ударится о землю":"The rider will hit the ground","{0}: удар в {1} м от экзита на скорости {2} км/ч. Высоты не хватает {3} м.":"{0}: hits the ground {1} m from the exit at {2} km/h. {3} m of height are missing.","Мало места до земли":"Little room to the ground","{0}: в {1} м от экзита остаётся {2} м, а нужно {3} м.":"{0}: {2} m is left {1} m from the exit, and {3} m is needed.","Если одна верёвка порвётся, человек ударится о землю":"If one rope breaks, the rider will hit the ground","Если одна верёвка порвётся, до земли останется мало":"If one rope breaks, little height is left above the ground","{0} в {1} м от экзита падает на вторую верёвку и проседает на {2} м. Высоты не хватает {3} м.":"{0}, {1} m from the exit, drops onto the second rope and sinks {2} m. {3} m of height are missing.","{0} в {1} м от экзита падает на вторую верёвку и проседает на {2} м. До земли остаётся {3} м, а нужно {4} м.":"{0}, {1} m from the exit, drops onto the second rope and sinks {2} m. {3} m are left to the ground, and {4} m are needed.","Вторая верёвка может не выдержать":"The second rope may not hold","Если одна порвётся, на вторую придёт до {0} кН, запас {1}. Здесь нужен запас не меньше {2}.":"If one breaks, the second gets up to {0} kN, a safety factor of {1}. At least {2} is needed here.","Мал запас прочности троса":"The safety factor of the cable is low","Мал запас прочности верёвки":"The safety factor of the rope is low","На линиях длиннее километра запас 5 редко достижим: почти всю силу даёт вес самого троса. Такие линии проектируют инженеры.":"On lines longer than a kilometre a factor of 5 is rarely reached: almost all the force comes from the weight of the cable itself. Such lines are designed by engineers.","Блочок перегружен":"The trolley is overloaded","На него приходится до {0} кН при рабочей нагрузке {1} кН.":"It takes up to {0} kN, and its working load is {1} kN.","Слишком быстро для блочка":"Too fast for the trolley","{0}: до {1} км/ч, а блочок рассчитан на {2} км/ч. Подшипники перегреются.":"{0}: up to {1} km/h, and the trolley is rated for {2} km/h. The bearings will overheat.","Скорость близка к пределу блочка":"The speed is close to the trolley's limit","{0}: до {1} км/ч из {2}.":"{0}: up to {1} km/h out of {2}.","Слишком быстро для магнитного тормоза":"Too fast for a magnetic brake","У тормоза {0} км/ч, а самые быстрые магнитные тормоза для троллеев рассчитаны на {1} км/ч.":"{0} km/h at the brake, and the fastest magnetic zipline brakes are rated for {1} km/h.","Блочок не подходит к верёвке":"The trolley does not fit the rope","Каретки с большими колёсами делают под стальной трос.":"Trolleys with big wheels are made for steel cable.","Блочок не подходит к тросу":"The trolley does not fit the cable","Он рассчитан на диаметр до {0} мм, а трос {1} мм.":"It is rated for a diameter of up to {0} mm, and the cable is {1} mm.","Трение плавит верёвку":"Friction melts the rope","Тормоз трением греет верёвку и портит оплётку на одном и том же месте.":"A friction brake heats the rope and wears the sheath in the same place every time.","После остановки потянет назад":"After the stop the person is pulled back","{0}: с силой {1} Н, больше всего тянет сам сжатый тормоз. Нужен фиксатор, который не пустит блочок обратно.":"{0}: with a force of {1} N, mostly from the compressed brake itself. A catch is needed that does not let the trolley go back.","{0}: с силой {1} Н, потому что трос здесь идёт в гору. Нужен фиксатор или инструктор, который сразу поймает блочок.":"{0}: with a force of {1} N, because the cable goes uphill here. A catch is needed, or an instructor who grabs the trolley at once.","Натяжение посчитано грубо":"The tension is a rough figure","Трос провисает сильно, а человек едет быстро, поэтому трос раскачивается. К натяжению прибавлено {0} % на волны, точнее эта модель не умеет.":"The cable sags a lot and the person rides fast, so the cable swings. {0} % has been added to the tension for the waves; this model cannot be more precise.","Трос":"Cable","Блочок":"Trolley","Тормоз":"Brake","Поза":"Position","Тормоз: {0}, ход {1} м":"Brake: {0}, travel {1} m","Троллей":"Zipline","Управляющая левая":"Left control rope","Управляющая правая":"Right control rope","Управляемая оттяжка":"Dynamic deflection","Оттяжка":"Guy rope","Рабочая верёвка":"Working rope","Перекрёстное вытягивание":"Cross haul","Левая верёвка":"Left rope","Правая верёвка":"Right rope","Скейтблок":"Skate block","Верёвка":"Rope","Вытягивание из плоскости":"Out-of-plane haul","шкив 51 мм на подшипнике":"51 mm sheave on a bearing","шкив 38 мм на подшипнике":"38 mm sheave on a bearing","шкив 25 мм на подшипнике":"25 mm sheave on a bearing","втулка вместо подшипника":"bushing instead of a bearing","ролик в карабине":"roller on a carabiner","карабин без блочка":"carabiner without a pulley","Petzl MAESTRO S, верёвка 10 мм":"Petzl MAESTRO S, 10 mm rope","Petzl I'D L, верёвка 12,5 мм":"Petzl I'D L, 12.5 mm rope","CMC CLUTCH, верёвка 10,5–11 мм":"CMC CLUTCH, 10.5–11 mm rope","Petzl I'D S, верёвка 11 мм":"Petzl I'D S, 11 mm rope","Petzl I'D S, верёвка 10,5 мм; ISC D4":"Petzl I'D S, 10.5 mm rope; ISC D4","CMC MPD, верёвка 11 мм":"CMC MPD, 11 mm rope","Petzl I'D S, мягкая новая верёвка 11 мм":"Petzl I'D S, soft new 11 mm rope","Petzl SHUNT, верёвка 10,5–11 мм":"Petzl SHUNT, 10.5–11 mm rope","Груз подтянут к самому анкеру":"The load is pulled right up to the anchor","Дальше тянуть нельзя: узел или блочок упрётся в анкер, и натяжение вырастет рывком.":"It can not be hauled further: the knot or the pulley will jam against the anchor, and the tension will jump.","Верёвка на пределе устройства":"The rope is at the limit of the device","В ней {0} кН, и устройство держит столько же. Сильнее не натянуть: верёвка пойдёт через него.":"It carries {0} kN, and that is all the device holds. It cannot be tensioned further: the rope will run through.","Верёвка перетянута":"The rope is overtensioned","В ней {0} кН. В тестах Petzl новая верёвка 11 мм начинала ползти через I'D S с {1} кН, а более тонкая или мягкая раньше.":"It carries {0} kN. In Petzl tests a new 11 mm rope began to creep through the I'D S at {1} kN, a thinner or softer one earlier.","Верёвка натянута слишком туго":"The rope is too tight","В ней {0} кН. Petzl не советует больше {1} кН: ручку спускового устройства трудно провернуть.":"It carries {0} kN. Petzl advises against more than {1} kN: the handle of the descender is hard to turn.","Соотношение провиса к длине меньше 1:10":"Sag to span ratio is under 1:10","Сейчас 1:{0}, если считать для груза посередине. Чем меньше провис, тем быстрее растёт натяжение: при 1:10 каждая верёвка уже тянет в 2,5 раза сильнее веса.":"Now it is 1:{0}, counted as for a load in the middle. The smaller the sag, the faster the tension grows: at 1:10 each rope already pulls 2.5 times the weight.","Провиса почти нет. Чем он меньше, тем быстрее растёт натяжение: при 1:10 каждая верёвка уже тянет в 2,5 раза сильнее веса.":"There is almost no sag. The smaller it is, the faster the tension grows: at 1:10 each rope already pulls 2.5 times the weight.","Груз поднят до самого блочка":"The load is lifted right up to the pulley","Блочок оттяжки прижат к узлу на грузе. Дальше он уходит вверх вместе с грузом.":"The pulley of the guy rope is pressed against the knot on the load. From here it goes up together with the load.","Дальше блочок уходит вверх вместе с грузом. Теперь груз держат обе верёвки, как при перекрёстном вытягивании: сила в каждой зависит от угла и растёт, пока груз приближается к прямой между анкерами.":"From here the pulley goes up together with the load. Now both ropes hold the load, as in a cross haul: the force in each depends on the angle and grows as the load comes closer to the straight line between the anchors.","Груз тяжелее, чем держит спусковое устройство":"The load is heavier than the descender holds","У I'D S рабочая нагрузка {0} кг, а при обрыве одного контура весь груз останется на втором.":"The working load of the I'D S is {0} kg, and if one system fails, the whole load stays on the other.","Груз тяжелее одного человека":"The load is heavier than one person","От {0} до {1} кг на I'D S опускают только с дополнительным трением: верёвку пускают ещё через карабин.":"From {0} to {1} kg are lowered on the I'D S only with extra friction: the rope is also led through a carabiner.","Слишком сильная тяга":"Too much hauling power","Полиспаст {0}:1 и людей {1}: вместе {2}. В ICOP верёвки троллея натягивают с произведением не больше 6, иначе систему легко перетянуть.":"A {0}:1 haul system and {1} people: together {2}. In the ICOP, tensioned lines are hauled with a product of 6 at most, otherwise the system is easy to overtension.","Столько не вытянуть":"This can not be hauled by hand","«{0}»: полиспаст {1}:1, тянет людей: {2}. Чтобы выбрать верёвку здесь, каждому нужна сила {3} кг, а двумя руками человек тянет 20–40 кг.":"“{0}”: haul system {1}:1, people pulling: {2}. To haul the rope in here, each of them needs a force of {3} kg, and with two hands a person pulls 20–40 kg.","Если отпустить, груз покатится сам: до {0} м от левого анкера, потом обратно, и встанет в {1} м. Наибольшая скорость {2} км/ч.":"If you let go, the load will roll on its own: to {0} m from the left anchor, then back, and will stop at {1} m. The top speed is {2} km/h.","Груз скатится вниз":"The load will roll down","Здесь его тянет вдоль троллея с силой {0} кг. Трение блочка держит {1} кг, руками человек удержит ещё около {2} кг. Нужна управляющая верёвка {3}.":"Here it is pulled along the line with {0} kg. The friction of the pulley holds {1} kg, and a person can hold about {2} kg more with their hands. A control rope is needed on the {3}.","слева":"left","справа":"right","Здесь нужно держаться руками":"Here you have to hold on with your hands","Вниз тянет {0} кг, трение блочка держит {1} кг. Остальные {2} кг человек держит руками; больше {3} кг долго не удержать.":"{0} kg pull it down, the friction of the pulley holds {1} kg. The person holds the other {2} kg with their hands; more than {3} kg can not be held for long.","Троллей доедет до анкера":"The pulley will run into the anchor","Если его отпустить, у {0} анкера у него ещё есть скорость. Нужна управляющая верёвка.":"If you let it go, it still has speed at the {0} anchor. A control rope is needed.","левого":"left","правого":"right","Трение держит троллей на месте":"Friction holds the trolley in place","Без трения он откатился бы ещё на {0} м. Держит только то, что {1} плохо скользит по верёвке: от рывка или толчка груз может поехать, пока его не остановит управляющая верёвка.":"Without friction it would roll another {0} m. Only the friction of the {1} on the rope holds it: after a jerk or a push the load may start to roll until a control rope stops it.","карабин":"carabiner","блочок":"pulley","Трение держит блочок в стороне":"Friction keeps the pulley off its place","Верёвка не побежала через блочок, а потащила его за собой: он в {0} м от места, где встал бы без трения, груз в {1} м. Верёвка у спускового устройства натянута на {2} кН, за блочком на {3} кН.":"The rope did not run through the pulley but dragged it along: the pulley is {0} m from where it would be without friction, the load {1} m. The rope has {2} kN at the descender and {3} kN beyond the pulley.","Дальше вбок почти не сдвинуть":"It can hardly go further sideways","Верх отклонён на {0}° из 30° возможных. Если выдать ещё верёвки, груз пойдёт почти прямо вниз.":"The upper part leans {0}° of the 30° possible. If you pay out more rope, the load goes almost straight down.","Груз стоит на земле":"The load is on the ground","Верёвки его не держат или держат не полностью.":"The ropes do not hold it, or not all of it.","Второй контур не натянут":"The second system is slack","Весь груз держит первый. Если он порвётся, груз сначала пролетит слабину, а потом его поймает второй.":"The first one holds the whole load. If it breaks, the load first falls through the slack, and only then the second one catches it.","Нет второго контура":"There is no second system","Если верёвка или анкер не выдержат, груз упадёт. Эти схемы собирают в два одинаковых контура.":"If a rope or an anchor fails, the load falls. These schemes are rigged as two identical systems.","При обрыве контура устройство не удержит груз":"If one system fails, the device will not hold the load","Весь груз придётся на второй контур. Устройство держит {0} кН, верёвка пойдёт через него, пока груз не встанет на землю: до неё {1} м.":"The whole load will come onto the second system. The device holds {0} kN, and the rope will run through it until the load stands on the ground, {1} m below.","При обрыве контура груз достанет до земли":"If one system fails, the load reaches the ground","Он просядет на {0} м, в рывке до {1} м, а до земли {2} м.":"It sinks {0} m, up to {1} m in the catch, and the ground is {2} m away.","При обрыве контура верёвка пойдёт через устройство":"If one system fails, the rope will run through the device","«{0}»: выйдет {1} м, и груз остановится. Просядет он на {2} м вместо {3} м. Petzl предупреждает: рассчитывать на проскальзывание как на защиту нельзя.":"“{0}”: {1} m will run out and the load will stop. It will drop {2} m instead of {3} m. Petzl warns not to rely on slipping as protection.","Рывок при обрыве контура больше прочности верёвки с узлом":"The shock of a failure is more than the strength of a knotted rope","Если один контур порвётся, во втором верёвка в рывке натянется до {0} кН, а с узлом она держит около {1} кН.":"If one system fails, the rope of the other one is pulled up to {0} kN in the shock, and with a knot it holds about {1} kN.","Опустить груз на {0} м":"Lower the load by {0} m","Поднять груз на {0} м":"Raise the load by {0} m","Сдвинуть груз к середине на {0} м":"Move the load {0} m towards the middle","Качнуть верёвку, чтобы блочок встал на место":"Shake the rope so that the pulley settles","Выдать {0} м рабочей верёвки":"Pay out {0} m of the working rope","Добавить управляющие верёвки":"Add control ropes","Натянуть оба контура одинаково":"Tension both systems equally","Людей на верёвке: {0}":"People on the rope: {0}","Полиспаст {0}:1":"Haul system {0}:1","Добавить второй контур":"Add the second system"},"es":{"кривая из калькулятора хайлайна":"curva de la calculadora de highline","кривая модели из базы калькулятора хайлайна":"curva modelo de los datos de la calculadora de highline","; прочность — оценка":"; la resistencia es una estimación","Банджи: {0}":"Bungee: {0}","в параллель":"en paralelo","буквой V":"en V","одиночный":"solo","петли":"lazos","нити":"hebras","оценка":"estimación","данные амортизатора из калькулятора хайлайна":"datos del amortiguador de la calculadora de highline","Натяжение баз {0} кН меньше, чем бывает у такой базы: от одного своего веса она тянет верхний анкер не меньше чем на {1} кН, как бы она ни провисала.":"La tensión de las bases, {0} kN, es menor que la que puede tener una base así: solo por su propio peso tira del anclaje superior con al menos {1} kN, por más que se combe.","Натяжение пары {0} {1} кН меньше, чем бывает у такой базы: от одного своего веса она тянет верхний анкер не меньше чем на {2} кН, как бы она ни провисала.":"La tensión del par {0}, {1} kN, es menor que la que puede tener una base así: solo por su propio peso tira del anclaje superior con al menos {2} kN, por más que se combe.","В нижней полубазе нет ни одной секции: добавьте секцию.":"La media base inferior no tiene ninguna sección: agregá una sección.","В базе нет ни одной секции: добавьте секцию.":"La base no tiene ninguna sección: agregá una sección.","Не задано натяжение базы {0}.":"No está definida la tensión de la base {0}.","Не задано натяжение баз.":"No está definida la tensión de las bases.","Вес меньше {0} кг: калькулятор такие прыжки не считает.":"El peso es menor de {0} kg: la calculadora no calcula estos saltos.","Скорость разбега от 0 до {0} м/с.":"La velocidad de carrera va de 0 a {0} m/s.","Экзит выше {0} м: калькулятор такие прыжки не считает.":"La salida está a más de {0} m: la calculadora no calcula estos saltos.","Натяжение больше {0} кН: калькулятор такие базы не считает.":"Tensión mayor de {0} kN: la calculadora no calcula estas bases.","Прыжковая":"Cuerda de salto","База":"Base","Вторая база":"Segunda base","Стоповая":"Cuerda de freno","Нижняя полубаза":"Media base inferior","Вторичная":"Base secundaria","{0} длиннее {1} м: калькулятор такие верёвки не считает.":"{0}: más larga que {1} m. La calculadora no calcula cuerdas así.","Удлинение длиннее {0} м: калькулятор такие верёвки не считает.":"La extensión es más larga que {0} m: la calculadora no calcula cuerdas así.","Экзит должен быть не ниже {0} м над землёй.":"La salida debe estar al menos a {0} m del suelo.","Длина баз должна быть больше нуля.":"El largo de las bases debe ser mayor que cero.","Не задана высота анкера.":"No está definida la altura del anclaje.","Не задана высота анкеров баз.":"No está definida la altura de los anclajes de las bases.","Прыжковая должна быть не короче {0} м.":"La cuerda de salto debe medir al menos {0} m.","Не задан вес прыгуна.":"No está definido el peso del saltador.","Вес больше {0} кг: калькулятор такие прыжки не считает.":"El peso es mayor de {0} kg: la calculadora no calcula estos saltos.","{0} ниже земли под экзитом":"{0}: debajo del suelo bajo la salida","{0} на {1} м ниже экзита, а экзит на {2} м над землёй. Так бывает, когда земля уходит вниз по склону. Калькулятор считает землю ровной на уровне под экзитом: проверьте, что под прыгуном она не выше.":"{0}: {1} m por debajo de la salida, y la salida está a {2} m del suelo. Pasa cuando el suelo baja por una pendiente. La calculadora toma el suelo como plano, a la altura de debajo de la salida: verificá que bajo el saltador no esté más alto.","Не задано, на сколько метров анкер удлинения отнесён в сторону от прыжка.":"No está definido cuántos metros hacia un costado del salto queda el anclaje de la extensión.","Не задано расстояние от экзита до анкера.":"No está definida la distancia de la salida al anclaje.","От экзита до анкера {0} м по прямой, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте экзит ближе к анкеру.":"De la salida al anclaje hay {0} m en línea recta, y la cuerda de salto mide {1} m: el saltador no puede sostenerla en la salida. Alargá la cuerda de salto o poné la salida más cerca del anclaje.","Анкер":"Anclaje","При таком повороте стены анкер оказывается за ней. Поверните стену к анкеру.":"Con la pared girada así, el anclaje queda detrás de ella. Girá la pared hacia el anclaje.","Длина баз меньше разницы высот анкеров: так не бывает.":"El largo de las bases es menor que la diferencia de altura de los anclajes: eso no puede ser.","Не задано расстояние от экзита до анкера A.":"No está definida la distancia de la salida al anclaje A.","Не задано расстояние от экзита до анкера B.":"No está definida la distancia de la salida al anclaje B.","От экзита до анкеров {0} и {1} м, в сумме меньше, чем между анкерами в плане ({2} м). Такого треугольника не бывает.":"De la salida a los anclajes hay {0} y {1} m, en suma menos que entre los anclajes en planta ({2} m). Ese triángulo no existe.","От экзита до анкеров {0} и {1} м: разница больше, чем между анкерами в плане ({2} м). Такого треугольника не бывает.":"De la salida a los anclajes hay {0} y {1} m: la diferencia es mayor que entre los anclajes en planta ({2} m). Ese triángulo no existe.","Анкеры A и B":"Anclajes A y B","Анкер A":"Anclaje A","Анкер B":"Anclaje B","Не задана высота анкера вторичной базы.":"No está definida la altura del anclaje de la base secundaria.","Анкер вторичной C":"Anclaje C de la base secundaria","Вторичная база должна быть не короче {0} м.":"La base secundaria debe medir al menos {0} m.","Анкер вторичной в {0} м от основной базы, а вторичная {1} м: она не достаёт до блочков. Удлините вторичную или поставьте её анкер ближе к основной базе.":"El anclaje de la secundaria está a {0} m de la base principal, y la secundaria mide {1} m: no llega a las poleas. Alargá la secundaria o poné su anclaje más cerca de la base principal.","Вторичная {0} м длиннее, чем от её анкера до нижнего конца основной базы: блочок уедет до анкера B. Укоротите вторичную или передвиньте её анкер.":"La secundaria, de {0} m, es más larga que la distancia de su anclaje al extremo inferior de la base principal: la polea llegaría hasta el anclaje B. Acortá la secundaria o mové su anclaje.","Ближе всего вторичная база проходит в {0} м от экзита, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или передвиньте анкер вторичной.":"Lo más cerca que la base secundaria pasa de la salida es a {0} m, y la cuerda de salto mide {1} m: el saltador no puede sostenerla en la salida. Alargá la cuerda de salto o mové el anclaje de la secundaria.","От экзита до узла на базе {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или передвиньте узел ближе к экзиту.":"De la salida al nudo en la base hay {0} m, y la cuerda de salto mide {1} m: el saltador no puede sostenerla en la salida. Alargá la cuerda de salto o mové el nudo más cerca de la salida.","От экзита до базы {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте экзит ближе к базе.":"De la salida a la base hay {0} m, y la cuerda de salto mide {1} m: el saltador no puede sostenerla en la salida. Alargá la cuerda de salto o poné la salida más cerca de la base.","Не задано, насколько блок ниже верхнего анкера.":"Falta indicar cuánto cuelga el bloque por debajo del anclaje superior.","От блочка до узла прыжковой — от 0 до {0} м.":"De la polea al nudo de la cuerda de salto: de 0 a {0} m.","От блочка до узла прыжковой {0} м, а блок висит всего в {1} м от верхнего анкера. Укоротите стропу.":"El nudo de la cuerda de salto está a {0} m de la polea y el bloque cuelga a solo {1} m del anclaje superior. Acortá la cinta.","Нижний анкер должен быть ниже верхнего хотя бы на метр: иначе блок уедет к нему.":"El anclaje inferior tiene que estar al menos un metro más abajo que el superior: si no, el bloque se va hacia él.","Блок в {0} м от верхнего анкера, а нижний анкер ниже верхнего всего на {1} м: блок повиснет у нижнего анкера.":"El bloque está a {0} m del anclaje superior, y el anclaje inferior está solo {1} m más abajo que el superior: el bloque va a quedar colgado junto al anclaje inferior.","Нижний анкер почти под верхним: верёвка скейтблока висит отвесно. Отодвиньте нижний анкер.":"El anclaje inferior está casi debajo del superior: la cuerda del skate block cuelga a plomo. Alejá el anclaje inferior.","Груз на блоке {0} кг, а нужно не меньше {1} кг. Пока прыгун не повис, верёвка к нижнему анкеру своим весом утянет лёгкий блок вверх, к верхнему анкеру.":"El peso en el bloque es de {0} kg y hacen falta al menos {1} kg. Mientras la persona no cuelga, la cuerda al anclaje inferior arrastra con su propio peso un bloque liviano hacia arriba, hasta el anclaje superior.","От экзита до блока {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте блок ближе к экзиту.":"De la salida al bloque hay {0} m, y la cuerda de salto mide {1} m: el saltador no puede sostenerla en la salida. Alargá la cuerda de salto o poné el bloque más cerca de la salida.","Не задана длина верхней полубазы.":"No está definido el largo de la media base superior.","Верхняя полубаза {0} м, а длина баз {1} м: на нижнюю полубазу не остаётся длины.":"La media base superior mide {0} m y el largo de las bases es {1} m: no queda largo para la media base inferior.","Не задано расстояние от экзита до узла.":"No está definida la distancia de la salida al nudo.","На базе нет точки в {0} м от экзита. Измените длину прыжковой или геометрию.":"En la base no hay ningún punto a {0} m de la salida. Cambiá el largo de la cuerda de salto o la geometría.","Анкер стоповой S":"Anclaje S de la cuerda de freno","От блочка до узла стоповой — от 0 до {0} м.":"De la polea al nudo de la cuerda de freno: de 0 a {0} m.","Стоповая должна быть не короче {0} м.":"La cuerda de freno debe medir al menos {0} m.","Анкер стоповой в {0} м от базы, а стоповая {1} м: она не достаёт до блочков. Поставьте анкер стоповой ближе к базе или удлините прыжковую.":"El anclaje de la cuerda de freno está a {0} m de la base, y la cuerda de freno mide {1} m: no llega a las poleas. Poné el anclaje de la cuerda de freno más cerca de la base o alargá la cuerda de salto.","Анкер стоповой в {0} м от базы, а стоповая {1} м: она не достаёт до блочков. Поставьте анкер стоповой ближе к базе или удлините стоповую.":"El anclaje de la cuerda de freno está a {0} m de la base, y la cuerda de freno mide {1} m: no llega a las poleas. Poné el anclaje de la cuerda de freno más cerca de la base o alargá la cuerda de freno.","Стоповая {0} м длиннее, чем от её анкера до нижнего конца базы: она не остановит блочки. Укоротите стоповую или отнесите её анкер.":"La cuerda de freno, de {0} m, es más larga que la distancia de su anclaje al extremo inferior de la base: no va a frenar las poleas. Acortá la cuerda de freno o alejá su anclaje.","Ближе всего блочки подходят к экзиту на {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте экзит ближе к базе.":"Lo más cerca que las poleas llegan de la salida es a {0} m, y la cuerda de salto mide {1} m: el saltador no puede sostenerla en la salida. Alargá la cuerda de salto o poné la salida más cerca de la base.","При таком направлении прыжка блок оказывается за стеной экзита. Поверните прыжок к базе.":"Con esta dirección del salto el bloque queda detrás de la pared de la salida. Girá el salto hacia la base.","При таком направлении прыжка блочки оказываются за стеной экзита. Поверните прыжок к базе.":"Con esta dirección del salto las poleas quedan detrás de la pared de la salida. Girá el salto hacia la base.","Не задана длина удлинения прыжковой.":"No está definido el largo de la extensión de la cuerda de salto.","Угол удлинения от вертикали — от 0° (вверх) до 180° (вниз).":"El ángulo de la extensión respecto de la vertical va de 0° (hacia arriba) a 180° (hacia abajo).","При угле от вертикали {0}° на базе с наклоном {1}° нагрузку на узел нельзя направить поперёк базы. Возьмите угол ближе к 90° или задайте угол в плане сами.":"Con un ángulo de {0}° respecto de la vertical, en una base con inclinación de {1}°, la carga sobre el nudo no se puede dirigir transversal a la base. Elegí un ángulo más cercano a 90° o definí vos el ángulo en planta.","Анкер удлинения прыжковой":"Anclaje de la extensión de la cuerda de salto","Не задана высота анкера A1.":"No está definida la altura del anclaje A1.","Не задана длина баз одной из пар.":"No está definido el largo de las bases de uno de los pares.","Не задана высота нижнего анкера одной из пар.":"No está definida la altura del anclaje inferior de uno de los pares.","Не задано расстояние между нижними анкерами.":"No está definida la distancia entre los anclajes inferiores.","Не задано расстояние от стены до B1.":"No está definida la distancia de la pared a B1.","База 1 короче, чем перепад высот от A1 до B1: так не бывает.":"La base 1 es más corta que la diferencia de altura de A1 a B1: eso no puede ser.","База 2 короче, чем перепад высот от A2 до B2: так не бывает.":"La base 2 es más corta que la diferencia de altura de A2 a B2: eso no puede ser.","B1 не может быть в {0} м от стены: при длине баз {1} м и перепаде высот он не дальше {2} м.":"B1 no puede estar a {0} m de la pared: con bases de {1} m y esa diferencia de altura, está como mucho a {2} m.","Расстояние между нижними анкерами меньше разницы их высот: так не бывает.":"La distancia entre los anclajes inferiores es menor que la diferencia de sus alturas: eso no puede ser.","Треугольник баз не сходится: при длинах баз {0} и {1} м, высотах анкеров и {2} м от стены до B1 нижние анкеры не могут быть в {3} м друг от друга. Проверьте замеры.":"El triángulo de las bases no cierra: con bases de {0} y {1} m, las alturas de los anclajes y {2} m de la pared a B1, los anclajes inferiores no pueden estar a {3} m uno del otro. Revisá las medidas.","Нижний анкер базы 2 получается за стеной: проверьте замеры.":"El anclaje inferior de la base 2 queda detrás de la pared: revisá las medidas.","Нижний анкер B1":"Anclaje inferior B1","Нижний анкер B2":"Anclaje inferior B2","Не задан размах лапок паука.":"No está definida la apertura de las patas de la araña.","Паук с размахом лапок {0} м не садится на базы: пары расходятся сразу шире или нигде не расходятся до {0} м. Проверьте размах и анкеры.":"La araña con una apertura de patas de {0} m no se asienta en las bases: los pares ya están más separados que eso desde arriba, o en ningún punto se separan hasta {0} m. Revisá la apertura y los anclajes.","Паук с размахом лапок {0} м сползает до нижних анкеров: пары нигде не расходятся на столько. Уменьшите размах или разнесите нижние анкеры.":"La araña con una apertura de patas de {0} m se desliza hasta los anclajes inferiores: los pares en ningún punto se separan tanto. Reducí la apertura o separá más los anclajes inferiores.","Прыжковая {0} м не достаёт до паука, даже если подтянуть его к верхним анкерам ({1} м от экзита). Удлините прыжковую или уменьшите размах лапок.":"La cuerda de salto, de {0} m, no llega a la araña ni siquiera subiéndola hasta los anclajes superiores (a {1} m de la salida). Alargá la cuerda de salto o reducí la apertura de las patas.","Высота экзита":"Altura de la salida","м":"m","Длина баз":"Largo de las bases","Длина базы 2":"Largo de la base 2","От экзита до A":"De la salida a A","От экзита до B":"De la salida a B","От блочка до узла стоповой":"De la polea al nudo de la cuerda de freno","Анкер A выше экзита":"Anclaje A sobre la salida","Анкер B выше экзита":"Anclaje B sobre la salida","Анкер B ниже экзита":"Anclaje B bajo la salida","B2 ниже экзита":"B2 bajo la salida","A2 выше A1":"A2 sobre A1","От экзита до анкера":"De la salida al anclaje","Верхняя полубаза":"Media base superior","Груз на блоке":"Peso en el bloque","кг":"kg","Анкер вдоль базы от A":"Anclaje a lo largo de la base desde A","Анкер в сторону от базы":"Anclaje al costado de la base","Анкер стоповой выше экзита":"Anclaje de la cuerda de freno sobre la salida","Анкер C ниже экзита":"Anclaje C bajo la salida","Между B1 и B2":"Entre B1 y B2","B1 от стены":"B1 desde la pared","B2 от стены":"B2 desde la pared","Размах лапок паука":"Apertura de las patas de la araña","Направление прыжка":"Dirección del salto","Узел на базе":"Nudo en la base","Удлинение прыжковой":"Extensión de la cuerda de salto","Угол удлинения от вертикали":"Ángulo de la extensión respecto de la vertical","Вторичная база":"Base secundaria","Секции базы":"Tramos de la base","Секции базы 2":"Tramos de la base 2","Вес прыгуна":"Peso del saltador","Скорость разбега":"Velocidad de carrera","м/с":"m/s","Ветер":"Viento","Своё качество":"Planeo propio","Натяжение баз":"Tensión de las bases","кН":"kN","Натяжение базы 2":"Tensión de la base 2","Анкер удлинения в стороне":"Anclaje de la extensión hacia un lado","Удлинение у A":"Extensión en A","Удлинение у B":"Extensión en B","Удлинение стоповой":"Extensión de la cuerda de freno","Длина стоповой: подогнать под прыжковую":"Largo de la cuerda de freno: ajustarlo a la cuerda de salto","Без удлинения прыжковой":"Sin la extensión de la cuerda de salto","Угол удлинения в плане: как задан, а не поперёк базы":"Ángulo de la extensión en planta: el que pusiste, no perpendicular a la base","Длина базы 1":"Largo de la base 1","A1 выше экзита":"A1 sobre la salida","B1 ниже экзита":"B1 bajo la salida","Натяжение базы 1":"Tensión de la base 1","Секции базы 1":"Tramos de la base 1","Анкер стоповой вдоль базы от A":"Anclaje de la cuerda de freno a lo largo de la base desde A","Анкер стоповой в сторону от базы":"Anclaje de la cuerda de freno a un lado de la base","Анкер C вдоль базы от A":"Anclaje C a lo largo de la base desde A","Анкер C в сторону от базы":"Anclaje C a un lado de la base","Длина основных баз":"Largo de las bases principales","Анкер выше экзита":"Anclaje sobre la salida","Между анкерами":"Entre anclajes","Блок от верхнего анкера":"Bloque desde el anclaje superior","Верхний анкер выше экзита":"Anclaje superior sobre la salida","Нижний анкер ниже экзита":"Anclaje inferior por debajo de la salida","Секции верёвки":"Tramos de la cuerda","{0}: добавить секцию «{1}»":"{0}: agregar un tramo de «{1}»","Взять стандартную навеску под экзит {0} м":"Usar el montaje estándar para una salida de {0} m","Разбег {0} м/с":"Carrera de {0} m/s","Обычный прыжок":"Salto normal","Обрыв базы 1":"Rotura de la base 1","одна из двух баз 1 рвётся в начале подхвата":"una de las dos bases 1 se rompe al comienzo de la frenada","Обрыв базы 2":"Rotura de la base 2","одна из двух баз 2 рвётся в начале подхвата":"una de las dos bases 2 se rompe al comienzo de la frenada","Обрыв прыжковой":"Rotura de la cuerda de salto","одна из двух прыжковых рвётся в начале подхвата":"una de las dos cuerdas de salto se rompe al comienzo de la frenada","Обрыв контура":"Falla un sistema","верёвка скейтблока или прыжковая одного контура рвётся в начале подхвата":"la cuerda del skate block o la de salto de un sistema se rompe al empezar la frenada","верхняя или нижняя полубаза или прыжковая одного контура рвётся в начале подхвата":"la media base superior o inferior o la cuerda de salto de un circuito se rompe al comienzo de la frenada","основная база, вторичная или прыжковая одного контура рвётся в начале подхвата":"la base principal, la secundaria o la cuerda de salto de un circuito se rompe al comienzo de la frenada","база, прыжковая или её удлинение одного контура рвётся в начале подхвата":"la base, la cuerda de salto o su extensión de un circuito se rompe al comienzo de la frenada","Обрыв стоповой":"Rotura de la cuerda de freno","блочок второго контура свободно едет по базе":"la polea del segundo circuito corre libremente por la base","Прыжок с тречкой, качество {0}":"Salto con tracking, planeo {0}","База 1":"Base 1","База 2":"Base 2","Стропа паука":"Cinta de la araña","Верёвка скейтблока":"Cuerda del skate block","Удлинение базы у A":"Extensión de la base en A","Удлинение базы у B":"Extensión de la base en B","Стропа от блочка до узла":"Cinta de la polea al nudo","чем сильнее рывок, тем больше нагрузка на спину, шею и обвязку.":"cuanto más fuerte el tirón, mayor la carga sobre la espalda, el cuello y el arnés.","резкий рост тело переносит хуже той же перегрузки, набранной плавно.":"el cuerpo tolera peor una subida brusca que la misma carga alcanzada de forma gradual.","глубина зависит от натяжения, веса и состояния верёвок, нужен запас на их разброс и на неточность расчёта.":"la profundidad depende de la tensión, del peso y del estado de las cuerdas; hace falta un margen por su dispersión y por la imprecisión del cálculo.","узлы, износ и перегибы снижают прочность верёвок и анкеров, запас это покрывает.":"los nudos, el desgaste y los dobleces reducen la resistencia de las cuerdas y los anclajes; el factor de seguridad lo cubre.","если одна часть порвётся, её нагрузка перейдёт на оставшиеся.":"si una parte se rompe, su carga pasa a las que quedan.","выше рабочей нагрузки производитель блочок не допускает.":"el fabricante no admite que la polea se cargue por encima de su carga de trabajo.","узел останавливает блочок, и рывок приходит резко.":"el nudo detiene la polea y el tirón llega de golpe.","прыгун подходит к стене или к земле, а длина стоповой — первое, что поправляют.":"el saltador se acerca a la pared o al suelo, y el largo de la cuerda de freno es lo primero que se corrige.","спуск по базе — обычный способ снять прыгуна после прыжка.":"bajar por la base es la forma habitual de bajar al saltador después del salto.","Анкер {0}":"Anclaje {0}","Верхний анкер":"Anclaje superior","Нижний анкер":"Anclaje inferior","Анкер верхней полубазы":"Anclaje de la media base superior","Анкер нижней полубазы":"Anclaje de la media base inferior","Анкер вторичной":"Anclaje de la secundaria","Анкер стоповой":"Anclaje de la cuerda de freno","Блочок на перенаправлении, {0}":"Polea del desvío, {0}","Блок":"Bloque","Блочок паука":"Polea de la araña","Блочок на основной":"Polea en la base principal","Блочки на основной и на узле":"Poleas en la base principal y en el nudo","Блочки на основной и вторичной":"Poleas en la base principal y en la secundaria","Блочок на узле":"Polea en el nudo","Блочок на базе":"Polea en la base","Верхний блочок, у анкера A":"Polea de arriba, en el anclaje A","Блочок на блоке":"Polea del bloque","Рывок опасный":"Tirón peligroso","Жёсткий рывок":"Tirón fuerte","Рывок выше комфортного":"Tirón por encima de lo cómodo","На прыгуна приходит {0} G ({1} кН). Предел, который мы держим: {2} G, жёсткий рывок с {3}, опасный с {4}.":"Sobre el saltador llegan {0} G ({1} kN). El límite que mantenemos: {2} G; tirón fuerte desde {3}, peligroso desde {4}.","Рывок в прыжке с тречкой":"Tirón en el salto con tracking","Рывок в прыжке с разбегом":"Tirón en el salto con carrera","{0}: на прыгуна приходит {1} G ({2} кН), в обычном прыжке {3} G. Предел, который мы держим: {4} G, жёсткий рывок с {5}, опасный с {6}.":"{0}: sobre el saltador llegan {1} G ({2} kN), en un salto normal {3} G. El límite que mantenemos: {4} G; tirón fuerte desde {5}, peligroso desde {6}.","Перегрузка нарастает резко":"La carga sube bruscamente","От 1 G до пика {0} G/с, за {1} с. Жёлтая граница {2} G/с, красная {3}.":"De 1 G al pico, a {0} G/s, en {1} s. El límite amarillo es {2} G/s, el rojo {3}.","Прыгун ударится о землю":"El saltador golpeará el suelo","Мало запаса до земли":"Poco margen al suelo","Уже в обычном прыжке высоты не хватает на {0} м, а нужен запас не меньше {1} м.":"Ya en un salto normal faltan {0} m de altura, y hace falta un margen de al menos {1} m.","Низ тела проходит в {0} м над землёй уже в обычном прыжке, а нужно не меньше {1} м.":"La parte baja del cuerpo pasa a {0} m del suelo ya en el salto normal, y hacen falta al menos {1} m.","В прыжке с тречкой прыгун ударится о землю":"En el salto con tracking el saltador golpeará el suelo","При обрыве прыгун ударится о землю":"En una rotura el saltador golpeará el suelo","Мало запаса до земли в прыжке с тречкой":"Poco margen al suelo en el salto con tracking","Мало запаса до земли при обрыве":"Poco margen al suelo en una rotura","{0}: высоты не хватает на {1} м, а нужен запас не меньше {2} м.":"{0}: faltan {1} m de altura, y hace falta un margen de al menos {2} m.","{0}: низ тела проходит в {1} м над землёй. Нужно не меньше {2} м ({3} % высоты, но не меньше {4} м).":"{0}: la parte baja del cuerpo pasa a {1} m del suelo. Hacen falta al menos {2} m ({3} % de la altura, pero no menos de {4} m).","Блочок нагружен сильнее нормы":"La polea está más cargada de lo normal","{0}: мало запаса прочности":"{0}: poco factor de seguridad","{0} кН на блочке при рабочей нагрузке {1} кН (Petzl Tandem Speed). Мы хотим не больше половины рабочей.":"{0} kN en la polea con una carga de trabajo de {1} kN (Petzl Tandem Speed). Queremos no más de la mitad de la carga de trabajo.","{0} кН при прочности {1} кН, запас {2} раза. В обычном прыжке нужен запас не меньше {3} раз, а меньше {4} раз уже опасно.":"{0} kN con una resistencia de {1} kN, factor de seguridad {2}. Un salto normal necesita un factor de al menos {3}; por debajo de {4} ya es peligroso.","{0}: может не выдержать обрыва":"{0}: puede no aguantar una rotura","{0}: {1} кН на блочке, больше двух рабочих нагрузок ({2} кН).":"{0}: {1} kN en la polea, más de dos cargas de trabajo ({2} kN).","{0}: {1} кН при прочности {2} кН, запас {3} раза. После обрыва мы допускаем запас от {4} раз.":"{0}: {1} kN con una resistencia de {2} kN, factor de seguridad {3}. Después de una rotura admitimos un factor desde {4}.","{0}: банджи перерастянуто":"{0}: bungee estirado de más","{0}: банджи «{1}» тянется на {2} %, а его рабочий ход — до {3} % ({4} кН). Почему предупреждаю: дальше банджи рвётся или теряет упругость, а весь рывок уходит в бэкап. Возьмите банджи длиннее или мощнее, или бэкап короче.":"{0}: el bungee «{1}» se estira un {2} %, y su recorrido de trabajo llega hasta el {3} % ({4} kN). Por qué advierto: más allá el bungee se rompe o pierde elasticidad, y todo el tirón pasa al respaldo. Usá un bungee más largo o más fuerte, o un respaldo más corto.","Есть запас до земли":"Sobra margen al suelo","При самом глубоком обрыве ({0}) до земли остаётся {1} м, нужно {2} м. Прыжковую можно удлинить и выиграть свободное падение.":"En la rotura más profunda ({0}) quedan {1} m hasta el suelo y hacen falta {2} m. Se puede alargar la cuerda de salto y ganar caída libre.","Подхват ранний и мягкий":"La frenada es temprana y suave","Свободное падение {0} м из {1} м общего, рывок {2} G. Верёвки тянутся больше, чем нужно: с более жёсткими можно падать свободно дольше в тех же пределах.":"Caída libre de {0} m sobre una caída total de {1} m, tirón de {2} G. Las cuerdas se estiran más de lo necesario: con otras más rígidas se puede caer libremente por más tiempo dentro de los mismos límites.","Блочки подходят к узлу":"Las poleas se acercan a un nudo","Во время прыжка блочок подходит к узлу между секциями базы на {0} м (в обычном прыжке). Узел через блочок не проходит и остановит его рывком. Держите узлы дальше 10 м от хода блочков.":"Durante el salto una polea se acerca a {0} m de un nudo entre las secciones de la base (en el salto normal). Un nudo no pasa por la polea y la detiene de un tirón. Mantené los nudos a más de 10 m del recorrido de las poleas.","Во время прыжка блочок подходит к узлу между секциями базы на {0} м (при обрыве). Узел через блочок не проходит и остановит его рывком. Держите узлы дальше 10 м от хода блочков.":"Durante el salto una polea se acerca a {0} m de un nudo entre las secciones de la base (en una rotura). Un nudo no pasa por la polea y la detiene de un tirón. Mantené los nudos a más de 10 m del recorrido de las poleas.","Узел скейтблока упирается в верхний блочок":"El nudo del skate block choca con la polea de arriba","В прыжке блок опускается так далеко, что узел доходит до блочка у анкера A и останавливает верёвку рывком. Опустите блок ниже анкера A: до блочка узлу столько же, сколько от блока до анкера.":"En el salto el bloque baja tanto que el nudo llega a la polea del anclaje A y frena la cuerda de golpe. Colgá el bloque más abajo del anclaje A: el nudo tiene hasta la polea la misma distancia que hay del bloque al anclaje.","При обрыве узел доходит до блочка у анкера A и останавливает верёвку рывком. Опустите блок ниже анкера A.":"Si algo se rompe, el nudo llega a la polea del anclaje A y frena la cuerda de golpe. Colgá el bloque más abajo del anclaje A.","Прыгуна не спустить: мешает узел":"No se puede bajar al saltador: el nudo lo impide","Когда выдадите верёвку, узел упрётся в блочок у анкера A раньше, чем прыгун встанет на землю: не хватит {0} м. Опустите блок ниже анкера A, удлините прыжковую или уберите узел и повесьте на блок груз.":"Cuando largues la cuerda, el nudo va a chocar con la polea del anclaje A antes de que el saltador pise el suelo: faltan {0} m. Colgá el bloque más abajo del anclaje A, alargá la cuerda de salto o sacá el nudo y colgá un peso del bloque.","Модель не нашла место блока":"El modelo no encontró la posición del bloque","Блок не удалось подвесить в {0} м от верхнего анкера, ошибка {1} %. Цифрам прыжка верьте с осторожностью.":"No se pudo colgar el bloque a {0} m del anclaje superior, el error es del {1} %. Tomá con cuidado los números del salto.","Модель не натянула базу до заданного":"El modelo no tensó la base hasta el valor definido","Натяжение баз {0} кН близко к самому малому, какое бывает у такой базы от её веса: модель не смогла его подобрать, ошибка {1} %. Цифрам прыжка верьте с осторожностью.":"La tensión de las bases, {0} kN, está cerca de la mínima que puede tener una base así por su peso: el modelo no logró ajustarla, error de {1} %. Tomá con cuidado las cifras del salto.","Нагрузка на узел идёт наискось":"La carga sobre el nudo va en diagonal","В висе нагрузка на узел идёт под {0}° к базе, а не поперёк: по разные стороны узла база натянута по-разному. Нагрузки на базу и анкеры посчитаны с учётом этого.":"Colgando, la carga sobre el nudo va a {0}° respecto de la base, no transversal: a los dos lados del nudo la base tiene distinta tensión. Las cargas sobre la base y los anclajes están calculadas teniendo esto en cuenta.","Прыжковая привязана к базе узлом":"La cuerda de salto está atada a la base con un nudo","Опытные роупджамперы так не делают: узел держит базу в одной точке, там она перегибается и мнётся, а прыжковая не катится и весь рывок приходит на короткий кусок базы. На блочке подхват мягче.":"Quienes practican el salto péndulo con experiencia no lo hacen así: el nudo sujeta la base en un punto, ahí se dobla y se aplasta, la cuerda de salto no rueda y todo el tirón cae sobre un tramo corto de la base. Con polea la frenada es más suave.","Стоповая почти вдоль базы":"La cuerda de freno va casi a lo largo de la base","Натянутая стоповая идёт к базе под углом {0}°. Почему предупреждаю: почти параллельная стоповая в рывке ложится на базу, трётся о неё и может намотаться. Опустите анкер стоповой ниже или отнесите вдоль базы так, чтобы угол был хотя бы {1}°.":"La cuerda de freno tensa llega a la base con un ángulo de {0}°. Por qué advierto: una cuerda de freno casi paralela se apoya sobre la base en el tirón, roza contra ella y puede enredarse. Bajá el anclaje de la cuerda de freno o desplazalo a lo largo de la base para que el ángulo sea de al menos {1}°.","Стоповая {0} длины прыжковой":"Cuerda de freno de {0} del largo de la cuerda de salto","На объектах до 50 м советуют стоповую в {0}–{1} длины прыжковой (форум ropejumping.ru).":"En objetos de hasta 50 m se aconseja una cuerda de freno de {0}–{1} del largo de la cuerda de salto (foro ropejumping.ru).","Короче — блочки останавливаются близко к экзиту, и обратный маятник несёт прыгуна к стене.":"Más corta: las poleas se detienen cerca de la salida y el péndulo de regreso lleva al saltador hacia la pared.","Длиннее — блочки дольше разгоняются по базе и сильнее дёргают стоповую, а прыгун падает ниже.":"Más larga: las poleas aceleran más tiempo por la base y tironean más fuerte la cuerda de freno, y el saltador cae más abajo.","Стоповая и прыжковая длиннее высоты":"La cuerda de freno y la de salto son más largas que la altura","Стоповая {0} м и прыжковая {1} м вместе не меньше высоты экзита ({2} м). Выше 50 м советуют, чтобы их сумма была меньше высоты (форум ropejumping.ru).":"La cuerda de freno, de {0} m, y la de salto, de {1} m, juntas no son menores que la altura de la salida ({2} m). Por encima de 50 m se aconseja que su suma sea menor que la altura (foro ropejumping.ru).","При спуске блочки упрутся в узел":"Al bajar, las poleas van a chocar contra un nudo","Чтобы спустить прыгуна по базе до земли, стоповую выдают, и блочки едут от {0} до {1} м от анкера A. На {2} м от анкера A узел между секциями базы: блочки в него упрутся. Соберите базу так, чтобы на этом участке не было узлов.":"Para bajar al saltador por la base hasta el suelo se da cuerda de freno y las poleas van de {0} a {1} m del anclaje A. A {2} m del anclaje A hay un nudo entre las secciones de la base: las poleas van a chocar contra él. Armá la base de modo que en ese tramo no haya nudos.","По базе до земли не спустить":"No se puede bajar por la base hasta el suelo","Если выдавать стоповую, у нижнего анкера ноги прыгуна будут в {0} м над землёй. Продумайте, как снимать прыгуна.":"Si se da cuerda de freno, junto al anclaje inferior los pies del saltador van a quedar a {0} m del suelo. Pensá cómo bajar al saltador.","Блочок прыжковой бьёт в узел вторичной":"La polea de la cuerda de salto golpea el nudo de la secundaria","{0}: через {1} с блочок прыжковой под нагрузкой {2} G влетает в узел у блочка основной со скоростью {3} м/с. Почему предупреждаю: удар блочка в узел дёргает прыгуна и бьёт по железу. Лучше, чтобы блочок оставался в провисе вторичной или не доезжал до её конца.":"{0}: a los {1} s la polea de la cuerda de salto, con una carga de {2} G, se lanza contra el nudo junto a la polea de la principal a {3} m/s. Por qué advierto: el golpe de la polea contra el nudo da un tirón al saltador y golpea el hierro. Es mejor que la polea quede en la comba de la secundaria o no llegue a su extremo.","Блочок прыжковой доезжает до конца вторичной":"La polea de la cuerda de salto llega al extremo de la secundaria","{0}: через {1} с, когда прыгун подлетает вверх и прыжковая провисает, её блочок скатывается по вторичной до узла у блочка основной ({2} м/с, прыжковая почти не нагружена: {3} G). Ударом под нагрузкой мы считаем от {4} G.":"{0}: a los {1} s, cuando el saltador sube y la cuerda de salto queda floja, su polea rueda por la secundaria hasta el nudo junto a la polea de la principal ({2} m/s, la cuerda de salto casi no tiene carga: {3} G). Contamos como golpe bajo carga desde {4} G.","Вторичная почти вдоль основной":"La secundaria va casi a lo largo de la principal","Натянутая вторичная идёт к основной базе под углом {0}°. Почему предупреждаю: в рывке она ложится на основную, трётся о неё и может намотаться. Отнесите анкер вторичной в сторону.":"La secundaria tensa llega a la base principal con un ángulo de {0}°. Por qué advierto: en el tirón se apoya sobre la principal, roza contra ella y puede enredarse. Mové el anclaje de la secundaria hacia un costado.","{0} задевает: {1}":"{0} roza: {1}","{0} задевает прыгуна":"{0} roza al saltador","{0}: через {1} с после прыжка стоповая ложится на базу (место отмечено на сцене). Почему предупреждаю: в рывке верёвка по верёвке плавится и перетирается, а стоповая может захлестнуть базу. {2}":"{0}: a los {1} s del salto la cuerda de freno se apoya sobre la base (el lugar está marcado en la escena). Por qué advierto: en el tirón una cuerda contra otra se funde y se desgasta, y la cuerda de freno puede enlazar la base. {2}","Увеличьте расстояние от блочка до узла стоповой и прыжковой, сейчас {0} м, вплоть до {1} м, или поставьте анкер стоповой ближе к A и ниже, под базу.":"Aumentá la distancia de la polea al nudo de las cuerdas de freno y de salto, ahora de {0} m, hasta {1} m, o poné el anclaje de la cuerda de freno más cerca de A y más abajo, debajo de la base.","От блочка до узла уже {0} м: опустите анкер стоповой ниже под базы или отнесите его в сторону.":"De la polea al nudo ya hay {0} m: bajá el anclaje de la cuerda de freno por debajo de las bases o desplazalo hacia un costado.","{0}: через {1} с после прыжка верёвки сходятся ближе {2} м (место отмечено на сцене). Почему предупреждаю: верёвка по верёвке в рывке плавится и перетирается, а петля может захлестнуть. Измените направление прыжка или передвиньте анкеры.":"{0}: a los {1} s del salto las cuerdas se acercan a menos de {2} m (el lugar está marcado en la escena). Por qué advierto: una cuerda contra otra se funde y se desgasta en el tirón, y un lazo puede enredarse. Cambiá la dirección del salto o mové los anclajes.","{0}: через {1} с после прыжка прыгун проходит ближе {2} м от верёвки (место отмечено на сцене). Почему предупреждаю: удар о натянутую верёвку или петля вокруг тела опасны. Измените направление прыжка или передвиньте анкеры.":"{0}: a los {1} s del salto el saltador pasa a menos de {2} m de una cuerda (el lugar está marcado en la escena). Por qué advierto: el golpe contra una cuerda tensa o un lazo alrededor del cuerpo son peligrosos. Cambiá la dirección del salto o mové los anclajes.","прыжковую (маятник)":"la cuerda de salto (péndulo)","удлинение прыжковой у его анкера":"la extensión de la cuerda de salto en su anclaje","каждую базу":"cada base","стоповые":"las cuerdas de freno","по базе до земли не спустить":"no se puede bajar por la base hasta el suelo","каждую стоповую":"cada cuerda de freno","блочки упрутся в узел базы в {0} м от A":"las poleas van a chocar contra un nudo de la base a {0} m de A","верёвку скейтблока":"la cuerda del skate block","до земли не спустить: блок доходит до нижнего анкера":"no se puede bajar hasta el suelo: el bloque llega al anclaje inferior","до земли не спустить: узел упрётся в верхний блочок, не хватит {0} м. Опустите блок ниже анкера A хотя бы на {1} м или уберите узел":"no se puede bajar hasta el suelo: el nudo va a chocar con la polea de arriba, faltan {0} m. Colgá el bloque al menos {1} m más abajo del anclaje A o sacá el nudo","верёвку скейтблока у нижнего анкера":"la cuerda del skate block en el anclaje inferior","прыгун при этом уедет к нижнему анкеру на {0} м":"la persona se va a mover {0} m hacia el anclaje inferior","каждую нижнюю полубазу":"cada media base inferior","вторичные":"las secundarias","вторичной до земли не спустить: блочок доходит до анкера B":"con la secundaria no se puede bajar hasta el suelo: la polea llega al anclaje B","каждую вторичную у её анкера":"cada secundaria en su anclaje","Подбираю навеску: вариант {0} из {1}":"Buscando el montaje: variante {0} de {1}","Подбираю стоповую: {0} длины прыжковой":"Buscando la cuerda de freno: {0} del largo de la cuerda de salto","Мягче всего":"La más suave","Мягче всего; дольше всего свободное падение":"La más suave; mayor caída libre","Дольше всего свободное падение":"Mayor caída libre","Прыжковую можно удлинить до {0} м":"Se puede alargar la cuerda de salto hasta {0} m","Укоротите прыжковую до {0} м":"Acortá la cuerda de salto hasta {0} m","Свободное падение {0} → {1} м, рывок {2} G, нарастание {3} G/с, при худшем обрыве до земли {4} м (нужно {5}).":"Caída libre {0} → {1} m, tirón {2} G, subida {3} G/s, margen al suelo con la peor rotura {4} m (se necesitan {5}).","Узел при этом остаётся на 15 % ближе длины прыжковой.":"El nudo queda un 15 % más cerca que el largo de la cuerda de salto.","Экзит не двигается.":"La salida no se mueve.","Длиной прыжковой это не исправить":"Esto no se arregla con el largo de la cuerda de salto","Ни при какой длине прыжковой все пределы не выполняются одновременно. Нужны другие верёвки или другая геометрия: см. советы ниже.":"Con ningún largo de la cuerda de salto se cumplen todos los límites a la vez. Hacen falta otras cuerdas u otra geometría: mirá los consejos de abajo.","{0} Рывок {1} → {2} G, нарастание {3} → {4} G/с, при худшем обрыве до земли {5} м (нужно {6}).":"{0} Tirón {1} → {2} G, subida {3} → {4} G/s, margen al suelo con la peor rotura {5} m (se necesitan {6}).","Прыжковая из мягкой динамики":"Cuerda de salto de dinámica blanda","Прыжковая тянется больше и дольше тормозит.":"La cuerda de salto se estira más y frena durante más tiempo.","Натяжение баз вдвое меньше":"Tensión de las bases a la mitad","Слабее натянутые базы легче сводятся пауком и мягче ловят.":"Las bases con menos tensión las junta más fácilmente la araña y frenan con más suavidad.","Натяжение баз {0} кН":"Tensión de las bases: {0} kN","Слабее натянутая база дальше проседает и мягче ловит.":"Una base con menos tensión cede más y frena con más suavidad.","Удлинить прыжковую за анкером на 20 м динамики":"Extender la cuerda de salto detrás del anclaje con 20 m de cuerda dinámica","Удлинение тянется вместе с прыжковой.":"La extensión se estira junto con la cuerda de salto.","Удлинить базу у A на 20 м динамики через блочок":"Extender la base en A con 20 m de cuerda dinámica pasando por una polea","Удлинение тянется вместе с базой.":"La extensión se estira junto con la base.","Нижние анкеры дальше друг от друга: {0} м":"Anclajes inferiores más separados entre sí: {0} m","Нижние анкеры ближе друг к другу: {0} м":"Anclajes inferiores más cerca entre sí: {0} m","Пары сильнее расходятся, паук сводит их на больший угол.":"Los pares se abren más y la araña los junta con un ángulo mayor.","Пары ближе, паук садится ниже и тянет базы дольше.":"Los pares están más cerca, la araña se asienta más abajo y tira de las bases durante más tiempo.","Размах лапок паука {0} м":"Apertura de las patas de la araña: {0} m","Шире паук садится ниже по базам.":"Una araña más ancha se asienta más abajo en las bases.","Уже паук садится выше по базам.":"Una araña más angosta se asienta más arriba en las bases.","Часть падения уходит в маятник.":"Parte de la caída pasa al péndulo.","{0} Нагрузка на {1}: в обычном прыжке {2} → {3} кН, при обрыве {4} → {5} кН. Рывок {6} → {7} G, при худшем обрыве до земли {8} м (нужно {9}).":"{0} Carga en {1}: en el salto normal {2} → {3} kN, en una rotura {4} → {5} kN. Tirón {6} → {7} G, margen al suelo con la peor rotura {8} m (se necesitan {9}).","{0} из динамики":"{0} de cuerda dinámica","Динамика тянется больше и мягче держит рывок.":"La cuerda dinámica se estira más y aguanta el tirón con más suavidad.","Удлинить стоповые за анкером на 20 м динамики":"Extender las cuerdas de freno detrás del anclaje con 20 m de cuerda dinámica","Замена верёвки не помогает: удлинение тянется вместе со стоповой.":"Cambiar la cuerda no ayuda: la extensión se estira junto con la cuerda de freno.","Замена верёвки не помогает: удлинение тянется вместе с прыжковой.":"Cambiar la cuerda no ayuda: la extensión se estira junto con la cuerda de salto.","Удлинить базы у A на 20 м динамики через блочок":"Extender las bases en A con 20 m de cuerda dinámica pasando por una polea","Замена верёвки не помогает: удлинение тянется вместе с базой и смягчает весь подхват.":"Cambiar la cuerda no ayuda: la extensión se estira junto con la base y suaviza toda la frenada.","Стоповая ложится на базу реже, но в части случаев всё ещё ложится. Рывок {0} → {1} G, при худшем обрыве до земли {2} м.":"La cuerda de freno se apoya menos veces sobre la base, pero en algunos casos todavía se apoya. Tirón {0} → {1} G, margen al suelo con la peor rotura {2} m.","Стоповая больше не ложится на базу ни в обычном прыжке, ни при обрывах. Рывок {0} → {1} G, при худшем обрыве до земли {2} м.":"La cuerda de freno ya no se apoya sobre la base, ni en el salto normal ni en las roturas. Tirón {0} → {1} G, margen al suelo con la peor rotura {2} m.","От блочка до узла стоповой {0} м вместо {1}":"De la polea al nudo de la cuerda de freno: {0} m en vez de {1}","Анкер стоповой в 3 м от A, на {0} м ниже экзита":"Anclaje de la cuerda de freno a 3 m de A, {0} m debajo de la salida","Прыжковая жёстче ({0}) и длиной {1} м":"Cuerda de salto más rígida ({0}) y de {1} m de largo","Свободное падение {0} → {1} м, рывок {2} G, нарастание {3} G/с, при худшем обрыве до земли {4} м.":"Caída libre {0} → {1} m, tirón {2} G, subida {3} G/s, margen al suelo con la peor rotura {4} m.","Удлинение прыжковой за анкером: динамика до земли":"Extensión de la cuerda de salto detrás del anclaje: cuerda dinámica hasta el suelo","Удлинение стоповой за анкером: 20 м динамики":"Extensión de la cuerda de freno detrás del anclaje: 20 m de cuerda dinámica","Удлинение базы у A: 20 м динамики через блочок":"Extensión de la base en A: 20 m de cuerda dinámica por una polea","{0}: одной верёвкой, без узла":"{0}: una sola cuerda, sin nudo","Узел базы в {0} м от A вместо {1}":"Nudo de la base a {0} m de A en vez de {1}","Стропы паука из динамики":"Cintas de la araña de cuerda dinámica","Бэкап банджи короче: {0} % вместо {1}":"Backup del bungee más corto: {0} % en vez de {1}","Банджи длиннее: {0} м вместо {1}":"Bungee más largo: {0} m en vez de {1}","Прыжковую на блочок":"Poner la cuerda de salto en una polea","Узел с блочком и удлинение прыжковой":"Nudo con polea y extensión de la cuerda de salto","Стоповая: {0} м вместо {1}":"Cuerda de freno: {0} m en vez de {1}","вторичную":"la base secundaria","базу":"la base","базу 2":"la base 2","стоповую":"la cuerda de freno","прыжковую":"la cuerda de salto","Экзит дальше от анкера: {0} м по горизонтали":"Salida más lejos del anclaje: {0} m en horizontal","Экзит дальше от базы: {0} м вместо {1}":"Salida más lejos de la base: {0} m en vez de {1}","Динамика 10–11 мм":"Dinámica 10–11 mm","кривая рывка Edelrid Cobra 10.3 (Leuthäusser 2017); вес — медиана Petzl/Beal 10–10,5 мм; прочность — оценка, производители её не публикуют":"curva de tirón de la Edelrid Cobra 10.3 (Leuthäusser 2017); peso: mediana de Petzl/Beal 10–10,5 mm; resistencia: estimación, los fabricantes no la publican","Динамика 9–9,5 мм (мягкая)":"Dinámica 9–9,5 mm (blanda)","кривая рывка Beal Joker 9.1 (Leuthäusser 2017); прочность — оценка":"curva de tirón de la Beal Joker 9.1 (Leuthäusser 2017); resistencia: estimación","Статика 10–11 мм":"Estática 10–11 mm","статика PMI 2001, та же кривая, что в калькуляторе хайлайна; прочность — минимум EN 1891 A":"estática PMI 2001, la misma curva que en la calculadora de highline; resistencia: mínimo de la EN 1891 A","Суперстатика полиэстер 9 мм":"Superestática de poliéster 9 mm","Sterling HTP 9 мм: 1,6 % при 1,33 кН и 2,6 % при 2,31 кН; дальше наклон полиэстера Samson (оценка)":"Sterling HTP 9 mm: 1,6 % con 1,33 kN y 2,6 % con 2,31 kN; más allá, la pendiente del poliéster de Samson (estimación)","Суперстатика Dyneema (HMPE) 6 мм":"Superestática de Dyneema (HMPE) 6 mm","Samson AmSteel-Blue 1/4″: 0,46 / 0,70 / 0,96 % при 10 / 20 / 30 % прочности; точка 1 кН — по прямой":"Samson AmSteel-Blue 1/4″: 0,46 / 0,70 / 0,96 % con 10 / 20 / 30 % de la resistencia; el punto de 1 kN, en línea recta","Стропа: плоский нейлон":"Cinta: nailon plana","Стропа: трубчатый нейлон":"Cinta: nailon tubular","Стропа: мягкий полиэстер":"Cinta: poliéster blando","Стропа: жёсткий полиэстер":"Cinta: poliéster rígido","Стропа: Dyneema":"Cinta: Dyneema","Сталь 10 мм, 6×19":"Acero 10 mm, 6×19","Сталь 12 мм, 6×19":"Acero 12 mm, 6×19","Статика 10–11 мм, две верёвки":"Cuerda estática 10–11 mm, dos cuerdas","Суперстатика 9 мм, две верёвки":"Cuerda superestática 9 mm, dos cuerdas","Каретка 100 мм":"Carro con ruedas de 100 mm","Сидя, ноги вперёд":"Sentado, pies adelante","Полулёжа, поджав ноги":"Reclinado, piernas recogidas","Лёжа, головой вперёд":"Acostado, cabeza adelante","Сидя, руки и ноги в стороны":"Sentado, brazos y piernas abiertos","Без тормоза":"Sin freno","Магнитный":"Magnético","Н на м/с":"N por m/s","Пружина или банджи":"Resorte o bungee","Н/м":"N/m","Трение":"Fricción","Н":"N","Расстояние":"Distancia","Высота старта":"Altura de salida","Высота остановки":"Altura de llegada","Перепад земли":"Desnivel del suelo","Глубина низины":"Profundidad del valle","Преднатяжение":"Tensión sin nadie colgado","Вес человека":"Peso de la persona","Самый лёгкий":"Más liviano","Самый тяжёлый":"Más pesado","Встречный ветер":"Viento en contra","От троса до обвязки":"Del cable al arnés","Вес блочка":"Peso de la polea","Сопротивление качению":"Resistencia a la rodadura","Предел скорости":"Límite de velocidad","км/ч":"km/h","Рабочая нагрузка":"Carga de trabajo","От тормоза до финиша":"Del freno a la llegada","Ход тормоза":"Recorrido del freno","Сила тормоза":"Fuerza del freno","Запас до земли":"Margen al suelo","Запас прочности от":"Factor de seguridad mín.","Прочность концов троса":"Resistencia en las puntas del cable","Торможение до":"Frenada máx.","Провис без человека":"Deflexión sin persona","Нужно число":"Hace falta un número","От {0} до {1}":"De {0} a {1}","Меньше, чем самый лёгкий":"Menos que el más liviano","Не больше {0} м: 60 % линии":"Como máximo {0} m: 60 % de la línea","Нужно больше 2 м: ближе к анкеру блочок не подъезжает":"Hacen falta más de 2 m: la polea no llega más cerca del anclaje","Не больше {0} м: последние 2 м до анкера блочок не проходит":"Como máximo {0} m: la polea no recorre los últimos 2 m antes del anclaje","Линия круче 45°: такие троллеи калькулятор не считает":"La línea es más empinada que 45°: el calculador no hace esas tirolinas","Нужно больше {0} кН: иначе трос под своим весом провиснет больше чем на {1} % длины":"Hacen falta más de {0} kN: si no, el cable se deflexión por su propio peso más del {1} % del largo","Больше прочности троса ({0} кН)":"Más que la resistencia del cable ({0} kN)","Трос тянет до {0} кН, запас {1} при нужном {2}. Прочность троса {3} кН, на концах остаётся {4} %.":"El cable tira hasta {0} kN, factor de seguridad {1}, y hace falta {2}. La resistencia del cable es de {3} kN y en las puntas queda el {4} %.","Каждая верёвка тянет до {0} кН, запас {1} при нужном {2}. Прочность верёвки {3} кН, на концах остаётся {4} %.":"Cada cuerda tira hasta {0} kN, factor de seguridad {1}, y hace falta {2}. La resistencia de la cuerda es de {3} kN y en las puntas queda el {4} %.","{0} кг":"{0} kg","Доедут не все":"No todos llegan","Человек не доедет до конца":"La persona no llega al final","{0}: остановка за {1} м до конца линии, дальше человек откатится к самому низкому месту. Его придётся вытаскивать.":"{0}: se detiene {1} m antes del final y después rueda hacia atrás hasta el punto más bajo. Habrá que ir a rescatarlo.","Доедет на пределе":"Llega con lo justo","{0}: у тормоза остаётся {1} км/ч. Встречный ветер или тугой блочок остановят раньше.":"{0}: en el freno quedan solo {1} km/h. Con viento en contra o una polea dura se detiene antes.","Удар в конце линии":"Golpe al final de la línea","Тормозу не хватает хода":"Al freno no le alcanza el recorrido","{0}: к концу линии скорость {1} км/ч. Ногами такую не погасить, нужен тормоз.":"{0}: al final de la línea la velocidad es de {1} km/h. Con los pies no se frena eso: hace falta un freno.","{0}: тормоз кончился, а скорость ещё {1} км/ч. Дальше удар об упор.":"{0}: el freno se terminó y la velocidad todavía es de {1} km/h. Después viene el golpe contra el tope.","Придётся тормозить ногами":"Habrá que frenar con los pies","{0}: к концу линии скорость {1} км/ч, её гасят ногами о площадку или руками инструктора.":"{0}: al final de la línea la velocidad es de {1} km/h; se frena con los pies en la plataforma o la frena el instructor con las manos.","Слишком резкое торможение":"Frenada demasiado brusca","{0}: {1} G при вашем пределе {2} G.":"{0}: {1} G, y tu límite es {2} G.","На тормозе сильно раскачает вперёд":"El freno balancea mucho hacia adelante","{0}: до {1}° от вертикали. Человек достанет до троса.":"{0}: hasta {1}° respecto de la vertical. La persona llega a tocar el cable.","{0}: до {1}° от вертикали. Пусть держится за стропу, а не за трос.":"{0}: hasta {1}° respecto de la vertical. Que se agarre de la cinta y no del cable.","Человек ударится о землю":"La persona va a golpear el suelo","{0}: удар в {1} м от экзита на скорости {2} км/ч. Высоты не хватает {3} м.":"{0}: golpea el suelo a {1} m de la salida, a {2} km/h. Faltan {3} m de altura.","Мало места до земли":"Poco margen al suelo","{0}: в {1} м от экзита остаётся {2} м, а нужно {3} м.":"{0}: a {1} m de la salida quedan {2} m, y hacen falta {3} m.","Если одна верёвка порвётся, человек ударится о землю":"Si se rompe una cuerda, la persona va a golpear el suelo","Если одна верёвка порвётся, до земли останется мало":"Si se rompe una cuerda, queda poca altura hasta el suelo","{0} в {1} м от экзита падает на вторую верёвку и проседает на {2} м. Высоты не хватает {3} м.":"{0}, a {1} m de la salida, cae sobre la segunda cuerda y baja {2} m. Faltan {3} m de altura.","{0} в {1} м от экзита падает на вторую верёвку и проседает на {2} м. До земли остаётся {3} м, а нужно {4} м.":"{0}, a {1} m de la salida, cae sobre la segunda cuerda y baja {2} m. Quedan {3} m hasta el suelo, y hacen falta {4} m.","Вторая верёвка может не выдержать":"La segunda cuerda puede no aguantar","Если одна порвётся, на вторую придёт до {0} кН, запас {1}. Здесь нужен запас не меньше {2}.":"Si se rompe una, a la segunda le llegan hasta {0} kN, factor de seguridad {1}. Acá hace falta al menos {2}.","Мал запас прочности троса":"El factor de seguridad del cable es bajo","Мал запас прочности верёвки":"El factor de seguridad de la cuerda es bajo","На линиях длиннее километра запас 5 редко достижим: почти всю силу даёт вес самого троса. Такие линии проектируют инженеры.":"En líneas de más de un kilómetro rara vez se llega a un factor de 5: casi toda la fuerza viene del peso del propio cable. Esas líneas las proyectan ingenieros.","Блочок перегружен":"La polea está sobrecargada","На него приходится до {0} кН при рабочей нагрузке {1} кН.":"Recibe hasta {0} kN y su carga de trabajo es de {1} kN.","Слишком быстро для блочка":"Demasiado rápido para la polea","{0}: до {1} км/ч, а блочок рассчитан на {2} км/ч. Подшипники перегреются.":"{0}: hasta {1} km/h, y la polea admite {2} km/h. Los rodamientos se recalientan.","Скорость близка к пределу блочка":"La velocidad está cerca del límite de la polea","{0}: до {1} км/ч из {2}.":"{0}: hasta {1} km/h de {2}.","Слишком быстро для магнитного тормоза":"Demasiado rápido para un freno magnético","У тормоза {0} км/ч, а самые быстрые магнитные тормоза для троллеев рассчитаны на {1} км/ч.":"En el freno hay {0} km/h, y los frenos magnéticos para tirolina más rápidos admiten {1} km/h.","Блочок не подходит к верёвке":"La polea no es para esta cuerda","Каретки с большими колёсами делают под стальной трос.":"Los carros de ruedas grandes se hacen para cable de acero.","Блочок не подходит к тросу":"La polea no va con el cable","Он рассчитан на диаметр до {0} мм, а трос {1} мм.":"Admite un diámetro de hasta {0} mm, y el cable es de {1} mm.","Трение плавит верёвку":"La fricción derrite la cuerda","Тормоз трением греет верёвку и портит оплётку на одном и том же месте.":"El freno de fricción calienta la cuerda y gasta la funda siempre en el mismo lugar.","После остановки потянет назад":"Después de frenar, algo tira hacia atrás","{0}: с силой {1} Н, больше всего тянет сам сжатый тормоз. Нужен фиксатор, который не пустит блочок обратно.":"{0}: con una fuerza de {1} N, sobre todo del propio freno comprimido. Hace falta una traba que no deje volver la polea.","{0}: с силой {1} Н, потому что трос здесь идёт в гору. Нужен фиксатор или инструктор, который сразу поймает блочок.":"{0}: con una fuerza de {1} N, porque acá el cable va en subida. Hace falta una traba, o un instructor que agarre la polea enseguida.","Натяжение посчитано грубо":"La tensión es aproximada","Трос провисает сильно, а человек едет быстро, поэтому трос раскачивается. К натяжению прибавлено {0} % на волны, точнее эта модель не умеет.":"El cable tiene mucha deflexión y la persona va rápido, así que el cable oscila. A la tensión se le sumó un {0} % por las ondas; este modelo no puede ser más preciso.","Трос":"Cable","Блочок":"Polea","Тормоз":"Freno","Поза":"Posición","Тормоз: {0}, ход {1} м":"Freno: {0}, recorrido {1} m","Троллей":"Tirolina","Управляющая левая":"Cuerda de control izquierda","Управляющая правая":"Cuerda de control derecha","Управляемая оттяжка":"Desvío dinámico","Оттяжка":"Desvío","Рабочая верёвка":"Cuerda de trabajo","Перекрёстное вытягивание":"Cargas cruzadas","Левая верёвка":"Cuerda izquierda","Правая верёвка":"Cuerda derecha","Скейтблок":"Skate block","Верёвка":"Cuerda","Вытягивание из плоскости":"Tiro fuera del plano","шкив 51 мм на подшипнике":"roldana de 51 mm con rodamiento","шкив 38 мм на подшипнике":"roldana de 38 mm con rodamiento","шкив 25 мм на подшипнике":"roldana de 25 mm con rodamiento","втулка вместо подшипника":"buje en vez de rodamiento","ролик в карабине":"rodillo en un mosquetón","карабин без блочка":"mosquetón sin polea","Petzl MAESTRO S, верёвка 10 мм":"Petzl MAESTRO S, cuerda de 10 mm","Petzl I'D L, верёвка 12,5 мм":"Petzl I'D L, cuerda de 12,5 mm","CMC CLUTCH, верёвка 10,5–11 мм":"CMC CLUTCH, cuerda de 10,5–11 mm","Petzl I'D S, верёвка 11 мм":"Petzl I'D S, cuerda de 11 mm","Petzl I'D S, верёвка 10,5 мм; ISC D4":"Petzl I'D S, cuerda de 10,5 mm; ISC D4","CMC MPD, верёвка 11 мм":"CMC MPD, cuerda de 11 mm","Petzl I'D S, мягкая новая верёвка 11 мм":"Petzl I'D S, cuerda nueva y blanda de 11 mm","Petzl SHUNT, верёвка 10,5–11 мм":"Petzl SHUNT, cuerda de 10,5–11 mm","Груз подтянут к самому анкеру":"La carga está pegada al anclaje","Дальше тянуть нельзя: узел или блочок упрётся в анкер, и натяжение вырастет рывком.":"No se puede recoger más: el nudo o la polea va a trabarse contra el anclaje y la tensión va a subir de golpe.","Верёвка на пределе устройства":"La cuerda está en el límite del aparato","В ней {0} кН, и устройство держит столько же. Сильнее не натянуть: верёвка пойдёт через него.":"Lleva {0} kN, y el aparato no sostiene más. No se puede tensar más: la cuerda va a correr.","Верёвка перетянута":"La cuerda está pasada de tensión","В ней {0} кН. В тестах Petzl новая верёвка 11 мм начинала ползти через I'D S с {1} кН, а более тонкая или мягкая раньше.":"Lleva {0} kN. En las pruebas de Petzl una cuerda nueva de 11 mm empezaba a correr por el I'D S a {1} kN, y una más fina o blanda antes.","Верёвка натянута слишком туго":"La cuerda está demasiado tensa","В ней {0} кН. Petzl не советует больше {1} кН: ручку спускового устройства трудно провернуть.":"Lleva {0} kN. Petzl no aconseja más de {1} kN: cuesta girar la palanca del descensor.","Соотношение провиса к длине меньше 1:10":"La relación deflexión/vano es menor que 1:10","Сейчас 1:{0}, если считать для груза посередине. Чем меньше провис, тем быстрее растёт натяжение: при 1:10 каждая верёвка уже тянет в 2,5 раза сильнее веса.":"Ahora es 1:{0}, calculada como con la carga en el medio. Cuanto menor es la deflexión, más rápido crece la tensión: con 1:10 cada cuerda ya tira 2,5 veces el peso.","Провиса почти нет. Чем он меньше, тем быстрее растёт натяжение: при 1:10 каждая верёвка уже тянет в 2,5 раза сильнее веса.":"Casi no hay deflexión. Cuanto menor es, más rápido crece la tensión: con 1:10 cada cuerda ya tira 2,5 veces el peso.","Груз поднят до самого блочка":"La carga subió hasta la polea","Блочок оттяжки прижат к узлу на грузе. Дальше он уходит вверх вместе с грузом.":"La polea del desvío está apretada contra el nudo de la carga. Desde acá sube junto con la carga.","Дальше блочок уходит вверх вместе с грузом. Теперь груз держат обе верёвки, как при перекрёстном вытягивании: сила в каждой зависит от угла и растёт, пока груз приближается к прямой между анкерами.":"Desde acá la polea sube junto con la carga. Ahora las dos cuerdas sostienen la carga, como en las cargas cruzadas: la fuerza de cada una depende del ángulo y crece a medida que la carga se acerca a la recta entre los anclajes.","Груз тяжелее, чем держит спусковое устройство":"La carga pesa más de lo que aguanta el descensor","У I'D S рабочая нагрузка {0} кг, а при обрыве одного контура весь груз останется на втором.":"La carga de trabajo del I'D S es de {0} kg, y si falla un sistema, toda la carga queda en el otro.","Груз тяжелее одного человека":"La carga pesa más que una persona","От {0} до {1} кг на I'D S опускают только с дополнительным трением: верёвку пускают ещё через карабин.":"De {0} a {1} kg se bajan con el I'D S solo con fricción extra: la cuerda pasa también por un mosquetón.","Слишком сильная тяга":"Demasiada fuerza de tiro","Полиспаст {0}:1 и людей {1}: вместе {2}. В ICOP верёвки троллея натягивают с произведением не больше 6, иначе систему легко перетянуть.":"Polipasto {0}:1 y {1} personas: juntos, {2}. En el ICOP las tirolinas se tensan con un producto de 6 como máximo; si no, es fácil pasarse de tensión.","Столько не вытянуть":"Esto no se puede recoger a mano","«{0}»: полиспаст {1}:1, тянет людей: {2}. Чтобы выбрать верёвку здесь, каждому нужна сила {3} кг, а двумя руками человек тянет 20–40 кг.":"«{0}»: polipasto {1}:1, personas tirando: {2}. Para recoger cuerda acá, cada una necesita una fuerza de {3} kg, y con las dos manos una persona tira 20–40 kg.","Если отпустить, груз покатится сам: до {0} м от левого анкера, потом обратно, и встанет в {1} м. Наибольшая скорость {2} км/ч.":"Si la soltás, la carga va a rodar sola: hasta {0} m del anclaje izquierdo, después de vuelta, y se va a parar a {1} m. La velocidad máxima es de {2} km/h.","Груз скатится вниз":"La carga va a rodar hacia abajo","Здесь его тянет вдоль троллея с силой {0} кг. Трение блочка держит {1} кг, руками человек удержит ещё около {2} кг. Нужна управляющая верёвка {3}.":"Acá la tirolina la empuja con {0} kg. La fricción de la polea sostiene {1} kg y con las manos se pueden sostener unos {2} kg más. Hace falta una cuerda de control del lado {3}.","слева":"izquierdo","справа":"derecho","Здесь нужно держаться руками":"Acá hay que sostenerse con las manos","Вниз тянет {0} кг, трение блочка держит {1} кг. Остальные {2} кг человек держит руками; больше {3} кг долго не удержать.":"Hacia abajo tiran {0} kg y la fricción de la polea sostiene {1} kg. Los otros {2} kg los sostiene la persona con las manos; más de {3} kg no se aguantan mucho tiempo.","Троллей доедет до анкера":"La polea va a llegar hasta el anclaje","Если его отпустить, у {0} анкера у него ещё есть скорость. Нужна управляющая верёвка.":"Si la soltás, en el anclaje {0} todavía lleva velocidad. Hace falta una cuerda de control.","левого":"izquierdo","правого":"derecho","Трение держит троллей на месте":"La fricción sostiene la polea en su lugar","Без трения он откатился бы ещё на {0} м. Держит только то, что {1} плохо скользит по верёвке: от рывка или толчка груз может поехать, пока его не остановит управляющая верёвка.":"Sin fricción rodaría {0} m más. Solo la sostiene la fricción de {1} sobre la cuerda: con un tirón o un empujón la carga puede arrancar hasta que la frene una cuerda de control.","карабин":"el mosquetón","блочок":"polea","Трение держит блочок в стороне":"La fricción deja la polea corrida","Верёвка не побежала через блочок, а потащила его за собой: он в {0} м от места, где встал бы без трения, груз в {1} м. Верёвка у спускового устройства натянута на {2} кН, за блочком на {3} кН.":"La cuerda no corrió por la polea, sino que la arrastró: la polea está a {0} m de donde quedaría sin fricción, y la carga a {1} m. La cuerda tiene {2} kN del lado del descensor y {3} kN después de la polea.","Дальше вбок почти не сдвинуть":"Casi no se puede ir más al costado","Верх отклонён на {0}° из 30° возможных. Если выдать ещё верёвки, груз пойдёт почти прямо вниз.":"La parte de arriba está inclinada {0}° de los 30° posibles. Si das más cuerda, la carga va a bajar casi derecho.","Груз стоит на земле":"La carga está en el suelo","Верёвки его не держат или держат не полностью.":"Las cuerdas no la sostienen, o no del todo.","Второй контур не натянут":"El segundo sistema está flojo","Весь груз держит первый. Если он порвётся, груз сначала пролетит слабину, а потом его поймает второй.":"El primero sostiene toda la carga. Si se rompe, la carga primero cae lo que haya de cuerda floja, y recién después la frena el segundo.","Нет второго контура":"No hay segundo sistema","Если верёвка или анкер не выдержат, груз упадёт. Эти схемы собирают в два одинаковых контура.":"Si falla una cuerda o un anclaje, la carga se cae. Estos esquemas se arman con dos sistemas iguales.","При обрыве контура устройство не удержит груз":"Si falla un sistema, el aparato no sostiene la carga","Весь груз придётся на второй контур. Устройство держит {0} кН, верёвка пойдёт через него, пока груз не встанет на землю: до неё {1} м.":"Toda la carga pasa al segundo sistema. El aparato sostiene {0} kN y la cuerda va a correr hasta que la carga llegue al suelo, a {1} m.","При обрыве контура груз достанет до земли":"Si falla un sistema, la carga llega al suelo","Он просядет на {0} м, в рывке до {1} м, а до земли {2} м.":"Baja {0} m, en el tirón hasta {1} m, y al suelo hay {2} m.","При обрыве контура верёвка пойдёт через устройство":"Si falla un sistema, la cuerda va a correr por el aparato","«{0}»: выйдет {1} м, и груз остановится. Просядет он на {2} м вместо {3} м. Petzl предупреждает: рассчитывать на проскальзывание как на защиту нельзя.":"«{0}»: salen {1} m y la carga se detiene. Baja {2} m en vez de {3} m. Petzl advierte que no hay que contar con el deslizamiento como protección.","Рывок при обрыве контура больше прочности верёвки с узлом":"El tirón de una falla supera la resistencia de la cuerda con nudo","Если один контур порвётся, во втором верёвка в рывке натянется до {0} кН, а с узлом она держит около {1} кН.":"Si falla un sistema, la cuerda del otro llega a {0} kN en el tirón, y con nudo aguanta unos {1} kN.","Опустить груз на {0} м":"Bajar la carga {0} m","Поднять груз на {0} м":"Subir la carga {0} m","Сдвинуть груз к середине на {0} м":"Mover la carga {0} m hacia el medio","Качнуть верёвку, чтобы блочок встал на место":"Sacudir la cuerda para que la polea se acomode","Выдать {0} м рабочей верёвки":"Liberar {0} m de cuerda de trabajo","Добавить управляющие верёвки":"Agregar cuerdas de control","Натянуть оба контура одинаково":"Tensar los dos sistemas por igual","Людей на верёвке: {0}":"Personas en la cuerda: {0}","Полиспаст {0}:1":"Polipasto {0}:1","Добавить второй контур":"Agregar el segundo sistema"}};
}],
"model/data.json": [{}, function (module, exports, require) {
module.exports = {"mat":{"dyn":[[1,0.10011],[2,0.1669],[3,0.21489],[4,0.25985],[5,0.29489],[6,0.32186],[8,0.37582],[10,0.42977],[12,0.48372]],"static":[[1,0.01636],[2,0.03197],[3,0.04577],[4,0.05836],[5,0.06797],[6,0.07516],[8,0.08775],[10,0.09792],[12,0.10613]],"flat":[[1,0.02975],[2,0.0438],[3,0.05885],[4,0.07745],[5,0.09225],[6,0.10435],[8,0.1264],[10,0.1414],[12,0.15325]],"tub":[[1,0.03125],[2,0.0563],[3,0.09135],[4,0.11635],[5,0.13735],[6,0.15135],[8,0.17875],[10,0.20315],[12,0.225]],"soft":[[1,0.016],[2,0.025],[3,0.038],[4,0.048],[5,0.0571],[6,0.0666],[8,0.0845],[10,0.099],[12,0.1118]],"hard":[[1,0.004],[2,0.007],[3,0.011],[4,0.0151],[5,0.0196],[6,0.0244],[8,0.0344],[10,0.0444],[12,0.0534]],"dy":[[1,0.0055],[2,0.01],[3,0.014],[4,0.018],[5,0.0215],[6,0.025],[8,0.0305],[10,0.0335],[12,0.036]]},"avg":{"dyn":{"m":"PA","mbs":null,"w":80,"d":10.6},"static":{"m":"PA","mbs":22,"w":80,"d":11},"flat":{"m":"PA","mbs":29.5,"w":54.5,"d":22.5},"tub":{"m":"PA","mbs":24.5,"w":54,"d":25},"soft":{"m":"PES","mbs":25,"w":57,"d":25},"hard":{"m":"PES","mbs":33,"w":58,"d":25},"dy":{"m":"HMPE","mbs":36,"w":32,"d":18.5}},"typical":{"web":52.5,"rope":80},"bun":{"s1":{"name":"Spider, 1 solo","brand":"spider","wll":2.5,"top":2.5,"mbs":12.5,"gm":690,"tail":[[2.4,1.12],[3.2,1.4],[4,1.55],[12.5,1.9]],"p":[[0.75,0.126],[1,0.2403],[1.25,0.35479999999999995],[1.5,0.5268999999999999],[2,0.871]]},"v1":{"name":"Spider, 1 en V","brand":"spider","wll":5,"top":5,"mbs":25,"gm":1450,"tail":[[4.8,1.23],[6.4,1.54],[8,1.7],[25,2.09]],"p":[[1.5,0.139],[2,0.264],[2.5,0.387],[3,0.58],[4,0.968]]},"v2":{"name":"Spider, 2 en V","brand":"spider","wll":10,"top":10,"mbs":50,"gm":2900,"tail":[[9.6,1.23],[12.8,1.54],[16,1.7],[50,2.09]],"p":[[2.5,0.0968],[3,0.139],[4,0.29],[5,0.387],[6,0.58],[8,0.968]]},"s2":{"name":"Spider, 2 en paralelo","brand":"spider","wll":5,"top":5,"mbs":25,"gm":1385,"tail":[[4.8,1.12],[6.4,1.4],[8,1.55],[25,1.9]],"p":[[1.5,0.126],[2,0.2403],[2.5,0.35479999999999995],[3,0.5268999999999999],[4,0.871]]},"s3":{"name":"Spider, 3 en paralelo","brand":"spider","wll":7.5,"top":7.5,"mbs":37.5,"gm":2080,"tail":[[6,0.871],[7.2,1.12],[9.6,1.4],[12,1.55],[37.5,1.9]],"p":[[2,0.1065],[2.5,0.1452],[3,0.2634],[4,0.5]]},"t4":{"name":"Slacktivity, 4 lazos (8 hebras)","brand":"slk","strands":8,"top":6.4,"mbs":24,"gm":1330,"tail":[[24,2]],"p":[[1.6,0.15],[2,0.3],[3,0.675],[3.2,0.75],[4,1],[4.8,1.25],[6.4,1.5],[8,1.65]]},"t6":{"name":"Slacktivity, 6 lazos (12 hebras)","brand":"slk","strands":12,"top":9.6,"mbs":36,"gm":2000,"tail":[[36,2]],"p":[[2.4,0.15],[3,0.3],[4,0.55],[4.8,0.75],[7.2,1.25],[9.6,1.5],[12,1.65]]},"b3":{"name":"Balance Community, BA3 (estimación)","brand":"bc","wll":5,"top":5,"mbs":20,"gm":940,"tail":[[3.26,1.12],[4.35,1.4],[5.44,1.55],[20,1.9]],"p":[[1.02,0.126],[1.36,0.2403],[1.7,0.35479999999999995],[2.04,0.5268999999999999],[2.72,0.871]]},"bv":{"name":"Balance Community, V6 (estimación)","brand":"bc","wll":5,"top":5,"mbs":20,"gm":1180,"tail":[[4.08,1.12],[5.44,1.4],[6.8,1.55],[20,1.9]],"p":[[1.27,0.126],[1.7,0.2403],[2.12,0.35479999999999995],[2.55,0.5268999999999999],[3.4,0.871]]}},"web":[],"ropes":[]};
}],
"model/rj/materials.js": [{"../phys.js":"model/phys.js"}, function (module, exports, require) {
"use strict";
/* Ropes of the rope-jumping tab. A curve is [[kN, strain fraction], ...] of the LOADING branch (as in the highline calculator).
   r, p: unloading branch (hysteresis, see engine.js): after a peak strain e, force falls to 0 at r·e and follows F(e)·q^p in between.
   They only change the rebound (return swing, wall, second dive), not the first catch. Estimates, see README.md.
   gm: kg per km = g/m; d: mm (air drag); mbs: kN, breaking strength without knots.
   Sources: research/ropes.md (pass 1 and 2). Webbing and bungees come from the highline data (DATA.mat, DATA.bun) in the page. */
/* ruN marks a text translated where it is shown (lang.js, lang/check.js) */
const ruN = s => s;
const RJ_ROPES = (() => {
  /* Leuthäusser 2017 (Edelrid Cobra 10.3 and Beal Joker 9.1, EN 892 drop): F = k1·y + k3·y³, here per unit strain of a 2.6 m rope */
  const DYN = (typeof PHYS !== "undefined" ? PHYS : require("../phys.js")).DYN;
  const duffing = (k1, k3) => Array.from({ length: 31 }, (_, i) => { const e = i * 0.02; return [k1 * e + k3 * e ** 3, e]; }).slice(1);
  return {
    dyn: { name: ruN("Динамика 10–11 мм"), kind: "rope", pts: duffing(DYN.k1, DYN.k3), gm: 65, d: 10.2, mbs: 20, r: 0.4, p: 2,
      src: ruN("кривая рывка Edelrid Cobra 10.3 (Leuthäusser 2017); вес — медиана Petzl/Beal 10–10,5 мм; прочность — оценка, производители её не публикуют") },
    dynSoft: { name: ruN("Динамика 9–9,5 мм (мягкая)"), kind: "rope", pts: duffing(10.49, 19.25), gm: 56, d: 9.3, mbs: 17, r: 0.4, p: 2,
      src: ruN("кривая рывка Beal Joker 9.1 (Leuthäusser 2017); прочность — оценка") },
    static: { name: ruN("Статика 10–11 мм"), kind: "rope", gm: 70, d: 10.5, mbs: 22, r: 0.25, p: 1.5,
      pts: [[1, 0.01636], [2, 0.03197], [3, 0.04577], [4, 0.05836], [5, 0.06797], [6, 0.07516], [8, 0.08775], [10, 0.09792], [12, 0.10613]],
      src: ruN("статика PMI 2001, та же кривая, что в калькуляторе хайлайна; прочность — минимум EN 1891 A") },
    htp: { name: ruN("Суперстатика полиэстер 9 мм"), kind: "rope", gm: 62, d: 9, mbs: 23.1, r: 0.2, p: 1.5,
      pts: [[0.5, 0.008], [1.33, 0.016], [2.31, 0.026], [4, 0.033], [6, 0.040], [8, 0.046], [12, 0.058]],
      src: ruN("Sterling HTP 9 мм: 1,6 % при 1,33 кН и 2,6 % при 2,31 кН; дальше наклон полиэстера Samson (оценка)") },
    hmpe: { name: ruN("Суперстатика Dyneema (HMPE) 6 мм"), kind: "rope", gm: 23.8, d: 6.35, mbs: 38.3, r: 0.15, p: 1.5,
      pts: [[1, 0.0015], [3.83, 0.0046], [7.66, 0.0070], [11.49, 0.0096]],
      src: ruN("Samson AmSteel-Blue 1/4″: 0,46 / 0,70 / 0,96 % при 10 / 20 / 30 % прочности; точка 1 кН — по прямой") },
  };
})();

/* the order of the menu */
const RJ_ROPE_ORDER = ["dyn", "dynSoft", "static", "htp", "hmpe"];

/* hysteresis of webbing and bungees (estimates): nylon keeps less of its energy than polyester and Dyneema; rubber gives almost all back */
const RJ_WEB_LOSS = { flat: [0.3, 1.7], tub: [0.3, 1.7], soft: [0.2, 1.5], hard: [0.2, 1.5], dy: [0.15, 1.5] };
const RJ_WEB_NAMES = { flat: ruN("Стропа: плоский нейлон"), tub: ruN("Стропа: трубчатый нейлон"), soft: ruN("Стропа: мягкий полиэстер"), hard: ruN("Стропа: жёсткий полиэстер"), dy: ruN("Стропа: Dyneema") };

if (typeof module !== "undefined") module.exports = { RJ_ROPES, RJ_ROPE_ORDER, RJ_WEB_LOSS, RJ_WEB_NAMES };
}],
"model/phys.js": [{}, function (module, exports, require) {
"use strict";
/* The physics both calculators share: the highline (calc/engine.js) and the rope jumping tab (calc/rj). One number in one place, so that
   the two models make the same assumptions. What each number means, where it comes from and which engine uses it: PHYSICS.md at the root.
   The page puts this file before each engine (build.py, rj/assemble.py); node scripts get it with require. `var`: the page loads it twice. */
var PHYS = {
  G: 9.81,
  /* air, kg/m³ */
  RHO: 1.2,
  /* drag area of a person, m²: free fall in the book of Seregin (45 m/s after 250 m) and timed long rope jumps (200 m in 8,0 s, 317 m
     in 10,2 s, 388 m in 11,8 s) all give 40–45 m/s at the most (15.12.2026); a skydiver lying flat 0,7–0,8 */
  BODY_CDA: 0.7,
  /* the same body without a rope: 0,5 m² gives the BASE freefall chart (base-book.com, 120 mph) and the GPS tracks of BASE jumps without a suit
     (skyderby.io, studies/track_gps.js). The rest up to BODY_CDA is what a rope adds beyond its own drag as counted: with 0,7 and the rope counted the
     long rope jumps still fall no slower than timed */
  BODY_FREE: 0.5,
  /* tracking (22.12.2026): [glide ratio, drag area CdA m²] without a rope, fitted to the medians of GPS tracks of BASE jumps from the exit to 600 m down
     (skyderby.io): no suit 23 jumps, tracking suit 22, wingsuit 10 (one model); 88 kg with the gear, 1,1 kg/m³. The glide while the speed builds up: in the steady flight
     a wingsuit reaches about 2,3 */
  TRACK: [[0.7, 0.5], [1.1, 0.42], [1.9, 0.48]],
  /* the body in its harness: a spring between the harness and the rest of the body, N/m, with damping of this share of critical
     (review/jolt.js; it takes away the spikes of the waves, as a body does) */
  BODY_K: 40000,
  BODY_DAMP: 0.3,
  /* drag coefficient of a rope or a webbing across the flow */
  CD_ROPE: 1.2,
  /* dynamic rope 10–11 mm, loading branch: F = k1·e + k3·e³ kN at the strain e (Edelrid Cobra 10.3, EN 892 drop, Leuthäusser 2017) */
  DYN: { k1: 15.38, k3: 28.47 },
  /* a highline leash, m (of dynamic rope: see DYN) */
  LEASH: 1.5
};
if (typeof module !== "undefined") module.exports = PHYS;
}],
"model/rj/lang.js": [{}, function (module, exports, require) {
"use strict";
/* Languages of the rope jumping tab (user, 18.12.2026: English and Spanish besides Russian). Russian is the source: it is written in
   the code and is the key of every translation, as Spanish is for the highline part (src/i18n.js). RJ_TEXT is put in by assemble.py
   from lang/en.json and lang/es.json; in node (tests, studies) there is none and the Russian text stays.
   In code: ru("Текст {0} м", fmt(x)) — one whole sentence with {0}, {1}… for the values, never a sentence built from pieces.
   In HTML: data-ru on an element whose inner HTML is one text (with its <b>, <a>…); aria-label, title and placeholder are
   translated by their text. Keys of HTML are the inner HTML with runs of white space made one space. Check: node lang/check.js */
var RJ_LANG = (() => {
  const TEXT = typeof RJ_TEXT !== "undefined" ? RJ_TEXT : { en: {}, es: {} };
  let lang = "ru";
  const fill = (s, v) => v.length ? s.replace(/\{(\d+)\}/g, (a, i) => v[i] ?? a) : s;
  const ru = (text, ...v) => fill(lang === "ru" ? text : TEXT[lang]?.[text] ?? text, v);
  const norm = s => String(s).replace(/\s+/g, " ").trim();
  const orig = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  return {
    ru,
    set(l) { lang = l === "en" || l === "es" ? l : "ru"; },
    get lang() { return lang; },
    /* a decimal point in English, a comma in Russian and Spanish */
    dec: s => lang === "en" ? String(s).replace(/(\d),(\d)/g, "$1.$2") : String(s),
    /* the static text under root: [data-ru] blocks and the named attributes */
    page(root) {
      for (const n of root.querySelectorAll("[data-ru]")) { if (!orig.has(n)) orig.set(n, norm(n.innerHTML)); const k = orig.get(n); n.innerHTML = lang === "ru" ? k : TEXT[lang]?.[k] ?? k; }
      for (const a of ["aria-label", "title", "placeholder"]) for (const n of root.querySelectorAll(`[${a}]`)) {
        const key = "rjRu" + a.replace(/-./, c => c[1].toUpperCase());
        if (!(key in n.dataset)) n.dataset[key] = n.getAttribute(a);
        n.setAttribute(a, ru(n.dataset[key]));
      }
    },
  };
})();

module.exports = RJ_LANG;
}],
"model/rj/engine.js": [{"../phys.js":"model/phys.js"}, function (module, exports, require) {
"use strict";
/* Rope jumping: a time model of the rig in 3D. Units: m, kg, s, N (the page shows kN).
   Every rope is a chain of point masses joined by elements that pull only (a rope does not push). It gives by itself:
   the weight of the ropes, the waves in them, the air on the ropes and on the jumper, the pendulum and the slack jump rope falling with the jumper.
   A rope that runs over a pulley (the pulley on the base, a redirect at an anchor) is two chains that meet at that node: rope passes from one
   to the other while their tensions differ by more than the friction of the pulley, e^(μθ), θ = how much the rope turns there. A knot between two
   tramos does not pass a pulley, so the pulley stops at it. Elements next to a pulley grow and shrink, and are split or joined as rope passes.
   Unloading follows a lower branch (hysteresis), and every later cycle loses energy too: only the rebound changes, not the first catch.
   Coordinates: x, y horizontal, z up; the exit is at (0, 0, 0), the ground at z = −H.
   Loaded by node (module.exports) and by the page; the page also runs it in a Worker (ui.js). */
const RJE = (() => {
  /* the constants shared with the highline calculator: ../phys.js */
  const PH = typeof PHYS !== "undefined" ? PHYS : require("../phys.js");
  const G = PH.G, RHO = PH.RHO, CD_ROPE = PH.CD_ROPE, BETA = 3e-4;
  /* the body in its harness is a spring between the rope end (harness, a little mass) and the rest of the body: 40 kN/m as in
     ../review/jolt.js, damping 0.3 of critical. It takes away the spikes of the waves, as a body does. */
  const K_BODY = PH.BODY_K, BODY_DAMP = PH.BODY_DAMP;

  /* ---------- materials ---------- */
  function material(def) {
    const pts = def.pts.filter(p => p[0] > 0).map(p => [p[0] * 1000, p[1]]);
    for (let i = 1; i < pts.length; i++) if (pts[i][1] <= pts[i - 1][1]) pts[i][1] = pts[i - 1][1] + 1e-6;
    const xs = [0, ...pts.map(p => p[1])], fs = [0, ...pts.map(p => p[0])], last = xs.length - 1;
    const tail = (fs[last] - fs[last - 1]) / (xs[last] - xs[last - 1]);
    const n = 2000, top = Math.max(xs[last] * 1.5, 0.01), step = top / n, F = new Float64Array(n + 1), S = new Float64Array(n + 1);
    for (let i = 0, j = 1; i <= n; i++) {
      const e = i * step;
      if (e >= xs[last]) { F[i] = fs[last] + tail * (e - xs[last]); S[i] = tail; continue; }
      while (xs[j] <= e) j++;
      const s = (fs[j] - fs[j - 1]) / (xs[j] - xs[j - 1]);
      F[i] = fs[j - 1] + s * (e - xs[j - 1]); S[i] = s;
    }
    const m = { F, S, n, step, inv: 1 / step, tail, top: n * step, r: def.r ?? 0.3, p: def.p ?? 1.5, gm: (def.gm || 0) / 1000, d: (def.d || 10) / 1000, mbs: def.mbs || 0, name: def.name || "" };
    m.k0 = Math.max(S[Math.min(n, Math.ceil(0.01 * m.inv))], 1);
    return m;
  }
  const OUT = new Float64Array(2);
  function load(m, e) {
    if (e <= 0) { OUT[0] = 0; OUT[1] = 0; return; }
    const q = e * m.inv;
    if (q >= m.n) { OUT[0] = m.F[m.n] + m.tail * (e - m.top); OUT[1] = m.tail; return; }
    const i = q | 0;
    OUT[0] = m.F[i] + (m.F[i + 1] - m.F[i]) * (q - i); OUT[1] = m.S[i];
  }
  /* loading branch above the largest strain so far; below it the force drops to zero at r·emax */
  function hyst(m, e, em) {
    if (e >= em) { load(m, e); return e; }
    const er = m.r * em;
    if (e <= er) { OUT[0] = 0; OUT[1] = 0; return em; }
    load(m, em);
    const Fm = OUT[0], q = (e - er) / (em - er), qp = Math.pow(q, m.p - 1);
    OUT[0] = Fm * qp * q; OUT[1] = Fm * m.p * qp / (em - er);
    return em;
  }
  /* every later cycle below the largest strain loses energy too (15.12.2026): reloading runs straight from the turning point up to
     the peak (never above the first loading), unloading falls from its turning point to zero at r·emax along q^p, as the first one.
     Without it a bounce went on for many seconds without losses and, at twice the pendulum's frequency, pumped the swing back to the wall.
     h: [strain before, strain at the turn, force at the turn, direction, force before] */
  function cyc(m, e, em, h) {
    if (e >= em) { load(m, e); h[0] = e; h[1] = e; h[2] = OUT[0]; h[3] = 1; h[4] = OUT[0]; return e; }
    if (h[3] >= 0 && e < h[0] - 1e-12) { h[1] = h[0]; h[2] = h[4]; h[3] = -1; }
    else if (h[3] < 0 && e > h[0] + 1e-12) { h[1] = h[0]; h[2] = h[4]; h[3] = 1; }
    const er = m.r * em;
    if (h[3] < 0) {
      const et = h[1], Ft = h[2];
      if (e <= er || et <= er || Ft <= 0) { OUT[0] = 0; OUT[1] = 0; }
      else { const q = (e - er) / (et - er), qp = Math.pow(q, m.p - 1); OUT[0] = Ft * qp * q; OUT[1] = Ft * m.p * qp / (et - er); }
    } else {
      load(m, em);
      const Fm = OUT[0], et = Math.max(h[1], er), Ft = h[1] >= er ? h[2] : 0;
      if (e <= et) { OUT[0] = Ft > 0 ? Ft : 0; OUT[1] = 0; }
      else {
        const k = (Fm - Ft) / Math.max(em - et, 1e-9), F = Ft + k * (e - et);
        load(m, e);
        /* the slope goes into the damping: a turn just under em made it nearly infinite, and one step read 5–12 kN in a base that
           held 2 (19.12.2026); it is no steeper than the unloading at its top */
        if (F < OUT[0]) { OUT[0] = F; OUT[1] = Math.min(k, Fm * m.p / (em - er)); }
      }
    }
    h[0] = e; h[4] = OUT[0];
    return em;
  }
  /* strain of a material at a force (N), loading branch */
  function strainAt(m, T) {
    if (T <= 0) return 0;
    if (T >= m.F[m.n]) return m.top + (T - m.F[m.n]) / m.tail;
    let lo = 0, hi = m.n;
    while (hi - lo > 1) { const k = (lo + hi) >> 1; if (m.F[k] < T) lo = k; else hi = k; }
    return (lo + (T - m.F[lo]) / ((m.F[hi] - m.F[lo]) || 1)) * m.step;
  }

  /* strain of a tramo at tension T; a bungee shares the load with its backup once that is straight */
  function strainUnder(t, T) {
    if (!t.back) return strainAt(t.mat, T);
    const pull = e => { load(t.mat, e); let F = OUT[0]; const eb = (1 + e) / (t.ratio || 1) - 1; if (eb > 0) { load(t.back, eb); F += OUT[0]; } return F; };
    let lo = 0, hi = 0.5;
    while (pull(hi) < T && hi < 50) hi *= 2;
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (pull(m) < T) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  /* ---------- the system ---------- */
  const ARRAYS = ["x", "y", "z", "vx", "vy", "vz", "fx", "fy", "fz", "m", "own", "inv", "area"];
  function System() {
    const S = { n: 0, chains: [], sliders: [], free: [], names: {}, links: [] };
    for (const a of ARRAYS) S[a] = new Float64Array(1024);
    S.fixed = new Uint8Array(1024);
    return S;
  }
  function grow(S) {
    const cap = S.x.length * 2;
    for (const a of ARRAYS) { const b = new Float64Array(cap); b.set(S[a]); S[a] = b; }
    const f = new Uint8Array(cap); f.set(S.fixed); S.fixed = f;
  }
  function node(S, p, fixed, own = 0, name) {
    const i = S.free.length ? S.free.pop() : S.n++;
    if (i >= S.x.length) grow(S);
    S.x[i] = p[0]; S.y[i] = p[1]; S.z[i] = p[2]; S.vx[i] = S.vy[i] = S.vz[i] = 0;
    S.fixed[i] = fixed ? 1 : 0; S.own[i] = own; S.m[i] = own; S.area[i] = 0;
    if (name) S.names[name] = i;
    return i;
  }
  const elMass = e => e.l0 * e.mu;
  function addMass(S, e, sign) { const h = sign * elMass(e) / 2; S.m[e.a] += h; S.m[e.b] += h; }
  function masses(S) {
    for (let i = 0; i < S.n; i++) S.m[i] = S.own[i];
    for (const c of S.chains) for (const e of c.els) addMass(S, e, 1);
    invs(S);
  }
  function invs(S) { for (let i = 0; i < S.n; i++) S.inv[i] = S.fixed[i] || !(S.m[i] > 0) ? 0 : 1 / S.m[i]; }

  /* pieces: [{l0, mat, back, ratio, tramo}] in order; a chain from node ja to node jb along a straight line, elements of about h */
  /* a rope longer than LONG metres is split into as many elements as one of LONG. The time step grows with them, so 3 km count no longer than
     200 m (user, 19.12.2026: ropes up to 3 km). At a 400 m exit G, the ground and the loads stay within 4 % of a split of 1 m */
  const LONG = 200;
  function chain(S, group, contour, label, ja, jb, pieces, h) {
    /* a finer or coarser split for one kind of rope (cfg.hk: rig.js HK, by rig; study of 16.12.2026) */
    if (S.hk) h *= S.hk[group.startsWith("ext") ? "ext" : group] ?? 1;
    const total = pieces.reduce((s, p) => s + p.l0, 0);
    if (total > LONG) h *= total / LONG;
    const c = { group, contour, label, nodes: [ja], els: [], h };
    const ax = S.x[ja], ay = S.y[ja], az = S.z[ja], dx = S.x[jb] - ax, dy = S.y[jb] - ay, dz = S.z[jb] - az;
    let at = 0;
    pieces.forEach((p, k) => {
      const n = Math.max(1, Math.round(p.l0 / h));
      for (let i = 0; i < n; i++) {
        at += p.l0 / n;
        const last = k === pieces.length - 1 && i === n - 1, f = at / total;
        const b = last ? jb : node(S, [ax + f * dx, ay + f * dy, az + f * dz], false);
        const mu = (p.mat.gm || 0) + (p.back ? p.back.gm * p.ratio : 0);
        c.els.push({ a: c.nodes[c.nodes.length - 1], b, l0: p.l0 / n, m: p.mat, bk: p.back || null, ratio: p.ratio || 1, mu, d: Math.max(p.mat.d, p.back ? p.back.d : 0), em: 0, bem: 0, tramo: p.tramo, T: 0, K: 0, ux: 0, uy: 0, uz: 1, L: 0, peak: 0 });
        c.nodes.push(b);
      }
    });
    S.chains.push(c);
    return c;
  }
  /* cut a list of pieces at material positions; returns one list per interval */
  function cut(pieces, at) {
    const out = [], cuts = [...at, Infinity];
    let k = 0, cur = [], pos = 0;
    for (const p of pieces) {
      let left = p.l0;
      while (left > 1e-9) {
        const room = cuts[k] - pos, take = Math.min(left, room);
        if (take > 1e-9) cur.push({ ...p, l0: take });
        pos += take; left -= take;
        if (pos >= cuts[k] - 1e-9 && k < at.length) { out.push(cur); cur = []; k++; }
      }
    }
    out.push(cur);
    return out;
  }

  /* ---------- forces ---------- */
  function forces(S, dyn, stats) {
    const { x, y, z, vx, vy, vz, fx, fy, fz, m, fixed } = S;
    for (let i = 0; i < S.n; i++) { fx[i] = fy[i] = 0; fz[i] = fixed[i] ? 0 : -m[i] * G; }
    for (const c of S.chains) if (!c.dead) for (const e of c.els) {
      const a = e.a, b = e.b, dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
      const ux = dx / L, uy = dy / L, uz = dz / L, eps = L / e.l0 - 1;
      let T = 0, K = 0;
      if (dyn) { if (!e.hs) e.hs = new Float64Array([eps, eps, 0, 1, 0]); e.em = cyc(e.m, eps, e.em, e.hs); T = OUT[0]; K = OUT[1]; }
      else { load(e.m, eps); T = OUT[0]; K = OUT[1]; if (eps > e.em) e.em = eps; }
      if (e.bk) {
        const eb = (1 + eps) / e.ratio - 1;
        if (eb > 0 || e.bem > 0) {
          if (dyn) { if (!e.bhs) e.bhs = new Float64Array([eb, eb, 0, 1, 0]); e.bem = cyc(e.bk, eb, e.bem, e.bhs); } else { load(e.bk, eb); if (eb > e.bem) e.bem = eb; }
          T += OUT[0]; K += OUT[1] / e.ratio;
        }
      }
      if (dyn) {
        const rv = (vx[b] - vx[a]) * ux + (vy[b] - vy[a]) * uy + (vz[b] - vz[a]) * uz;
        /* damping on the rate of strain: where rope passes a pulley the element changes length without stretching (15.12.2026: on the
           length alone it braked a pulley running along the base like a trolley) */
        const rate = rv / e.l0 - (e.dl0 ? L * e.dl0 / (e.l0 * e.l0 * S.dt) : 0);
        e.dl0 = 0;
        /* not next to a pulley: there the element changes all the time as rope passes, and the damping braked the pulley
           (15.12.2026: a pulley on a horizontal base stopped before the middle instead of running past it) */
        if (T > 0 && !(S.sn && (S.sn[e.a] || S.sn[e.b]))) T = Math.max(0, T + BETA * K * rate);
        /* air on the rope, across it */
        const Wd = S.wind, mx = (vx[a] + vx[b]) / 2 - (Wd ? Wd[0] : 0), my = (vy[a] + vy[b]) / 2 - (Wd ? Wd[1] : 0), mz = (vz[a] + vz[b]) / 2, along = mx * ux + my * uy + mz * uz;
        const nx = mx - along * ux, ny = my - along * uy, nz = mz - along * uz, vn = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (vn > 0) {
          const k = -0.25 * RHO * CD_ROPE * e.d * L * vn; /* half to each end */
          fx[a] += k * nx; fy[a] += k * ny; fz[a] += k * nz; fx[b] += k * nx; fy[b] += k * ny; fz[b] += k * nz;
        }
        if (T > e.peak) e.peak = T;
      }
      e.T = T; e.K = K; e.L = L; e.ux = ux; e.uy = uy; e.uz = uz;
      fx[a] += T * ux; fy[a] += T * uy; fz[a] += T * uz; fx[b] -= T * ux; fy[b] -= T * uy; fz[b] -= T * uz;
    }
    if (dyn) {
      /* harness to body */
      const a = S.H, b = S.J, dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      let F = 0, up = 0;
      if (d > 1e-6) {
        const ux = dx / d, uy = dy / d, uz = dz / d, rv = (vx[b] - vx[a]) * ux + (vy[b] - vy[a]) * uy + (vz[b] - vz[a]) * uz;
        F = Math.max(0, K_BODY * d + S.bodyC * rv);
        fx[a] += F * ux; fy[a] += F * uy; fz[a] += F * uz; fx[b] -= F * ux; fy[b] -= F * uy; fz[b] -= F * uz;
        up = -uz;
      }
      S.bodyF = F; S.bodyUp = up;
    }
    /* the air on the jumper: against his speed through the air, the wind taken off (user, 21.12.2026). Tracking: a lift (lift area S.lift, m², glide ratio × drag area),
       across the air flow and towards the heading away from the wall, while he falls free; it ends for good once the rope holds him (S.trackOff, set in run) */
    if (dyn) for (let i = 0; i < S.n; i++) if (S.area[i] > 0) {
      const Wd = S.wind, rx = vx[i] - (Wd ? Wd[0] : 0), ry = vy[i] - (Wd ? Wd[1] : 0), rz = vz[i], v = Math.sqrt(rx * rx + ry * ry + rz * rz), k = -0.5 * RHO * S.area[i] * v;
      fx[i] += k * rx; fy[i] += k * ry; fz[i] += k * rz;
      if (i === S.J && S.lift && !S.trackOff && v > 0.5) {
        const h = S.head, d = (h[0] * rx + h[1] * ry + h[2] * rz) / (v * v), lx = h[0] - d * rx, ly = h[1] - d * ry, lz = h[2] - d * rz, l = Math.sqrt(lx * lx + ly * ly + lz * lz);
        if (l > 1e-6) { const L = 0.5 * RHO * S.lift * v * v / l; fx[i] += L * lx; fy[i] += L * ly; fz[i] += L * lz; }
      }
    }
  }

  /* ---------- rope passing over pulleys ---------- */
  function split(S, c, k) {
    /* element k of chain c becomes two halves */
    const e = c.els[k], i = node(S, [(S.x[e.a] + S.x[e.b]) / 2, (S.y[e.a] + S.y[e.b]) / 2, (S.z[e.a] + S.z[e.b]) / 2], false);
    S.vx[i] = (S.vx[e.a] + S.vx[e.b]) / 2; S.vy[i] = (S.vy[e.a] + S.vy[e.b]) / 2; S.vz[i] = (S.vz[e.a] + S.vz[e.b]) / 2;
    addMass(S, e, -1);
    const e2 = { ...e, a: i, l0: e.l0 / 2, dl0: 0, hs: e.hs ? e.hs.slice() : null, bhs: e.bhs ? e.bhs.slice() : null };
    e.dl0 = 0;
    e.b = i; e.l0 /= 2;
    addMass(S, e, 1); addMass(S, e2, 1);
    c.els.splice(k + 1, 0, e2); c.nodes.splice(k + 1, 0, i);
    S.inv[e.a] = S.fixed[e.a] ? 0 : 1 / S.m[e.a]; S.inv[e2.b] = S.fixed[e2.b] ? 0 : 1 / S.m[e2.b]; S.inv[i] = 1 / S.m[i];
  }
  function join(S, c, k) {
    /* elements k and k+1 become one; their common node goes */
    const e = c.els[k], f = c.els[k + 1], gone = e.b;
    addMass(S, e, -1); addMass(S, f, -1);
    /* the strain history of the two, weighted by their lengths: the larger of the two made a merged element look unloaded */
    const w = f.l0 / (e.l0 + f.l0);
    e.em = e.em * (1 - w) + f.em * w; e.bem = e.bem * (1 - w) + f.bem * w;
    if (e.hs && e.L && f.L && (e.L + f.L) / (e.l0 + f.l0) - 1 >= e.em - 1e-6) e.hs = null;
    e.b = f.b; e.l0 += f.l0;
    addMass(S, e, 1);
    c.els.splice(k + 1, 1); c.nodes.splice(k + 1, 1);
    S.m[gone] = 0; S.inv[gone] = 0; S.fixed[gone] = 1; S.free.push(gone);
    S.inv[e.a] = S.fixed[e.a] ? 0 : 1 / S.m[e.a]; S.inv[e.b] = S.fixed[e.b] ? 0 : 1 / S.m[e.b];
  }
  /* the largest strain so far belongs to the rope, not to the element: rope that comes in brings its own. The element that
     takes rope gets the length-weighted mix of the two; if it is now at or above that, it is loading (15.12.2026) */
  function mix(to, from, d, eps) {
    if (!(d > 0) || !(to.l0 > 0)) return;
    const w = d / to.l0;
    to.em = to.em * (1 - w) + from.em * w;
    if (to.bk) to.bem = to.bem * (1 - w) + from.bem * w;
    if (to.hs && eps >= to.em - 1e-6) to.hs = null;
  }
  /* rope moves by d (unstretched) from chain B into chain A (d < 0: the other way); stops at a knot */
  function pass(S, s, d) {
    const A = s.a, B = s.b;
    let ea = A.els[A.els.length - 1], eb = B.els[0];
    if (ea.tramo !== eb.tramo) return 0;
    const lmin = 0.35 * Math.min(A.h, B.h);
    if (d > 0) {
      if (eb.l0 - d < lmin) {
        if (B.els.length > 1 && B.els[1].tramo === eb.tramo) { join(S, B, 0); eb = B.els[0]; }
        else d = Math.max(0, eb.l0 - lmin);
      }
    } else if (d < 0) {
      if (ea.l0 + d < lmin) {
        const k = A.els.length - 2;
        if (k >= 0 && A.els[k].tramo === ea.tramo) { join(S, A, k); ea = A.els[A.els.length - 1]; }
        else d = -Math.max(0, ea.l0 - lmin);
      }
    }
    if (!d) return 0;
    addMass(S, ea, -1); addMass(S, eb, -1);
    /* strain history follows the rope that moves */
    ea.l0 += d; eb.l0 -= d; ea.dl0 = (ea.dl0 || 0) + d; eb.dl0 = (eb.dl0 || 0) - d;
    if (ea.L && eb.L) {
      if (d > 0) mix(ea, eb, d, ea.L / ea.l0 - 1); else mix(eb, ea, -d, eb.L / eb.l0 - 1);
    }
    addMass(S, ea, 1); addMass(S, eb, 1);
    for (const i of [ea.a, ea.b, eb.b]) S.inv[i] = S.fixed[i] ? 0 : 1 / S.m[i];
    if (ea.l0 > 1.6 * A.h) split(S, A, A.els.length - 1);
    if (eb.l0 > 1.6 * B.h) split(S, B, 0);
    return d;
  }
  /* a knot on the rope that cannot pass the pulley: s.moved stays between s.min and s.max (the skate block) */
  const kept = (s, d) => s.max !== undefined && s.moved + d > s.max ? s.max - s.moved : s.min !== undefined && s.moved + d < s.min ? s.min - s.moved : d;
  function slide(S, relaxStep) { for (const s of S.sliders) slide1(S, s, relaxStep); }
  const VMAX = 0.5; /* m per step of the search for the rest: a slack rope starts with leaps of metres, and on inclined bases the search blew up or ended in a false place (19.12.2026) */
  const FF = !(typeof process !== "undefined" && process.env.NOFF);
  function slide1(S, s, relaxStep) {
    if (s.fixed) return; /* the jump rope tied to the base with a knot: nothing slides there */
    const ea = s.a.els[s.a.els.length - 1], eb = s.b.els[0];
    if (s.block && S.dt) { slideInert(S, s, ea, eb); return; }
    slideOnce(S, s, relaxStep, ea, eb);
  }
  /* the rope over the block has a speed: the two tensions (and the friction of the block) drive the rope of both sides.
     Shifted at once from the side that pulls more (as for a pulley rolling along a base) it lost energy the way friction does:
     ~8 m of rope run over the block in the catch, and the block system caught at 3,0 G instead of the 3,9 G of the energy
     balance of the book (Seregin p. 33); with a speed it is 3,66 G and 24,7 m against 3,90 G and 26,1 m (15.12.2026) */
  /* the friction of a pulley (one rule for the whole project, user 23.12.2026, PHYSICS.md «КПД блочка»): its efficiency η is given for 180°, as the makers
     measure it; a wheel loses in its axle by the force on it, T1 − T2 = c·|T1 + T2| (vectors), c = (1 − η)/(1 + η), as in the rope access engine.
     mu carries η as e^(−μπ) (rig.js muPulley); cosT: the cosine of the turn of the rope, 1 straight on. Returns how many times one side may pull
     harder than the other before the rope runs: 1/η at 180°, 1 straight on (Euler e^(μθ) before 23.12.2026: as much at 180°, less in between) */
  function wheel(mu, cosT) {
    if (!(mu > 0)) return 1;
    const e = Math.exp(-mu * Math.PI), c = (1 - e) / (1 + e), c2 = c * c, b = 1 - c2 * cosT;
    return (1 - c2) / (b - Math.sqrt(Math.max(0, b * b - (1 - c2) * (1 - c2))));
  }
  function slideInert(S, s, ea, eb) {
    if (ea.tramo !== eb.tramo) { s.v = 0; return; }
    if (s.mr === undefined) s.mr = [s.a, s.b].reduce((m, c) => m + c.els.reduce((q, e) => q + e.mu * e.l0, 0), 0) + 0.5;
    const cosT = Math.max(-1, Math.min(1, ea.ux * eb.ux + ea.uy * eb.uy + ea.uz * eb.uz)), k = wheel(s.mu, cosT);
    const ta = ea.T, tb = eb.T, v = s.v || 0;
    let F;
    if (v > 1e-4) F = ta - k * tb; else if (v < -1e-4) F = k * ta - tb;
    else F = ta > k * tb ? ta - k * tb : tb > k * ta ? -(tb - k * ta) : 0;
    let nv = v + S.dt * F / s.mr;
    if (v * nv < 0) nv = 0; /* friction stops it, it does not turn it round */
    s.v = nv;
    const d = Math.max(-0.1 * Math.min(ea.l0, eb.l0), Math.min(0.1 * Math.min(ea.l0, eb.l0), nv * S.dt));
    const moved = pass(S, s, kept(s, d));
    if (Math.abs(moved) < Math.abs(d) * 0.5) s.v = 0; /* the knot */
    s.moved += moved;
  }
  function slideOnce(S, s, relaxStep, ea, eb) {
    {
      if (ea.tramo !== eb.tramo) return;
      const cosT = Math.max(-1, Math.min(1, ea.ux * eb.ux + ea.uy * eb.uy + ea.uz * eb.uz)), k = wheel(s.mu, cosT);
      const ta = ea.T, tb = eb.T;
      let g = 0, kk = 1;
      if (ta > k * tb) { g = ta - k * tb; kk = k; }
      else if (tb > k * ta) { g = -(tb - k * ta); kk = k; }
      else return;
      const ka = Math.max(ea.K, ea.m.k0 * 0.05) * (1 + ea.L / ea.l0 - 1) / ea.l0, kb = Math.max(eb.K, eb.m.k0 * 0.05) * (eb.L / eb.l0) / eb.l0;
      let d = relaxStep * g / (ka + kk * kb);
      /* while it slides, the rope follows the pulley as it moves: the change of the two lengths since the last step, at the same strain
         (without it the rope lags behind and brakes a pulley running along the base) */
      if (FF && S.dt) {
        const P = s.node, vu = (u, sg) => sg * (S.vx[P] * u.ux + S.vy[P] * u.uy + S.vz[P] * u.uz) * S.dt;
        /* ea ends at the pulley, eb starts there */
        const ff = (vu(ea, 1) * ea.l0 / ea.L - vu(eb, -1) * eb.l0 / eb.L) / 2;
        if (ff * g > 0) d += ff;
      }
      const lim = 0.1 * Math.min(ea.l0, eb.l0);
      d = Math.max(-lim, Math.min(lim, d));
      s.moved += pass(S, s, d);
    }
  }

  const unitOf = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  /* ---------- building one rig ---------- */
  /* cfg: see README.md («Движок»). Returns the system with named nodes and the chains. */
  function build(cfg) {
    const S = System(), h0 = cfg.h || 1;
    S.hk = cfg.hk || null;
    const P = (v) => v.slice();
    const harness = Math.min(2, 0.05 * cfg.mass);
    const J = node(S, cfg.start || [0, 0, 0], true, cfg.mass - harness, "J"), Hn = node(S, cfg.start || [0, 0, 0], true, harness, "H");
    S.area[J] = cfg.cda ?? 0.4;
    S.J = J; S.H = Hn; S.bodyC = 2 * BODY_DAMP * Math.sqrt(K_BODY * cfg.mass); S.bodyF = 0;
    S.wind = cfg.wind && (cfg.wind[0] || cfg.wind[1]) ? cfg.wind : null; S.lift = cfg.lift || 0; S.trackOff = false; S.head = cfg.wall ? [cfg.wall.n[0], cfg.wall.n[1], 0] : [1, 0, 0];
    S.contours = [];
    cfg.contours.forEach((ct, ci) => {
      /* a pendulum: the jump rope tied straight to an anchor, no base and no pulley */
      if (ct.anchor) {
        const A = node(S, P(ct.anchor), true, 0), jl = ct.jump.tramos.reduce((s, t) => s + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
        let id = ci * 1000, FA = null;
        const jp = ct.jump.tramos.map(t => ({ l0: t.len, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id }));
        if (ct.ext) {
          /* the anchor turns the jump rope to a far anchor; the knot sits 0.5 m before the anchor, on the jumper's side */
          const lead = 0.5, e = ct.ext.tramos[0], len = Math.hypot(...ct.ext.far.map((v, k) => v - ct.anchor[k]));
          FA = node(S, P(ct.ext.far), true, 0);
          jp[0] = { ...jp[0], l0: Math.max(0.2, jp[0].l0 - lead) };
          const all = [{ l0: len + lead, mat: e.mat, back: e.back || null, ratio: e.ratio || 1, tramo: ++id }, ...jp];
          const [p1, p2] = cut(all, [len]);
          const c1 = chain(S, "extP", ci, "extP", FA, A, p1, hj), c2 = chain(S, "jump", ci, "jump", A, Hn, p2, hj);
          S.sliders.push({ a: c1, b: c2, node: A, mu: ct.ext.mu, moved: 0, pulley: false, redirect: true, fixed: false });
        } else chain(S, "jump", ci, "jump", A, Hn, jp, hj);
        S.contours.push({ A, B: null, P: A, RA: null, RB: null, FA, FB: null, S: null, SF: null, T0: 0, chains: S.chains.filter(c => c.contour === ci), slider: null, dir: [1, 0, 0], pendulum: true });
        return;
      }
      /* A-bases (user, 15.12.2026): two pairs of bases from the upper anchors A1, A2 down to B1, B2, far apart; a pulley on each of
         the four ropes, the four joined by slings to a ring (the spider), the two jump ropes from the ring. The jump pulls the spider
         down the bases, the slings pull the pairs together, the bases stretch and brake it. The whole rig is counted at once
         (full weight): the spider joins all the ropes, so it is not two equal halves. A contour here is one base rope with its pulley
         and its sling (contour index k = 0, 1 for pair 1, 2, 3 for pair 2); the jump ropes are chains of contours 0 and 1. */
      if (ct.spider) {
        const sp = ct.spider, R = node(S, P(sp.R), false, sp.ringMass ?? 0.15);
        let id = ci * 1000, k = 0;
        sp.pairs.forEach((pr, pi) => {
          const T0 = (pr.T0 || 1) * 1000, grp = pi ? "base2" : "base";
          for (let r = 0; r < 2; r++, k++) {
            const A = node(S, P(pr.A), true, 0), B = node(S, P(pr.B), true, 0), Q = node(S, P(pr.Q), false, ct.pulley?.mass ?? 0.27);
            const pieces = pr.tramos.map(t => ({ l0: t.len / (1 + strainUnder(t, T0)), mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id }));
            const total = pieces.reduce((a, q) => a + q.l0, 0), LA = Math.hypot(...pr.Q.map((v, j) => v - pr.A[j])), LB = Math.hypot(...pr.Q.map((v, j) => v - pr.B[j]));
            const [p1, p2] = cut(pieces, [total * LA / (LA + LB)]), hb = Math.max(h0, Math.min(2, (LA + LB) / 40) * h0);
            const c1 = chain(S, grp, k, grp, A, Q, p1, hb), c2 = chain(S, grp, k, grp, Q, B, p2, hb);
            const sl = { a: c1, b: c2, node: Q, mu: ct.pulley?.mu ?? 0.0517, moved: 0, pulley: true, redirect: false, spider: true };
            S.sliders.push(sl);
            /* rigid slings (user, 16.12.2026): a link that only pulls, with no stretch and no mass; a dynamic spider: a chain of its rope.
               The stiff Dyneema chain needed a time step of 0,13 ms and gave nothing a rigid link does not */
            if (sp.sling.rigid) S.links.push({ a: Q, b: R, L: sp.sling.len, contour: k, group: "sling", j: 0, T: 0, peak: 0, dead: false });
            else chain(S, "sling", k, "sling", Q, R, [{ l0: sp.sling.len, mat: sp.sling.mat, back: null, ratio: 1, tramo: ++id }], sp.sling.len);
            S.contours.push({ A, B, P: Q, RA: null, RB: null, FA: null, FB: null, S: null, SF: null, T0, chains: [c1, c2], slider: sl, spider: true, names: [`A${pi + 1}`, `B${pi + 1}`], dir: unitOf(pr.B.map((v, j) => v - pr.A[j])) });
          }
        });
        const jl = ct.jump.tramos.reduce((a, t) => a + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
        for (let j = 0; j < 2; j++) chain(S, "jump", j, "jump", R, Hn, ct.jump.tramos.map(t => ({ l0: t.len, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id })), hj);
        S.spiderRing = R;
        return;
      }
      /* the block system (user, 15.12.2026): one line from the upper anchor A down to the lower anchor N with the block on it.
         The upper half-base is tied to the block, the lower one runs over it and goes on as the jump rope (the reverse, the upper
         one over the block, was tried on 15.12.2026 and taken out: the rope hardly ever ran over the block).
         A knot on the jump rope right at the block stops against it: before the jump the lower half-base is held as if tied
         to the block, so both half-bases have the same pretension; in the jump the rope runs from it over the block to the jumper
         once the jump rope pulls harder. In the model the knot is the end of the 0,3 m piece of the
         half-base past the block: shorter than the shortest element, so the rope cannot move towards the half-base at all. */
      if (ct.block) {
        const bl = ct.block, T0 = (bl.T0 || 1) * 1000;
        const A = node(S, P(bl.A), true, 0), N = node(S, P(bl.N), true, 0);
        const Pn = node(S, P(bl.P), false, ct.pulley?.mass ?? 0.3);
        let id = ci * 1000;
        const un = (t, T) => t.len / (1 + strainUnder(t, T));
        const part = (list, from) => {
          const L = Math.hypot(...bl.P.map((v, k) => v - from[k])), total = list.reduce((a, t) => a + t.len, 0);
          return list.map(t => ({ l0: un(t, T0) * L / total, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id }));
        };
        const Lu = Math.hypot(...bl.P.map((v, k) => v - bl.A[k])), Ln = Math.hypot(...bl.P.map((v, k) => v - bl.N[k]));
        const upP = part(bl.up, bl.A), lowP = part(bl.low, bl.N), gap = 0.3, last = lowP[lowP.length - 1];
        chain(S, "base", ci, "base", A, Pn, upP, Math.max(1, Math.min(3, Lu / 25)) * h0);
        const lc = chain(S, "stop", ci, "stop", N, Pn, lowP, Math.max(1, Math.min(3, Ln / 25)) * h0);
        const jl = ct.jump.tramos.reduce((a, t) => a + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
        const jp = [{ ...last, l0: gap }, ...ct.jump.tramos.map(t => ({ l0: t.len, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id }))];
        jp[1] = { ...jp[1], l0: Math.max(0.3, jp[1].l0 - gap) };
        const jc = chain(S, "jump", ci, "jump", Pn, Hn, jp, hj);
        S.sliders.push({ a: lc, b: jc, node: Pn, mu: ct.pulley?.mu ?? 0.0517, moved: 0, pulley: false, redirect: false, block: true });
        S.contours.push({ A, B: N, P: Pn, RA: null, RB: null, FA: null, FB: null, S: null, SF: null, T0, block: true, chains: S.chains.filter(c => c.contour === ci), slider: null, dir: unitOf(bl.N.map((v, k) => v - bl.A[k])) });
        return;
      }
      /* the skate block (user, 19.12.2026): one rope from the lower anchor N, where it is held, over the pulley of the block P, up over a
         pulley at the upper anchor A and back down to the block, tied there; the jump rope is tied to the block. Three chains of one rope
         that passes over both pulleys. Nothing can stretch it before the jump: hauled in, it only lifts the block. So it is rigged by the
         distance from A to the block at rest (pretension), and its tension then comes from the weight of the block and of the ropes */
      if (ct.skate) {
        const sk = ct.skate, dist = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
        const A = node(S, P(sk.A), true, 0), N = node(S, P(sk.N), true, 0), Pn = node(S, P(sk.P), false, (ct.pulley?.mass ?? 0.3) + (sk.weight || 0));
        let id = ci * 1000;
        /* the jump rope and the end of the rope that comes back from A are tied together at K, on a sling from the pulley (user, 19.12.2026), as the
           stopper and the jump rope below a pulley. K stays on the side of A: the returning strand pulls it there, the rope to N pulls the pulley away */
        const Ln = sk.ln || dist(sk.P, sk.N), Lu = dist(sk.P, sk.A), leg = ct.leg > 0 ? Math.min(ct.leg, 0.8 * Lu) : 0, Kn = leg ? node(S, sk.P.map((v, k) => v + leg * (sk.A[k] - v) / Lu), false, 0.1) : Pn, total = sk.tramos.reduce((a, t) => a + t.len, 0);
        if (leg) S.links.push({ a: Pn, b: Kn, L: leg, contour: ci, group: "leg", j: 0, T: 0, peak: 0, dead: false });
        const pieces = sk.tramos.map(t => ({ l0: t.len * (Ln + 2 * Lu - leg) / total, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id }));
        const [p1, p2, p3] = cut(pieces, [Ln, Ln + Lu]), size = L => Math.max(1, Math.min(3, L / 25)) * h0;
        const c1 = chain(S, "base", ci, "base", N, Pn, p1, size(Ln)), c2 = chain(S, "base", ci, "base", Pn, A, p2, size(Lu)), c3 = chain(S, "base", ci, "base", A, Kn, p3, size(Lu));
        const jl = ct.jump.tramos.reduce((a, t) => a + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
        chain(S, "jump", ci, "jump", Kn, Hn, ct.jump.tramos.map(t => ({ l0: t.len, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id })), hj);
        const mu = ct.pulley?.mu ?? 0.0517;
        /* the knot (user, 19.12.2026) right above the pulley of the block: the rope cannot run out towards the lower anchor, so the block does not
           go up; running the other way it takes the knot to the pulley at A, which is as far as the block can go down: to twice the distance */
        S.sliders.push({ a: c1, b: c2, node: Pn, mu, moved: 0, pulley: false, redirect: false, block: true, skate: true, ...(sk.knot ? { max: 0 } : {}) }, { a: c2, b: c3, node: A, mu, moved: 0, pulley: false, redirect: false, block: true, skate: true, ...(sk.knot ? { min: 0.3 - Lu, room: Lu } : {}) });
        S.contours.push({ A, B: N, P: Pn, RA: null, RB: null, FA: null, FB: null, S: null, SF: null, T0: (sk.T0 || 0) * 1000, skate: sk.up, knot: !!sk.knot, chains: S.chains.filter(c => c.contour === ci), slider: null, dir: unitOf(sk.N.map((v, k) => v - sk.A[k])) });
        return;
      }
      /* the Polish rig (user, 16.12.2026): a pulley Q rolls freely on the inclined base A–B; the secondary base runs from its anchor C
         to Q and is tied there; a pulley R rolls freely on the secondary, the jump rope hangs from R. Nothing holds Q but the secondary,
         nothing holds R but the jump rope: before the jump Q has run down the base until the secondary is tight, R sits where the
         secondary sags most or where the jump rope, held at the exit, keeps it. In the jump the secondary takes the catch and passes it
         to the base, Q runs along the base, R along the secondary */
      if (ct.polish) {
        const pl = ct.polish, T0 = (pl.T0 || 1) * 1000, mu = ct.pulley?.mu ?? 0.0517, pm = ct.pulley?.mass ?? 0.27;
        const A = node(S, P(pl.A), true, 0), B = node(S, P(pl.B), true, 0), C = node(S, P(pl.C), true, 0);
        const Q = node(S, P(pl.Q), false, pm + 0.1), R = node(S, P(pl.R), false, ct.rMass ?? pm);
        let id = ci * 1000;
        const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), sum = ps => ps.reduce((a, q) => a + q.l0, 0);
        const mk = (t, l0) => ({ l0, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id });
        /* the base at its pretension, as the other bases; the secondary as long as it is tied (unstretched) */
        const bp = pl.tramos.map(t => mk(t, t.len / (1 + strainUnder(t, T0)))), LA = dist(pl.A, pl.Q), LB = dist(pl.Q, pl.B);
        const [b1, b2] = cut(bp, [sum(bp) * LA / (LA + LB)]), hb = Math.max(h0, Math.min(2, (LA + LB) / 40) * h0);
        const c1 = chain(S, "base", ci, "base", A, Q, b1, hb), c2 = chain(S, "base", ci, "base", Q, B, b2, hb);
        const sp = pl.sec.map(t => mk(t, t.len)), LC = dist(pl.C, pl.R), LQ = dist(pl.R, pl.Q);
        const [s1, s2] = cut(sp, [sum(sp) * LC / (LC + LQ)]), hs = Math.max(h0, Math.min(3, (LC + LQ) / 25) * h0);
        const d1 = chain(S, "sec", ci, "sec", C, R, s1, hs), d2 = chain(S, "sec", ci, "sec", R, Q, s2, hs);
        /* knot (18.12.2026): the jump rope tied to the secondary at R, nothing slides there */
        const sl = { a: c1, b: c2, node: Q, mu, moved: 0, pulley: true, redirect: false, free: true }, sr = { a: d1, b: d2, node: R, mu, moved: 0, pulley: true, redirect: false, free: true, rq: Q, fixed: !!ct.knot };
        S.sliders.push(sl, sr);
        const jl = ct.jump.tramos.reduce((a, t) => a + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
        let FJ = null;
        if (ct.jext) {
          /* the extension of the jump rope from the knot on the secondary, as on a base (below): one rope over the pulley at R to the anchor J */
          const e = ct.jext.tramos[0], lenE = dist(ct.jext.far, pl.R), jp = ct.jump.tramos.map(t => mk(t, t.len));
          const same = e.mat === ct.jump.tramos[0].mat && !e.back && !ct.jump.tramos[0].back, lead = same ? 0 : 0.5;
          FJ = node(S, P(ct.jext.far), true, 0);
          jp[0] = { ...jp[0], l0: Math.max(0.2, jp[0].l0 - lead) };
          const all = [{ l0: lenE + lead, mat: e.mat, back: e.back || null, ratio: e.ratio || 1, tramo: same ? jp[0].tramo : ++id }, ...jp];
          const [p1, p2] = cut(all, [lenE]);
          const e1 = chain(S, "extJ", ci, "extJ", FJ, R, p1, Math.max(hj, Math.min(3, lenE / 25) * h0)), e2 = chain(S, "jump", ci, "jump", R, Hn, p2, hj);
          S.sliders.push({ a: e1, b: e2, node: R, mu: ct.jext.mu, moved: 0, pulley: false, redirect: true, fixed: false });
        } else chain(S, "jump", ci, "jump", R, Hn, ct.jump.tramos.map(t => mk(t, t.len)), hj);
        S.contours.push({ A, B, P: Q, R, RA: null, RB: null, FA: null, FB: null, S: C, SF: null, FJ, T0, chains: S.chains.filter(c => c.contour === ci), slider: sl, polish: true, dir: unitOf(pl.B.map((v, k) => v - pl.A[k])) });
        return;
      }
      const b = ct.base, T0 = (b.T0 || 1) * 1000;
      const A = node(S, P(b.A), true, 0), B = node(S, P(b.B), true, 0);
      /* unstretched lengths at the pretension; one tramo id per tramo of the whole contour */
      let id = ci * 1000;
      const un = (t) => t.len / (1 + strainUnder(t, T0));
      const piece = (t, len) => ({ l0: len, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: t.tramo });
      const exA = b.extA, exB = b.extB;
      const tramA = exA ? { ...exA.tramos[0], tramo: ++id } : null, tramB = exB ? { ...exB.tramos[0], tramo: ++id } : null;
      const baseTr = b.tramos.map(t => ({ ...t, tramo: ++id }));
      const lead = 0.5;
      const pieces = [];
      let sA = 0, sB = 0;
      if (tramA) { const lenA = Math.hypot(...exA.far.map((v, k) => v - b.A[k])); pieces.push(piece(tramA, un({ ...tramA, len: lenA + lead }))); sA = un({ ...tramA, len: lenA }); }
      const inner = baseTr.map((t, k) => {
        let len = t.len;
        if (k === 0 && tramA) len -= lead;
        if (k === baseTr.length - 1 && tramB) len -= lead;
        return piece(t, un({ ...t, len: Math.max(0.2, len) }));
      });
      if (tramA) inner[0] = { ...inner[0] };
      pieces.push(...inner);
      if (tramB) { const lenB = Math.hypot(...exB.far.map((v, k) => v - b.B[k])); pieces.push(piece(tramB, un({ ...tramB, len: lenB + lead }))); sB = un({ ...tramB, len: lenB }); }
      const total = pieces.reduce((s, p) => s + p.l0, 0);
      /* where the pulley sits at first: given (fraction of A–B), or in the middle */
      const baseLen = total - sA - sB, frac = ct.pulleyAt ?? 0.5;
      let sP = sA + frac * baseLen;
      /* not on a knot */
      let acc = 0;
      for (const p of pieces) { if (Math.abs(acc - sP) < 0.05) sP += 0.1; acc += p.l0; }
      const posP = b.A.map((v, k) => v + frac * (b.B[k] - v) - (k === 2 ? 0.02 * baseLen : 0));
      const Pn = node(S, posP, false, ct.pulley?.mass ?? 0.4);
      const cuts = [], joints = [];
      let RA = null, RB = null, FA = null, FB = null;
      if (tramA) { FA = node(S, P(exA.far), true, 0); RA = A; cuts.push(sA); joints.push(FA, RA); } else joints.push(A);
      cuts.push(sP); joints.push(Pn);
      if (tramB) { FB = node(S, P(exB.far), true, 0); RB = B; cuts.push(total - sB); joints.push(RB, FB); } else joints.push(B);
      /* at most 2 m (h0 1): a base of 200 m at 4 m was 1,7 % off in G, at 2 m 0,0 % (16.12.2026) */
      const parts = cut(pieces, cuts), hb = Math.max(h0, Math.min(2, baseLen / 40) * h0);
      const chains = parts.map((ps, k) => {
        const group = tramA && k === 0 ? "extA" : tramB && k === parts.length - 1 ? "extB" : "base";
        return chain(S, group, ci, group, joints[k], joints[k + 1], ps, group === "base" ? hb : Math.max(h0, hb));
      });
      chains.forEach((c, k) => {
        if (k < chains.length - 1) {
          const node = joints[k + 1], mu = node === Pn ? (ct.pulley?.mu ?? 0.05175) : node === RA ? exA.mu : exB.mu;
          S.sliders.push({ a: c, b: chains[k + 1], node, mu, moved: 0, pulley: node === Pn, redirect: node !== Pn, fixed: node === Pn && !!ct.knot });
        }
      });
      /* the stopper and the jump rope tied together below the pulley (user, 18.12.2026): a sling from the pulley to their knot K, a link
         that only pulls, with no stretch and no mass, as the slings of the spider; leg 0: both hang from the pulley itself */
      const leg = ct.stop && ct.leg > 0 ? ct.leg : 0;
      let Kn = Pn;
      if (leg) {
        const to = cfg.start || [0, 0, 0], d = to.map((v, k) => v - posP[k]), dl = Math.hypot(...d) || 1;
        Kn = node(S, posP.map((v, k) => v + leg * d[k] / dl), false, 0.1);
        S.links.push({ a: Pn, b: Kn, L: leg, contour: ci, group: "leg", j: 0, T: 0, peak: 0, dead: false });
      }
      /* jump rope from the pulley to the jumper */
      const jl = ct.jump.tramos.reduce((s, t) => s + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
      let FJ = null;
      if (ct.jext) {
        /* the extension of the jump rope (user, 16.12.2026): a pulley clipped into a knot on the base, the jump rope runs through it
           freely and goes on to its own anchor. One rope if the extension is of the jump rope's own rope (no knot); otherwise the
           two are tied 0,5 m before the pulley, on the jumper's side, as in the extension of the pendulum */
        const e = ct.jext.tramos[0], lenE = Math.hypot(...ct.jext.far.map((v, k) => v - posP[k])), jp = ct.jump.tramos.map(t => piece({ ...t, tramo: ++id }, t.len));
        const same = e.mat === ct.jump.tramos[0].mat && !e.back && !ct.jump.tramos[0].back, lead = same ? 0 : 0.5;
        FJ = node(S, P(ct.jext.far), true, 0);
        jp[0] = { ...jp[0], l0: Math.max(0.2, jp[0].l0 - lead) };
        const all = [{ l0: lenE + lead, mat: e.mat, back: e.back || null, ratio: e.ratio || 1, tramo: same ? jp[0].tramo : ++id }, ...jp];
        const [p1, p2] = cut(all, [lenE]);
        const c1 = chain(S, "extJ", ci, "extJ", FJ, Pn, p1, Math.max(hj, Math.min(3, lenE / 25) * h0)), c2 = chain(S, "jump", ci, "jump", Pn, Hn, p2, hj);
        S.sliders.push({ a: c1, b: c2, node: Pn, mu: ct.jext.mu, moved: 0, pulley: false, redirect: true, fixed: false });
      } else chain(S, "jump", ci, "jump", Kn, Hn, ct.jump.tramos.map(t => piece({ ...t, tramo: ++id }, t.len)), hj);
      /* stopper from the pulley to its anchor, maybe over a redirect */
      let Sa = null, SF = null;
      if (ct.stop) {
        const st = ct.stop;
        Sa = node(S, P(st.S), true, 0);
        const sp = st.tramos.map(t => piece({ ...t, tramo: ++id }, t.len)), hs = Math.max(1, Math.min(3, sp.reduce((s, p) => s + p.l0, 0) / 25)) * h0;
        if (st.ext) {
          SF = node(S, P(st.ext.far), true, 0);
          const tr = { ...st.ext.tramos[0], tramo: ++id }, len = Math.hypot(...st.ext.far.map((v, k) => v - st.S[k]));
          sp[sp.length - 1] = { ...sp[sp.length - 1], l0: Math.max(0.2, sp[sp.length - 1].l0 - lead) };
          const all = [...sp, piece(tr, un({ ...tr, len }) + lead)], at = sp.reduce((s, p) => s + p.l0, 0) + lead;
          /* the knot between the stopper and its extension sits 0.5 m before the redirect */
          const [p1, p2] = cut(all, [at]);
          const c1 = chain(S, "stop", ci, "stop", Kn, Sa, p1, hs), c2 = chain(S, "extS", ci, "extS", Sa, SF, p2, hs);
          S.sliders.push({ a: c1, b: c2, node: Sa, mu: st.ext.mu, moved: 0, pulley: false });
        } else chain(S, "stop", ci, "stop", Kn, Sa, sp, hs);
      }
      S.contours.push({ A, B, P: Pn, RA, RB, FA, FB, FJ, S: Sa, SF, T0, chains: S.chains.filter(c => c.contour === ci), slider: S.sliders.find(s => s.node === Pn), held: !!ct.held, dir: b.B.map((v, k) => (v - b.A[k]) / Math.hypot(...b.B.map((w, j) => w - b.A[j]))) });
    });
    masses(S);
    return S;
  }

  /* ---------- the rig at rest, the jumper holding the jump rope at the exit ---------- */
  function relax(S, maxIt, tolN) {
    const { fx, fy, fz } = S; let mf = new Float64Array(S.n + 256);
    let before = 0, it = 0, res = Infinity;
    const fict = () => {
      mf.fill(0);
      for (const c of S.chains) for (const e of c.els) {
        const k = (Math.max(e.K, e.m.k0) / e.l0 + e.T / Math.max(e.L, 1e-3)) * 1.2;
        mf[e.a] += k; mf[e.b] += k;
      }
    };
    for (it = 0; it < maxIt; it++) {
      const { x, y, z, vx, vy, vz } = S;
      forces(S, false);
      if (S.n > mf.length) mf = new Float64Array(S.n + 256);
      if (it % 20 === 0) fict();
      /* the stopper evens out over its redirect (no friction while rigging); the base pulley is placed by setup(),
         a base extension is tensioned on its own by pretension() */
      if (it % 4 === 0) for (const s of S.sliders) if (!s.skate && ((!s.pulley && !s.redirect) || s.spider || s.free)) { const mu = s.mu; s.mu = 0; slide1(S, s, s.block ? 0.25 : 0.5); s.mu = mu; }
      let ke = 0; res = 0;
      for (let i = 0; i < S.n; i++) {
        if (S.fixed[i] || !(mf[i] > 0)) continue;
        vx[i] += fx[i] / mf[i]; vy[i] += fy[i] / mf[i]; vz[i] += fz[i] / mf[i];
        const v = Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]); if (v > VMAX) { vx[i] *= VMAX / v; vy[i] *= VMAX / v; vz[i] *= VMAX / v; }
        ke += mf[i] * (vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]);
        res = Math.max(res, Math.abs(fx[i]), Math.abs(fy[i]), Math.abs(fz[i]));
      }
      if (res < tolN && it > 50) break;
      /* the rope of a skate block runs over its pulleys with a speed of its own, as the nodes do: metres of it have to pass under a pull of a few
         newtons, and shifted by the difference of the tensions alone it never got there */
      for (const s of S.sliders) if (s.skate) { const a = s.a.els[s.a.els.length - 1], b = s.b.els[0], k = 1.5 * (Math.max(a.K, a.m.k0) / a.l0 + Math.max(b.K, b.m.k0) / b.l0); s.rv = kept(s, (s.rv || 0) + (a.T - b.T) / k); ke += k * s.rv * s.rv; }
      if (ke < before) { for (let i = 0; i < S.n; i++) vx[i] = vy[i] = vz[i] = 0; for (const s of S.sliders) s.rv = 0; before = 0; continue; }
      for (const s of S.sliders) if (s.skate && s.rv) { const lim = 0.1 * Math.min(s.a.els[s.a.els.length - 1].l0, s.b.els[0].l0), d = Math.max(-lim, Math.min(lim, s.rv)); s.moved += pass(S, s, kept(s, d)); }
      before = ke;
      if (S.links.length) linkVel(S, 1, mf);
      for (let i = 0; i < S.n; i++) if (!S.fixed[i] && mf[i] > 0) { x[i] += vx[i]; y[i] += vy[i]; z[i] += vz[i]; }
    }
    for (let i = 0; i < S.n; i++) S.vx[i] = S.vy[i] = S.vz[i] = 0;
    return { it, res };
  }
  /* rigid links (the slings of a rigid spider): after the velocities of a step, impulses along each link keep it from getting longer
     than L at the end of the step; they only pull. Projected Gauss–Seidel, 8 sweeps (four links share the ring). In the rest
     (dynamic relaxation) dt = 1 and the fictitious masses: the impulse is then the force. T = impulse / dt */
  function linkVel(S, dt, mf) {
    const { x, y, z, vx, vy, vz } = S, L = S.links;
    const wOf = i => S.fixed[i] ? 0 : mf ? (mf[i] > 0 ? 1 / mf[i] : 0) : S.inv[i];
    for (const l of L) l.j = 0;
    for (let it = 0; it < 8; it++) for (const l of L) {
      if (l.dead) continue;
      const a = l.a, b = l.b, wa = wOf(a), wb = wOf(b), w = wa + wb;
      if (!w) continue;
      const dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < 1e-9) continue;
      const ux = dx / d, uy = dy / d, uz = dz / d, rv = (vx[b] - vx[a]) * ux + (vy[b] - vy[a]) * uy + (vz[b] - vz[a]) * uz;
      const nj = Math.max(0, l.j + (rv - (l.L - d) / dt) / w), dj = nj - l.j;
      if (!dj) continue;
      l.j = nj;
      vx[a] += wa * dj * ux; vy[a] += wa * dj * uy; vz[a] += wa * dj * uz; vx[b] -= wb * dj * ux; vy[b] -= wb * dj * uy; vz[b] -= wb * dj * uz;
    }
    /* the peak over 5 ms: a light pulley snapping the link straight gives an impulse in one step that a real sling, stretching a
       little, spreads (b1 of the A-bases: 4,4 kN in one step) */
    for (const l of L) { l.T = l.j / dt; if (!mf) { l.Tf = (l.Tf || 0) + (l.T - (l.Tf || 0)) * Math.min(1, dt / 0.005); if (l.Tf > l.peak) l.peak = l.Tf; } }
  }
  const baseChains = ct => ct.chains.filter(c => c.group === "base");
  /* tension of the base at its upper anchor A (the anchor itself, or the redirect there, past the 0.5 m lead) */
  const tensionAtA = ct => { const els = baseChains(ct)[0].els, k = els.findIndex(e => e.tramo !== els[0].tramo); return els[ct.RA !== null && k > 0 ? k : 0].T; };
  /* the pulley sits where the base pulls equally from both sides (no friction while rigging) */
  const imbalance = ct => { const s = ct.slider; return s.a.els[s.a.els.length - 1].T - s.b.els[0].T; };
  function movePulley(S, ct, D) {
    const s = ct.slider, h = Math.min(s.a.h, s.b.h);
    let moved = 0;
    while (Math.abs(D - moved) > 1e-4) {
      const step = Math.max(-0.25 * h, Math.min(0.25 * h, D - moved)), got = pass(S, s, step);
      if (!got) break;
      moved += got;
    }
    S.x[ct.P] += moved * ct.dir[0]; S.y[ct.P] += moved * ct.dir[1]; S.z[ct.P] += moved * ct.dir[2];
    return moved;
  }
  /* every part (the base, each extension) is brought to the pretension on its own, by scaling its unstretched length:
     a straight series of springs needs δ = ΔT·Σ(l0/K)/Σl0; the sag makes it softer, so this undershoots and converges */
  function pretension(S) {
    let worst = 0;
    const fit = (chains, T, T0) => {
      const err = (T - T0) / T0;
      worst = Math.max(worst, Math.abs(err));
      if (Math.abs(err) < 0.01) return;
      let comp = 0, len = 0;
      for (const c of chains) for (const e of c.els) { const K = Math.max(e.K, e.m.k0 * 0.05) * (e.L / e.l0); comp += e.l0 / K; len += e.l0; }
      const sc = 1 + Math.max(-0.05, Math.min(0.05, (T - T0) * comp / len));
      for (const c of chains) for (const el of c.els) el.l0 *= sc;
    };
    for (const ct of S.contours) {
      if (ct.pendulum) continue;
      if (ct.skate) {
        /* rope in or out at the lower anchor until the block hangs `skate` metres from A; how far it goes per metre of rope: from the last try */
        if (ct.knot) { fit([ct.chains[0]], ct.chains[0].els[ct.chains[0].els.length - 1].T, ct.T0); continue; }
        const c = ct.chains[0], d = Math.hypot(S.x[ct.P] - S.x[ct.A], S.y[ct.P] - S.y[ct.A], S.z[ct.P] - S.z[ct.A]), err = (d - ct.skate) / ct.skate, sum = c => c.els.reduce((a, e) => a + e.l0, 0), L = sum(ct.chains[0]) + sum(ct.chains[1]) + sum(ct.chains[2]);
        worst = Math.max(worst, Math.abs(err));
        if (Math.abs(err) < 0.01) continue;
        const was = ct.fitS; let k = was?.k ?? 2;
        if (was && Math.abs(d - was.d) > 1e-4) k = Math.max(0.3, Math.min(40, (L - was.L) / (d - was.d)));
        ct.fitS = { L, d, k };
        const l1 = sum(c), dL = Math.max(-0.3 * l1, Math.min(0.3 * l1, (ct.skate - d) * k));
        for (const e of c.els) e.l0 *= 1 + dL / l1;
        continue;
      }
      if (ct.spider) { fit(ct.chains, ct.chains[0].els[0].T, ct.T0); continue; }
      fit(baseChains(ct), tensionAtA(ct), ct.T0);
      if (ct.block) { const c = ct.chains.find(c => c.group === "stop"); fit([c], c.els[c.els.length >> 1].T, ct.T0); continue; }
      for (const g of ["extA", "extB"]) {
        const c = ct.chains.find(c => c.group === g);
        if (c) fit([c], c.els[c.els.length >> 1].T, ct.T0);
      }
    }
    masses(S);
    return worst;
  }
  function setup(S) {
    let its = 0, info;
    const go = n => { info = relax(S, n, 0.2); its += info.it; };
    for (let round = 0; round < 12; round++) { go(round ? 4000 : 12000); if (pretension(S) < 0.01) break; }
    /* regula falsi on the place of each pulley */
    for (const ct of S.contours) {
      /* held: the jumper keeps the pulleys up the inclined base, the stopper still slack; they run once he jumps */
      if (!ct.slider || ct.slider.fixed || ct.held || ct.spider || ct.polish) continue;
      const tol = 0.3 + 2e-5 * ct.T0;
      let f = imbalance(ct);
      if (Math.abs(f) < tol) continue;
      let x = 0, lo = null, hi = null, step = 2 * Math.sign(f);
      for (let k = 0; k < 18 && Math.abs(f) >= tol; k++) {
        if (f > 0) lo = [x, f]; else hi = [x, f];
        let next;
        if (lo && hi) next = lo[0] - lo[1] * (hi[0] - lo[0]) / (hi[1] - lo[1]);
        else { next = x + step; step *= 2; }
        const moved = movePulley(S, ct, next - x);
        x += moved;
        go(4000);
        f = imbalance(ct);
        if (Math.abs(moved) < 1e-3 && Math.abs(next - x) > 1e-3) break; /* stopped by a knot or an end */
      }
    }
    /* pre: how far the pretension was off at the end (a base near the least tension its weight allows is not reached, 18.12.2026) */
    let pre = 1;
    for (let round = 0; round < 8; round++) { pre = pretension(S); if (pre < 0.01) break; go(4000); }
    /* the rope keeps the strain of the pretension as its history */
    for (const c of S.chains) for (const e of c.els) { e.em = Math.max(0, e.L / e.l0 - 1); e.bem = e.bk ? Math.max(0, (e.L / e.l0) / e.ratio - 1) : 0; e.peak = e.T; }
    return { it: its, res: info.res, pre };
  }

  /* ---------- the rig at rest, once for many jumps ---------- */
  /* the rest does not depend on the jumper (the exit holds the rope), so it is counted once and copied */
  function prepare(cfg) { const S = build(cfg); S.info = setup(S); return S; }
  function clone(S0, map = null) {
    const S = { ...S0, free: S0.free.slice(), names: { ...S0.names }, links: (S0.links || []).map(l => ({ ...l })) };
    for (const a of ARRAYS) S[a] = S0[a].slice();
    S.fixed = S0.fixed.slice();
    const cm = new Map();
    S.chains = S0.chains.map(c => { const d = { ...c, nodes: c.nodes.slice(), els: c.els.map(e => ({ ...e })) }; cm.set(c, d); return d; });
    S.sliders = S0.sliders.map(s => ({ ...s, a: cm.get(s.a), b: cm.get(s.b) }));
    S.contours = S0.contours.map(ct => ({ ...ct, chains: ct.chains.map(c => cm.get(c)), slider: ct.slider ? S.sliders[S0.sliders.indexOf(ct.slider)] : null }));
    return S;
  }
  /* two equal contours from one: every node of the first, but the jumper, is copied */
  function twin(S0) {
    const S = clone(S0);
    while (S.x.length < S.n * 2 + 64) grow(S);
    const map = new Map([[S.J, S.J], [S.H, S.H]]), copy = i => {
      if (!map.has(i)) {
        const j = S.n++;
        for (const a of ["x", "y", "z", "vx", "vy", "vz", "m", "own", "inv", "area"]) S[a][j] = S[a][i];
        S.fixed[j] = S.fixed[i]; map.set(i, j);
      }
      return map.get(i);
    };
    const cm = new Map();
    for (const c of S.chains.filter(c => c.contour === 0)) {
      const d = { ...c, contour: 1, nodes: c.nodes.map(copy), els: c.els.map(e => ({ ...e, a: copy(e.a), b: copy(e.b), tramo: e.tramo + 1e5 })) };
      cm.set(c, d); S.chains.push(d);
    }
    for (const l of S.links.slice()) if (l.contour === 0) S.links.push({ ...l, a: copy(l.a), b: copy(l.b), contour: 1 });
    for (const s of S.sliders.slice()) if (cm.has(s.a)) S.sliders.push({ ...s, a: cm.get(s.a), b: cm.get(s.b), node: copy(s.node) });
    const ct = S.contours[0], m = i => i === null || i === undefined ? i : copy(i);
    S.contours.push({ ...ct, A: m(ct.A), B: m(ct.B), P: m(ct.P), R: m(ct.R), RA: m(ct.RA), RB: m(ct.RB), FA: m(ct.FA), FB: m(ct.FB), S: m(ct.S), SF: m(ct.SF), chains: [...cm.values()], slider: ct.slider ? S.sliders[S.sliders.length - S0.sliders.length + S0.sliders.indexOf(ct.slider)] : null });
    masses(S);
    return S;
  }

  /* ---------- the jump ---------- */
  /* distance along the rope from a pulley to the nearest knot (a change of tramo); an anchor at the end is not a knot */
  function knotGap(s) {
    const tr = s.a.els[s.a.els.length - 1].tramo;
    let a = 0, b = 0, ka = Infinity, kb = Infinity;
    for (let k = s.a.els.length - 1; k >= 0; k--) { const e = s.a.els[k]; if (e.tramo !== tr) { ka = a; break; } a += e.L; }
    for (const e of s.b.els) { if (e.tramo !== tr) { kb = b; break; } b += e.L; }
    return Math.min(ka, kb);
  }
  /* time step: the stiffest element against its lightest node */
  /* 5 µs (2e-5 before 23.12.2026): the ropes of the catalogue ask for 20 µs and more; lighter and stiffer ones of the user's are counted
     up to 4 times slower instead of wrongly. A step 6 times longer than the rope asks for still held in the tests; beyond it the run is unstable */
  const DT_MIN = 5e-6, DT_OVER = 6;
  function stepOf(S) {
    let dt = 2e-3;
    const sliding = new Set(S.sliders.flatMap(s => [s.a, s.b]));
    for (const c of S.chains) if (!c.dead) for (const e of c.els) {
      load(e.m, Math.max((e.L || e.l0) / e.l0 - 1, 0.02) * 1.5);
      /* next to a pulley an element can shrink to 0.35 of its size */
      const l = sliding.has(c) ? Math.min(e.l0, 0.35 * c.h) : e.l0, k = 2 * (Math.max(OUT[1], e.m.k0) + (e.bk ? e.bk.k0 : 0)) / l;
      const mn = Math.min(S.m[e.a] || Infinity, S.m[e.b] || Infinity, e.mu * l || Infinity);
      if (mn < Infinity) dt = Math.min(dt, 0.35 * Math.sqrt(mn / k), 0.5 * mn / (BETA * k));
    }
    /* the floor keeps a run short; below it the step is too long for the rope, so the least step asked for is kept (review 23.12.2026:
       a light stiff rope of the user's ran away or gave three times the force with no sign) */
    S.dtNeed = Math.min(S.dtNeed ?? Infinity, dt);
    return Math.max(dt, DT_MIN);
  }
  /* after the catch the jumper swings slowly: elements twice as long allow a step twice as long (15.12.2026: a jump from
     hundreds of metres swings for a minute, and the first catch needs the fine rope only while it lasts) */
  function coarsen(S) {
    for (const c of S.chains) {
      if (c.dead || c.els.length < 6) continue;
      for (let k = c.els.length - 3; k >= 1; k -= 2) if (c.els[k].tramo === c.els[k + 1].tramo && !c.els[k].bk && !c.els[k + 1].bk) join(S, c, k);
      c.h *= 2;
    }
    masses(S);
  }
  function run(cfg, prepared) {
    const t0 = Date.now();
    let S;
    if (prepared) {
      S = (cfg.contours.length > 1 && prepared.contours.length === 1) ? twin(prepared) : clone(prepared);
      const harness = Math.min(2, 0.05 * cfg.mass);
      S.own[S.J] = cfg.mass - harness; S.own[S.H] = harness; S.area[S.J] = cfg.cda ?? 0.4; S.bodyC = 2 * BODY_DAMP * Math.sqrt(K_BODY * cfg.mass);
      S.wind = cfg.wind && (cfg.wind[0] || cfg.wind[1]) ? cfg.wind : null; S.lift = cfg.lift || 0; S.trackOff = false; S.head = cfg.wall ? [cfg.wall.n[0], cfg.wall.n[1], 0] : [1, 0, 0];
    } else { S = build(cfg); S.info = setup(S); }
    const info = S.info, J = S.J, mass = cfg.mass;
    const rest = snapshot(S);
    /* a part that breaks as the jump starts (the same as at the start of the catch: nothing pulls before) */
    for (const br of cfg.breaks || []) {
      for (const c of S.chains) if (c.contour === br.contour && c.group === br.group) c.dead = true;
      for (const l of S.links) if (l.contour === br.contour && l.group === br.group) l.dead = true;
    }
    for (const l of S.links) l.peak = 0;
    /* the jumper lets go */
    S.fixed[J] = 0; S.fixed[S.H] = 0; masses(S);
    const v0 = cfg.v0 || [0, 0, 0];
    for (const i of [J, S.H]) { S.vx[i] = v0[0]; S.vy[i] = v0[1]; S.vz[i] = v0[2]; }
    let dt = stepOf(S);
    S.dt = dt;
    S.sn = new Uint8Array(S.n); for (const s of S.sliders) S.sn[s.node] = 1;
    /* rope passed while rigging is not a strain rate */
    for (const c of S.chains) for (const e of c.els) { e.dl0 = 0; e.hs = null; e.bhs = null; }
    const H = cfg.H, low = cfg.bodyLow ?? 1.5, wall = cfg.wall || null, tEnd = cfg.tEnd || 12;
    const pulleys = S.sliders.filter(s => s.pulley && !s.fixed);
    const r = { knots: pulleys.map(knotGap), knotsRest: pulleys.map(knotGap), dt, rest, setupIt: info.it, setupPre: info.pre ?? 0, peakF: 0, tPeak: 0, t1: null, freeFall: null, taut: null, lowZ: Infinity, tLow: 0, lowAt: null, peaks: {}, anchors: {}, pulley: 0, series: [], frames: [], wallMin: Infinity, wallT: null, wallV: 0, away: false, slides: [] };
    const rec = 0.005, frameEvery = cfg.frames ? 1 / 25 : Infinity, jumpCh = S.chains.filter(c => c.group === "jump");
    let next = 0, nextFrame = 0, steps = 0;
    const anchorNodes = [];
    for (const ct of S.contours) {
      const add = (name, i) => { if (i !== null && i !== undefined) anchorNodes.push([name + (S.contours.length > 1 && !ct.names ? " " + (S.contours.indexOf(ct) + 1) : ""), i]); };
      add(ct.names ? ct.names[0] : "A", ct.A); add(ct.names ? ct.names[1] : "B", ct.B); add("S", ct.S); add("A2", ct.FA); add("B2", ct.FB); add("S2", ct.SF); add("J", ct.FJ);
    }
    const fxA = new Float64Array(anchorNodes.length);
    let coarse = 0, lastCoarse = 0, held = 0;
    for (let t = 0; t <= tEnd; t += dt, steps++) {
      /* coarser rope once the catch is over and a long swing is left */
      if (coarse < 2 && r.taut !== null && t > r.tPeak + 1.5 && t - lastCoarse > 3 && tEnd - t > 6 && S.bodyF < 0.6 * r.peakF && !cfg.fine) {
        coarsen(S); coarse++; lastCoarse = t; dt = Math.min(2 * dt, stepOf(S)); S.dt = dt; r.coarse = (r.coarse || []).concat([+t.toFixed(2)]);
      }
      forces(S, true);
      slide(S, 0.25);
      /* the force on the jumper: the jump ropes at the jumper */
      const F = S.bodyF;
      /* tracking ends when the rope holds the jumper up with half his weight on the average of 0,2 s: a short jerk of a slack rope does not end it */
      if (S.lift && !S.trackOff) { held += (Math.max(0, F * S.bodyUp) - held) * Math.min(1, dt / 0.2); if (held > 0.5 * mass * G) { S.trackOff = true; r.trackEnd = t; } }
      if (F > r.peakF) { r.peakF = F; r.tPeak = t; }
      /* the free fall ends where the rope turns from pulling the jumper down (a long jump rope falls folded beside him and drags him)
         to holding him up (user, 15.12.2026): the last moment the rope did not pull up. It counts once the rope has held him up
         for 0,1 s without a break and with 0,1 G at least, so that a short jerk of the falling rope does not end the free fall */
      if (r.taut === null) {
        if (F * S.bodyUp <= 0.02 * mass * G) { r.upT = t; r.upZ = -S.z[J]; }
        else if (F * S.bodyUp > 0.1 * mass * G && t - (r.upT ?? 0) >= 0.1) { r.taut = r.upT ?? t; r.freeFall = r.upZ ?? -S.z[J]; }
      }
      if (steps % 20 === 0) pulleys.forEach((s, k) => { const d = knotGap(s); if (d < r.knots[k]) r.knots[k] = d; });
      /* the Polish rig: the pulley of the jump rope R against the end of the secondary, tied to the pulley Q (user, 18.12.2026).
         Each arrival at the end: how fast R closed in just before (along R → Q) and the force of the jump rope on the jumper then;
         the arrival with the largest product of the two is kept */
      if (steps % 20 === 0) for (const s of S.sliders) if (s.rq !== undefined && !s.b.dead) {
        const R = s.node, Q = s.rq, d = Math.hypot(S.x[Q] - S.x[R], S.y[Q] - S.y[R], S.z[Q] - S.z[R]) || 1e-9;
        const lmin = 0.35 * Math.min(s.a.h, s.b.h), end = s.b.els.length === 1 && s.b.els[0].l0 <= 1.05 * lmin;
        const v = ((S.vx[R] - S.vx[Q]) * (S.x[Q] - S.x[R]) + (S.vy[R] - S.vy[Q]) * (S.y[Q] - S.y[R]) + (S.vz[R] - S.vz[Q]) * (S.z[Q] - S.z[R])) / d;
        if (d < (r.rqGap ?? Infinity)) r.rqGap = d;
        if (end && !s.rqAt) {
          const hit = { v: Math.max(0, s.rqV || 0), F: S.bodyF / 1000, t, after: S.bodyF / 1000 };
          s.rqLast = hit;
          if (!r.rqHit || hit.v * hit.F > r.rqHit.v * r.rqHit.F) r.rqHit = hit;
        }
        /* the force on the jumper in the 0,5 s after an arrival: the jerk of the stop */
        if (s.rqLast && t - s.rqLast.t <= 0.5) s.rqLast.after = Math.max(s.rqLast.after, S.bodyF / 1000);
        s.rqAt = end; s.rqV = v;
      }
      /* the block systems: how much rope went over the block towards the jumper, at the most */
      if (steps % 20 === 0) for (const s of S.sliders) if (s.block) { r.passed = Math.max(r.passed || 0, -s.moved); if (s.room) r.knotTop = Math.min(r.knotTop ?? Infinity, s.room + s.moved); }
      /* reactions at the anchors */
      for (let k = 0; k < anchorNodes.length; k++) { const i = anchorNodes[k][1]; const f = Math.hypot(S.fx[i], S.fy[i], S.fz[i]); if (f > fxA[k]) fxA[k] = f; }
      /* the load on the pulley: the rope it rolls on, both sides (the base; on the Polish rig also R on the secondary) */
      for (const ct of S.contours) if (ct.skate) {
        const [c1, c2, c3] = ct.chains, at = (u, w) => { const e = u.els[u.els.length - 1], q = w.els[0]; return Math.hypot(q.T * q.ux - e.T * e.ux, q.T * q.uy - e.T * e.uy, q.T * q.uz - e.T * e.uz); };
        /* P on the block, A at the upper anchor */
        if (!c1.dead) { r.pulleyP = Math.max(r.pulleyP || 0, at(c1, c2)); r.pulleyA = Math.max(r.pulleyA || 0, at(c2, c3)); r.pulley = Math.max(r.pulleyP, r.pulleyA); }
      } else for (const [P, g1, g2] of ct.R !== undefined && ct.R !== null ? [[ct.P, "base", "base2"], [ct.R, "sec", "sec"]] : [[ct.P, "base", "base2"]]) {
        let px = 0, py = 0, pz = 0;
        for (const c of ct.chains) if (!c.dead && (c.group === g1 || c.group === g2)) {
          if (c.nodes[0] === P) { const e = c.els[0]; px += e.T * e.ux; py += e.T * e.uy; pz += e.T * e.uz; }
          if (c.nodes[c.nodes.length - 1] === P) { const e = c.els[c.els.length - 1]; px -= e.T * e.ux; py -= e.T * e.uy; pz -= e.T * e.uz; }
        }
        const F = Math.hypot(px, py, pz); r.pulley = Math.max(r.pulley, F);
        /* the Polish rig has two, each with its own load, for the dynamometer standing on one of them (22.12.2026) */
        if (ct.polish) { const k = P === ct.R ? "pulleyR" : "pulleyQ"; r[k] = Math.max(r[k] || 0, F); }
      }
      /* step */
      const { x, y, z, vx, vy, vz, fx, fy, fz, inv } = S;
      if (S.links.length) {
        for (let i = 0; i < S.n; i++) { const w = inv[i]; if (w) { vx[i] += dt * fx[i] * w; vy[i] += dt * fy[i] * w; vz[i] += dt * fz[i] * w; } }
        linkVel(S, dt, null);
        for (let i = 0; i < S.n; i++) if (inv[i]) { x[i] += dt * vx[i]; y[i] += dt * vy[i]; z[i] += dt * vz[i]; }
      } else for (let i = 0; i < S.n; i++) {
        const w = inv[i];
        if (!w) continue;
        vx[i] += dt * fx[i] * w; vy[i] += dt * fy[i] * w; vz[i] += dt * fz[i] * w;
        x[i] += dt * vx[i]; y[i] += dt * vy[i]; z[i] += dt * vz[i];
      }
      const zl = z[J] - low;
      if (zl < r.lowZ) { r.lowZ = zl; r.tLow = t; r.lowAt = [x[J], y[J], z[J]]; }
      if (wall) {
        const s = (x[J] - wall.at[0]) * wall.n[0] + (y[J] - wall.at[1]) * wall.n[1];
        if (s > 2) r.away = true;
        /* the way back counts only after the jumper has turned: before, the closest point was where he first passed 2 m
           out, and a long jump rope (where 5 % of it is over 2 m) read as a return to the wall every time (15.12.2026) */
        if (s > (r.sMax ?? -Infinity)) r.sMax = s;
        if (r.away && s < r.sMax - 0.5 && z[J] < -1 && s < r.wallMin) { r.wallMin = s; r.wallT = t; r.wallV = Math.hypot(vx[J], vy[J], vz[J]); r.wallZ = z[J]; }
      }
      if (t >= next) {
        /* the most loaded element of each part, kN per rope */
        let bT = 0, sT = 0, jT = 0;
        for (const c of S.chains) if (!c.dead) {
          const g = c.group;
          if (g === "base" || g === "base2" || g === "stop" || g === "sec" || g === "jump") { let m = 0; for (const e of c.els) if (e.T > m) m = e.T; if (g === "base") bT = Math.max(bT, m); else if (g === "stop" || g === "base2" || g === "sec") sT = Math.max(sT, m); else jT = Math.max(jT, m); }
        }
        r.series.push([+t.toFixed(3), F / (mass * G), +(bT / 1000).toFixed(3), +(sT / 1000).toFixed(3), +(jT / 1000).toFixed(3), +Math.hypot(vx[J], vy[J], vz[J]).toFixed(2)]); next += rec;
        if (cfg.trace) (r.trace || (r.trace = [])).push([t, ...anchorNodes.map(([, i]) => Math.hypot(S.fx[i], S.fy[i], S.fz[i]))]);
      }
      /* after the catch the slow swing is drawn 5 times a second, not 25: a long jump stays light to send and to draw */
      if (t >= nextFrame) { r.frames.push(frame(S, t, F / (mass * G))); nextFrame += coarse ? 5 * frameEvery : frameEvery; }
      if (!(Math.abs(z[J]) < 1e4)) { r.blowup = true; break; }
    }
    r.steps = steps; r.dtNeed = S.dtNeed;
    if (S.dtNeed * DT_OVER < DT_MIN) r.blowup = true;
    r.peakG = r.peakF / (mass * G);
    /* the rise to the peak starts where the force last passed 1 G */
    for (const [t, g] of r.series) { if (t > r.tPeak) break; if (g < 1) r.t1 = t; }
    r.onset = r.t1 !== null && r.tPeak > r.t1 ? (r.peakG - 1) / (r.tPeak - r.t1) : 0;
    /* the steepest rise over 50 ms, for the record */
    let steep = 0;
    for (let i = 10; i < r.series.length; i++) steep = Math.max(steep, (r.series[i][1] - r.series[i - 10][1]) / (r.series[i][0] - r.series[i - 10][0]));
    r.steepest = steep;
    r.clearance = H + r.lowZ;
    for (const c of S.chains) {
      const key = c.group + (S.contours.length > 1 ? " " + (c.contour + 1) : "");
      for (const e of c.els) r.peaks[key] = Math.max(r.peaks[key] || 0, e.peak);
      /* the largest strain of a bungee, by its tramo (a bungee is the tramo with a backup) */
      for (const e of c.els) if (e.bk) { const k = c.group + ":" + e.tramo % 1000; (r.bungee || (r.bungee = {}))[k] = Math.max(r.bungee[k] || 0, e.em); }
    }
    for (const l of S.links) { const key = l.group + (S.contours.length > 1 ? " " + (l.contour + 1) : ""); r.peaks[key] = Math.max(r.peaks[key] || 0, l.peak); }
    anchorNodes.forEach(([name], k) => { r.anchors[name] = Math.max(r.anchors[name] || 0, fxA[k]); });
    r.slides = S.sliders.map(s => s.moved);
    r.anchorNames = anchorNodes.map(a => a[0]);
    r.ms = Date.now() - t0;
    return r;
  }

  function snapshot(S) {
    const out = { contours: [] }, J = S.J;
    for (const ct of S.contours) {
      const base = baseChains(ct), at = (i) => [S.x[i], S.y[i], S.z[i]];
      const peak = {};
      for (const c of ct.chains) for (const e of c.els) peak[c.group] = Math.max(peak[c.group] || 0, e.T);
      const tA = base.length ? tensionAtA(ct) : 0, tB = base.length ? base[base.length - 1].els[base[base.length - 1].els.length - 1].T : 0;
      const l0 = {};
      for (const c of ct.chains) l0[c.group] = (l0[c.group] || 0) + c.els.reduce((s, e) => s + e.l0, 0);
      out.contours.push({ P: at(ct.P), tA, tB, tension: peak, l0, sag: null });
    }
    out.J = [S.x[J], S.y[J], S.z[J]];
    out.frame = frame(S, 0, 0);
    return out;
  }
  function frame(S, t, g) {
    const f = { t: +t.toFixed(3), g, J: [S.x[S.J], S.y[S.J], S.z[S.J]], chains: [] };
    for (const c of S.chains) {
      if (c.dead) continue; /* a broken part falls away: not drawn */
      const pts = new Array(c.nodes.length * 3);
      c.nodes.forEach((i, k) => { pts[3 * k] = +S.x[i].toFixed(2); pts[3 * k + 1] = +S.y[i].toFixed(2); pts[3 * k + 2] = +S.z[i].toFixed(2); });
      f.chains.push({ g: c.group, c: c.contour, p: pts, T: Math.max(...c.els.map(e => e.T)) });
    }
    for (const l of S.links || []) if (!l.dead) f.chains.push({ g: l.group, c: l.contour, p: [l.a, l.b].flatMap(i => [+S.x[i].toFixed(2), +S.y[i].toFixed(2), +S.z[i].toFixed(2)]), T: l.T });
    return f;
  }

  return { G, material, strainAt, strainUnder, build, setup, prepare, clone, twin, run, cut, wheel };
})();

if (typeof module !== "undefined") module.exports = RJE;
}],
"model/rj/rig.js": [{"../phys.js":"model/phys.js"}, function (module, exports, require) {
"use strict";
/* Rope jumping: from the fields of the tab to the model (engine.js), the situations that are counted, the limits and the advice.
   No DOM here: it runs in node (check.js), in the page and in its Worker. Texts: ru(the Russian text with {0}, values), translated by lang.js. */
const RJ = (() => {
  const ru = (t, ...v) => typeof RJ_LANG !== "undefined" ? RJ_LANG.ru(t, ...v) : v.length ? t.replace(/\{(\d+)\}/g, (a, i) => v[i] ?? a) : t;
  /* ruN marks a text of a table made at load: it is translated where it is used (lang.js, lang/check.js) */
  const ruN = s => s;
  /* a limit as it is in the text: a point in Russian and English, a comma in Spanish */
  const PH = typeof PHYS !== "undefined" ? PHYS : require("../phys.js"), G = PH.G;
  const num = v => { const x = parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(x) ? x : NaN; };
  /* a decimal comma, a point in English */
  const fmt = (x, d = 1) => Number.isFinite(x) ? x.toFixed(d).replace(".", typeof RJ_LANG !== "undefined" && RJ_LANG.lang === "en" ? "." : ",").replace(/^-(0[.,]0*)$/, "$1") : "—";

  /* limits chosen by the user (15.12.2026), see README.md */
  const LIMITS = {
    /* the loads on the jumper and on the anchors 1,5 times the first choice (user, 15.12.2026: G was 4/6/8, the rise 15/30 G/s,
       the anchors 10/5 times in a normal jump and 5/3 after a failure, as the ropes) */
    G: [6, 9, 12],           /* G on the jumper: above 6 yellow, above 9 a hard catch, above 12 red */
    ONSET: [22.5, 45],       /* G/s, mean rise from 1 G to the peak */
    SF_ANCHOR: [10 / 1.5, 5 / 1.5], SF_ANCHOR_FAIL: [5 / 1.5, 3 / 1.5],
    SF: [7, 5],              /* ropes, pulleys, anchors in a normal jump: below 1/7 of strength fine (user, 16.12.2026; was 1/10), up to 1/5 yellow, above red */
    SF_FAIL: [5, 3],         /* after a failure (Claude's choice): below 1/5 fine, up to 1/3 yellow, above red */
    CLEAR_FRAC: 0.15, CLEAR_MIN: 5, /* ground to the lowest point of the body, after one part breaks */
    MASS_MAX: 220, MASS_MIN: 20, RUNUP_MAX: 10, /* kg, kg, m/s: below 20 kg and above a sprint are not counted (Claude, 18.12.2026) */
    T0_MAX: 10, ROPE_MAX: 3000, H_MAX: 1000, /* kN, m: a tension of 10⁸ kN gave G 0 and infinite forces; ropes up to 3 km (user, 19.12.2026; 400 m before, when an extension of 5000 m counted 10 minutes: long ropes are now split coarser, engine.js LONG); an exit 10⁸ m up was counted too; the exit never above a kilometre (user, 18.12.2026) */
    LEG_MAX: 5,              /* m, from the pulley to the knot of the stopper (Claude, 18.12.2026) */
    H_MIN: 7, ROPE_MIN: 3,   /* the exit at least 7 m up, jump rope and stopper at least 3 m (user, 15.12.2026) */
    WALL: [1.5, 0.05],       /* back to the wall closer than 1,5 m or 5 % of the jump rope: red (user, 15.12.2026) */
  };
  /* fixed, not shown (user, 15.12.2026): Petzl Tandem Speed on the bases (95 % by Petzl, taken 10 % lower; 270 g; working load 10 kN),
     anchors 25 kN, body 1,5 m below the harness;
     Cd·A of the body 0,7 m²: free fall in the book of Seregin (45 m/s after 250 m) and the long jumps of the forum and VK
     (200 m in 8,0 s, 317 m in 10,2 s, 388 m in 11,8 s) all give 40–45 m/s at the most (15.12.2026); the jellyfish: a round drag chute 1 or 1,5 m across (forum ropejumping.ru), Cd 0,8 (estimate) */
  const PULLEY = { eta: 0.85, mass: 0.27, wll: 10 }, ANCHOR = 25, LOW = 1.5, CDA = PH.BODY_CDA, medusaArea = d => 0.8 * Math.PI * (d / 2) ** 2;
  /* the stopper 1,1–1,2 of the jump rope on objects up to 50 m (forum ropejumping.ru, user 15.12.2026) */
  const STOP_K = 1.15, STOP_RANGE = [1.1, 1.2], STOP_ANGLE = 15;
  const RQ_HIT = [1, 1.5]; /* m/s, G: the pulley of the jump rope hitting the end of the secondary under load (Claude, 18.12.2026) */
  const BLK = sys => sys === "b", SKT = sys => sys === "s", knotted = st => SKT(st.sys) && st.kn !== false; /* the block system; the skate block (user, 19.12.2026) */
  const required = H => Math.max(LIMITS.CLEAR_FRAC * H, LIMITS.CLEAR_MIN);
  /* the room asked for in a normal jump and after a failure, [metres, per cent of the height of the exit]: two limits that know nothing of each
     other (user, 19.12.2026); the one the jumper reaches first on the way down counts, the larger. An empty field has the usual number */
  const roomOf = (st, failed) => { const k = failed ? "needF" : "needN", a = num(st[k]), b = num(st[k + "p"]); return [a >= 0 ? a : LIMITS.CLEAR_MIN, b >= 0 ? b : LIMITS.CLEAR_FRAC * 100]; };
  const needOf = (st, H, failed) => { const [a, b] = roomOf(st, failed); return Math.max(a, b / 100 * H); };
  /* a rig saved before: one limit only, "8" or "12%" */
  const oldRoom = rig => { for (const k of ["needN", "needF"]) { const t = String(rig[k] ?? "").trim(); if (t && rig[k + "p"] === undefined) Object.assign(rig, /%$/.test(t) ? { [k]: "0", [k + "p"]: t.replace(/\s*%$/, "") } : { [k + "p"]: "0" }); } return rig; };
  /* the run with the least room over what is asked of it: [run, need] */
  /* a jump with tracking is planned, not a failure: it needs the room of a normal jump (review 23.12.2026) */
  const tightest = (st, H, runs) => runs.map((r, i) => [r, needOf(st, H, i > 0 && r.id !== "track")]).reduce((m, x) => x[0].clear - x[1] < m[0].clear - m[1] ? x : m);

  /* ---------- the tab's fields ---------- */
  const tr = (mat, len) => ({ mat, len: String(len) });
  function defaults(sys = "h") {
    const common = { v: 1, mass: "80", H: "20", T0: "1", adv: false, webs: false, allw: false, needN: "", needNp: "", needF: "", needFp: "", medusa: false, medusaD: "1", runup: "3", jAng: "0", track: false, glide: "0,7", windV: "0", windDir: "0",
      jump: [tr("dyn", 4.5)], ext: { A: null, B: null, S: null, P: null }, att: "pulley", stopAuto: true, distAuto: true, dist: "", jumpAuto: false, stop: [tr("static", "")], sAlong: "0", sH: "0", sSide: "0", sDir: "to", leg: "0,2" };
    /* a pendulum: the jump rope tied straight to an anchor */
    /* distances from the exit to the anchors are in plan, so they can be 0 (user, 15.12.2026) */
    /* the defaults (user, 15.12.2026): an exit about 50 m up, soft but not too soft, much free fall, far from the walls; each picked
       by simulation (the longest jump rope within the limits, a little shorter), see README */
    /* 18.12.2026: all six at 50 m, searched by studies/defaults50.js (hundreds of random layouts) and finish50.js: no warnings in the jump, the
       run-up, the failures and 16 jumps at the wall, as much free fall as the safe height lets, soft. The pendulum: the anchor of the
       extension on the ground 14 m aside of the jump (user).
       19.12.2026: every rope longer than 60 m is static (user), so all six searched again: static bases stretch less, the bases got longer, and
       where a static half-base overloaded the upper one (the block system) both halves stay under 60 m, dynamic */
    if (sys === "p") return { ...common, sys: "p", H: "50", AB: "", hA: "10", hB: "", EA: "", EB: "", dist: "27", distAuto: false, jumpAuto: false, base: [tr("dyn", "")], jump: [tr("dyn", "43")], ext: { A: null, B: null, S: null, P: { mat: "static", len: "", ang: "90", at: "ground", side: "14" } } };
    /* the inclined base: the anchor of the stopper nearly under A, 13 m below the exit: farther out the base sags onto it (studies/stop_anchor.js) */
    if (sys === "i") return { ...common, sys: "i", H: "50", AB: "132,5", T0: "1,3", hA: "2", hB: "47", EA: "5,49", EB: "118,87", base: [tr("static", "")], stop: [tr("dyn", "")], jump: [tr("dyn", "16,75")], sH: "-12,8", sSide: "0", sAlong: "2" };
    /* the block system (user, 15.12.2026): one line from the upper anchor A down to the lower anchor B, the block on it,
       tied to the upper half-base; the lower half-base runs over it into the jump rope */
    if (BLK(sys)) return { ...common, sys, H: "50", AB: "65,5", T0: "0,35", hA: "4", hB: "45", EA: "4,68", EB: "42,48", up: "10,5", base: [tr("dyn", "")], stop: [tr("dynSoft", "")], jump: [tr("dynSoft", "17,25")] };
    /* the skate block (user, 19.12.2026): the one of industrial climbing with the jump rope instead of the load. AB: between the anchors;
       up: how far the block hangs from the upper one before the jump. kn: the knot above the pulley of the block, then the rope is tensioned (T0) and no
       weight is needed; without it no tension can be set and a weight holds the block. Picked by studies/mass.js skate */
    if (SKT(sys)) return { ...common, sys, H: "50", AB: "135,38", kn: true, T0: "0,75", hA: "10", hB: "42", EA: "12,04", EB: "124,58", up: "19", wt: "0", base: [tr("static", "")], jump: [tr("dynSoft", "26,5")] };
    /* A-bases (user, 15.12.2026): the jump across the wall, the anchors in the plane of the wall (offsets up and along it),
       the triangle of the bases from their lengths, the heights of the lower anchors and the distance between them; one distance
       from the wall to B1 along the ground fixes its turn, the side of B1 its mirror; the distance to B2 follows */
    if (sys === "a") return { ...common, sys: "a", H: "50", T0: "1", T02: "1", hA: "2", yA: "0", dAh: "0", dAy: "0", AB: "85", AB2: "85", hB: "49", hB2: "49", BB: "65", wB1: "59,73", wB2: "59,7", side: "l", span: "10", base: [tr("static", "")], base2: [tr("static", "")], jump: [tr("dynSoft", "15,25")] };
    /* 23.12.2026, the pulley 0,85 at 180° (it was at 360°): the inclined base T0 1,5 → 1,3 kN (the base below its margin otherwise), the A-bases
       jump rope 15,5 → 15,25 m (7,48 of 7,5 m over the ground after a failure). The wheel rule of the same day (friction by the force on the axle):
       the block system jump rope 16,75 → 17,25 m (8,61 m over the ground of 7,5: the height was not used); the others keep every limit */
    /* the Polish rig (user, 16.12.2026): steep inclined bases, a pulley on each; the secondary bases from low anchors C to those pulleys,
       nearly level; the jump ropes hang from pulleys rolling on the secondaries. C is placed as the anchor of a stopper: along the base
       from A in plan, aside from its line, and its height */
    /* the default (user, 18.12.2026): everything in one vertical plane, the plane of the jump; the exit under the secondary, 1,5 m aside of it.
       A 23 m above the exit, the main base 112,5 m down to B near the ground; C 3 m under the exit; the pulley of the jump rope does not
       reach the end of the secondary */
    if (sys === "pl") return { ...common, sys: "pl", H: "50", AB: "112,5", T0: "0,9", hA: "23", hB: "48", EA: "1,8", EB: "86,28", base: [tr("static", "")], sec: [tr("dyn", "22")], jump: [tr("dynSoft", "20,5")], sAlong: "3", sSide: "0", sDir: "to", hC: "3" };
    /* the exit across from the middle, the pulleys 0,85 of the jump rope away */
    return { ...common, sys: "h", H: "50", AB: "75", T0: "0,8", hA: "2", hBa: "2", hB: "", EA: "43,99", EB: "43,99", base: [tr("static", "")], jump: [tr("dynSoft", "25,75")] };
  }
  /* a pendulum may take its jump rope 15 % longer than the straight line from the exit to the anchor (one section only) */
  const autoJump = st => st.sys === "p" && !!st.jumpAuto && st.jump.length === 1;
  const autoJumpLen = st => 1.15 * Math.hypot(num(st.dist), num(st.hA));
  function resolve(st) {
    if (!autoJump(st)) return st;
    const L = autoJumpLen(st);
    return Number.isFinite(L) ? { ...st, jump: [{ ...st.jump[0], len: String(+L.toFixed(2)) }] } : st;
  }
  const jumpLen = st => resolve(st).jump.reduce((s, t) => s + (num(t.len) || 0), 0);

  /* ---------- materials ---------- */
  let DATA_ = null;
  const setData = d => { DATA_ = d; cache.clear(); };
  const cache = new Map();
  /* key: a rope of materials.js, "web:flat"… (webbing of the highline data), "bun:s2"… (a bungee) */
  function matDef(key) {
    if (RJ_ROPES[key]) return { ...RJ_ROPES[key], name: ru(RJ_ROPES[key].name), src: ru(RJ_ROPES[key].src) };
    const [kind, k] = key.split(":");
    if (kind === "web" && DATA_?.mat?.[k]) {
      const avg = DATA_.avg[k] || {}, [r, p] = RJ_WEB_LOSS[k] || [0.25, 1.5];
      return { name: ru(RJ_WEB_NAMES[k] || k), kind: "web", pts: DATA_.mat[k], gm: avg.w || 55, d: avg.d || 25, mbs: avg.mbs || 25, r, p, src: ru("кривая из калькулятора хайлайна") };
    }
    /* a model of the highline base (user, 19.12.2026: "show all"): its own curve, weight and width; what it does not publish is typical */
    if (kind === "db") {
      const id = key.slice(3), web = DATA_?.web?.find(m => dbName(m) === id), m = web || DATA_?.ropes?.find(m => dbName(m) === id);
      if (m) {
        /* points with the same stretch would be a rope without stretch between them */
        const pts = [];
        for (const q of m.p) if (q[0] > 0 && q[1] > (pts.length ? pts[pts.length - 1][1] + 5e-4 : 0)) pts.push(q);
        const dyn = m.k === "dynamic", hm = /HMPE|LCP/.test(m.m), pa = m.m === "PA", [r, p] = web ? (hm ? RJ_WEB_LOSS.dy : pa ? RJ_WEB_LOSS.flat : RJ_WEB_LOSS.hard) : dyn ? [0.4, 2] : [0.25, 1.5];
        return { name: id, kind: web ? "web" : "rope", pts, gm: m.w || DATA_.typical?.[web ? "web" : "rope"] || 60, d: m.d || (web ? 25 : 10), mbs: m.s || (web ? 25 : dyn ? 20 : 22), r, p, src: ru("кривая модели из базы калькулятора хайлайна") + (m.s ? "" : ru("; прочность — оценка")) };
      }
    }
    if (kind === "bun" && DATA_?.bun?.[k]) {
      const b = DATA_.bun[k];
      return { name: ru("Банджи: {0}", b.name.replace("en paralelo", ru("в параллель")).replace("en V", ru("буквой V")).replace("solo", ru("одиночный")).replace("lazos", ru("петли")).replace("hebras", ru("нити")).replace("estimación", ru("оценка"))), kind: "bun", pts: [...b.p, ...(b.tail || [])], gm: b.gm || 0, d: 20, mbs: b.mbs, top: b.top, r: 0.05, p: 1.2, src: ru("данные амортизатора из калькулятора хайлайна") };
    }
    return RJ_ROPES.dyn;
  }
  function mat(key) {
    if (!cache.has(key)) cache.set(key, RJE.material(matDef(key)));
    return cache.get(key);
  }
  /* the menu: ropes, then webbing (advanced) */
  /* the ropes; with webs the averaged webbing; with all of them the Dyneema rope and every model of the highline base (user, 19.12.2026) */
  const dbName = m => m.b + " " + m.n;
  function menu(webs, all) {
    const out = RJ_ROPE_ORDER.filter(k => webs && all || k !== "hmpe").map(k => [k, ru(RJ_ROPES[k].name)]);
    if (webs && DATA_?.mat) for (const k of ["flat", "tub", "soft", "hard", "dy"]) if (DATA_.mat[k]) out.push(["web:" + k, ru(RJ_WEB_NAMES[k])]);
    if (webs && all) for (const m of [...(DATA_?.ropes || []), ...[...(DATA_?.web || [])].sort((a, b) => dbName(a) < dbName(b) ? -1 : 1)]) out.push(["db:" + dbName(m), dbName(m)]);
    return out;
  }
  const bungees = () => DATA_?.bun ? Object.keys(DATA_.bun).map(k => ["bun:" + k, matDef("bun:" + k).name]) : [];
  /* tramos of one part for the model. A bungee is backed up by the rope that goes on after it (user, 22.12.2026): the next rope of the part,
     else the one before it, else a dynamic rope; the backup is longer by the limit, 150 % by the Spider manual (2.5 times the bungee) */
  const backOf = (list, i) => list.slice(i + 1).find(t => !t.mat.startsWith("bun:"))?.mat || list.slice(0, i).reverse().find(t => !t.mat.startsWith("bun:"))?.mat || "dyn";
  function tramos(list, scale = 1) {
    return list.map((t, i) => [t, i]).filter(([t]) => num(t.len) > 0).map(([t, i]) => {
      const out = { len: num(t.len) * scale, mat: mat(t.mat), key: t.mat };
      if (t.mat.startsWith("bun:")) { out.back = mat(backOf(list, i)); out.ratio = 1 + (num(t.limit) || 150) / 100; }
      return out;
    });
  }

  /* ---------- geometry ---------- */
  const sub = (a, b) => a.map((v, k) => v - b[k]), add = (a, b) => a.map((v, k) => v + b[k]), mul = (a, s) => a.map(v => v * s);
  const len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); };
  /* a rig that cannot be built: the text, the parts it concerns (bad: E, A, B, S, C, J, A1, A2, B1, B2, base, base2, jump, stop, sec,
     spider, extJ, wall) and the values whose change may fix it (keys, for fixes()); with the points already known, for the 3D scene */
  const fail = (text, bad = [], keys = [], known = {}) => ({ errors: [text], bad, keys, ...known });
  /* the least tension a base can have at its anchor A (user, 18.12.2026: «не меньше половины веса верёвки, с поправкой на угол»).
     Over all the chain lines between the anchors (D apart in plan, A dz higher than B), the lowest tension at A. Half the weight of the
     rope, w·L/2, bounds only the vertical part of it; the whole is at least w·(L + dz)/2 and comes out 1,1–1,25 of that, the least for
     a level base 0,75·w·D at a sag of about a third of the span. The weight: the sections as given, the ones with no length share the
     rest of the base. In kN; 0 if the base weighs nothing (a bungee) */
  function minTension(list, D, dz) {
    const lens = (list || []).map(t => num(t.len) > 0 ? num(t.len) : null), given = lens.reduce((a, l) => a + (l || 0), 0), empty = lens.filter(l => l === null).length;
    const rest = Math.max(0, Math.hypot(D, dz) - given);
    let W = 0, L = 0;
    (list || []).forEach((t, i) => { const l = lens[i] ?? rest / empty; W += l * (matDef(t.mat).gm || 0) / 1000 * G; L += l; });
    const w = L > 0 ? W / L : 0;
    if (!(w > 0) || !(D > 0)) return 0;
    let best = Infinity;
    for (let k = 0; k <= 600; k++) {
      const c = D * 10 ** (-3 + 6 * k / 600), sh = Math.sinh(D / (2 * c));
      if (!Number.isFinite(sh)) continue;
      const x0 = D / 2 - c * Math.asinh(-dz / (2 * c * sh)), T = w * c * Math.cosh(x0 / c);
      if (T < best) best = T;
    }
    return best / 1000;
  }
  /* pair: the number of the pair of the A-bases, none for the others */
  const lowTension = (T0, min, pair) => pair === undefined
    ? ru("Натяжение баз {0} кН меньше, чем бывает у такой базы: от одного своего веса она тянет верхний анкер не меньше чем на {1} кН, как бы она ни провисала.", fmt(T0, 2), fmt(min, 2))
    : ru("Натяжение пары {0} {1} кН меньше, чем бывает у такой базы: от одного своего веса она тянет верхний анкер не меньше чем на {2} кН, как бы она ни провисала.", pair, fmt(T0, 2), fmt(min, 2));
  /* the anchor B above the exit, m */
  const upB = st => st.sys === "i" || st.sys === "pl" || BLK(st.sys) || SKT(st.sys) ? -num(st.hB) : st.sys === "h" && String(st.hBa ?? "").trim() !== "" ? num(st.hBa) : num(st.hA);
  /* the skate block at rest, the jump rope slack: the block hangs `up` below the upper anchor A on two ropes, the third one goes from it to the lower
     anchor B in a catenary; the tension T at the block is the same in all three. The catenary is given by c (horizontal pull / weight of a metre);
     the two ropes up lean by a with 2·sin a = cos b, b the slope of the catenary at the block; the weight that holds it is T·(2·cos a − sin b).
     Over c this weight has a least value. Less than that on the block, and the rope to B pulls it up to A. With more there are two places of rest, with
     a tight and with a very slack rope to B; the rig is tied as the tight one. The block's own mass, the two ropes above it and half of the
     slack jump rope are part of the weight. Returns the place, the least and the tension, or null */
  function knotRest(A, uP, B, up, gm, own, T0) {
    /* with the knot above its pulley the block is tied to a loop of a fixed length: it cannot go up, needs no weight, and the rope to B can be
       tensioned. It leans until the loop balances the rope to B with its tension T0 and the weight: tan a = T·cos b / (T·sin b + W) */
    const w = gm / 1000 * G, at = a => [A[0] + up * Math.sin(a) * uP[0], A[1] + up * Math.sin(a) * uP[1], A[2] - up * Math.cos(a)];
    let lean = 0.3, out = null;
    for (let i = 0; i < 40; i++) {
      const P = at(lean), D = Math.hypot(B[0] - P[0], B[1] - P[1]), dz = P[2] - B[2];
      if (D < 0.5) return null;
      const cat = c => { const m = Math.asinh(dz / (2 * c * Math.sinh(D / 2 / c))), s1 = m + D / 2 / c, s0 = m - D / 2 / c; return { T: w * c * Math.cosh(s1), len: c * (Math.sinh(s1) - Math.sinh(s0)), b: Math.atan(Math.sinh(s1)), under: s0 < 0 && s1 > 0 ? c * (Math.cosh(s0) - 1) : 0 }; };
      let cm = D, least = Infinity;
      for (let c = D / 20; c < 500 * D; c *= 1.12) { const v = cat(c).T; if (v < least) { least = v; cm = c; } }
      if (T0 < least) return { P, least };
      let lo = Math.log(cm), hi = Math.log(1e5 * D);
      for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (cat(Math.exp(m)).T < T0) lo = m; else hi = m; }
      const q = cat(Math.exp(lo)), a = Math.atan2(T0 * Math.cos(q.b), T0 * Math.sin(q.b) + own * G), moved = Math.abs(a - lean);
      lean = (lean + a) / 2; out = { P: at(lean), lean, least, T: T0, ln: q.len, under: q.under };
      if (moved < 1e-5) break;
    }
    return out;
  }
  function skateRest(A, uP, B, up, gm, own, wt) {
    const w = gm / 1000 * G, at = a => [A[0] + up * Math.sin(a) * uP[0], A[1] + up * Math.sin(a) * uP[1], A[2] - up * Math.cos(a)];
    let lean = 0.3, out = null;
    for (let i = 0; i < 12; i++) {
      const P = at(lean), D = Math.hypot(B[0] - P[0], B[1] - P[1]), dz = P[2] - B[2];
      if (D < 0.5 || dz <= 0) return null;
      const cat = c => {
        const m = Math.asinh(dz / (2 * c * Math.sinh(D / 2 / c))), s1 = m + D / 2 / c, s0 = m - D / 2 / c, b = Math.atan(Math.sinh(s1)), a = Math.asin(Math.cos(b) / 2), T = w * c * Math.cosh(s1);
        return { T, a, len: c * (Math.sinh(s1) - Math.sinh(s0)), W: T * (2 * Math.cos(a) - Math.sin(b)) / G, under: s0 < 0 ? c * (Math.cosh(s0) - 1) : 0 };
      };
      let cm = D, Wm = Infinity;
      for (let c = D / 20; c < 500 * D; c *= 1.12) { const v = cat(c).W; if (v < Wm) { Wm = v; cm = c; } }
      const least = Wm - own, want = Math.max(wt, least) + own;
      let lo = Math.log(cm), hi = Math.log(1e5 * D);
      for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (cat(Math.exp(m)).W < want) lo = m; else hi = m; }
      const q = cat(Math.exp(lo)), moved = Math.abs(q.a - lean);
      lean = q.a; out = { P: at(lean), lean, least, full: least + own, T: q.T, ln: q.len, under: q.under };
      if (moved < 1e-5) break;
    }
    return out;
  }
  /* the place of everything, the exit at (0, 0, 0); errors in Russian */
  function geometry(st) {
    /* a part with no section at all (an old saved state; found by the tests, 18.12.2026: the count threw) */
    for (const p of st.sys === "p" ? [] : st.sys === "a" ? ["base", "base2"] : BLK(st.sys) ? ["base", "stop"] : ["base"]) if (!Array.isArray(st[p]) || !st[p].length) return fail(p === "stop" ? ru("В нижней полубазе нет ни одной секции: добавьте секцию.") : ru("В базе нет ни одной секции: добавьте секцию."), [p], [p]);
    /* an empty tension was counted as 1 kN without a word (the tests, 18.12.2026) */
    for (const k of st.sys === "p" || (SKT(st.sys) && !knotted(st)) ? [] : st.sys === "a" ? ["T0", "T02"] : ["T0"]) if (!(num(st[k]) > 0)) return fail(st.sys === "a" ? ru("Не задано натяжение базы {0}.", k === "T0" ? 1 : 2) : ru("Не задано натяжение баз."), ["base"], [k]);
    /* the weight and the run-up: 6 kg and 5000 m/s were counted (the tests, 18.12.2026) */
    const m0 = num(st.mass), rv = num(st.runup);
    if (m0 > 0 && m0 < LIMITS.MASS_MIN) return fail(ru("Вес меньше {0} кг: калькулятор такие прыжки не считает.", LIMITS.MASS_MIN), [], ["mass"]);
    if (st.runup !== undefined && String(st.runup).trim() !== "" && !(rv >= 0 && rv <= LIMITS.RUNUP_MAX)) return fail(ru("Скорость разбега от 0 до {0} м/с.", LIMITS.RUNUP_MAX), [], ["runup"]);
    if (num(st.H) > LIMITS.H_MAX) return fail(ru("Экзит выше {0} м: калькулятор такие прыжки не считает.", LIMITS.H_MAX), ["E"], ["H"]);
    for (const k of SKT(st.sys) && !knotted(st) ? [] : ["T0", "T02"]) if (num(st[k]) > LIMITS.T0_MAX && (k === "T0" || st.sys === "a")) return fail(ru("Натяжение больше {0} кН: калькулятор такие базы не считает.", LIMITS.T0_MAX), ["base"], [k]);
    const NAMES = { jump: ru("Прыжковая"), base: ru("База"), base2: ru("Вторая база"), stop: st.sys === "i" ? ru("Стоповая") : ru("Нижняя полубаза"), sec: ru("Вторичная") };
    for (const p of Object.keys(NAMES)) if (Array.isArray(st[p]) && st[p].reduce((a, t) => a + (num(t.len) || 0), 0) > LIMITS.ROPE_MAX) return fail(ru("{0} длиннее {1} м: калькулятор такие верёвки не считает.", NAMES[p], LIMITS.ROPE_MAX), [p], [p]);
    for (const k of st.sys === "p" ? [] : st.sys === "a" ? ["AB", "AB2"] : ["AB"]) if (num(st[k]) > LIMITS.ROPE_MAX) return fail(ru("{0} длиннее {1} м: калькулятор такие верёвки не считает.", ru("База"), LIMITS.ROPE_MAX), ["base"], [k]);
    /* only the extensions this system uses: another system's are kept in the state but not counted */
    for (const k of { p: ["P"], h: ["A", "B"], i: ["A", "B", "S"] }[st.sys] || []) { const x = st.ext?.[k]; if (x && num(x.len) > LIMITS.ROPE_MAX) return fail(ru("Удлинение длиннее {0} м: калькулятор такие верёвки не считает.", LIMITS.ROPE_MAX), ["ext" + k], [`ext.${k}.len`]); }
    if (st.sys === "a") return geomA(st);
    const H = num(st.H), AB = num(st.AB), hA = num(st.hA), hB = upB(st), keyB = st.sys === "h" ? "hBa" : "hB", Lj = jumpLen(st), pend = st.sys === "p";
    const errors = [], bad = [], keys = [], no = (text, b, k) => { errors.push(text); bad.push(...b); keys.push(...k); };
    if (!(H >= LIMITS.H_MIN)) no(ru("Экзит должен быть не ниже {0} м над землёй.", LIMITS.H_MIN), ["E"], ["H"]);
    if (!pend && !(AB > 0)) no(ru("Длина баз должна быть больше нуля."), ["base"], ["AB"]);
    if (!Number.isFinite(hA) || !Number.isFinite(hB)) no(pend ? ru("Не задана высота анкера.") : ru("Не задана высота анкеров баз."), Number.isFinite(hA) ? ["B"] : ["A"], Number.isFinite(hA) ? [keyB] : ["hA"]);
    if (!(Lj >= LIMITS.ROPE_MIN)) no(ru("Прыжковая должна быть не короче {0} м.", LIMITS.ROPE_MIN), ["jump"], ["jump"]);
    const m = num(st.mass);
    if (!(m > 0)) no(ru("Не задан вес прыгуна."), [], ["mass"]);
    else if (m > LIMITS.MASS_MAX) no(ru("Вес больше {0} кг: калькулятор такие прыжки не считает.", LIMITS.MASS_MAX), [], ["mass"]);
    if (errors.length) return { errors, bad, keys };
    /* an anchor below the ground under the exit: allowed with a warning (user, 18.12.2026: the ground may fall away down a slope;
       found by the tests the same day as an error) */
    const warn = [], below = (id, z, name) => { if (z < -H - 0.01) warn.push({ id, title: ru("{0} ниже земли под экзитом", name), text: ru("{0} на {1} м ниже экзита, а экзит на {2} м над землёй. Так бывает, когда земля уходит вниз по склону. Калькулятор считает землю ровной на уровне под экзитом: проверьте, что под прыгуном она не выше.", name, fmt(-z), fmt(H)) }); };
    if (pend) {
      const xs = st.ext?.P;
      if (xs?.at && !Number.isFinite(num(xs.side))) return fail(ru("Не задано, на сколько метров анкер удлинения отнесён в сторону от прыжка."), ["extP"], ["ext.P.side"]);
      /* in plan; 0: the anchor straight above the exit */
      const dp = num(st.dist);
      if (!(dp >= 0)) return fail(ru("Не задано расстояние от экзита до анкера."), ["A"], ["dist"]);
      const A = [0, dp, hA], dist = len(A);
      if (dist > 0.98 * Lj) return fail(ru("От экзита до анкера {0} м по прямой, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте экзит ближе к анкеру.", fmt(dist), fmt(Lj)), ["jump", "A"], ["jump", "dist", "hA"], { fixJump: fixOf(dist), H, A, E: [0, 0, 0], n: [0, 1, 0], P0: A });
      below("A", hA, ru("Анкер"));
      /* the wall turned under the exit (user, 22.12.2026): 0° faces the anchor, plus turns the jump to the left of one looking out */
      const jt = (num(st.jAng) || 0) * Math.PI / 180, nP = jt ? [-Math.sin(jt), Math.cos(jt), 0] : [0, 1, 0];
      if (dp * nP[1] < -0.3) return fail(ru("При таком повороте стены анкер оказывается за ней. Поверните стену к анкеру."), ["A"], ["jAng", "dist"], { H, A, E: [0, 0, 0], n: nP, P0: A });
      const x = extFar(st, "P", A, [0, 0, 0], H);
      if (x && x.len > LIMITS.ROPE_MAX) return fail(ru("Удлинение длиннее {0} м: калькулятор такие верёвки не считает.", LIMITS.ROPE_MAX), ["extP"], ["ext.P.side", "noP", "H"], { H, A, E: [0, 0, 0], P0: A });
      return { errors: [], xP: x, H, A, B: null, E: [0, 0, 0], S: null, u: [1, 0, 0], w: [0, -1, 0], n: nP, tP: 0, P0: A, dist, stopLen: null, slope: 0, ABp: 0, Lj, pendulum: true, warn };
    }
    const dz = hA - hB;
    if (AB <= Math.abs(dz) + 0.5) return fail(ru("Длина баз меньше разницы высот анкеров: так не бывает."), ["base", "A", "B"], ["AB", "ABB", keyB, "hA"]);
    const ABp = Math.sqrt(AB * AB - dz * dz);
    let dist = null;
    /* the triangle exit – A – B in plan: 0 to an anchor is the exit right under it (a jump along the base),
       EA + EB = AB is the exit right under the base */
    const EA = num(st.EA), EB = num(st.EB);
    if (!(EA >= 0)) return fail(ru("Не задано расстояние от экзита до анкера A."), ["A"], ["EA"]);
    if (!(EB >= 0)) return fail(ru("Не задано расстояние от экзита до анкера B."), ["B"], ["EB"]);
    if (EA + EB < ABp - 0.3) return fail(ru("От экзита до анкеров {0} и {1} м, в сумме меньше, чем между анкерами в плане ({2} м). Такого треугольника не бывает.", fmt(EA), fmt(EB), fmt(ABp)), ["base", "E"], ["AB", "EB", "EA", "tri", keyB]);
    /* the exit may be on the line of the base beyond an anchor (user, 18.12.2026): only a triangle that cannot exist is refused */
    if (Math.abs(EA - EB) > ABp + 0.3) return fail(ru("От экзита до анкеров {0} и {1} м: разница больше, чем между анкерами в плане ({2} м). Такого треугольника не бывает.", fmt(EA), fmt(EB), fmt(ABp)), ["base", "E"], ["AB", "EB", "EA", keyB]);
    const xE = (EA * EA - EB * EB + ABp * ABp) / (2 * ABp);
    const yE = -Math.sqrt(Math.max(0, EA * EA - xE * xE));
    const A = [-xE, -yE, hA], B = [ABp - xE, -yE, hB], E = [0, 0, 0], known = { H, A, B, E };
    if (st.sys === "h" && hA === hB) below(["A", "B"], hA, ru("Анкеры A и B")); else { below("A", hA, ru("Анкер A")); below("B", hB, ru("Анкер B")); }
    if (!SKT(st.sys)) {
      const T0 = num(st.T0), min = minTension(BLK(st.sys) ? [...st.base, ...st.stop] : st.base, ABp, dz);
      if (T0 < min) return fail(lowTension(T0, min), ["base"], ["T0"], known);
    }
    const u = unit(sub(B, A)), uP = unit([u[0], u[1], 0]), uB = u, uPB = uP;
    /* the side of the exit, across the base in plan */
    let w = [-uP[1], uP[0], 0];
    const toExit = sub(E, A);
    if (w[0] * toExit[0] + w[1] * toExit[1] < -1e-6) w = mul(w, -1);
    if (Math.abs(w[0] * toExit[0] + w[1] * toExit[1]) < 1e-6) w = [0, -1, 0].map((v, k) => k === 0 ? -uP[1] : k === 1 ? uP[0] : 0);
    const wB = w;
    /* where the pulleys stay before the jump */
    let tP = 0.5, S = null, stopLen = null, tS = null, held = false;
    /* the extension of the jump rope: horizontal and inclined bases, and the Polish rig on its secondary (user, 18.12.2026) */
    const JX = st.att === "jx" && !BLK(st.sys) && !SKT(st.sys);
    let SK = null;
    let PL = null;
    if (st.sys === "pl") {
      /* the anchor C of the secondary: along the base from A in plan, aside from its line (towards the exit or away), below the exit */
      const along = num(st.sAlong) || 0, side = (num(st.sSide) || 0) * (st.sDir === "away" ? -1 : 1), hC = num(st.hC);
      if (!Number.isFinite(hC)) return fail(ru("Не задана высота анкера вторичной базы."), ["C"], ["hC"], known);
      below("C", -hC, ru("Анкер вторичной C"));
      S = [A[0] + along * uP[0] + side * w[0], A[1] + along * uP[1] + side * w[1], -hC];
      known.S = S;
      const sec = st.sec || [], secLen = sec.reduce((a, t) => a + (num(t.len) || 0), 0);
      if (!(secLen >= LIMITS.ROPE_MIN)) return fail(ru("Вторичная база должна быть не короче {0} м.", LIMITS.ROPE_MIN), ["sec"], ["sec"], known);
      /* tight, the secondary is longer than tied: its stretch at 1 kN for the first guess; the rest is found by the model */
      const Ls = sec.filter(t => num(t.len) > 0).reduce((a, t) => a + num(t.len) * (1 + RJE.strainAt(mat(t.mat), 1000)), 0);
      const at = t => add(A, mul(sub(B, A), t)), dS = t => len(sub(at(t), S));
      let tm = 0, dm = Infinity;
      for (let k = 0; k <= 400; k++) { const d = dS(k / 400); if (d < dm) { dm = d; tm = k / 400; } }
      /* a secondary a little shorter than the distance to the base pulls the base towards C: that is its pretension */
      if (dm > 1.03 * Ls) return fail(ru("Анкер вторичной в {0} м от основной базы, а вторичная {1} м: она не достаёт до блочков. Удлините вторичную или поставьте её анкер ближе к основной базе.", fmt(dm), fmt(secLen)), ["sec", "C"], ["sec", "sSide", "hC", "sAlong"], known);
      /* Q runs down the base until the secondary is tight */
      tS = Ls <= dm ? tm : solve(t => dS(t) - Ls, tm, 1);
      if (tS === null) return fail(ru("Вторичная {0} м длиннее, чем от её анкера до нижнего конца основной базы: блочок уедет до анкера B. Укоротите вторичную или передвиньте её анкер.", fmt(secLen)), ["sec", "C"], ["sec", "sAlong", "sSide", "hC"], known);
      const Q = at(tS), Rs = s => add(S, mul(sub(Q, S), s)), reach = 0.98 * Lj, Lsec = len(sub(Q, S));
      /* R: where it sags most (lower end, a little sag in the middle), but no further from the exit than the jump rope lets it */
      let best = null, dmin = Infinity;
      for (let k = 1; k < 400; k++) {
        const s = k / 400, R = Rs(s), d = len(R), score = R[2] - 0.1 * Lsec * Math.sqrt(s * (1 - s));
        dmin = Math.min(dmin, d);
        if (d <= reach && (!best || score < best.score)) best = { s, R, score };
      }
      if (!best) return fail(ru("Ближе всего вторичная база проходит в {0} м от экзита, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или передвиньте анкер вторичной.", fmt(dmin), fmt(Lj)), ["jump", "sec"], ["jump", "yE", "hC", "sSide", "hA"], { ...known, fixJump: fixOf(dmin), Q });
      tP = tS; dist = len(best.R);
      PL = { C: S, Q, R: best.R, s: best.s, secLen };
    }
    if (JX && !PL) {
      /* the extension of the jump rope (user, 16.12.2026): the knot with its pulley where the slider puts it, from A (0 %) to B (100 %);
         empty: across from the exit. No stoppers */
      const kp = num(st.kPos);
      tP = Math.max(0.01, Math.min(0.99, Number.isFinite(kp) ? kp / 100 : xE / ABp));
      dist = len(add(A, mul(sub(B, A), tP)));
      if (dist > 0.98 * Lj) return fail(ru("От экзита до узла на базе {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или передвиньте узел ближе к экзиту.", fmt(dist), fmt(Lj)), ["jump"], ["jump", "kPos", "yE", "hA"], { ...known, fixJump: fixOf(dist), P0: add(A, mul(sub(B, A), tP)) });
    } else if (st.sys === "h") {
      /* the jumper holds the pulleys across from the exit; from there they run along the base like a trolley */
      tP = Math.max(0.02, Math.min(0.98, xE / ABp));
      dist = len(add(A, mul(sub(B, A), tP)));
      if (dist > 0.98 * Lj) return fail(ru("От экзита до базы {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте экзит ближе к базе.", fmt(dist), fmt(Lj)), ["jump"], ["jump", "yE", "hA", "EA", "EB"], { ...known, fixJump: fixOf(dist), P0: add(A, mul(sub(B, A), tP)) });
    } else if (SKT(st.sys)) {
      /* the block hangs `up` from A, leaning towards B so far that the pull of the two ropes up balances the pull of the one to B:
         the same tension in all three, 2·sin(lean) = cos(the slope of the rope to B) */
      const up = num(st.up);
      if (!(up > 0)) return fail(ru("Не задано, насколько блок ниже верхнего анкера."), ["base"], ["up"], known);
      const leg = legOf(st);
      if (!(leg >= 0 && leg <= LIMITS.LEG_MAX)) return fail(ru("От блочка до узла прыжковой — от 0 до {0} м.", fmt(LIMITS.LEG_MAX)), ["base"], ["leg"], known);
      if (leg > 0.5 * up) return fail(ru("От блочка до узла прыжковой {0} м, а блок висит всего в {1} м от верхнего анкера. Укоротите стропу.", fmt(leg), fmt(up)), ["base"], ["leg", "up"], known);
      if (dz <= 1) return fail(ru("Нижний анкер должен быть ниже верхнего хотя бы на метр: иначе блок уедет к нему."), ["A", "B"], [keyB, "hA"], known);
      if (up > 0.9 * dz) return fail(ru("Блок в {0} м от верхнего анкера, а нижний анкер ниже верхнего всего на {1} м: блок повиснет у нижнего анкера.", fmt(up), fmt(dz)), ["base"], ["up", keyB], known);
      const gm = matDef(st.base[st.base.length - 1].mat).gm, kn = knotted(st), wt = Math.max(0, num(st.wt) || 0), own = (kn ? wt : 0) + PULLEY.mass + 2 * up * gm / 1000 + Math.max(0, Lj - up) * matDef(st.jump[0].mat).gm / 2000;
      const r = kn ? knotRest(A, uP, B, up, gm, own, num(st.T0) * 1000) : skateRest(A, uP, B, up, gm, own, wt);
      if (!r) return fail(ru("Нижний анкер почти под верхним: верёвка скейтблока висит отвесно. Отодвиньте нижний анкер."), ["A", "B"], ["EB", "AB"], known);
      /* twice the very least: near the edge the place is uncertain, and any pull on the rope sends the block up */
      if (kn && num(st.T0) * 1000 < 1.1 * r.least) return fail(lowTension(num(st.T0), Math.ceil(0.11 * r.least) / 100), ["base"], ["T0"], known);
      const least = kn ? 0 : Math.ceil(2 * Math.max(0, r.least + r.full)) / 2;
      if (wt < least) return fail(ru("Груз на блоке {0} кг, а нужно не меньше {1} кг. Пока прыгун не повис, верёвка к нижнему анкеру своим весом утянет лёгкий блок вверх, к верхнему анкеру.", fmt(wt), fmt(least)), ["base"], ["wt", "up"], { ...known, P0: r.P });
      SK = { P: r.P, up, knot: kn, T0: kn ? num(st.T0) : 0, weight: wt, least, T: r.T, ln: r.ln, under: r.under, lean: r.lean * 180 / Math.PI, leg, K: leg > 0 ? add(r.P, mul(unit(sub(A, r.P)), leg)) : null, ropeLen: 2 * up + r.ln - leg };
      tP = Math.max(0.01, Math.min(0.99, up * Math.sin(r.lean) / ABp)); dist = len(SK.K || SK.P);
      if (dist > 0.98 * Lj) return fail(ru("От экзита до блока {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте блок ближе к экзиту.", fmt(dist), fmt(Lj)), ["jump"], ["jump", "up", "yE", "hA"], { ...known, fixJump: fixOf(dist), P0: SK.P });
    } else if (BLK(st.sys)) {
      /* the block on the line at the length of the upper half-base from A; before the jump the line is straight: the jump rope is slack,
         so the upper and the lower half-base hold each other with the same pretension (user, 15.12.2026) */
      const up = num(st.up);
      if (!(up > 0)) return fail(ru("Не задана длина верхней полубазы."), ["base"], ["up"], known);
      if (up > AB - 1) return fail(ru("Верхняя полубаза {0} м, а длина баз {1} м: на нижнюю полубазу не остаётся длины.", fmt(up), fmt(AB)), ["base", "stop"], ["up", "AB"], known);
      tP = up / AB; stopLen = AB - up;
      dist = len(add(A, mul(sub(B, A), tP)));
      if (dist > 0.98 * Lj) return fail(ru("От экзита до блока {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте блок ближе к экзиту.", fmt(dist), fmt(Lj)), ["jump"], ["jump", "up", "yE", "hA"], { ...known, fixJump: fixOf(dist), P0: add(A, mul(sub(B, A), tP)) });
    } else if (st.sys === "i" && st.att === "knot") {
      /* the jump rope knotted to the base: no stopper, the knot is tied where the base is that far from the exit */
      const at = t => add(A, mul(sub(B, A), t)), want = st.distAuto ? 0.85 * Lj : num(st.dist);
      if (!(want > 0)) return fail(ru("Не задано расстояние от экзита до узла."), ["jump"], ["dist"], known);
      /* the jumper must hold the knot at the exit, as in every other system (review 23.12.2026: 30 m with a 16,75 m jump rope gave 39 G) */
      if (want > 0.98 * Lj) return fail(ru("От экзита до узла на базе {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или передвиньте узел ближе к экзиту.", fmt(want), fmt(Lj)), ["jump"], ["jump", "dist"], { ...known, fixJump: fixOf(want) });
      /* the distance from the exit falls along the base to its nearest point, then grows: the knot is where it grows past `want`, down the
         base as before. Searching from A found nothing when A itself was further than `want` (review 23.12.2026) */
      let tm = 0, dm = Infinity;
      for (let k = 0; k <= 400; k++) { const d = len(sub(at(k / 400), E)); if (d < dm) { dm = d; tm = k / 400; } }
      tP = solve(t => len(sub(at(t), E)) - want, tm, 1);
      if (tP === null) return fail(ru("На базе нет точки в {0} м от экзита. Измените длину прыжковой или геометрию.", fmt(want)), ["jump"], st.distAuto ? ["jump"] : ["dist", "jump"], { ...known, fixJump: st.distAuto && dm > want ? fixOf(dm / 0.85) : null });
      dist = want;
    } else if (st.sys === "i") {
      const along = num(st.sAlong) || 0, side = (num(st.sSide) || 0) * (st.sDir === "away" ? -1 : 1);
      S = [A[0] + along * uP[0] + side * w[0], A[1] + along * uP[1] + side * w[1], num(st.sH) || 0];
      below("S", S[2], ru("Анкер стоповой S"));
      /* the knot K of the stopper and the jump rope hangs a little below the pulley: both reach that much further */
      const leg = legOf(st);
      const at = t => add(A, mul(sub(B, A), t)), dS = t => len(sub(at(t), S)) - leg, dE = t => len(at(t)) - leg;
      /* the stopper is 1,15 of the jump rope (forum ropejumping.ru), or its sections as given */
      /* above 50 m the forum wants the stopper and the jump rope together shorter than the exit: we take 0,8 of it
         (Claude's choice, 15.12.2026: on the 88 m chimney with a 360 m base this gives the 40–45 m of free fall reported) */
      stopLen = st.stopAuto ? (H > 50 ? Math.max(LIMITS.ROPE_MIN, Math.min(STOP_K * Lj, 0.8 * H - Lj)) : STOP_K * Lj) : st.stop.reduce((s, t) => s + (num(t.len) || 0), 0);
      known.S = S;
      if (!(leg >= 0 && leg <= LIMITS.LEG_MAX)) return fail(ru("От блочка до узла стоповой — от 0 до {0} м.", fmt(LIMITS.LEG_MAX)), ["stop"], ["leg"], known);
      if (!(stopLen >= LIMITS.ROPE_MIN)) return fail(ru("Стоповая должна быть не короче {0} м.", LIMITS.ROPE_MIN), ["stop"], st.stopAuto ? ["jump"] : ["stop"], known);
      let tm = 0, dm = Infinity;
      for (let k = 0; k <= 400; k++) { const d = dS(k / 400); if (d < dm) { dm = d; tm = k / 400; } }
      if (dm > 0.995 * stopLen) return fail(st.stopAuto ? ru("Анкер стоповой в {0} м от базы, а стоповая {1} м: она не достаёт до блочков. Поставьте анкер стоповой ближе к базе или удлините прыжковую.", fmt(dm), fmt(stopLen)) : ru("Анкер стоповой в {0} м от базы, а стоповая {1} м: она не достаёт до блочков. Поставьте анкер стоповой ближе к базе или удлините стоповую.", fmt(dm), fmt(stopLen)), ["stop", "S"], [...(st.stopAuto ? [] : ["stop", "stopAuto"]), "sSide", "sH", "sAlong", ...(st.stopAuto ? ["jump"] : [])], known);
      /* the pulleys run down the base until the stopper is tight */
      tS = solve(t => dS(t) - stopLen, tm, 1);
      if (tS === null) return fail(ru("Стоповая {0} м длиннее, чем от её анкера до нижнего конца базы: она не остановит блочки. Укоротите стоповую или отнесите её анкер.", fmt(stopLen)), ["stop", "S"], [...(st.stopAuto ? ["jump"] : ["stop", "stopAuto"]), "AB", "sAlong", "sH", "sSide"], known);
      /* before the jump the jumper holds them 0,85 of the jump rope away, at most as far down as the stopper lets them */
      const want = 0.85 * Lj;
      if (dE(tS) <= want) tP = tS;
      else {
        let last = -1;
        for (let k = 0; k <= 400; k++) if (dE(tS * k / 400) <= want) last = k;
        if (last < 0) { let d0 = Infinity; for (let k = 0; k <= 400; k++) d0 = Math.min(d0, dE(tS * k / 400)); return fail(ru("Ближе всего блочки подходят к экзиту на {0} м, а прыжковая {1} м: прыгун не удержит её на экзите. Удлините прыжковую или поставьте экзит ближе к базе.", fmt(d0), fmt(Lj)), ["jump"], ["jump", "yE", "hA", "EA"], { ...known, fixJump: fixOf(d0 / 0.85) }); }
        let lo = tS * last / 400, hi = Math.min(tS, tS * (last + 1) / 400);
        for (let k = 0; k < 40 && last < 400; k++) { const c = (lo + hi) / 2; if (dE(c) <= want) lo = c; else hi = c; }
        tP = lo;
      }
      dist = len(at(tP));
      held = tS - tP > 0.003;
    }
    const P0 = PL ? PL.R : SK ? SK.P : add(A, mul(sub(B, A), tP));
    let n = unit([P0[0], P0[1], 0]);
    if (Math.hypot(P0[0], P0[1]) < 0.3) n = [w[0] ? -w[0] : 0, w[1] ? -w[1] : 1, 0];
    /* the jump (and the wall across it) turned in plan; plus turns it towards B (user, 15.12.2026) */
    const n0 = n, ang = (num(st.jAng) || 0) * Math.PI / 180;
    if (ang) {
      const sg = n[0] * uP[1] - n[1] * uP[0] >= 0 ? 1 : -1, c = Math.cos(sg * ang), s = Math.sin(sg * ang);
      n = [n[0] * c - n[1] * s, n[0] * s + n[1] * c, 0];
    }
    /* the pulleys and where they stop must be in front of the wall */
    const behind = [P0, ...(tS !== null ? [add(A, mul(sub(B, A), tS))] : [])].some(p => p[0] * n[0] + p[1] * n[1] < -0.3);
    if (behind) return fail(BLK(st.sys) || SK ? ru("При таком направлении прыжка блок оказывается за стеной экзита. Поверните прыжок к базе.") : ru("При таком направлении прыжка блочки оказываются за стеной экзита. Поверните прыжок к базе."), ["jump", "wall"], ["jAng", "yE", ...(S ? ["sAlong"] : []), "EA", "EB"], { ...known, P0, n });
    const blk = BLK(st.sys) ? { block: true, up: AB - stopLen, N: B } : SK ? { skate: SK, up: SK.up, N: B } : {};
    /* the anchor of the extension of the jump rope, by two angles (user, 16.12.2026): from the vertical (0° straight up, 90° level)
       and in plan from the direction of the bases at rest, A → B (90° across them towards the wall, −90° away from it).
       The knot carries the jump rope, down to the jumper, and the extension, with about the same tension (the pulley lets the rope
       run), so it is loaded along d_jump + d_ext. Across the base means (d_jump + d_ext)·u = 0; the jumper hanging straight down,
       d_jump = −z, so d_ext·u = u_z: sin θ·cos φ·|u_plan| + cos θ·u_z = u_z, cos φ = u_z(1 − cos θ)/(sin θ·|u_plan|).
       "Across" picks φ so, on the side of the wall (or away from it if the angle given is negative) */
    let jx = null;
    if (JX) {
      /* the Polish rig: the knot is on the secondary, its angles are taken from the secondary (C → the main base), its side the exit's */
      let u = uB, uP = uPB, w = wB;
      if (PL) {
        u = unit(sub(PL.Q, PL.C)); uP = unit([u[0], u[1], 0]); w = [-uP[1], uP[0], 0];
        const toE = sub(E, PL.R);
        if (w[0] * toE[0] + w[1] * toE[1] < 0) w = mul(w, -1);
      }
      const e = st.ext.J || JX_DEF, Lx = num(e.len), th = (Number.isFinite(num(e.ang)) ? num(e.ang) : 90) * Math.PI / 180;
      if (!(Lx > 0)) return fail(ru("Не задана длина удлинения прыжковой."), ["extJ"], ["ext.J.len"], known);
      if (!(th >= 0 && th <= Math.PI)) return fail(ru("Угол удлинения от вертикали — от 0° (вверх) до 180° (вниз)."), ["extJ"], ["ext.J.ang"], known);
      const ch = Math.hypot(u[0], u[1]);
      let phi = (Number.isFinite(num(e.az)) ? num(e.az) : 90) * Math.PI / 180;
      if (e.across !== false) {
        const cp = Math.sin(th) > 1e-6 ? u[2] * (1 - Math.cos(th)) / (Math.sin(th) * ch) : NaN;
        if (!(Math.abs(cp) <= 1)) return fail(ru("При угле от вертикали {0}° на базе с наклоном {1}° нагрузку на узел нельзя направить поперёк базы. Возьмите угол ближе к 90° или задайте угол в плане сами.", fmt(num(e.ang), 0), fmt(Math.abs(Math.atan2(hA - hB, ABp) * 180 / Math.PI), 0)), ["extJ"], ["ext.J.ang", "across"], known);
        phi = (phi < 0 ? -1 : 1) * Math.acos(cp);
      }
      const hd = [Math.cos(phi) * uP[0] + Math.sin(phi) * w[0], Math.cos(phi) * uP[1] + Math.sin(phi) * w[1]];
      const d = [Math.sin(th) * hd[0], Math.sin(th) * hd[1], Math.cos(th)], far = add(P0, mul(d, Lx));
      below("J", far[2], ru("Анкер удлинения прыжковой"));
      /* the angle between the load on the knot (jumper hanging straight down) and the base */
      const F = unit([d[0], d[1], d[2] - 1]), loadAng = Math.acos(Math.min(1, Math.abs(F[0] * u[0] + F[1] * u[1] + F[2] * u[2]))) * 180 / Math.PI;
      jx = { far, d, len: Lx, az: phi * 180 / Math.PI, up: far[2], wall: far[0] * n[0] + far[1] * n[1], loadAng };
    }
    return { errors: [], H, A, B, E, S, u, w, n, n0, tP, tS, held, P0, dist, stopLen, slope: Math.atan2(hA - hB, ABp) * 180 / Math.PI, ABp, Lj, jx, polish: PL, warn, ...blk };
  }
  /* A-bases: the exit at (0, 0, 0), x out of the wall (the jump), y along the wall to the left (looking out), z up */
  const SPAN_SLING = { mbs: 22 }; /* a Dyneema sling of the spider (an estimate) */
  /* the fields say right and left as the jumper on the exit sees them, looking out; the frame is right-handed (x out, z up), so right is −y
     (22.12.2026: before, the scene showed them mirrored) */
  function triA(st) {
    const H = num(st.H), hA = num(st.hA), yA = -(num(st.yA) || 0), AB = num(st.AB), AB2 = num(st.AB2), hB = num(st.hB), hB2 = num(st.hB2), BB = num(st.BB), w1 = num(st.wB1);
    const A1 = [0, yA, hA], A2 = [0, yA - (num(st.dAy) || 0), hA + (num(st.dAh) || 0)];
    const errors = [], bad = [], keys = [], no = (text, b, k) => { errors.push(text); bad.push(...b); keys.push(...k); };
    if (!(H >= LIMITS.H_MIN)) no(ru("Экзит должен быть не ниже {0} м над землёй.", LIMITS.H_MIN), ["E"], ["H"]);
    if (!Number.isFinite(hA)) no(ru("Не задана высота анкера A1."), ["A1"], ["hA"]);
    if (!(AB > 0) || !(AB2 > 0)) no(ru("Не задана длина баз одной из пар."), ["base", "base2"], [...(AB > 0 ? [] : ["AB"]), ...(AB2 > 0 ? [] : ["AB2"])]);
    if (!Number.isFinite(hB) || !Number.isFinite(hB2)) no(ru("Не задана высота нижнего анкера одной из пар."), ["B1", "B2"], [...(Number.isFinite(hB) ? [] : ["hB"]), ...(Number.isFinite(hB2) ? [] : ["hB2"])]);
    if (!(BB > 0)) no(ru("Не задано расстояние между нижними анкерами."), ["B1", "B2"], ["BB"]);
    if (!(w1 >= 0)) no(ru("Не задано расстояние от стены до B1."), ["B1"], ["wB1"]);
    if (errors.length) return { errors, bad, keys };
    const z1 = -hB, z2 = -hB2, known = { H, A1, A2, E: [0, 0, 0] };
    /* a pair may hang straight down from its upper anchor (user, 20.12.2026). There a centimetre of the length is a metre to the side (51 m: 51,01 → 1 m), so a length is
       taken as measured to ±SLACK: where it does not close by less, the bases reach as far as the anchors are apart */
    const SLACK = 0.02, reach = (l, dz) => Math.sqrt(Math.max(0, l * l - dz * dz)), far = (l, dz, d) => d > reach(l, dz) && d <= reach(l + SLACK, dz) ? d : reach(l, dz), dz1 = Math.abs(A1[2] - z1), dz2 = Math.abs(A2[2] - z2);
    const r1 = far(AB, dz1, w1); let r2 = reach(AB2, dz2);
    if (AB < dz1 - SLACK) return fail(ru("База 1 короче, чем перепад высот от A1 до B1: так не бывает."), ["base", "A1", "B1"], ["AB", "hB", "hA"], known);
    if (AB2 < dz2 - SLACK) return fail(ru("База 2 короче, чем перепад высот от A2 до B2: так не бывает."), ["base2", "A2", "B2"], ["AB2", "hB2", "dAh"], known);
    if (w1 > r1 + 1e-6) return fail(ru("B1 не может быть в {0} м от стены: при длине баз {1} м и перепаде высот он не дальше {2} м.", fmt(w1), fmt(AB), fmt(r1)), ["B1", "base"], ["wB1", "AB", "hB"], known);
    const B1 = [w1, yA + (st.side === "r" ? -1 : 1) * Math.sqrt(Math.max(0, r1 * r1 - w1 * w1)), z1];
    known.B1 = B1;
    /* B2: on its circle around A2 and at BB from B1 (in plan, the heights known) */
    if (BB <= Math.abs(z1 - z2)) return fail(ru("Расстояние между нижними анкерами меньше разницы их высот: так не бывает."), ["B1", "B2"], ["BB", "hB2", "hB"], known);
    const dh = Math.sqrt(BB * BB - (z1 - z2) ** 2), c = [A2[0], A2[1]], d = Math.hypot(B1[0] - c[0], B1[1] - c[1]);
    r2 = far(AB2, dz2, Math.abs(d - dh)); if (r2 > d + dh && reach(Math.max(dz2, AB2 - SLACK), dz2) <= d + dh) r2 = d + dh;
    /* the first pair under the upper anchors of the second: every place on the circle of B2 is as far from B1, the distance from the wall says which; on the other side than B1 */
    const w2 = Number.isFinite(num(st.wB2)) ? num(st.wB2) : 0.7 * r2, other = st.side === "r" ? 1 : -1;
    if (d < 2 && w2 >= 0 && w2 <= r2) { const q = [other, -other].map(sg => [w2, A2[1] + sg * Math.sqrt(r2 * r2 - w2 * w2)]).find(q => Math.abs(Math.hypot(q[0] - B1[0], q[1] - B1[1]) - dh) <= 0.03); if (q) return { errors: [], H, A1, A2, B1, B2: [q[0], q[1], z2], r1, r2 }; }
    if (d < 1e-6 || d > r2 + dh || d < Math.abs(r2 - dh)) return fail(ru("Треугольник баз не сходится: при длинах баз {0} и {1} м, высотах анкеров и {2} м от стены до B1 нижние анкеры не могут быть в {3} м друг от друга. Проверьте замеры.", fmt(AB), fmt(AB2), fmt(w1), fmt(BB)), ["B2", "base2"], ["BB", "wB1", "AB2", "AB", "hB2"], known);
    const a = (r2 * r2 - dh * dh + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, r2 * r2 - a * a)), ex = (B1[0] - c[0]) / d, ey = (B1[1] - c[1]) / d;
    const cand = [1, -1].map(sg => [c[0] + a * ex - sg * hh * ey, c[1] + a * ey + sg * hh * ex]).filter(q => q[0] >= -0.05);
    if (!cand.length) return fail(ru("Нижний анкер базы 2 получается за стеной: проверьте замеры."), ["B2"], ["BB", "AB2", "wB1"], known);
    const want = num(st.wB2), pick = cand.reduce((m, q) => Number.isFinite(want) && Math.abs(q[0] - want) < Math.abs(m[0] - want) ? q : m, Number.isFinite(want) ? cand[0] : cand.reduce((m, q) => q[0] > m[0] ? q : m));
    return { errors: [], H, A1, A2, B1, B2: [pick[0], pick[1], z2], r1, r2 };
  }
  /* the distance from the wall to B1 that puts B2 at the given distance from the wall (the two fields follow each other) */
  function wB1For(st, w2) {
    const g0 = triA(st);
    if (g0.errors.length) return null;
    let best = null;
    for (let k = 0; k <= 2000; k++) {
      const w1 = g0.r1 * k / 2000;
      for (const side of ["l", "r"]) {
        if (side !== st.side) continue;
        const g = triA({ ...st, wB1: String(w1), wB2: String(w2) });
        if (g.errors.length) continue;
        const e = Math.abs(g.B2[0] - w2);
        if (!best || e < best.e) best = { e, w1 };
      }
    }
    return best && best.e < 0.5 ? best.w1 : null;
  }
  /* the A-bases with their wall turned (user, 22.12.2026): the lower anchors stay on the ground, the wall with the exit and the upper anchors turns about the
     exit. 0°: the wall faces the middle between B1 and B2; plus turns the jump to the left of one looking out. The bases get new lengths only where
     the upper anchors stand aside of the exit */
  const wallA = st => { const t = triA(st); return t.errors.length ? null : -Math.atan2(t.B1[1] + t.B2[1], t.B1[0] + t.B2[0]) * 180 / Math.PI; };
  function turnA(st, deg) {
    const t = triA(st); if (t.errors.length) return null;
    const mid = Math.atan2(t.B1[1] + t.B2[1], t.B1[0] + t.B2[0]), rel = [t.B1, t.B2].map(b => Math.atan2(b[1], b[0]) - mid), D = Math.PI / 180, lim = 89 * D;
    const v = Math.max(-lim + Math.max(...rel), Math.min(lim + Math.min(...rel), deg * D)), th = -v - mid, c = Math.cos(th), s = Math.sin(th);
    const [B1, B2] = [t.B1, t.B2].map(b => [b[0] * c - b[1] * s, b[0] * s + b[1] * c, b[2]]), put = x => String(Math.round(x * 100) / 100).replace(".", ",");
    const p = { wB1: put(B1[0]), wB2: put(B2[0]), side: B1[1] > t.A1[1] ? "l" : "r" };
    for (const [k, A, B] of [["AB", t.A1, B1], ["AB2", t.A2, B2]]) if (Math.abs(len(sub(A, B)) - num(st[k])) > 0.02) p[k] = put(len(sub(A, B)));
    return p;
  }
  function geomA(st) {
    const t = triA(st);
    if (t.errors.length) return t;
    const { H, A1, A2, B1, B2 } = t, Lj = jumpLen(st), m = num(st.mass), span = num(st.span);
    const known = { H, A1, A2, B1, B2, E: [0, 0, 0] }, warn = [];
    for (const [k, A, B, list, n] of [["T0", A1, B1, st.base, 1], ["T02", A2, B2, st.base2, 2]]) {
      const T0 = num(st[k]), min = minTension(list, Math.hypot(B[0] - A[0], B[1] - A[1]), A[2] - B[2]);
      if (T0 < min) return fail(lowTension(T0, min, n), [n === 1 ? "base" : "base2"], [k], known);
    }
    for (const [id, z, name] of [["B", B1[2], ru("Нижний анкер B1")], ["B2", B2[2], ru("Нижний анкер B2")]]) if (z < -H - 0.01) warn.push({ id, title: ru("{0} ниже земли под экзитом", name), text: ru("{0} на {1} м ниже экзита, а экзит на {2} м над землёй. Так бывает, когда земля уходит вниз по склону. Калькулятор считает землю ровной на уровне под экзитом: проверьте, что под прыгуном она не выше.", name, fmt(-z), fmt(H)) });
    if (!(Lj >= LIMITS.ROPE_MIN)) return fail(ru("Прыжковая должна быть не короче {0} м.", LIMITS.ROPE_MIN), ["jump"], ["jump"], known);
    if (!(m > 0)) return fail(ru("Не задан вес прыгуна."), [], ["mass"], known);
    if (m > LIMITS.MASS_MAX) return fail(ru("Вес больше {0} кг: калькулятор такие прыжки не считает.", LIMITS.MASS_MAX), [], ["mass"], known);
    if (!(span > 0)) return fail(ru("Не задан размах лапок паука."), ["spider"], ["span"], known);
    /* the spider slides down until its slings reach both pairs without pulling them together: the lowest ring with the pulleys span apart */
    const u1 = unit(sub(B1, A1)), u2 = unit(sub(B2, A2)), L1 = len(sub(B1, A1)), L2 = len(sub(B2, A2));
    let best = null;
    for (let k = 0; k <= 2000; k++) {
      const s1 = L1 * k / 2000, Q1 = add(A1, mul(u1, s1)), cc = sub(Q1, A2), b = cc[0] * u2[0] + cc[1] * u2[1] + cc[2] * u2[2], disc = b * b - (cc[0] ** 2 + cc[1] ** 2 + cc[2] ** 2) + span * span;
      if (disc < 0) continue;
      for (const s2 of [b + Math.sqrt(disc), b - Math.sqrt(disc)]) {
        if (s2 < 0 || s2 > L2) continue;
        const Q2 = add(A2, mul(u2, s2)), R = mul(add(Q1, Q2), 0.5);
        if (!best || R[2] < best.R[2]) best = { R, Q1, Q2, s1, s2 };
      }
    }
    if (!best) return fail(ru("Паук с размахом лапок {0} м не садится на базы: пары расходятся сразу шире или нигде не расходятся до {0} м. Проверьте размах и анкеры.", fmt(span)), ["spider"], ["span", "BB"], known);
    if (best.s1 > 0.97 * L1 || best.s2 > 0.97 * L2) return fail(ru("Паук с размахом лапок {0} м сползает до нижних анкеров: пары нигде не расходятся на столько. Уменьшите размах или разнесите нижние анкеры.", fmt(span)), ["spider"], ["span", "BB"], known);
    /* a jump rope shorter than the way to the lowest spider (user, 18.12.2026): the jumper pulls the spider up the bases. Above its
       lowest place the pairs are closer than the span, the slings go slack and he holds only the spider and the rope. The pulleys go up
       the same share of the way to the upper anchors, the ring hangs under them; the rest finds the model */
    const at = lam => {
      const s1 = best.s1 * lam, s2 = best.s2 * lam, Q1 = add(A1, mul(u1, s1)), Q2 = add(A2, mul(u2, s2)), M = mul(add(Q1, Q2), 0.5), h = Math.sqrt(Math.max(0, (span / 2) ** 2 - len(sub(Q2, Q1)) ** 2 / 4));
      return { R: [M[0], M[1], M[2] - h], Q1, Q2, s1, s2 };
    };
    let pulled = false;
    if (len(best.R) > 0.95 * Lj) {
      if (len(at(0).R) > 0.95 * Lj) return fail(ru("Прыжковая {0} м не достаёт до паука, даже если подтянуть его к верхним анкерам ({1} м от экзита). Удлините прыжковую или уменьшите размах лапок.", fmt(Lj), fmt(len(at(0).R))), ["jump", "spider"], ["jump", "span", "hA"], { ...known, fixJump: fixOf(len(at(0).R) / 0.95), P0: best.R, Q1: best.Q1, Q2: best.Q2 });
      let lo = 0, hi = 1;
      for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (len(at(mid).R) > 0.95 * Lj) hi = mid; else lo = mid; }
      best = at(lo); pulled = true;
    }
    const dist = len(best.R);
    return { errors: [], H, A: A1, B: B1, A2, B2, E: [0, 0, 0], u: [0, 1, 0], w: [-1, 0, 0], n: [1, 0, 0], n0: [1, 0, 0], tP: 0, P0: best.R, Q1: best.Q1, Q2: best.Q2, sQ: [best.s1, best.s2], dist, Lj, spider: true, pulled, span, wB2: B2[0], ABp: 0, slope: 0, stopLen: null, S: null, warn };
  }
  /* A finer or coarser split for one kind of rope, by rig (study of 16.12.2026, README «Разбивка верёвок»): against a split of 0,5 m
     the pendulum was 4 % off in G with the extension of the jump rope (over the anchor) at 1 m and 0,8 % at 0,5 m; the A-bases 1,1 % with the bases at 2 m and 0,2 % at 1 m;
     the secondary of the Polish rig 1,8 → 0,9 %. Horizontal bases and the block system stay within 0,3 % at twice the length: coarser there. */
  const HK = { h: { base: 2 }, b: { base: 2, stop: 2 }, s: { base: 1 }, p: { ext: 0.5 }, a: { base: 0.5, base2: 0.5 }, pl: { sec: 0.5 } };
  /* the jump rope that is enough: the distance and 5 % (user, 15.12.2026) */
  const fixOf = d => Math.ceil(1.05 * d * 10) / 10;

  /* ---------- a rig that cannot be built: what to change so that it can (3D scene, user, 18 and 19.12.2026) ----------
     Nothing is changed in silence: the page shows up to five ways, the user picks one. Each error names the values concerned (g.keys),
     the plainest first. For each the steps go out from the value, both ways, to the nearest one that builds the rig; if it only takes
     this error away and another comes, the other is mended the same way, up to four values in all. First the ways with one value, then
     those that change more. A rope (jump, stop, sec…) changes its last section that is not a bungee. */
  const FIX = {
    H: [ruN("Высота экзита"), ruN("м")], AB: [ruN("Длина баз"), ruN("м")], AB2: [ruN("Длина базы 2"), ruN("м")], EA: [ruN("От экзита до A"), ruN("м")], EB: [ruN("От экзита до B"), ruN("м")],
    leg: [ruN("От блочка до узла стоповой"), ruN("м")], hA: [ruN("Анкер A выше экзита"), ruN("м")], hBa: [ruN("Анкер B выше экзита"), ruN("м")], hB: [ruN("Анкер B ниже экзита"), ruN("м")], hB2: [ruN("B2 ниже экзита"), ruN("м")], dAh: [ruN("A2 выше A1"), ruN("м")], dist: [ruN("От экзита до анкера"), ruN("м")],
    up: [ruN("Верхняя полубаза"), ruN("м")], wt: [ruN("Груз на блоке"), ruN("кг")], sAlong: [ruN("Анкер вдоль базы от A"), ruN("м")], sSide: [ruN("Анкер в сторону от базы"), ruN("м")], sH: [ruN("Анкер стоповой выше экзита"), ruN("м")],
    hC: [ruN("Анкер C ниже экзита"), ruN("м")], BB: [ruN("Между B1 и B2"), ruN("м")], wB1: [ruN("B1 от стены"), ruN("м")], wB2: [ruN("B2 от стены"), ruN("м")], span: [ruN("Размах лапок паука"), ruN("м")], jAng: [ruN("Направление прыжка"), "°"],
    kPos: [ruN("Узел на базе"), "%"], "ext.J.len": [ruN("Удлинение прыжковой"), ruN("м")], "ext.J.ang": [ruN("Угол удлинения от вертикали"), "°"],
    jump: [ruN("Прыжковая"), ruN("м")], stop: [ruN("Стоповая"), ruN("м")], sec: [ruN("Вторичная база"), ruN("м")], base: [ruN("Секции базы"), ruN("м")], base2: [ruN("Секции базы 2"), ruN("м")],
    mass: [ruN("Вес прыгуна"), ruN("кг")], runup: [ruN("Скорость разбега"), ruN("м/с")], windV: [ruN("Ветер"), ruN("м/с")], glide: [ruN("Своё качество"), ""], T0: [ruN("Натяжение баз"), ruN("кН")], T02: [ruN("Натяжение базы 2"), ruN("кН")],
    "ext.P.len": [ruN("Удлинение прыжковой"), ruN("м")], "ext.P.side": [ruN("Анкер удлинения в стороне"), ruN("м")], "ext.A.len": [ruN("Удлинение у A"), ruN("м")], "ext.B.len": [ruN("Удлинение у B"), ruN("м")], "ext.S.len": [ruN("Удлинение стоповой"), ruN("м")],
  };
  /* values with a range in LIMITS: the fix is the edge of the range */
  const BOUND = () => ({ leg: [0, LIMITS.LEG_MAX], H: [LIMITS.H_MIN, LIMITS.H_MAX], mass: [LIMITS.MASS_MIN, LIMITS.MASS_MAX], runup: [0, LIMITS.RUNUP_MAX], windV: [0, 25], glide: [0, 4], T0: [0, LIMITS.T0_MAX], T02: [0, LIMITS.T0_MAX], AB: [0, LIMITS.ROPE_MAX], AB2: [0, LIMITS.ROPE_MAX],
    ...Object.fromEntries(["jump", "stop", "sec"].map(k => [k, [LIMITS.ROPE_MIN, LIMITS.ROPE_MAX]])), ...Object.fromEntries(["base", "base2", "ext.P.len", "ext.A.len", "ext.B.len", "ext.S.len", "ext.J.len"].map(k => [k, [0, LIMITS.ROPE_MAX]])), kPos: [1, 99], jAng: [-90, 90], "ext.J.ang": [0, 180] });
  const SIGNED = new Set(["hA", "hBa", "hB", "hB2", "dAh", "sAlong", "sH", "hC", "jAng", "ext.P.side"]), ROPES = new Set(["jump", "stop", "sec", "base", "base2"]);
  const STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10, 12, 15, 18, 20, 25, 30, 35, 40, 50, 60, 80, 100, 130, 160, 200, 250, 300, 400, 600, 1000, 1500, 2000, 3000];
  const ropeTotal = (st, part) => part === "jump" ? jumpLen(st) : (st[part] || []).reduce((a, t) => a + (num(t.len) || 0), 0);
  /* a number as it is written in a field: a decimal comma in every language */
  const put = (v, d = 2) => String(+v.toFixed(d)).replace(".", ",");
  /* the change of a rope to the total length L, as a patch of the fields */
  function ropePatch(st, part, L) {
    const list = ((part === "jump" ? resolve(st) : st)[part] || []).map(t => ({ ...t })), total = ropeTotal(st, part);
    if (!list.length) list.push({ mat: "dyn", len: "0" });
    let i = list.length - 1;
    while (i > 0 && list[i].mat.startsWith("bun:")) i--;
    const last = (num(list[i].len) || 0) + L - total;
    /* much shorter than the last section: all of them in proportion */
    if (last < 0.5 && list.length > 1 && total > 0) for (const t of list) { if (num(t.len) > 0) t.len = put(num(t.len) * L / total); }
    else list[i].len = put(Math.max(0.5, last));
    return part === "jump" ? { jump: list, jumpAuto: false } : part === "stop" ? { stop: list, stopAuto: false } : { [part]: list };
  }
  const extPatch = (st, k, more) => ({ ext: { ...st.ext, [k]: { ...(st.ext?.[k] || JX_DEF), ...more } } });
  const valuePatch = (st, key, v) => key.startsWith("ext.") ? extPatch(st, key.split(".")[1], { [key.split(".")[2]]: v }) : { [key]: v };
  /* the exit and the base in plan: xE along the base from A, yE aside of it; the nearest one if the triangle does not exist */
  function planOf(st) {
    const AB = num(st.AB), dz = num(st.hA) - upB(st), ABp = Math.sqrt(Math.max(0.25, AB * AB - dz * dz)), EA = num(st.EA), EB = num(st.EB);
    const xE = EA + EB < ABp ? EA : Math.abs(EA - EB) > ABp ? (EA > EB ? EA : -EA) : (EA * EA - EB * EB + ABp * ABp) / (2 * ABp);
    return { dz, ABp, xE, yE: Math.sqrt(Math.max(0, EA * EA - xE * xE)) };
  }
  /* ways that change two fields at once; cur: the value the steps go out from, patch: the fields for a value */
  const BOTH = {
    /* the exit nearer to the base or farther from it, at the same place along it */
    yE: { cur: st => planOf(st).yE, patch: (st, v) => { const { ABp, xE } = planOf(st); return { EA: put(Math.hypot(xE, v)), EB: put(Math.hypot(ABp - xE, v)) }; }, two: true },
    /* longer bases, B goes away along them; the exit and A stay */
    ABB: { cur: st => num(st.AB), patch: (st, v) => { const { dz, xE, yE } = planOf(st); return { AB: put(v), EB: put(Math.hypot(Math.sqrt(Math.max(0.25, v * v - dz * dz)) - xE, yE)) }; }, two: true },
    /* both distances from the exit in proportion, % */
    tri: { cur: () => 100, patch: (st, v) => ({ EA: put(num(st.EA) * v / 100), EB: put(num(st.EB) * v / 100) }), two: true },
    /* the length of the stopper left to the calculator; the angle in plan as given, not across the base */
    stopAuto: { one: () => ({ stopAuto: true }), text: () => ru("Длина стоповой: подогнать под прыжковую") },
    noP: { one: st => ({ ext: { ...st.ext, P: null } }), text: () => ru("Без удлинения прыжковой") },
    across: { one: st => extPatch(st, "J", { across: false }), text: () => ru("Угол удлинения в плане: как задан, а не поперёк базы") },
  };
  const at = (st, key) => ROPES.has(key) ? ropeTotal(st, key) : num(key.split(".").reduce((o, k) => o?.[k], st));
  const shown = (key, v) => !Number.isFinite(v) ? "—" : key === "T0" || key === "T02" ? fmt(v, 2).replace(/0$/, "").replace(/[.,]0?$/, "") : FIX[key]?.[1] === "°" || FIX[key]?.[1] === "%" ? fmt(v, 0) : Math.abs(v * 10 - Math.round(v * 10)) > 0.01 ? fmt(v, 2) : fmt(v, 1);
  /* the same field is another thing in some rigs */
  const FIX_IN = {
    a: { AB: ruN("Длина базы 1"), hA: ruN("A1 выше экзита"), hB: ruN("B1 ниже экзита"), T0: ruN("Натяжение базы 1"), base: ruN("Секции базы 1") },
    i: { sAlong: ruN("Анкер стоповой вдоль базы от A"), sSide: ruN("Анкер стоповой в сторону от базы") },
    pl: { sAlong: ruN("Анкер C вдоль базы от A"), sSide: ruN("Анкер C в сторону от базы"), AB: ruN("Длина основных баз") },
    p: { hA: ruN("Анкер выше экзита") },
    s: { AB: ruN("Между анкерами"), up: ruN("Блок от верхнего анкера"), hA: ruN("Верхний анкер выше экзита"), hB: ruN("Нижний анкер ниже экзита"), base: ruN("Секции верёвки") },
  };
  const nameOf = (st, key) => ru(FIX_IN[st.sys]?.[key] || FIX[key][0]);
  /* what a patch changes: [{ key, name, unit, from, to, text }] */
  function describe(st, patch) {
    const s2 = { ...st, ...patch }, out = [];
    for (const key of Object.keys(FIX)) {
      const a = at(st, key), b = at(s2, key), root = key.split(".")[0], name = nameOf(st, key);
      if (ROPES.has(key) && key in patch && !st[key]?.length && s2[key]?.length) { out.push({ key, name, unit: "", from: NaN, to: NaN, text: ru("{0}: добавить секцию «{1}»", name, matDef(s2[key][0].mat).name) }); continue; }
      if (!(root in patch) && !(key === "jump" && "jumpAuto" in patch) || Number.isNaN(a) && Number.isNaN(b) || Math.abs(a - b) < 0.005) continue;
      out.push({ key, name, unit: ru(FIX[key][1]), from: a, to: b, text: `${name}: ${shown(key, a)} → ${shown(key, b)} ${ru(FIX[key][1])}`.trim().replace(" °", "°") });
    }
    return out;
  }
  const codeOf = g => g.errors.map(t => t.replace(/[−-]?\d+([.,]\d+)?/g, "#")).join("|");
  /* steps that lead to a value known beforehand: a far value (4000 m typed for 40) and the narrow window of a triangle are jumped over by STEPS */
  function hints(st, key, cur, D) {
    const to = [at(D, key)], dz = num(st.hA) - upB(st), AB = num(st.AB), EA = num(st.EA), EB = num(st.EB), side = Math.sqrt(Math.max(0, AB * AB - dz * dz));
    if (Math.abs(cur) > 100) for (const k of [0.02, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) to.push(cur * k);
    if (st.sys !== "a" && st.sys !== "p") {
      if (key === "EA" || key === "EB") { const o = key === "EA" ? EB : EA; to.push(side - o + 0.5, side + o - 0.5, o - side + 0.5); }
      if (key === "AB" || key === "ABB") to.push(Math.hypot(EA + EB - 0.5, dz), Math.hypot(Math.abs(EA - EB) + 0.5, dz));
    }
    return to.filter(Number.isFinite).map(v => Math.abs(v - cur)).filter(d => d > 0.01);
  }
  /* the nearest value of `key`: full, that builds the rig, and part, that takes the errors `seen` away */
  function nearest(st, key, seen) {
    const both = BOTH[key], look = patch => { const g = geometry({ ...st, ...patch }), c = codeOf(g); return { g, full: !c, part: !seen.has(c), patch }; };
    if (both?.one) { const x = look(both.one(st)); return x.full ? { full: x } : x.part ? { part: x } : {}; }
    const rope = ROPES.has(key), deg = key === "jAng" || key === "kPos" || key === "ext.J.ang", kN = key === "T0" || key === "T02", D = defaults(st.sys);
    const list = rope && !(Array.isArray(st[key]) && st[key].length), bd = BOUND()[key];
    /* a part with no section, a field with nothing in it: as in the default rig */
    if (list) { const x = look({ [key]: D[key] || [{ mat: "dyn", len: "10" }] }); return x.full ? { full: x } : x.part ? { part: x } : {}; }
    let cur = both ? both.cur(st) : at(st, key), start = null;
    const patchOf = v => both ? both.patch(st, v) : rope ? ropePatch(st, key, v) : valuePatch(st, key, put(v, kN ? 2 : deg ? 0 : 2));
    if (!Number.isFinite(cur)) { cur = start = Number.isFinite(at(D, key)) ? at(D, key) : bd?.[0] ?? 0; }
    const allowed = v => (SIGNED.has(key) || v >= (rope && key !== "base" && key !== "base2" ? LIMITS.ROPE_MIN : 0)) && (!bd || v >= bd[0] && v <= bd[1]);
    const out = {}, take = (kind, v, x = look(patchOf(v))) => { if (x.full && kind === "part") take("full", v, x); if (x[kind] && !out[kind]) out[kind] = { ...x, v, size: start === null ? Math.abs(v - cur) / Math.max(1, Math.abs(cur)) : 0 }; };
    const first = start !== null ? start : bd && cur < bd[0] ? bd[0] : bd && cur > bd[1] ? bd[1] : null;
    if (first !== null) { const x = look(patchOf(first)); take("full", first, x); take("part", first, x); if (out.full) return out; cur = first; }
    const steps = deg ? [...(key === "jAng" && cur ? [Math.abs(cur)] : []), ...Array.from({ length: 36 }, (_, i) => 5 * (i + 1))] : kN ? [0.1, 0.2, 0.3, 0.5, 0.8, 1, 1.5, 2, 3, 4, 6, 10] : [...new Set([...STEPS, ...hints(st, key, cur, D)])].sort((a, b) => a - b);
    const far = deg || kN ? Infinity : Math.max(100, 1.5 * Math.abs(cur) + (num(st.H) || 0));
    let prev = 0;
    for (const d of steps) {
      if (d > far) break;
      for (const sg of key === "jAng" && d === Math.abs(cur) ? [-Math.sign(cur) || 1] : [1, -1]) {
        const v = cur + sg * d;
        if (!allowed(v)) continue;
        const x = look(patchOf(v));
        for (const kind of ["full", "part"]) if (x[kind] && !out[kind]) {
          /* the nearest value that works, between the last step that did not and this one, on a round step (0,5 m, 5°, 0,05 kN) */
          const ok = w => allowed(w) && look(patchOf(w))[kind];
          let lo = prev, hi = d;
          if (!deg) for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; if (ok(cur + sg * m)) hi = m; else lo = m; }
          const q = deg ? 5 : kN ? 0.05 : both === BOTH.tri ? 1 : 0.5, w = cur + sg * hi, r = +((sg > 0 ? Math.ceil(w / q - 1e-9) : Math.floor(w / q + 1e-9)) * q).toFixed(2);
          take(kind, !deg && Math.abs(r - cur) <= d + q && ok(r) ? r : v);
        }
      }
      if (out.full) break;
      prev = d;
    }
    return out;
  }
  function fixes(st, g0 = geometry(st), most = 5) {
    if (!g0.errors.length) return [];
    const out = [];
    /* the ways out of the errors of s; deeper only the first one is looked for */
    const ways = (s, g, seen, depth) => {
      const list = [], here = new Set([...seen, codeOf(g)]);
      for (const [rank, key] of [...new Set(g.keys || [])].filter(k => FIX[k] || BOTH[k]).entries()) {
        const x = nearest(s, key, here), grade = (n, size) => 10 * n + 0.6 * rank + 0.8 * Math.min(size || 0, 3), two = BOTH[key]?.two ? 1 : 0;
        if (x.full) list.push({ patch: x.full.patch, n: 1 + two, grade: grade(1 + two, x.full.size), key });
        else if (x.part && depth < 4) {
          const next = ways({ ...s, ...x.part.patch }, x.part.g, here, depth + 1)[0];
          if (next) list.push({ patch: { ...x.part.patch, ...next.patch }, n: next.n + 1 + two, grade: grade(next.n + 1 + two, x.part.size), key });
        }
        if (depth && list.length) break;
      }
      return list.sort((a, b) => a.grade - b.grade);
    };
    const seen = new Set();
    const push = (patch, key, text) => {
      const ch = describe(st, patch), id = text || ch.map(c => c.text).join();
      if (!id || seen.has(id) || geometry({ ...st, ...patch }).errors.length) return;
      seen.add(id);
      const c = ch.find(x => x.key === key) || key && ch[0] || {};
      out.push({ key: c.key || key, name: c.name || text, unit: c.unit || "", from: c.from, to: c.to, patch, n: ch.length || 1, changes: ch, text: text || ch.map(x => x.text).join("; ") });
    };
    /* a jump rope nearly as long as the exit is high or an anchor under the ground mends the geometry and not the jump: only if there is nothing else */
    /* an anchor moved to where no one would put it: far above the exit, far aside or back into the wall */
    const farAnchor = w => Object.keys(w.patch).some(k => { const a = num(st[k]), b = num(w.patch[k]), H = num(st.H) || 50; return Number.isFinite(b) && (/^(hA|hBa|sH)$/.test(k) ? b > Math.max(H / 2, a || 0) : /^(hB|hB2|hC)$/.test(k) ? b < Math.min(-H / 3, Number.isFinite(a) ? a : 0) : k === "sSide" ? b > Math.max(H / 2, a || 0) : k === "sAlong" ? b < Math.min(-H / 5, Number.isFinite(a) ? a : 0) : false); });
    const every = ways(st, g0, new Set(), 0), near = every.filter(w => !farAnchor(w)), all = near.length ? near : every, wild = w => ("jump" in w.patch) && jumpLen({ ...st, ...w.patch }) > Math.max(jumpLen(st), 0.8 * num({ ...st, ...w.patch }.H)) || (geometry({ ...st, ...w.patch }).warn || []).length > 0, sane = all.filter(w => !wild(w));
    for (const w of sane.length > 1 ? sane : all) push(w.patch, w.key, BOTH[w.key]?.one && w.n === 1 ? BOTH[w.key].text() : "");
    out.sort((a, b) => a.n - b.n);
    out.length = Math.min(out.length, most);
    /* the last way: the default rig, for this exit; not where one field alone is out of its range (the weight, the height…) */
    if (!out.length || out.length < 3 && !out.some(w => w.changes.length === 1 && /^(mass|H|runup|T0|T02)$/.test(w.key))) {
      const D = defaults(st.sys), H = num(st.H), d0 = scaleTo(D, H >= LIMITS.H_MIN && H <= LIMITS.H_MAX ? H : num(D.H)), d = geometry(d0).errors.length ? D : d0;
      const keep = new Set(["sys", "v", "adv", "webs", "allw", "needN", "needNp", "needF", "needFp", "medusa", "medusaD", "runup", "track", "glideKind", "glide"]), patch = Object.fromEntries(Object.entries(d).filter(([k]) => !keep.has(k) && (k !== "mass" || !(num(st.mass) >= LIMITS.MASS_MIN && num(st.mass) <= LIMITS.MASS_MAX))));
      if (!(num(st.runup) >= 0 && num(st.runup) <= LIMITS.RUNUP_MAX)) patch.runup = D.runup;
      push(patch, "", ru("Взять стандартную навеску под экзит {0} м", fmt(num(d.H), 0)));
    }
    return out;
  }
  /* the whole rig for another height of the exit (user, 19.12.2026): every length and distance in proportion; the materials, the tensions,
     the angles and the sling under the pulley stay */
  const LENGTHS = ["AB", "AB2", "hA", "hBa", "hB", "hB2", "EA", "EB", "dist", "up", "wt", "sAlong", "sSide", "sH", "hC", "BB", "wB1", "wB2", "yA", "dAh", "dAy", "span"];
  function scaleTo(st, H) {
    const k = H / num(st.H), out = { ...st, H: put(H) };
    if (!(k > 0) || !Number.isFinite(k)) return st;
    const by = v => Number.isFinite(num(v)) ? put(num(v) * k) : v;
    for (const f of LENGTHS) if (st[f] !== undefined) out[f] = by(st[f]);
    for (const p of ROPES) if (Array.isArray(st[p])) out[p] = st[p].map(t => ({ ...t, len: by(t.len) }));
    if (st.ext) out.ext = Object.fromEntries(Object.entries(st.ext).map(([n, e]) => [n, e && { ...e, len: by(e.len), ...(e.side !== undefined ? { side: by(e.side) } : {}) }]));
    return out;
  }
  /* first root of a rising f on [lo, hi], scanning */
  function solve(f, lo, hi) {
    let a = lo, fa = f(a);
    if (fa >= 0) return null;
    for (let i = 1; i <= 200; i++) {
      let b = lo + (hi - lo) * i / 200; const fb = f(b);
      if (fb >= 0) { for (let k = 0; k < 50; k++) { const c = (a + b) / 2; if (f(c) >= 0) b = c; else a = c; } return a; }
      a = b;
    }
    return null;
  }
  /* the far anchor of an extension: the rope turns by `ang` degrees at the redirect, downwards in the vertical plane of the rope */
  function farAnchor(R, from, ang, L) {
    const out = unit(sub(R, from)), hor = Math.hypot(out[0], out[1]), phi = Math.atan2(out[2], hor) - ang * Math.PI / 180;
    const uh = hor > 1e-6 ? [out[0] / hor, out[1] / hor] : [1, 0];
    return [R[0] + L * Math.cos(phi) * uh[0], R[1] + L * Math.cos(phi) * uh[1], R[2] + L * Math.sin(phi)];
  }
  /* the far anchor and the length of an extension. Of the pendulum it may stand on the ground under the anchor or at the exit, so many
     metres aside of the plane of the jump (user, 18.12.2026: not in the plane of the jump, where the jumper meets it);
     side: plus to the right looking along the jump. The length follows */
  function extFar(st, key, R, from, H) {
    const e = st.ext?.[key];
    if (!e) return null;
    if (key === "P" && e.at) { const far = e.at === "exit" ? [num(e.side) || 0, 0, 0] : [R[0] + (num(e.side) || 0), R[1], -H]; return { far, len: len(sub(far, R)) }; }
    return num(e.len) > 0 ? { far: farAnchor(R, from, num(e.ang) || 0, num(e.len)), len: num(e.len) } : null;
  }
  /* the efficiency of Petzl is taken for a turn of 360° (user, 15.12.2026); every pulley, the redirects of the extensions too,
     is a slightly worn Petzl Tandem Speed, not to be changed on the page (user, 15.12.2026) */
  /* the extension of the jump rope when the page has none yet: 25 m of dynamic rope, level, across the base towards the wall */
  const JX_DEF = { mat: "dyn", len: "25", ang: "90", az: "90", across: true };
  /* the efficiency of a pulley is given for 180° (PHYSICS.md); the angle in the model is how far the rope turns. 2π here until 23.12.2026
     made a pulley 0,92 at 180° (review 23.12.2026) */
  /* the efficiency of a pulley is given for 180°, as the makers measure it (PHYSICS.md «КПД блочка», user 23.12.2026); μ only carries it to the
     engine, which turns it into the loss of a wheel by the force on its axle (engine.js wheel). 2π here until 23.12.2026 made a pulley 0,92 at 180° */
  const muPulley = () => -Math.log(PULLEY.eta) / Math.PI;

  /* ---------- the model of one situation ---------- */
  /* sc: { share: 0.5 (two equal contours, one counted) | 1, contours: 1 | 2, breaks, v0: m/s along the jump, h, frames, tEnd } */
  function config(st, g, sc = {}) {
    const mass = num(st.mass), share = g.spider ? 1 : sc.share ?? 0.5, stiff = sc.stiff || 1, T0 = num(st.T0) * (sc.pre || 1);
    const ext = (key, R, from) => {
      const x = extFar(st, key, R, from, g.H);
      if (!x) return null;
      return { far: x.far, tramos: tramos([{ mat: st.ext[key].mat, len: String(x.len) }]), mu: muPulley() };
    };
    const knot = st.att === "knot" || st.att === "jx";
    const one = () => {
      if (g.pendulum) {
        const ct = { anchor: g.A, jump: { tramos: tramos(resolve(st).jump) }, ext: ext("P", g.A, g.E) };
        if (stiff !== 1) for (const t of ct.jump.tramos) t.mat = scaled(t.key, stiff);
        return ct;
      }
      if (g.spider) {
        const fill = (list, L) => { const l = list.map(t => ({ ...t })), o = l.slice(0, -1).reduce((a, t) => a + (num(t.len) || 0), 0); l[l.length - 1].len = String(Math.max(0.5, L - o)); return tramos(l); };
        const ct = { spider: { pairs: [{ A: g.A, B: g.B, Q: g.Q1, T0, tramos: fill(st.base, len(sub(g.B, g.A))) }, { A: g.A2, B: g.B2, Q: g.Q2, T0: num(st.T02) * (sc.pre || 1), tramos: fill(st.base2, len(sub(g.B2, g.A2))) }],
          R: g.P0, sling: { len: g.span / 2, mat: mat(st.spiderDyn ? "dyn" : "hmpe"), rigid: !st.spiderDyn }, ringMass: 0.15 }, pulley: { mass: PULLEY.mass, mu: muPulley() }, jump: { tramos: tramos(st.jump) } };
        if (stiff !== 1) for (const part of [...ct.spider.pairs.map(p => p.tramos), ct.jump.tramos]) for (const t of part) t.mat = scaled(t.key, stiff);
        return ct;
      }
      if (g.polish) {
        /* the jump rope on a pulley rolling on the secondary, or tied to it with a knot, or a knot with a pulley and the extension (18.12.2026) */
        const ct = { polish: { A: g.A, B: g.B, C: g.polish.C, Q: g.polish.Q, R: g.polish.R, T0, tramos: baseTramos(st, g), sec: tramos(st.sec) }, pulley: { mass: PULLEY.mass, mu: muPulley() }, jump: { tramos: tramos(st.jump) },
          knot, rMass: st.att === "jx" ? PULLEY.mass + 0.1 : knot ? 0.1 : PULLEY.mass };
        if (g.jx) ct.jext = { far: g.jx.far, tramos: tramos([{ mat: (st.ext.J || JX_DEF).mat, len: String(g.jx.len) }]), mu: muPulley() };
        if (stiff !== 1) for (const part of [ct.polish.tramos, ct.polish.sec, ct.jump.tramos]) for (const t of part) t.mat = scaled(t.key, stiff);
        return ct;
      }
      if (g.skate) {
        const l = st.base.map(t => ({ ...t })), o = l.slice(0, -1).reduce((a, t) => a + (num(t.len) || 0), 0); l[l.length - 1].len = String(Math.max(0.5, g.skate.ropeLen - o));
        /* the pretension of wallRisk is here how high the block was hauled, a third as uncertain */
        const ct = { skate: { A: g.A, N: g.B, P: g.P0, weight: g.skate.weight, ln: g.skate.ln, knot: g.skate.knot, T0: g.skate.T0 * (sc.pre || 1), up: g.up * (g.skate.knot ? 1 : 1 + ((sc.pre || 1) - 1) / 3), tramos: tramos(l) }, leg: g.skate.leg, pulley: { mass: PULLEY.mass, mu: muPulley() }, jump: { tramos: tramos(st.jump) } };
        if (stiff !== 1) for (const part of [ct.skate.tramos, ct.jump.tramos]) for (const t of part) t.mat = scaled(t.key, stiff);
        return ct;
      }
      if (g.block) {
        const fill = (list, L) => { const l = list.map(t => ({ ...t })), o = l.slice(0, -1).reduce((a, t) => a + (num(t.len) || 0), 0); l[l.length - 1].len = String(Math.max(0.5, L - o)); return tramos(l); };
        const ct = { block: { A: g.A, N: g.B, P: g.P0, T0, up: fill(st.base, g.up), low: fill(st.stop, g.stopLen) }, pulley: { mass: PULLEY.mass, mu: muPulley() }, jump: { tramos: tramos(st.jump) } };
        if (stiff !== 1) for (const part of [ct.block.up, ct.block.low, ct.jump.tramos]) for (const t of part) t.mat = scaled(t.key, stiff);
        return ct;
      }
      const ct = {
        base: { A: g.A, B: g.B, T0, tramos: baseTramos(st, g), extA: ext("A", g.A, g.B), extB: ext("B", g.B, g.A) },
        pulley: { mass: st.att === "jx" ? PULLEY.mass + 0.1 : knot ? 0.1 : PULLEY.mass, mu: muPulley() }, pulleyAt: g.tP, held: !!g.held, knot,
        jump: { tramos: tramos(st.jump) },
      };
      if (g.jx) ct.jext = { far: g.jx.far, tramos: tramos([{ mat: (st.ext.J || JX_DEF).mat, len: String(g.jx.len) }]), mu: muPulley() };
      if (hasStop(st)) {
        /* fitted: the last tramo is what is left of the length */
        let stopT = st.stop;
        if (st.stopAuto) { stopT = (st.stop?.length ? st.stop : [{ mat: "static", len: "" }]).map(t => ({ ...t })); const others = stopT.slice(0, -1).reduce((a, t) => a + (num(t.len) || 0), 0); stopT[stopT.length - 1].len = String(Math.max(0.5, g.stopLen - others)); }
        ct.leg = legOf(st);
        ct.stop = { S: g.S, tramos: tramos(stopT), ext: ext("S", g.S, g.P0) };
      }
      if (stiff !== 1) for (const part of [ct.base.tramos, ct.jump.tramos, ct.stop?.tramos || []]) for (const t of part) t.mat = scaled(t.key, stiff);
      return ct;
    };
    const contours = Array.from({ length: g.spider ? 1 : sc.contours || 1 }, one);
    const Lgeom = g.Lj + Math.max(0, g.P0[2]) + 5;
    /* long enough for the free fall (with the air), the catch and one whole swing back to the wall (15.12.2026: before, 30 s at most,
       which a jump from 300 m spends before its first swing is over) */
    const tEnd = sc.tEnd || Math.min(150, fallTime(g.Lj + 10, mass, CDA) + 1.15 * 2 * Math.PI * Math.sqrt(Lgeom / G) + 2);
    const v = sc.v0 || 0;
    return {
      mass: mass * share, cda: ((sc.cda ?? CDA) + (st.medusa ? medusaArea(num(st.medusaD) || 1) : 0)) * share, H: g.H, bodyLow: LOW,
      start: mul(g.n, 0.3), v0: [g.n[0] * v, g.n[1] * v, 0], wall: { at: [0, 0], n: g.n.slice(0, 2) }, wind: windOf(st, g), lift: (sc.lift || 0) * share,
      h: sc.h || 1, hk: HK[st.sys] || null, frames: !!sc.frames, tEnd, breaks: sc.breaks || [], contours,
    };
  }
  /* a counted rig in the language set now: the names of the runs and the remarks (the numbers stay) */
  function relabel(st, out) {
    if (!out || out.errors) return out;
    const by = Object.fromEntries(situations(st).map(s => [s.id, s]));
    for (const r of out.runs) { const s = by[r.id]; if (s) { r.name = s.name; r.what = s.what; } }
    out.runup.name = runupName(st);
    for (const r of out.runs) if (r.id === "track") r.name = trackName(st);
    out.rate = rate(st, out);
    return out;
  }
  /* the speed of the run-up: 0 is 0, an empty field the usual 3 m/s (review 23.12.2026: 0 became 3) */
  const runupOf = st => { const v = num(st.runup); return v >= 0 ? v : 3; };
  const runupName = st => ru("Разбег {0} м/с", fmt(runupOf(st), 1));
  /* time to fall h metres from rest with the air: v_t·acosh(e^(g·h/v_t²))/g */
  const fallTime = (h, m, cda) => { const vt = Math.sqrt(2 * m * G / (1.2 * cda)); return vt / G * Math.acosh(Math.exp(Math.min(50, G * h / (vt * vt)))); };
  /* the base fills the distance between the anchors: the last tramo is what is left */
  function baseTramos(st, g) {
    const AB = len(sub(g.B, g.A)), list = st.base.map(t => ({ ...t }));
    const others = list.slice(0, -1).reduce((s, t) => s + (num(t.len) || 0), 0);
    list[list.length - 1].len = String(Math.max(0.5, AB - others));
    return tramos(list);
  }
  /* a stiffer or softer copy of a material: strain divided by k */
  function scaled(key, k) {
    const id = key + "*" + k.toFixed(3);
    if (!cache.has(id)) { const d = matDef(key); cache.set(id, RJE.material({ ...d, pts: d.pts.map(([f, e]) => [f, e / k]) })); }
    return cache.get(id);
  }

  /* ---------- the situations ---------- */
  /* from the pulley to the knot of the stopper and the jump rope, m (user, 18.12.2026: 0,2 by default, up to 2 advised if the stopper
     crosses the bases); a rig saved before has none */
  const LEG = 0.2, LEG_TIP = 2, legOf = st => String(st.leg ?? "").trim() === "" ? LEG : num(st.leg);
  const hasStop = st => st.sys === "i" && st.att !== "knot" && st.att !== "jx";
  function situations(st) {
    /* A-bases: the whole rig at once, so a failure is one part: one base or one jump rope (user, 15.12.2026). A broken sling of the spider is
       not counted (user, 19.12.2026): its pulley lets go of the base, the same as if that base broke; G and the ground came out the same
       within 2 %, the loads not larger than with the broken base */
    if (st.sys === "a") return [
      { id: "normal", name: ru("Обычный прыжок"), frames: true, normal: true },
      { id: "b1", name: ru("Обрыв базы 1"), what: ru("одна из двух баз 1 рвётся в начале подхвата"), breaks: [{ contour: 0, group: "base" }], frames: true },
      { id: "b2", name: ru("Обрыв базы 2"), what: ru("одна из двух баз 2 рвётся в начале подхвата"), breaks: [{ contour: 2, group: "base2" }], frames: true },
      { id: "j", name: ru("Обрыв прыжковой"), what: ru("одна из двух прыжковых рвётся в начале подхвата"), breaks: [{ contour: 0, group: "jump" }], frames: true },
    ];
    const out = [
      { id: "normal", name: ru("Обычный прыжок"), share: 0.5, frames: true, normal: true },
      { id: "one", name: ru("Обрыв контура"), what: st.sys === "p" ? ru("одна из двух прыжковых рвётся в начале подхвата") : SKT(st.sys) ? ru("верёвка скейтблока или прыжковая одного контура рвётся в начале подхвата") : BLK(st.sys) ? ru("верхняя или нижняя полубаза или прыжковая одного контура рвётся в начале подхвата") : st.sys === "pl" ? ru("основная база, вторичная или прыжковая одного контура рвётся в начале подхвата") : ru("база, прыжковая или её удлинение одного контура рвётся в начале подхвата"), share: 1, frames: true },
    ];
    if (hasStop(st)) out.push({ id: "stop", name: ru("Обрыв стоповой"), what: ru("блочок второго контура свободно едет по базе"), share: 1, contours: 2, breaks: [{ contour: 1, group: "stop" }, { contour: 1, group: "extS" }], frames: true });
    return out;
  }
  /* one model run, reduced to what the page shows */
  function count(st, g, sc, prepared) {
    const cfg = config(st, g, sc), r = RJE.run(cfg, prepared), m = num(st.mass);
    /* forces are per rope: a contour has one rope of each part */
    const ropes = {};
    for (const [k, v] of Object.entries(r.peaks)) ropes[k] = v / 1000;
    return {
      id: sc.id, name: sc.name, what: sc.what, normal: !!sc.normal, share: g.spider ? 1 : sc.share ?? 0.5,
      G: r.peakG, onset: r.onset, steep: r.steepest, freeFall: r.freeFall, taut: r.taut, tPeak: r.tPeak,
      low: -r.lowZ, clear: r.clearance, lowAt: r.lowAt, tLow: r.tLow,
      ropes, anchors: Object.fromEntries(Object.entries(r.anchors).map(([k, v]) => [k, v / 1000])), pulley: r.pulley / 1000, ...(r.pulleyA ? { pulleyA: r.pulleyA / 1000, pulleyP: r.pulleyP / 1000 } : {}), ...(r.pulleyQ ? { pulleyQ: r.pulleyQ / 1000, pulleyR: r.pulleyR / 1000 } : {}),
      wall: r.wallMin, wallV: r.wallV, wallT: r.wallT,
      series: r.series, frames: r.frames, rest: r.rest, ms: r.ms, blowup: !!r.blowup, knots: Math.min(Infinity, ...r.knots), knotsRest: Math.min(Infinity, ...r.knotsRest),
      kN: r.peakG * m * G / 1000, t1: r.t1, bungee: r.bungee || {},
      rq: r.rqGap === undefined ? null : { gap: r.rqGap, hit: r.rqHit || null }, setupPre: r.setupPre || 0, ...(r.knotTop !== undefined ? { knotTop: r.knotTop } : {}),
    };
  }

  /* ---------- everything for the page ---------- */
  function evaluate(st, progress = () => {}) {
    const g = geometry(st);
    if (g.errors.length) return { errors: g.errors, fixJump: g.fixJump, bad: g.bad, keys: g.keys };
    const list = jumpsOf(st), prepared = RJE.prepare(config(st, g, { h: 1 }));
    return join(st, list.map((sc, i) => { const r = count(st, g, sc, prepared); if (i < list.length - 1) progress(i + 1, r); return r; }));
  }
  /* the same in parts, for several Workers at once (19.12.2026): the jumps do not depend on each other. jumpsOf: the normal jump, the failures
     and the run-up, the last; runOf: one of them; join: the result from all of them, in their order */
  /* the whole fall (user, 20.12.2026): from the exit to the lowest point of the jump, of the same point of the body as the free fall;
     low is 1.5 m more, down to the feet */
  const fallOf = r => r.low - LOW;
  /* the width of the pendulum (user, 20.12.2026): straight from the point of the catch (taut, where the rope begins to hold) to the farthest point of
     the path after it. side: its horizontal part, t: when, open: the count ended while the jumper was still going away. null without frames or
     without a catch. The frames stand 0,04 s apart, later 0,2 s: a parabola through three of them gives the largest distance */
  function swingOf(r) {
    const F = r.frames || [], T = r.taut, k = T == null ? -1 : F.findIndex(f => f.t >= T);
    if (k < 1) return null;
    const a = F[k - 1], b = F[k], u = (T - a.t) / (b.t - a.t || 1), P = a.J.map((v, i) => v + (b.J[i] - v) * u), far = F.slice(k).map(f => Math.hypot(...f.J.map((v, i) => v - P[i])));
    const i = far.indexOf(Math.max(...far)), f = F[k + i], out = { w: far[i], side: Math.hypot(f.J[0] - P[0], f.J[1] - P[1]), t: f.t, open: i === far.length - 1 };
    if (i > 0 && !out.open) {
      const g = F[k + i - 1], h = F[k + i + 1], x1 = g.t - f.t, x2 = h.t - f.t, y1 = far[i - 1] - far[i], y2 = far[i + 1] - far[i], A = (y1 / x1 - y2 / x2) / (x1 - x2), B = y1 / x1 - A * x1;
      if (A < 0) { const x = Math.max(x1, Math.min(x2, -B / 2 / A)); out.w += A * x * x + B * x; out.t += x; }
    }
    return out;
  }
  /* tracking starts with the push of the run-up (GPS: 2 to 4 m/s at the exit); the rope adds drag and no lift, so the glide with it is lower.
     The run-up stays last: count() takes it apart from the others */
  const jumpsOf = st => [...situations(st), ...(st.track ? [{ ...situations(st)[0], id: "track", name: trackName(st), normal: false, v0: runupOf(st), lift: glideOf(st) * cdaOf(glideOf(st)), cda: cdaOf(glideOf(st)) + CDA - PH.BODY_FREE }] : []),
    { id: "runup", name: runupName(st), share: 0.5, v0: runupOf(st), h: 1, frames: true }];
  /* tracking (user, 21.12.2026): the glide ratio of the jumper, typed or one of three means */
  const GLIDES = { none: PH.TRACK[0][0], suit: PH.TRACK[1][0], wing: PH.TRACK[2][0] };
  const glideOf = st => { const v = num(st.glide); return v >= 0 ? Math.min(4, v) : GLIDES[st.glideKind] ?? GLIDES.none; };
  /* the drag area without a rope for a glide ratio: between the means of PHYS.TRACK, the same beyond them */
  function cdaOf(k) {
    const P = [[0, PH.BODY_FREE], ...PH.TRACK];
    for (let i = 1; i < P.length; i++) if (k <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (k - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
    return P[P.length - 1][1];
  }
  const trackName = st => ru("Прыжок с тречкой, качество {0}", fmt(glideOf(st), 1));
  /* the wind at the exit (user, 21.12.2026): m/s and the direction it blows to, degrees from the line out of the wall, turning with the wall;
     0° is from the exit out, 90° along the wall to the left of one looking out */
  function windOf(st, g) {
    const v = num(st.windV); if (!(v > 0) || !g.n) return [0, 0, 0];
    const a = (num(st.windDir) || 0) * Math.PI / 180, n = g.n, l = [-n[1], n[0]];
    return [v * (Math.cos(a) * n[0] + Math.sin(a) * l[0]), v * (Math.cos(a) * n[1] + Math.sin(a) * l[1]), 0];
  }
  const runOf = (st, i) => count(st, geometry(st), jumpsOf(st)[i]);
  function join(st, all) {
    const out = { g: { ...geometry(st) }, runs: all.slice(0, -1), runup: all[all.length - 1] };
    out.rate = rate(st, out);
    return out;
  }

  /* ---------- limits ---------- */
  /* level: 0 fine, 1 yellow, 2 a hard catch / fix it, 3 red */
  /* PARTS is made at load: its texts are marked ruN and translated here, where the name is used */
  const partName = (st, g) => { const t = st.sys === "a" ? { base: ruN("База 1"), base2: ruN("База 2"), sling: ruN("Стропа паука"), jump: ruN("Прыжковая") }[g] : SKT(st.sys) && g === "base" ? ruN("Верёвка скейтблока") : BLK(st.sys) && g === "base" ? ruN("Верхняя полубаза") : BLK(st.sys) && g === "stop" ? ruN("Нижняя полубаза") : PARTS[g]; return t === undefined ? t : ru(t); };
  const PARTS = { sec: ruN("Вторичная база"), extJ: ruN("Удлинение прыжковой"), base2: ruN("База 2"), sling: ruN("Стропа паука"), base: ruN("База"), jump: ruN("Прыжковая"), stop: ruN("Стоповая"), extA: ruN("Удлинение базы у A"), extB: ruN("Удлинение базы у B"), extS: ruN("Удлинение стоповой"), extP: ruN("Удлинение прыжковой"), leg: ruN("Стропа от блочка до узла") };
  function strength(st, group) {
    /* a rigid spider: Dynema slings (an estimate); a dynamic one: its rope (user, 16.12.2026) */
    if (group === "leg") return SPAN_SLING.mbs;
    if (group === "sling") return st.spiderDyn ? matDef("dyn").mbs : SPAN_SLING.mbs;
    const list = group === "base" ? st.base : group === "base2" ? st.base2 : group === "jump" ? st.jump : group === "stop" ? st.stop : group === "sec" ? st.sec : [st.ext[group.slice(3)] || (group === "extJ" ? JX_DEF : {})];
    /* the weakest tramo of the part; a bungee counts with its backup */
    let mbs = Infinity;
    for (const t of list) if (t.mat) { const d = matDef(t.mat); mbs = Math.min(mbs, d.kind === "bun" ? Math.max(d.mbs, matDef(list.find(q => !q.mat.startsWith("bun:"))?.mat || "static").mbs) : d.mbs); }
    return Number.isFinite(mbs) ? mbs : 20;
  }
  /* why a warning is shown, in one line (user, 15.12.2026) */
  const WHY = {
    jerk: ruN("чем сильнее рывок, тем больше нагрузка на спину, шею и обвязку."),
    onset: ruN("резкий рост тело переносит хуже той же перегрузки, набранной плавно."),
    ground: ruN("глубина зависит от натяжения, веса и состояния верёвок, нужен запас на их разброс и на неточность расчёта."),
    margin: ruN("узлы, износ и перегибы снижают прочность верёвок и анкеров, запас это покрывает."),
    fail: ruN("если одна часть порвётся, её нагрузка перейдёт на оставшиеся."),
    pulley: ruN("выше рабочей нагрузки производитель блочок не допускает."),
    knot: ruN("узел останавливает блочок, и рывок приходит резко."),
    stoplen: ruN("прыгун подходит к стене или к земле, а длина стоповой — первое, что поправляют."),
    lower: ruN("спуск по базе — обычный способ снять прыгуна после прыжка."),
  };
  function rate(st, out) {
    /* the jump with tracking is planned: it is held to the limits of a normal jump, not of a failure (review 23.12.2026) */
    const normal = out.runs[0], track = out.runs.find(r => r.id === "track"), fails = out.runs.filter(r => r !== normal && r !== track), H = out.g.H, needN = needOf(st, H), needF = needOf(st, H, true), [worst, need] = tightest(st, H, out.runs), issues = [], rows = [];
    const add = (level, title, text, todo, part, why) => issues.push({ level, title, text, todo, part, why: level && why ? ru(WHY[why]) : "" });
    /* the jumper */
    const g = normal.G, gl = g >= LIMITS.G[2] ? 3 : g >= LIMITS.G[1] ? 2 : g >= LIMITS.G[0] ? 1 : 0;
    const on = normal.onset, ol = on >= LIMITS.ONSET[1] ? 3 : on >= LIMITS.ONSET[0] ? 1 : 0;
    /* the ground */
    const cl = worst.clear < need ? 3 : 0, clN = normal.clear < needN ? 3 : 0;
    /* ropes, pulleys and anchors */
    /* the two contours of a run are the same parts: the larger of the two counts */
    const check = (run, sf) => {
      const by = new Map(), fail = sf === LIMITS.SF_FAIL, sfA = fail ? LIMITS.SF_ANCHOR_FAIL : LIMITS.SF_ANCHOR;
      const lv = (v, s, q = sf) => v > s / q[1] ? 3 : v > s / q[0] ? 1 : 0;
      const put = (name, load, mbs, extra = {}) => { const o = by.get(name); if (!o || load > o.load) by.set(name, { name, load, mbs, level: lv(load, mbs, extra.anchor ? sfA : sf), ...extra }); };
      for (const [k, v] of Object.entries(run.ropes)) { const group = k.split(" ")[0]; put(partName(st, group), v, strength(st, group), { part: group }); }
      const aName = k => st.sys === "a" ? ru("Анкер {0}", k) : SKT(st.sys) ? (k.startsWith("A") ? ru("Верхний анкер") : ru("Нижний анкер")) : BLK(st.sys) ? (k.startsWith("A") ? ru("Анкер верхней полубазы") : ru("Анкер нижней полубазы")) : k.startsWith("S") ? (st.sys === "pl" ? ru("Анкер вторичной") : ru("Анкер стоповой")) : k.startsWith("J") ? ru("Анкер удлинения прыжковой") : ru("Анкер {0}", k.split(" ")[0]);
      for (const [k, v] of Object.entries(run.anchors)) put(aName(k), v, ANCHOR, { anchor: true, at: k.split(" ")[0] });
      /* an anchor with an extension behind it is a redirect: both strands of the rope pull on its pulley, so it carries what the anchor does,
         up to twice the tension, and it has a working load of its own (user, 19.12.2026: are the forces multiplied at every pulley?) */
      for (const [k, v] of Object.entries(run.anchors)) { const at = k.split(" ")[0]; if (st.sys === "p" ? at === "A" && st.ext?.P : (st.sys === "h" || st.sys === "i") && /^[ABS]$/.test(at) && st.ext?.[at]) {
        const name = ru("Блочок на перенаправлении, {0}", aName(k).replace(/^./, c => c.toLowerCase())), w = PULLEY.wll, o = by.get(name);
        if (!o || v > o.load) by.set(name, { name, load: v, mbs: w, wll: true, level: fail ? (v > 2 * w ? 3 : v > w ? 1 : 0) : (v > w ? 3 : v > w / 2 ? 1 : 0) });
      } }
      /* the pulley has a working load, not a breaking strength: up to half of it fine, above it red; after a failure twice it is red */
      if (st.sys !== "p" && (st.att !== "knot" || st.sys === "pl")) {
        const w = PULLEY.wll;
        const pn = BLK(st.sys) ? ru("Блок") : st.sys === "a" ? ru("Блочок паука") : st.sys === "pl" ? (st.att === "knot" ? ru("Блочок на основной") : st.att === "jx" ? ru("Блочки на основной и на узле") : ru("Блочки на основной и вторичной")) : st.att === "jx" ? ru("Блочок на узле") : ru("Блочок на базе");
        /* the skate block has two, and the upper one carries two strands of the rope: each with its own load (user, 19.12.2026) */
        /* the Polish rig with the jump rope knotted: R is the knot, only Q is a pulley (review 23.12.2026: it took the larger of the two) */
        const one = st.sys === "pl" && st.att === "knot" ? run.pulleyQ ?? run.pulley : run.pulley;
        for (const [name, v] of SKT(st.sys) ? [[ru("Верхний блочок, у анкера A"), run.pulleyA ?? run.pulley], [ru("Блочок на блоке"), run.pulleyP ?? run.pulley]] : [[pn, one]])
          by.set(name, { name, load: v, mbs: w, wll: true, level: fail ? (v > 2 * w ? 3 : v > w ? 1 : 0) : (v > w ? 3 : v > w / 2 ? 1 : 0) });
      }
      return [...by.values()];
    };
    const both = (a, b) => { const m = new Map(a.map(x => [x.name, x])); for (const x of b) if (!m.has(x.name) || x.load > m.get(x.name).load) m.set(x.name, x); return [...m.values()]; };
    const gearN = track ? both(check(normal, LIMITS.SF), check(track, LIMITS.SF)) : check(normal, LIMITS.SF), gearF = fails.map(f => check(f, LIMITS.SF_FAIL));
    rows.push(...gearN.map((x, i) => ({ ...x, fail: Math.max(...gearF.map(l => l.find(y => y.name === x.name)?.load || 0)), failLevel: Math.max(0, ...gearF.map(l => l.find(y => y.name === x.name)?.level || 0)) })));

    if (gl) add(gl, gl === 3 ? ru("Рывок опасный") : gl === 2 ? ru("Жёсткий рывок") : ru("Рывок выше комфортного"),
      ru("На прыгуна приходит {0} G ({1} кН). Предел, который мы держим: {2} G, жёсткий рывок с {3}, опасный с {4}.", fmt(g), fmt(normal.kN), LIMITS.G[0], LIMITS.G[1], LIMITS.G[2]), "soft", undefined, "jerk");
    /* tracking and the run-up push the jumper away and change the catch: their jerk is held to the same limits (review 23.12.2026) */
    const gLevel = x => x >= LIMITS.G[2] ? 3 : x >= LIMITS.G[1] ? 2 : x >= LIMITS.G[0] ? 1 : 0;
    for (const x of [track, out.runup]) if (x && gLevel(x.G) > gl) add(gLevel(x.G), x === track ? ru("Рывок в прыжке с тречкой") : ru("Рывок в прыжке с разбегом"),
      ru("{0}: на прыгуна приходит {1} G ({2} кН), в обычном прыжке {3} G. Предел, который мы держим: {4} G, жёсткий рывок с {5}, опасный с {6}.", x.name, fmt(x.G), fmt(x.kN), fmt(g), LIMITS.G[0], LIMITS.G[1], LIMITS.G[2]), "soft", undefined, "jerk");
    if (ol) add(ol, ru("Перегрузка нарастает резко"), ru("От 1 G до пика {0} G/с, за {1} с. Жёлтая граница {2} G/с, красная {3}.", fmt(on), fmt(normal.tPeak - (normal.t1 ?? normal.taut ?? 0), 2), fmt(LIMITS.ONSET[0]), LIMITS.ONSET[1]), "soft", undefined, "onset");
    /* «hits the ground» only when it does; above the ground it is a small clearance (user, 19.12.2026) */
    const hitN = normal.clear < 0, hit = worst.clear < 0;
    if (clN) add(3, hitN ? ru("Прыгун ударится о землю") : ru("Мало запаса до земли"), hitN ? ru("Уже в обычном прыжке высоты не хватает на {0} м, а нужен запас не меньше {1} м.", fmt(-normal.clear), fmt(needN)) : ru("Низ тела проходит в {0} м над землёй уже в обычном прыжке, а нужно не меньше {1} м.", fmt(normal.clear), fmt(needN)), "shorter", undefined, "ground");
    const tr = worst === track;
    if (cl && (!clN || hit && !hitN)) add(3, hit ? (tr ? ru("В прыжке с тречкой прыгун ударится о землю") : ru("При обрыве прыгун ударится о землю")) : tr ? ru("Мало запаса до земли в прыжке с тречкой") : ru("Мало запаса до земли при обрыве"),
      hit ? ru("{0}: высоты не хватает на {1} м, а нужен запас не меньше {2} м.", worst.name, fmt(-worst.clear), fmt(need)) : ru("{0}: низ тела проходит в {1} м над землёй. Нужно не меньше {2} м ({3} % высоты, но не меньше {4} м).", worst.name, fmt(worst.clear), fmt(need), ...roomOf(st, !tr).reverse().map(v => fmt(v).replace(/[.,]0$/, ""))), "shorter", undefined, "ground");
    const badN = gearN.filter(x => x.level), badF = [];
    gearF.forEach((l, i) => l.forEach(x => { if (x.level === 3) badF.push({ ...x, run: fails[i].name }); }));
    for (const x of badN) add(x.level === 3 ? 2 : 1, x.wll ? ru("Блочок нагружен сильнее нормы") : ru("{0}: мало запаса прочности", x.name), x.wll ? ru("{0} кН на блочке при рабочей нагрузке {1} кН (Petzl Tandem Speed). Мы хотим не больше половины рабочей.", fmt(x.load), fmt(x.mbs, 0)) : ru("{0} кН при прочности {1} кН, запас {2} раза. В обычном прыжке нужен запас не меньше {3} раз, а меньше {4} раз уже опасно.", fmt(x.load), fmt(x.mbs, 0), fmt(x.mbs / x.load), fmt(x.anchor ? LIMITS.SF_ANCHOR[0] : LIMITS.SF[0]), fmt(x.anchor ? LIMITS.SF_ANCHOR[1] : LIMITS.SF[1])), x.anchor ? "anchor" : "gear", x.part || (x.at ? "@" + x.at : "pulley"), x.wll ? "pulley" : "margin");
    for (const x of badF) add(3, ru("{0}: может не выдержать обрыва", x.name), x.wll ? ru("{0}: {1} кН на блочке, больше двух рабочих нагрузок ({2} кН).", x.run, fmt(x.load), fmt(x.mbs, 0)) : ru("{0}: {1} кН при прочности {2} кН, запас {3} раза. После обрыва мы допускаем запас от {4} раз.", x.run, fmt(x.load), fmt(x.mbs, 0), fmt(x.mbs / x.load), fmt(x.anchor ? LIMITS.SF_ANCHOR_FAIL[1] : LIMITS.SF_FAIL[1])), "gear", x.part || (x.at ? "@" + x.at : "pulley"), "fail");
    /* a bungee stretched past the top of its working range (the "top" force of the highline data) */
    {
      const over = new Map();
      for (const run of out.runs) for (const [k, em] of Object.entries(run.bungee || {})) {
        const [group] = k.split(":"), t = (st[group] || []).find(t => t.mat.startsWith("bun:")), d = t && matDef(t.mat);
        if (!d?.top) continue;
        const pts = d.pts, top = d.top;
        let eTop = pts[pts.length - 1][1];
        for (let i = 1; i < pts.length; i++) if (pts[i][0] >= top) { const [f0, e0] = pts[i - 1], [f1, e1] = pts[i]; eTop = e0 + (e1 - e0) * (top - f0) / ((f1 - f0) || 1); break; }
        if (em > eTop && (!over.has(group) || em > over.get(group).em)) over.set(group, { em, eTop, run: run.name, name: d.name, normal: run === normal });
      }
      for (const [group, o] of over) add(o.normal ? 2 : 1, ru("{0}: банджи перерастянуто", partName(st, group)), ru("{0}: банджи «{1}» тянется на {2} %, а его рабочий ход — до {3} % ({4} кН). Почему предупреждаю: дальше банджи рвётся или теряет упругость, а весь рывок уходит в бэкап. Возьмите банджи длиннее или мощнее, или бэкап короче.", o.run, o.name, fmt(o.em * 100, 0), fmt(o.eTop * 100, 0), fmt(matDef((st[group].find(t => t.mat.startsWith("bun:"))).mat).top, 0)), "bungee", group);
    }
    /* the room under the jumper: too much of it means free fall left on the table */
    const spare = worst.clear - need;
    if (!cl && !clN && spare > Math.max(2, 0.08 * H)) add(0, ru("Есть запас до земли"), ru("При самом глубоком обрыве ({0}) до земли остаётся {1} м, нужно {2} м. Прыжковую можно удлинить и выиграть свободное падение.", worst.name.toLowerCase(), fmt(worst.clear), fmt(need)), "longer");
    /* a catch that starts early and is soft: stiffer ropes give more free fall for the same depth */
    const ffShare = normal.freeFall / Math.max(1, normal.low);
    if (!gl && !ol && g < 2.6 && ffShare < 0.45 && !cl) add(0, ru("Подхват ранний и мягкий"), ru("Свободное падение {0} м из {1} м общего, рывок {2} G. Верёвки тянутся больше, чем нужно: с более жёсткими можно падать свободно дольше в тех же пределах.", fmt(normal.freeFall), fmt(fallOf(normal)), fmt(g)), "stiffer");
    /* a knot between tramos stops a pulley: warn when the pulleys come near one (user, 15.12.2026) */
    const near = Math.min(...out.runs.map(r => r.knots));
    if (near < 10) add(1, ru("Блочки подходят к узлу"), near === normal.knots ? ru("Во время прыжка блочок подходит к узлу между секциями базы на {0} м (в обычном прыжке). Узел через блочок не проходит и остановит его рывком. Держите узлы дальше 10 м от хода блочков.", fmt(near)) : ru("Во время прыжка блочок подходит к узлу между секциями базы на {0} м (при обрыве). Узел через блочок не проходит и остановит его рывком. Держите узлы дальше 10 м от хода блочков.", fmt(near)), "knot", undefined, "knot");
    /* practice of the forum ropejumping.ru (user, 15.12.2026) */
    /* only when something is wrong with the loads or the path (user, 15.12.2026) */
    const nearWall = Math.max(LIMITS.WALL[0], LIMITS.WALL[1] * out.g.Lj), wallHit = normal.wall < nearWall, troubled = issues.some(i => i.level >= 1 && ["soft", "gear", "anchor", "shorter"].includes(i.todo)) || wallHit;
    /* any angle is allowed (user, 16.12.2026: the extension may go aside or diagonally); shown, not warned about */
    for (const w of out.g.warn || []) add(1, w.title, w.text, "under", w.id);
    /* the model could not bring the base to its tension: a tension close to the least its weight allows */
    /* the knot of the skate block against the pulley at the upper anchor: the block cannot go farther down */
    if (normal.knotTop !== undefined) {
      const runsK = [normal, ...fails].map(q => q.knotTop ?? Infinity), room = Math.min(...runsK), inJump = runsK[0] < 0.5, d = descent(st, out.g, normal);
      if (room < 0.5) add(inJump ? 3 : 1, ru("Узел скейтблока упирается в верхний блочок"), inJump ? ru("В прыжке блок опускается так далеко, что узел доходит до блочка у анкера A и останавливает верёвку рывком. Опустите блок ниже анкера A: до блочка узлу столько же, сколько от блока до анкера.") : ru("При обрыве узел доходит до блочка у анкера A и останавливает верёвку рывком. Опустите блок ниже анкера A."), "geom");
      else if (d?.stuck) add(1, ru("Прыгуна не спустить: мешает узел"), ru("Когда выдадите верёвку, узел упрётся в блочок у анкера A раньше, чем прыгун встанет на землю: не хватит {0} м. Опустите блок ниже анкера A, удлините прыжковую или уберите узел и повесьте на блок груз.", fmt(d.stuck)), "geom");
    }
    if (normal.setupPre > 0.05 && SKT(st.sys) && !knotted(st)) add(1, ru("Модель не нашла место блока"), ru("Блок не удалось подвесить в {0} м от верхнего анкера, ошибка {1} %. Цифрам прыжка верьте с осторожностью.", fmt(num(st.up)), fmt(normal.setupPre * 100, 0)), "geom");
    else if (normal.setupPre > 0.05 && st.sys !== "p") add(1, ru("Модель не натянула базу до заданного"), ru("Натяжение баз {0} кН близко к самому малому, какое бывает у такой базы от её веса: модель не смогла его подобрать, ошибка {1} %. Цифрам прыжка верьте с осторожностью.", fmt(num(st.T0), 2), fmt(normal.setupPre * 100, 0)), "geom");
    if (out.g.jx && out.g.jx.loadAng < 85) add(0, ru("Нагрузка на узел идёт наискось"), ru("В висе нагрузка на узел идёт под {0}° к базе, а не поперёк: по разные стороны узла база натянута по-разному. Нагрузки на базу и анкеры посчитаны с учётом этого.", fmt(out.g.jx.loadAng, 0)), "geom");
    if (st.att === "knot" && st.sys !== "p" && !BLK(st.sys) && !SKT(st.sys) && troubled) add(1, ru("Прыжковая привязана к базе узлом"), ru("Опытные роупджамперы так не делают: узел держит базу в одной точке, там она перегибается и мнётся, а прыжковая не катится и весь рывок приходит на короткий кусок базы. На блочке подхват мягче."), "knotbase");
    if (hasStop(st)) {
      const g0 = out.g, Lj = g0.Lj, k = g0.stopLen / Lj;
      /* in one plane with the base is fine, only not along it (user, 15.12.2026): the angle between the stopper, tight, and the base */
      if (g0.S && g0.tS !== null && g0.tS !== undefined) {
        const at = g0.A.map((v, k) => v + (g0.B[k] - v) * g0.tS), a = sub(at, g0.S), b = sub(g0.B, g0.A);
        const ang = Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (len(a) * len(b)))) * 180 / Math.PI;
        if (ang < STOP_ANGLE) add(1, ru("Стоповая почти вдоль базы"), ru("Натянутая стоповая идёт к базе под углом {0}°. Почему предупреждаю: почти параллельная стоповая в рывке ложится на базу, трётся о неё и может намотаться. Опустите анкер стоповой ниже или отнесите вдоль базы так, чтобы угол был хотя бы {1}°.", fmt(ang, 0), STOP_ANGLE), "stopside");
      }
      const hitGround = issues.some(i => i.todo === "shorter");
      if ((wallHit || hitGround) && H <= 50 && (k < STOP_RANGE[0] - 0.005 || k > STOP_RANGE[1] + 0.005)) add(1, ru("Стоповая {0} длины прыжковой", fmt(k, 2)), ru("На объектах до 50 м советуют стоповую в {0}–{1} длины прыжковой (форум ropejumping.ru).", fmt(STOP_RANGE[0]), fmt(STOP_RANGE[1])) + " " + (k < STOP_RANGE[0] ? ru("Короче — блочки останавливаются близко к экзиту, и обратный маятник несёт прыгуна к стене.") : ru("Длиннее — блочки дольше разгоняются по базе и сильнее дёргают стоповую, а прыгун падает ниже.")), "stoplen", undefined, "stoplen");
      if ((wallHit || hitGround) && H > 50 && g0.stopLen + Lj >= H) add(1, ru("Стоповая и прыжковая длиннее высоты"), ru("Стоповая {0} м и прыжковая {1} м вместе не меньше высоты экзита ({2} м). Выше 50 м советуют, чтобы их сумма была меньше высоты (форум ropejumping.ru).", fmt(g0.stopLen), fmt(Lj), fmt(H)), "stoplen", undefined, "stoplen");
      const down = lowering(st, g0, normal);
      if (down?.blocked) add(1, ru("При спуске блочки упрутся в узел"), ru("Чтобы спустить прыгуна по базе до земли, стоповую выдают, и блочки едут от {0} до {1} м от анкера A. На {2} м от анкера A узел между секциями базы: блочки в него упрутся. Соберите базу так, чтобы на этом участке не было узлов.", fmt(down.from), fmt(down.to), fmt(down.blocked)), "lower", undefined, "lower");
      else if (down && !down.reach) add(1, ru("По базе до земли не спустить"), ru("Если выдавать стоповую, у нижнего анкера ноги прыгуна будут в {0} м над землёй. Продумайте, как снимать прыгуна.", fmt(down.feetB)), "lower", undefined, "lower");
    }
    /* the Polish rig: the pulley of the jump rope should stay in the sag of the secondary or stop short of its end, not run into
       the knot at the pulley of the main base (user, 18.12.2026). A hit faster than RQ_HIT m/s is warned about */
    if (out.g.polish) {
      /* a hit counts when the pulley arrives at speed while the jump rope is loaded (RQ_HIT: 1 m/s, 1,5 G), or when the stop itself
         jerks the jumper by 1,5 G within 0,5 s; a pulley that rolls to the end while the jump rope is slack, as the jumper bounces up,
         is only reported (18.12.2026: in one plane it does so in every layout tried, at 0,3–0,6 G) */
      /* the force is of the counted part of the jumper: half of him in a normal jump (review 23.12.2026: divided by all of him, 1,5 G was 3) */
      const W = r => num(st.mass) * (r.share ?? 1) * G / 1000, gF = r => r.rq.hit.F / W(r), jerk = r => (r.rq.hit.after - r.rq.hit.F) / W(r);
      const hard = r => r.rq.hit.v >= RQ_HIT[0] && (gF(r) >= RQ_HIT[1] || jerk(r) >= RQ_HIT[1]);
      const at = out.runs.filter(r => r.rq?.hit).sort((a, b) => b.rq.hit.v * gF(b) - a.rq.hit.v * gF(a)), x = at.find(hard);
      if (x) add(1, ru("Блочок прыжковой бьёт в узел вторичной"), ru("{0}: через {1} с блочок прыжковой под нагрузкой {2} G влетает в узел у блочка основной со скоростью {3} м/с. Почему предупреждаю: удар блочка в узел дёргает прыгуна и бьёт по железу. Лучше, чтобы блочок оставался в провисе вторичной или не доезжал до её конца.", x.name, fmt(x.rq.hit.t, 1), fmt(gF(x), 1), fmt(x.rq.hit.v, 1)), "rq");
      else if (at.length) { const y = at[0]; add(0, ru("Блочок прыжковой доезжает до конца вторичной"), ru("{0}: через {1} с, когда прыгун подлетает вверх и прыжковая провисает, её блочок скатывается по вторичной до узла у блочка основной ({2} м/с, прыжковая почти не нагружена: {3} G). Ударом под нагрузкой мы считаем от {4} G.", y.name, fmt(y.rq.hit.t, 1), fmt(y.rq.hit.v, 1), fmt(gF(y), 1), fmt(RQ_HIT[1], 1)), "rq"); }
    }
    /* the secondary along the base rubs on it, as a stopper would */
    if (out.g.polish) {
      const g0 = out.g, a = sub(g0.polish.Q, g0.polish.C), b = sub(g0.B, g0.A);
      const ang = Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (len(a) * len(b)))) * 180 / Math.PI;
      if (ang < STOP_ANGLE) add(1, ru("Вторичная почти вдоль основной"), ru("Натянутая вторичная идёт к основной базе под углом {0}°. Почему предупреждаю: в рывке она ложится на основную, трётся о неё и может намотаться. Отнесите анкер вторичной в сторону.", fmt(ang, 0)), "stopside");
    }
    /* contacts of the ropes with each other and with the jumper, on every rig (user, 18.12.2026; before only the A-bases).
       The first contact of each pair; in the normal jump a warning, after a failure a note: then the ropes fall about anyway */
    const seen = new Set();
    out.runs.forEach((run, ri) => {
      run.contacts ||= contacts(run);
      for (const c of run.contacts) {
        const key = c.a + "|" + c.b;
        if (seen.has(key)) continue;
        seen.add(key);
        const A = partName(st, c.a) || c.a, B = c.b === "body" ? null : partName(st, c.b) || c.b;
        const title = B ? ru("{0} задевает: {1}", A, B.toLowerCase()) : ru("{0} задевает прыгуна", A);
        /* the stopper over the bases on inclined bases: a longer sling under the pulley takes it away (user, 18.12.2026) */
        const onBase = c.a === "base" && c.b === "stop" && hasStop(st), lg = legOf(st);
        const text = onBase ? ru("{0}: через {1} с после прыжка стоповая ложится на базу (место отмечено на сцене). Почему предупреждаю: в рывке верёвка по верёвке плавится и перетирается, а стоповая может захлестнуть базу. {2}", run.name, fmt(c.t, 1), lg < LEG_TIP ? ru("Увеличьте расстояние от блочка до узла стоповой и прыжковой, сейчас {0} м, вплоть до {1} м, или поставьте анкер стоповой ближе к A и ниже, под базу.", fmt(lg), fmt(LEG_TIP, 0)) : ru("От блочка до узла уже {0} м: опустите анкер стоповой ниже под базы или отнесите его в сторону.", fmt(lg)))
          : B ? ru("{0}: через {1} с после прыжка верёвки сходятся ближе {2} м (место отмечено на сцене). Почему предупреждаю: верёвка по верёвке в рывке плавится и перетирается, а петля может захлестнуть. Измените направление прыжка или передвиньте анкеры.", run.name, fmt(c.t, 1), fmt(CONTACT.rope, 1))
          : ru("{0}: через {1} с после прыжка прыгун проходит ближе {2} м от верёвки (место отмечено на сцене). Почему предупреждаю: удар о натянутую верёвку или петля вокруг тела опасны. Измените направление прыжка или передвиньте анкеры.", run.name, fmt(c.t, 1), fmt(CONTACT.body, 1));
        issues.push({ level: ri === 0 ? 1 : 0, title, text, todo: "contact", part: [c.a, c.b], why: "", contact: { run: ri, t: c.t, at: c.at, a: c.a, b: c.b } });
      }
    });
    const level = Math.max(0, ...issues.map(i => i.level));
    return { level, issues, rows, need, needN, needF, worst: worst.id, spare, lowering: hasStop(st) ? lowering(st, out.g, normal) : null, descent: descent(st, out.g, normal) };
  }

  /* lowering after the jump on inclined bases: the stopper is paid out and the pulleys roll down until the feet touch the ground.
     From the last 2 s of the normal jump: how far the base sags at the pulleys and how far the feet hang below them; the sag
     elsewhere scales as t(1 − t), like a point load on a tight rope. Knots between the sections of the base on the way stop the pulleys. */
  function lowering(st, g, run) {
    const fr = run?.frames;
    if (!fr?.length) return null;
    const tEnd = fr[fr.length - 1].t, tail = fr.filter(q => q.t >= tEnd - 2);
    let pz = 0, px = 0, py = 0, jz = 0, n = 0;
    for (const q of tail) { const c = q.chains.find(c => c.g === "leg" && !c.c) || q.chains.find(c => c.g === "jump" && !c.c); if (!c) continue; px += c.p[0]; py += c.p[1]; pz += c.p[2]; jz += q.J[2]; n++; }
    if (!n) return null;
    px /= n; py /= n; pz /= n; jz /= n;
    const AB = sub(g.B, g.A), L2 = AB[0] ** 2 + AB[1] ** 2 + AB[2] ** 2, ABl = Math.sqrt(L2);
    const tp = Math.max(0.01, Math.min(0.99, ((px - g.A[0]) * AB[0] + (py - g.A[1]) * AB[1] + (pz - g.A[2]) * AB[2]) / L2));
    const line = t => g.A[2] + t * AB[2], sag0 = Math.max(0, line(tp) - pz), hang = pz - (jz - LOW);
    const feet = t => line(t) - sag0 * t * (1 - t) / (tp * (1 - tp)) - hang;
    let tg = null;
    for (let k = 0; k <= 500; k++) { const t = tp + (1 - tp) * k / 500; if (feet(t) <= -g.H) { tg = t; break; } }
    const from = tp * ABl;
    if (tg === null) return { reach: false, from, feetB: feet(0.999) + g.H };
    const to = tg * ABl;
    /* knots: the joints between the sections of the base, from A (the last section is what is left) */
    let acc = 0, blocked = null;
    for (const t of st.base.slice(0, -1)) { acc += num(t.len) || 0; if (acc > from - 0.5 && acc < to + 1 && blocked === null) blocked = acc; }
    return { reach: true, from, to, blocked };
  }

  /* lowering a calmly hanging jumper to the ground (user, 15.12.2026): how much of which rope to pay out, for each of the two.
     The hang is the last 2 s of the normal jump; pendulum: the jump rope over the anchor; horizontal bases: the bases, the pulleys
     staying in the middle; inclined: the stoppers, the pulleys rolling down the base (see lowering); block system: the lower
     half-base, all of it over the block into the jump rope. Static: the jumper's weight shared by the two contours. */
  function descent(st, g, run) {
    const fr = run?.frames;
    if (!fr?.length) return null;
    const tEnd = fr[fr.length - 1].t, tail = fr.filter(q => q.t >= tEnd - 2);
    let pz = 0, jz = 0, n = 0;
    for (const q of tail) { const c = q.chains.find(c => c.g === "jump" && !c.c); if (!c) continue; pz += c.p[2]; jz += q.J[2]; n++; }
    if (!n) return null;
    pz /= n; jz /= n;
    const W = num(st.mass) * G / 2, feet = jz - LOW + g.H, T0 = num(st.T0) * 1000;
    /* the unstretched length of tramos given at the tension T0, and their mean strain at T */
    const un = (trs, Ta) => trs.reduce((a, t) => a + t.len / (1 + RJE.strainUnder(t, Ta)), 0);
    const eps = (trs, Ta, T) => trs.reduce((a, t) => a + t.len / (1 + RJE.strainUnder(t, Ta)) * RJE.strainUnder(t, T), 0) / un(trs, Ta);
    const jt = tramos(resolve(st).jump), ej = eps(jt, 0, W);
    if (feet <= 0.05) return { what: "", len: 0, feet };
    if (st.sys === "p") return { what: ru("прыжковую (маятник)"), len: feet / (1 + ej), feet };
    /* the extension of the jump rope: paid out at its anchor, it all goes over the pulley to the jumper; the knot does not move */
    if (st.att === "jx") return { what: ru("удлинение прыжковой у его анкера"), len: feet / (1 + ej), feet };
    if (st.sys === "h") {
      const a = len(sub(g.B, g.A)) / 2, s0 = Math.max(0.01, g.A[2] - pz), s1 = s0 + feet, L1 = 2 * Math.hypot(a, s1), T1 = W * Math.hypot(a, s1) / (2 * s1);
      const bt = baseTramos(st, g), U0 = un(bt, T0);
      return { what: ru("каждую базу"), len: L1 / (1 + eps(bt, T0, T1)) - U0, feet };
    }
    if (st.sys === "i") {
      const d = lowering(st, g, run);
      if (!d || !g.S) return null;
      if (!d.reach) return { what: ru("стоповые"), len: null, feet, note: ru("по базе до земли не спустить") };
      const ABl = len(sub(g.B, g.A)), at = x => add(g.A, mul(sub(g.B, g.A), x / ABl));
      return { what: ru("каждую стоповую"), len: len(sub(at(d.to), g.S)) - len(sub(at(d.from), g.S)), feet, note: d.blocked ? ru("блочки упрутся в узел базы в {0} м от A", fmt(d.blocked)) : "" };
    }
    if (st.sys === "a") return descentA(st, g, run, tail, jz);
    if (st.sys === "pl") return descentPL(st, g, tail, jz);
    if (SKT(st.sys)) {
      /* paid out at the lower anchor, the rope lets the block down and towards that anchor. The place of the block for a distance r from A,
         the jumper hanging still: as in geometry(). The rope: twice r and the way to the anchor */
      const uP = unit([g.B[0] - g.A[0], g.B[1] - g.A[1], 0]);
      const at = r => { let lo = 0, hi = Math.PI / 6, P = null; for (let k = 0; k < 40; k++) { const a = (lo + hi) / 2; P = [g.A[0] + r * Math.sin(a) * uP[0], g.A[1] + r * Math.sin(a) * uP[1], g.A[2] - r * Math.cos(a)]; const v = sub(g.B, P); if (v[2] < 0 && 2 * Math.sin(a) < Math.hypot(v[0], v[1]) / len(v)) lo = a; else hi = a; } return { r, z: P[2], L: 2 * r + len(sub(g.B, P)), x: Math.hypot(P[0] - g.A[0], P[1] - g.A[1]) }; };
      const back = z => { let lo = 0.1, hi = 0.95 * (g.A[2] - g.B[2]); if (at(hi).z > z) return null; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (at(m).z > z) lo = m; else hi = m; } return at(hi); };
      const from = back(pz), to = back(pz - feet), bt = tramos(st.base.slice(-1).map(t => ({ ...t, len: "1" })));
      if (!from || !to) return { what: ru("верёвку скейтблока"), len: null, feet, note: ru("до земли не спустить: блок доходит до нижнего анкера") };
      if (g.skate.knot && to.r > 2 * g.up - 0.5) return { what: ru("верёвку скейтблока"), len: null, feet, stuck: to.r - 2 * g.up + 0.5, note: ru("до земли не спустить: узел упрётся в верхний блочок, не хватит {0} м. Опустите блок ниже анкера A хотя бы на {1} м или уберите узел", fmt(to.r - 2 * g.up + 0.5), fmt(Math.ceil((to.r + 0.5) / 2 * 2) / 2)) };
      return { knotLeft: g.skate.knot ? 2 * g.up - to.r : undefined, what: ru("верёвку скейтблока у нижнего анкера"), len: (to.L - from.L) / (1 + eps(bt, 0, W / 2.7)), feet, note: ru("прыгун при этом уедет к нижнему анкеру на {0} м", fmt(to.x - from.x)) };
    }
    if (BLK(st.sys)) {
      /* the jumper hangs still: the lower half-base and the jump rope are one rope over the block at the same tension, so
         the angles do not change and all the rope paid out at B goes over the block to the jumper (user, 15.12.2026) */
      const lt = tramos(st.stop.slice(-1).map(t => ({ ...t, len: "1" })));
      return { what: ru("каждую нижнюю полубазу"), len: feet / (1 + eps(lt, 0, W)), feet };
    }
    return null;
  }

  /* A-bases: one pair is paid out (user, 15.12.2026: either, as a rule the less tight one; both are counted). The hang is found again
     as the least energy: the jumper's weight on the ring, the four slings rigid (half the span from the ring to each pulley), the
     pulleys free on their ropes, each pair two ropes with their stretch curve. Paying out d (unstretched, per rope) moves the ring
     down; the feet reach the ground when it has moved as far as they hang above it at the end of the jump */
  function descentA(st, g, run, tail, jz) {
    const W = num(st.mass) * G, feet0 = jz - LOW + g.H, span = g.span;
    if (feet0 <= 0.05) return { pairs: [], feet: feet0 };
    let R0 = [0, 0, 0], Qa = [[0, 0, 0], [0, 0, 0]], n = 0;
    for (const q of tail) {
      const j = q.chains.find(c => c.g === "jump" && !c.c), s1 = q.chains.find(c => c.g === "sling" && c.c === 0), s2 = q.chains.find(c => c.g === "sling" && c.c === 2);
      if (!j || !s1 || !s2) continue;
      R0 = add(R0, j.p.slice(0, 3)); Qa[0] = add(Qa[0], s1.p.slice(0, 3)); Qa[1] = add(Qa[1], s2.p.slice(0, 3)); n++;
    }
    if (!n) return null;
    R0 = mul(R0, 1 / n); Qa = Qa.map(q => mul(q, 1 / n));
    /* each pair: the unstretched length of one rope at its pretension, and its energy as a function of the strain */
    const pairs = [[st.base, g.A, g.B, num(st.T0)], [st.base2, g.A2, g.B2, num(st.T02)]].map(([list, A, B, T0]) => {
      const L = len(sub(B, A)), l = list.map(t => ({ ...t })), o = l.slice(0, -1).reduce((a, t) => a + (num(t.len) || 0), 0);
      l[l.length - 1].len = String(Math.max(0.5, L - o));
      const trs = tramos(l), uns = trs.map(t => t.len / (1 + RJE.strainUnder(t, T0 * 1000))), U = uns.reduce((a, b) => a + b, 0);
      const Ts = [], es = [], E = [0];
      for (let T = 0; T <= 40000; T += 200) { Ts.push(T); es.push(trs.reduce((a, t, i) => a + uns[i] * RJE.strainUnder(t, T), 0) / U); }
      for (let i = 1; i < Ts.length; i++) E.push(E[i - 1] + (Ts[i] + Ts[i - 1]) / 2 * (es[i] - es[i - 1]));
      const at = (e, arr) => { if (e <= 0) return 0; let i = 1; while (i < es.length - 1 && es[i] < e) i++; const w = (e - es[i - 1]) / ((es[i] - es[i - 1]) || 1e-9); return arr[i - 1] + w * (arr[i] - arr[i - 1]) + (e > es[es.length - 1] ? (e - es[es.length - 1]) * Ts[Ts.length - 1] * (arr === E ? 1 : 0) : 0); };
      return { A, B, U, energy: e => U * at(e, E), tension: e => at(e, Ts) };
    });
    const dir = (t, p) => [Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)];
    const ang = v => { const u = unit(v); return [Math.acos(Math.max(-1, Math.min(1, u[2]))), Math.atan2(u[1], u[0])]; };
    const state = (x, U) => {
      const R = x.slice(0, 3), Q = [dir(x[3], x[4]), dir(x[5], x[6])].map(d => add(R, mul(d, span / 2)));
      const ls = pairs.map((p, i) => len(sub(p.A, Q[i])) + len(sub(Q[i], p.B)));
      return { R, Q, e: ls.map((l, i) => l / U[i] - 1) };
    };
    const phi = (x, U) => { const q = state(x, U); return W * q.R[2] + q.e.reduce((a, e, i) => a + 2 * pairs[i].energy(e) * U[i] / pairs[i].U, 0); };
    /* Nelder–Mead, twice from where it stopped */
    const minimize = (x0, U) => {
      let x = x0;
      for (let round = 0; round < 3; round++) {
        const steps = [0.5, 0.5, 0.5, 0.15, 0.15, 0.15, 0.15].map(v => v / (round + 1));
        let P = [x, ...steps.map((d, i) => x.map((v, j) => j === i ? v + d : v))].map(p => ({ p, f: phi(p, U) }));
        for (let it = 0; it < 3000; it++) {
          P.sort((a, b) => a.f - b.f);
          if (P[P.length - 1].f - P[0].f < 1e-4) break;
          const c = P.slice(0, -1).reduce((a, q) => a.map((v, j) => v + q.p[j] / (P.length - 1)), new Array(7).fill(0)), w = P[P.length - 1];
          const pt = k => c.map((v, j) => v + k * (w.p[j] - v)), tryP = k => { const p = pt(k); return { p, f: phi(p, U) }; };
          const r = tryP(-1);
          if (r.f < P[0].f) { const e = tryP(-2); P[P.length - 1] = e.f < r.f ? e : r; }
          else if (r.f < P[P.length - 2].f) P[P.length - 1] = r;
          else { const k = tryP(r.f < w.f ? -0.5 : 0.5); if (k.f < Math.min(r.f, w.f)) P[P.length - 1] = k; else P = P.map((q, i) => i ? { p: q.p.map((v, j) => P[0].p[j] + 0.5 * (v - P[0].p[j])), f: 0 } : q).map(q => ({ p: q.p, f: phi(q.p, U) })); }
        }
        P.sort((a, b) => a.f - b.f);
        x = P[0].p;
      }
      return x;
    };
    const U0 = pairs.map(p => p.U), x0 = [...R0, ...ang(sub(Qa[0], R0)), ...ang(sub(Qa[1], R0))], xh = minimize(x0, U0), h0 = state(xh, U0);
    const T = h0.e.map((e, i) => pairs[i].tension(e) / 1000);
    const out = [0, 1].map(k => {
      const zAt = d => { const U = U0.map((u, i) => i === k ? u + d : u); return state(minimize(xh, U), U).R[2]; };
      const reach = d => feet0 + zAt(d) - h0.R[2];
      let lo = 0, hi = Math.max(2, feet0), f = reach(hi), k2 = 0;
      while (f > 0 && k2++ < 8) { lo = hi; hi *= 2; f = reach(hi); }
      if (f > 0) return { pair: k + 1, len: null, T: T[k] };
      for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (reach(m) > 0) lo = m; else hi = m; }
      return { pair: k + 1, len: hi, T: T[k] };
    });
    out.sort((a, b) => a.T - b.T);
    return { pairs: out, feet: feet0 };
  }

  /* the Polish rig: the secondary is paid out at C (user's rig, 16.12.2026: Claude's choice of how to lower). The hang from the last 2 s:
     the base A–Q–B and the secondary C–R–Q are taken as strings of fixed length (their stretch as in the hang), the jumper's weight at R,
     the pulleys free: R sits as low as the strings let it. Q on the base: a point at s along A–B moved out by the radius that keeps
     |AQ| + |QB|, turned by ψ round the line; R: the lowest point of the secondary for that Q. Paying out x lengthens the secondary */
  function descentPL(st, g, tail, jz) {
    const feet0 = jz - LOW + g.H;
    if (feet0 <= 0.05) return { what: "", len: 0, feet: feet0 };
    let Q = [0, 0, 0], R = [0, 0, 0], n = 0;
    for (const q of tail) {
      const j = q.chains.find(c => c.g === "jump" && !c.c), bs = q.chains.find(c => c.g === "base" && !c.c);
      if (!j || !bs) continue;
      R = add(R, j.p.slice(0, 3)); Q = add(Q, bs.p.slice(-3)); n++;
    }
    if (!n) return null;
    Q = mul(Q, 1 / n); R = mul(R, 1 / n);
    const A = g.A, B = g.B, C = g.S, Lab = len(sub(Q, A)) + len(sub(B, Q)), Ls = len(sub(R, C)) + len(sub(Q, R)), AB = sub(B, A), dAB = len(AB), e0 = unit(AB);
    const p1 = unit(sub([0, 0, -1], mul(e0, -e0[2]))), p2 = [e0[1] * p1[2] - e0[2] * p1[1], e0[2] * p1[0] - e0[0] * p1[2], e0[0] * p1[1] - e0[1] * p1[0]];
    /* a point on the ellipse with foci P, Q and string length L: at fraction s of the chord, out by rho along the unit d (d ⊥ chord) */
    const out = (P, Qq, L, s, d) => {
      const c = len(sub(Qq, P)), a = s * c, bb = (1 - s) * c;
      if (L <= c) return add(P, mul(sub(Qq, P), s));
      /* sqrt(a² + ρ²) + sqrt(b² + ρ²) = L */
      let lo = 0, hi = L;
      for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (Math.hypot(a, m) + Math.hypot(bb, m) < L) lo = m; else hi = m; }
      return add(add(P, mul(sub(Qq, P), s)), mul(d, lo));
    };
    const lowR = (Qq, L) => {
      /* a secondary shorter than from C to Q cannot be: that Q is out of reach */
      if (L <= len(sub(Qq, C))) return [0, 0, 1e9];
      const ch = unit(sub(Qq, C)), d = unit(sub([0, 0, -1], mul(ch, -ch[2])));
      let lo = 0.001, hi = 0.999;
      const z = s => out(C, Qq, L, s, d)[2];
      for (let k = 0; k < 60; k++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (z(m1) < z(m2)) hi = m2; else lo = m1; }
      return out(C, Qq, L, (lo + hi) / 2, d);
    };
    const qAt = (s, psi) => out(A, B, Lab, Math.max(0.001, Math.min(0.999, s)), add(mul(p1, Math.cos(psi)), mul(p2, Math.sin(psi))));
    const zOf = (x, L) => lowR(qAt(x[0], x[1]), L)[2];
    /* the start: Q where it hangs */
    const s0 = Math.max(0.01, Math.min(0.99, ((Q[0] - A[0]) * AB[0] + (Q[1] - A[1]) * AB[1] + (Q[2] - A[2]) * AB[2]) / (dAB * dAB)));
    const off = sub(Q, add(A, mul(AB, s0))), psi0 = Math.atan2(off[0] * p2[0] + off[1] * p2[1] + off[2] * p2[2], off[0] * p1[0] + off[1] * p1[1] + off[2] * p1[2]);
    const minimize = (x0, L) => {
      let P = [x0, [x0[0] + 0.05, x0[1]], [x0[0], x0[1] + 0.3]].map(p => ({ p, f: zOf(p, L) }));
      for (let it = 0; it < 400; it++) {
        P.sort((a, b) => a.f - b.f);
        if (P[2].f - P[0].f < 1e-5) break;
        const c = [(P[0].p[0] + P[1].p[0]) / 2, (P[0].p[1] + P[1].p[1]) / 2], w = P[2], tr = k => { const p = [c[0] + k * (w.p[0] - c[0]), c[1] + k * (w.p[1] - c[1])]; return { p, f: zOf(p, L) }; };
        const r = tr(-1);
        if (r.f < P[0].f) { const e = tr(-2); P[2] = e.f < r.f ? e : r; }
        else if (r.f < P[1].f) P[2] = r;
        else { const k = tr(r.f < w.f ? -0.5 : 0.5); if (k.f < Math.min(r.f, w.f)) P[2] = k; else P = P.map((q, i) => i ? { p: [(q.p[0] + P[0].p[0]) / 2, (q.p[1] + P[0].p[1]) / 2], f: 0 } : q).map(q => ({ p: q.p, f: zOf(q.p, L) })); }
      }
      P.sort((a, b) => a.f - b.f);
      return P[0];
    };
    const h0 = minimize([s0, psi0], Ls), feet = x => feet0 + minimize(h0.p, Ls + x).f - h0.f;
    let lo = 0, hi = Math.max(2, feet0), k2 = 0;
    while (feet(hi) > 0 && k2++ < 8) { lo = hi; hi *= 2; }
    if (feet(hi) > 0) return { what: ru("вторичные"), len: null, feet: feet0, note: ru("вторичной до земли не спустить: блочок доходит до анкера B") };
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (feet(m) > 0) lo = m; else hi = m; }
    return { what: ru("каждую вторичную у её анкера"), len: hi, feet: feet0 };
  }

  /* contacts (user, 18.12.2026: on every rig, ropes with each other and with the jumper, marked in the scene). From the frames of a
     run: each piece of each rope against the pieces of the other ropes, and the jumper (harness to feet, and the way the harness went
     since the frame before) against every rope but the jump rope. Ropes meet by design at pulleys, knots, anchors and the ring of the
     spider: within 3 m of a point where two ropes end nothing counts (within 1 m the jump rope and the stopper
     hanging from one pulley at a small angle read as contacts). Two ropes closer than 0,1 m, the body closer than 0,3 m, or two
     pieces that went through each other between frames (the line between them turned over) make a contact. A pair already in
     contact before the jump is left out, but for the stopper lying on the base, shown at 0 s. The first contact of a pair.
     An extension and the rope it extends are the two sides of one rope over a pulley, the wheel keeps them apart: never a contact
     (user, 18.12.2026). The stopper and the base of an inclined rig meet at no point: the stopper hangs on its sling below the pulley,
     so they count right up to the pulley, and a longer sling takes the stopper away from the bases */
  const SAME_ROPE = new Set(["extP|jump", "extJ|jump", "extS|stop", "base|extA", "base|extB"]);
  const CONTACT = { rope: 0.1, body: 0.3, near: 3, pass: 0.5 };
  function contacts(run) {
    const fr = run.frames || [], found = [], done = new Set();
    if (fr.length < 2) return found;
    const ptsOf = c => { const a = []; for (let i = 0; i < c.p.length; i += 3) a.push([c.p[i], c.p[i + 1], c.p[i + 2]]); return a; };
    const box = (a, pad) => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (const p of a) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - pad); hi[k] = Math.max(hi[k], p[k] + pad); } return [lo, hi]; };
    const meet = (a, b) => a[0][0] <= b[1][0] && b[0][0] <= a[1][0] && a[0][1] <= b[1][1] && b[0][1] <= a[1][1] && a[0][2] <= b[1][2] && b[0][2] <= a[1][2];
    /* the closest points of two pieces: their distance and the line from one to the other */
    const closest = (p1, q1, p2, q2) => {
      const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = d1[0] ** 2 + d1[1] ** 2 + d1[2] ** 2, e = d2[0] ** 2 + d2[1] ** 2 + d2[2] ** 2, f = d2[0] * r[0] + d2[1] * r[1] + d2[2] * r[2];
      let sN = 0, tN = 0;
      if (a >= 1e-12 || e >= 1e-12) {
        if (a < 1e-12) tN = Math.max(0, Math.min(1, f / e));
        else {
          const c = d1[0] * r[0] + d1[1] * r[1] + d1[2] * r[2];
          if (e < 1e-12) sN = Math.max(0, Math.min(1, -c / a));
          else {
            const b = d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2], den = a * e - b * b;
            sN = den > 1e-12 ? Math.max(0, Math.min(1, (b * f - c * e) / den)) : 0;
            tN = (b * sN + f) / e;
            if (tN < 0) { tN = 0; sN = Math.max(0, Math.min(1, -c / a)); } else if (tN > 1) { tN = 1; sN = Math.max(0, Math.min(1, (b - c) / a)); }
          }
        }
      }
      const P = add(p1, mul(d1, sN)), Q = add(p2, mul(d2, tN)), v = sub(Q, P);
      return { d: len(v), v, at: mul(add(P, Q), 0.5) };
    };
    const frameData = q => {
      const ropes = q.chains.filter(c => c.g !== "leg").map(c => ({ g: c.g, pts: ptsOf(c) })).filter(r => r.pts.length > 1);
      /* the ends where two ropes meet: pulleys, knots, anchors, the ring */
      const ends = ropes.flatMap(r => [r.pts[0], r.pts[r.pts.length - 1]]), joints = ends.filter((p, i) => ends.some((o, k) => k !== i && Math.abs(o[0] - p[0]) + Math.abs(o[1] - p[1]) + Math.abs(o[2] - p[2]) < 0.15));
      for (const r of ropes) r.box = box(r.pts, CONTACT.pass);
      return { ropes, joints };
    };
    const nearJoint = (p, joints) => joints.some(j => Math.hypot(j[0] - p[0], j[1] - p[1], j[2] - p[2]) < CONTACT.near);
    /* the sling holds the stopper off the pulley only if there is one; the two half-bases of the block system meet at the block */
    const block = !fr[0].chains.some(c => c.g === "leg") || !fr[0].chains.some(c => c.g === "stop");
    const first = frameData(fr[0]), before = new Set();
    /* pairs touching before the jump */
    for (let i = 0; i < first.ropes.length; i++) for (let k = i + 1; k < first.ropes.length; k++) {
      const A = first.ropes[i], B = first.ropes[k];
      if (A.g === B.g || !meet(A.box, B.box)) continue;
      for (let a = 1; a < A.pts.length; a++) for (let b = 1; b < B.pts.length; b++) { const c = closest(A.pts[a - 1], A.pts[a], B.pts[b - 1], B.pts[b]), key = [A.g, B.g].sort().join("|"); if (c.d < CONTACT.rope && !nearJoint(c.at, first.joints) && !before.has(key)) { before.add(key); if (key === "base|stop" && !block) found.push({ t: 0, a: "base", b: "stop", at: c.at, f: 0 }); } }
    }
    let prev = first;
    for (let f = 1; f < fr.length; f++) {
      const q = fr[f], cur = frameData(q);
      /* rope with rope */
      for (let i = 0; i < cur.ropes.length; i++) for (let k = i + 1; k < cur.ropes.length; k++) {
        const A = cur.ropes[i], B = cur.ropes[k], [ga, gb] = [A.g, B.g].sort(), key = ga + "|" + gb;
        if (A.g === B.g || SAME_ROPE.has(key) || done.has(key) || before.has(key) || !meet(A.box, B.box)) continue;
        const pa = prev.ropes[i], pb = prev.ropes[k], same = pa && pb && pa.g === A.g && pb.g === B.g && pa.pts.length === A.pts.length && pb.pts.length === B.pts.length;
        let hit = null;
        for (let a = 1; a < A.pts.length && !hit; a++) {
          const sa = box([A.pts[a - 1], A.pts[a]], CONTACT.pass);
          if (!meet(sa, B.box)) continue;
          for (let b = 1; b < B.pts.length; b++) {
            const c = closest(A.pts[a - 1], A.pts[a], B.pts[b - 1], B.pts[b]);
            if (c.d >= CONTACT.pass || (key !== "base|stop" || block) && nearJoint(c.at, cur.joints)) continue;
            let pass = false;
            if (same && c.d >= CONTACT.rope) { const o = closest(pa.pts[a - 1], pa.pts[a], pb.pts[b - 1], pb.pts[b]); pass = o.d < CONTACT.pass && o.v[0] * c.v[0] + o.v[1] * c.v[1] + o.v[2] * c.v[2] < 0; }
            if (c.d < CONTACT.rope || pass) { hit = c; break; }
          }
        }
        if (hit) { done.add(key); found.push({ t: q.t, a: A.g === ga ? A.g : B.g, b: A.g === ga ? B.g : A.g, at: hit.at, f }); }
      }
      /* the body with the ropes */
      const J0 = fr[f - 1].J, J1 = q.J, body = [[J0, J1], [J1, add(J1, [0, 0, -LOW])]], bb = box([J0, J1, add(J1, [0, 0, -LOW])], CONTACT.body);
      for (const r of cur.ropes) {
        const key = r.g + "|body";
        if (r.g === "jump" || done.has(key) || !meet(r.box, bb)) continue;
        for (let a = 1; a < r.pts.length; a++) {
          let c = null;
          for (const [u, v] of body) { const x = closest(u, v, r.pts[a - 1], r.pts[a]); if (x.d < CONTACT.body && !nearJoint(x.at, cur.joints)) { c = x; break; } }
          if (c) { done.add(key); found.push({ t: q.t, a: r.g, b: "body", at: c.at, f }); break; }
        }
      }
      prev = cur;
    }
    return found;
  }

  /* ---------- advice: what to change, each change counted ---------- */
  /* fast model for searches: coarse elements, no frames */
  const quick = (st, g, sc, prepared) => count(st, g, { ...sc, h: 2, frames: false }, prepared);
  /* does a set of fields keep every limit? returns the figures */
  function test(st) {
    const g = geometry(st);
    if (g.errors.length) return null;
    const prepared = RJE.prepare(config(st, g, { h: 2 })), runs = situations(st).filter(sc => st.sys !== "a" || ["normal", "b1", "b2"].includes(sc.id)).map(sc => quick(st, g, sc, prepared)), [n] = runs;
    const [w, need] = tightest(st, g.H, runs), clear = w.clear;
    const ok = n.G < LIMITS.G[0] && n.onset < LIMITS.ONSET[0] && clear >= need;
    return { ok, G: n.G, onset: n.onset, clear, need, freeFall: n.freeFall, fall: fallOf(n), low: n.low, g, runs };
  }
  const withJump = (st, L) => {
    const total = jumpLen(st), k = L / total;
    return { ...st, jumpAuto: false, jump: resolve(st).jump.map(t => ({ ...t, len: String(+(num(t.len) * k).toFixed(2)) })) };
  };
  /* the longest jump rope that keeps every limit, to 0.25 m */
  function longest(st, progress = () => {}) {
    const L0 = jumpLen(st), seen = [];
    const at = L => { const r = test(withJump(st, L)); progress(); if (r) seen.push({ L, m: r.clear - r.need, ...r }); return r; };
    /* the room to the ground is nearly straight in the length of the jump rope: the secant finds where it runs out in 2–4 runs
       (user, 15.12.2026: a search, not steps); other limits (G, onset) are checked at the answer, with halving only if they fail */
    let r = at(L0);
    if (!r) return null;
    let L = L0, slope = 1.6;
    for (let k = 0; k < 6; k++) {
      const last = seen[seen.length - 1];
      if (last.m >= 0 && last.m < 0.3) break;
      const two = seen.slice(-2);
      if (two.length === 2 && two[0].L !== two[1].L) { const s2 = (two[0].m - two[1].m) / (two[1].L - two[0].L); if (s2 > 0.3 && s2 < 6) slope = s2; }
      L = Math.max(LIMITS.ROPE_MIN, Math.min(2.5 * last.L + 5, last.L + (last.m - 0.1) / slope));
      if (Math.abs(L - last.L) < 0.05) break;
      if (!at(L)) break;
    }
    const fit = seen.filter(q => q.m >= 0).sort((a, b) => b.L - a.L)[0];
    if (fit && fit.ok) { const best = { ...fit }; best.L = Math.floor(fit.L * 4) / 4; return best; }
    /* something else fails: halve between the longest that keeps every limit and the shortest that does not */
    let lo = 0, hi = null, best = null;
    for (const q of seen) { if (q.ok && q.L > lo) { lo = q.L; best = q; } }
    for (const q of seen) if (!q.ok && q.L > lo && (hi === null || q.L < hi)) hi = q.L;
    if (!best) { hi = Math.min(...seen.map(q => q.L)); for (let k = 0; k < 6 && !best; k++) { L = hi * 0.7; r = at(L); if (r?.ok) { lo = L; best = { L, ...r }; } else hi = L; } }
    if (!best) return null;
    if (hi === null) return { ...best, L: Math.floor(best.L * 4) / 4 };
    while (hi - lo > 0.25) { L = (lo + hi) / 2; r = at(L); if (r?.ok) { lo = L; best = { L, ...r }; } else hi = L; }
    best.L = Math.floor(lo * 4) / 4;
    return best;
  }
  /* the rig for the spot: the materials of the parts and the longest jump rope that keeps every limit, for each choice;
     the best is the softest catch, then the longest free fall (user, 15.12.2026: "по кнопке считать оптимальные длины и материал") */
  /* the same in parts, for several Workers (19.12.2026): optList, the choices of materials; optRow, one of them counted; optMore, the choices
     that depend on the best row; optJoin, the table */
  function optList(st) {
    const ropeOf = (list, mat) => list.map(t => t.mat.startsWith("bun:") ? t : { ...t, mat });
    const base = st.sys === "p" ? [null] : ["static", "dyn"], jump = ["dyn", "dynSoft"], stop = st.sys === "i" || st.sys === "pl" ? ["static", "dyn"] : BLK(st.sys) ? ["dyn", "static"] : [null];
    const list = [];
    for (const b of base) for (const j of jump) for (const s of stop) {
      const patch = { jump: ropeOf(st.jump, j) };
      if (b) { patch.base = ropeOf(st.base, b); if (st.sys === "a") patch.base2 = ropeOf(st.base2, b); }
      if (s && st.sys === "pl") patch.sec = ropeOf(st.sec, s);
      else if (s) { patch.stop = ropeOf(st.stop, s); if (st.sys === "i") patch.stopAuto = true; }
      list.push({ b, j, s, patch });
    }
    return list;
  }
  function optRow(st, { b, j, s, patch, stopK }, progress = () => {}) {
      const name = k => k ? ru(RJ_ROPES[k].name) : "", best = longest({ ...st, ...patch, jumpAuto: false }, progress);
      return { b, j, s, stopK, base: b && name(b), stop: s && name(s), jump: name(j), patch, ok: !!best?.ok, L: best?.L ?? null, G: best?.G ?? null, onset: best?.onset ?? null, clear: best?.clear ?? null, need: best?.need ?? null, freeFall: best?.freeFall ?? null, fall: best?.fall ?? null, stopLen: best?.g?.stopLen ?? null, wall: best?.runs?.[0]?.wall ?? null };
  }
  const OPT_SORT = (a, b) => (b.ok - a.ok) || ((a.G ?? 99) - (b.G ?? 99)) || ((b.freeFall ?? 0) - (a.freeFall ?? 0));
  /* the stopper of the best: 1,1 and 1,2 of the jump rope too (the forum's range up to 50 m) */
  function optMore(st, rows) {
    const top = rows.slice().sort(OPT_SORT)[0];
    return top?.ok && st.sys === "i" && num(st.H) <= 50 ? [1.1, 1.2].map(k => ({ b: top.b, j: top.j, s: top.s, stopK: k, patch: { ...top.patch, stopAuto: false, stop: [{ ...top.patch.stop[0], len: put(Math.round(k * top.L * 10) / 10) }] } })) : [];
  }
  /* the rig as it is, by the same coarse count as the rows (user, 19.12.2026: shown beside the variants) */
  function optNow(st) { const r = test(st); return r && { now: true, ok: r.ok, L: jumpLen(st), G: r.G, onset: r.onset, clear: r.clear, need: r.need, freeFall: r.freeFall, fall: r.fall, stopLen: hasStop(st) || BLK(st.sys) ? r.g.stopLen : null, wall: r.runs[0].wall }; }
  function optimize(st, progress = () => {}) {
    const list = optList(st), rows = list.map((v, n) => optRow(st, v, () => progress(ru("Подбираю навеску: вариант {0} из {1}", n + 1, list.length))));
    for (const v of optMore(st, rows)) rows.push(optRow(st, v, () => progress(ru("Подбираю стоповую: {0} длины прыжковой", fmt(v.stopK)))));
    return optJoin(rows, optNow(st));
  }
  function optJoin(rows, now = null) {
    rows = rows.filter(r => !r.stopK || r.ok).sort(OPT_SORT);
    const seen = new Set(), out = rows.filter(r => { const k = JSON.stringify([r.base, r.stop, r.jump, r.L, r.stopLen]); if (seen.has(k)) return false; seen.add(k); return true; });
    /* two answers: the softest catch, and the longest free fall within the limits */
    const okRows = out.filter(r => r.ok);
    if (okRows.length) { okRows[0].mark = ru("Мягче всего"); const ff = okRows.reduce((m, r) => r.freeFall > m.freeFall ? r : m, okRows[0]); ff.mark = ff.mark ? ru("Мягче всего; дольше всего свободное падение") : ru("Дольше всего свободное падение"); }
    /* is the rig there already as good: within 0,05 G of the softest, 0,3 m of the longest fall */
    const soft = okRows[0], long = okRows.length ? Math.max(...okRows.map(r => r.freeFall)) : null;
    return { rows: out, now: now && { ...now, softest: now.ok && (!soft || now.G <= soft.G + 0.05), longest: now.ok && (long === null || now.freeFall >= long - 0.3) } };
  }
  /* the rows shown: the marked ones, or the nearest if none fits; the rig of a row, the jump rope at the length found (the same on the
     page and in the Worker, which counts them beforehand, 19.12.2026) */
  const optShown = rows => { const m = rows.filter(r => r.mark); return m.length ? m : rows.slice(0, 1); };
  function optRig(st, row) {
    const s = { ...st, ...JSON.parse(JSON.stringify(row.patch)), jumpAuto: false }, last = s.jump[s.jump.length - 1];
    if (row.L && !last.mat.startsWith("bun:")) last.len = put(Math.max(0.5, row.L - s.jump.slice(0, -1).reduce((a, t) => a + (num(t.len) || 0), 0)));
    return s;
  }
  /* the changes worth trying for the issues found; each is counted and kept only if it helps */
  function advise(st, out, progress = () => {}) {
    const kinds = new Set(out.rate.issues.map(i => i.todo)), [n] = out.runs, tips = [];
    const L0 = jumpLen(st);
    const best = longest(st, progress);
    if (best && Math.abs(best.L - L0) >= 0.25) {
      const more = best.L > L0;
      tips.push({ kind: more ? "longer" : "shorter", for: "length", patch: ropePatch(st, "jump", best.L), title: more ? ru("Прыжковую можно удлинить до {0} м", fmt(best.L, 2)) : ru("Укоротите прыжковую до {0} м", fmt(best.L, 2)),
        text: ru("Свободное падение {0} → {1} м, рывок {2} G, нарастание {3} G/с, при худшем обрыве до земли {4} м (нужно {5}).", fmt(n.freeFall), fmt(best.freeFall), fmt(best.G), fmt(best.onset), fmt(best.clear), fmt(best.need)) + " " + (st.sys === "i" && st.att === "knot" && st.distAuto ? ru("Узел при этом остаётся на 15 % ближе длины прыжковой.") : ru("Экзит не двигается.")) });
    } else if (!best) tips.push({ kind: "none", title: ru("Длиной прыжковой это не исправить"), text: ru("Ни при какой длине прыжковой все пределы не выполняются одновременно. Нужны другие верёвки или другая геометрия: см. советы ниже.") });
    const tryIt = (title, patch, why) => {
      const r = test({ ...st, ...patch });
      progress();
      if (!r) return;
      /* only what really helps */
      if (!(r.G < n.G * 0.97 || r.onset < n.onset * 0.9)) return;
      tips.push({ kind: "try", for: "soft", patch, title, text: ru("{0} Рывок {1} → {2} G, нарастание {3} → {4} G/с, при худшем обрыве до земли {5} м (нужно {6}).", why, fmt(n.G), fmt(r.G), fmt(n.onset), fmt(r.onset), fmt(r.clear), fmt(r.need)), ok: r.ok });
    };
    if (kinds.has("soft")) {
      const types = st.jump.map(t => t.mat);
      if (types.some(k => k !== "dynSoft" && !k.startsWith("bun:"))) tryIt(ru("Прыжковая из мягкой динамики"), { jump: st.jump.map(t => t.mat.startsWith("bun:") ? t : { ...t, mat: "dynSoft" }) }, ru("Прыжковая тянется больше и дольше тормозит."));
      if (st.sys === "a" && Math.max(num(st.T0), num(st.T02)) > 0.6) tryIt(ru("Натяжение баз вдвое меньше"), { T0: String(num(st.T0) / 2), T02: String(num(st.T02) / 2) }, ru("Слабее натянутые базы легче сводятся пауком и мягче ловят."));
      else if (st.sys !== "p" && (!SKT(st.sys) || knotted(st)) && num(st.T0) > 0.6) tryIt(ru("Натяжение баз {0} кН", fmt(num(st.T0) / 2)), { T0: String(num(st.T0) / 2) }, ru("Слабее натянутая база дальше проседает и мягче ловит."));
      if (st.sys === "p" && !st.ext.P) tryIt(ru("Удлинить прыжковую за анкером на 20 м динамики"), { ext: { ...st.ext, P: { mat: "dyn", len: "20", ang: "90" } } }, ru("Удлинение тянется вместе с прыжковой."));
      if (st.sys !== "p" && st.sys !== "a" && st.sys !== "pl" && !BLK(st.sys) && !SKT(st.sys) && !st.ext.A) tryIt(ru("Удлинить базу у A на 20 м динамики через блочок"), { ext: { ...st.ext, A: { mat: "dyn", len: "20", ang: "90" } } }, ru("Удлинение тянется вместе с базой."));
      /* A-bases: the catch is set by the geometry too (user, 15.12.2026): the pairs wider apart or closer, the spider wider or narrower */
      if (st.sys === "a") {
        const BB = num(st.BB), sp = num(st.span), pre = { wB2: "" };
        for (const k of [1.25, 0.8]) tryIt(k > 1 ? ru("Нижние анкеры дальше друг от друга: {0} м", fmt(BB * k)) : ru("Нижние анкеры ближе друг к другу: {0} м", fmt(BB * k)), { ...pre, BB: String(+(BB * k).toFixed(1)) }, k > 1 ? ru("Пары сильнее расходятся, паук сводит их на больший угол.") : ru("Пары ближе, паук садится ниже и тянет базы дольше."));
        for (const k of [1.5, 0.67]) tryIt(ru("Размах лапок паука {0} м", fmt(sp * k)), { span: String(+(sp * k).toFixed(1)) }, k > 1 ? ru("Шире паук садится ниже по базам.") : ru("Уже паук садится выше по базам."));
      }
      const away = st.sys === "a" ? null : further(st, out.g, 0.1 * L0);
      if (away) tryIt(away.title, away.patch, ru("Часть падения уходит в маятник."));
    }
    /* a part loaded too much: a dynamic rope first; if that is not enough, an extension over a redirect (user, 15.12.2026) */
    const loaded = new Set(out.rate.issues.filter(i => i.todo === "gear" && i.part).map(i => i.part.replace(/^ext[ABSPJ]$/, p => p === "extS" ? "stop" : p === "extP" || p === "extJ" ? "jump" : "base")));
    for (const part of loaded) {
      const was = partLoad(out.runs, part), ext20 = { mat: "dyn", len: "20", ang: "90" };
      const tryLoad = (title, patch, why) => {
        const r = test({ ...st, ...patch });
        progress();
        if (!r) return false;
        const now = partLoad(r.runs, part);
        if (!(now.normal < was.normal * 0.9 || now.fail < was.fail * 0.9)) return false;
        tips.push({ kind: "load", for: "gear:" + part, patch, title, text: ru("{0} Нагрузка на {1}: в обычном прыжке {2} → {3} кН, при обрыве {4} → {5} кН. Рывок {6} → {7} G, при худшем обрыве до земли {8} м (нужно {9}).", why, ru(PART_ACC[part]), fmt(was.normal), fmt(now.normal), fmt(was.fail), fmt(now.fail), fmt(n.G), fmt(r.G), fmt(r.clear), fmt(r.need)), ok: r.ok });
        return true;
      };
      const list = st[part];
      if (!list) continue;
      const soft = list.some(t => !t.mat.startsWith("bun:") && t.mat !== "dyn" && t.mat !== "dynSoft");
      let fixed = false;
      if (soft) fixed = tryLoad(ru("{0} из динамики", ru(PARTS[part])), { [part]: list.map(t => t.mat.startsWith("bun:") ? t : { ...t, mat: "dyn" }) }, ru("Динамика тянется больше и мягче держит рывок."));
      if (fixed) continue;
      if (BLK(st.sys) || SKT(st.sys) || st.sys === "a" || st.sys === "pl") continue;
      if (part === "stop" && !st.ext.S) tryLoad(ru("Удлинить стоповые за анкером на 20 м динамики"), { ext: { ...st.ext, S: ext20 } }, ru("Замена верёвки не помогает: удлинение тянется вместе со стоповой."));
      if (part === "jump" && st.sys === "p" && !st.ext.P) tryLoad(ru("Удлинить прыжковую за анкером на 20 м динамики"), { ext: { ...st.ext, P: ext20 } }, ru("Замена верёвки не помогает: удлинение тянется вместе с прыжковой."));
      if ((part === "base" || (part === "jump" && st.sys !== "p")) && !st.ext.A) tryLoad(ru("Удлинить базы у A на 20 м динамики через блочок"), { ext: { ...st.ext, A: ext20 } }, ru("Замена верёвки не помогает: удлинение тянется вместе с базой и смягчает весь подхват."));
    }
    /* the stopper lies on the bases: the shortest sling under the pulley that keeps it off in every run (user, 18.12.2026: up to 2 m),
       and the anchor of the stopper nearly under A, 9 m below the base: there the base does not sag onto it (studies/stop_anchor.js) */
    if (hasStop(st) && out.rate.issues.some(i => i.todo === "contact" && i.part[0] === "base" && i.part[1] === "stop")) {
      const was = legOf(st), hits = runs => runs.filter(r => r.contacts.some(c => c.a === "base" && c.b === "stop")).length, had = hits(out.runs);
      const tryIt = patch => {
        const s2 = { ...st, ...patch }, g2 = geometry(s2);
        if (g2.errors.length) return null;
        const prepared = RJE.prepare(config(s2, g2, { h: 1 })), runs = situations(s2).map(sc => { const r = count(s2, g2, sc, prepared); r.contacts = contacts(r); return r; });
        progress();
        return { patch, h: hits(runs), G: runs[0].G, clear: Math.min(...runs.map(r => r.clear)) };
      };
      const says = x => x.h ? ru("Стоповая ложится на базу реже, но в части случаев всё ещё ложится. Рывок {0} → {1} G, при худшем обрыве до земли {2} м.", fmt(n.G), fmt(x.G), fmt(x.clear)) : ru("Стоповая больше не ложится на базу ни в обычном прыжке, ни при обрывах. Рывок {0} → {1} G, при худшем обрыве до земли {2} м.", fmt(n.G), fmt(x.G), fmt(x.clear));
      let least = null;
      for (const L of [0.5, 1, 1.5, LEG_TIP]) {
        if (L <= was + 0.05) continue;
        const x = tryIt({ leg: fmt(L) });
        if (x && x.h < (least?.h ?? had)) least = { ...x, L };
        if (x && !x.h) break;
      }
      if (least) tips.push({ kind: "leg", for: "contact", patch: least.patch, title: ru("От блочка до узла стоповой {0} м вместо {1}", fmt(least.L), fmt(was)), text: says(least) });
      const z = out.g.A[2] - 3 * Math.tan(out.g.slope * Math.PI / 180) - 9, x = tryIt({ sAlong: "3", sSide: "0", sH: fmt(z) });
      if (x && x.h < had) tips.push({ kind: "stopanchor", for: "contact", patch: x.patch, title: ru("Анкер стоповой в 3 м от A, на {0} м ниже экзита", fmt(-z)), text: says(x) });
    }
    if (kinds.has("stiffer")) {
      const stiffer = { dynSoft: "dyn", dyn: "static", static: "htp" };
      const jump = st.jump.map(t => stiffer[t.mat] ? { ...t, mat: stiffer[t.mat] } : t);
      if (jump.some((t, i) => t.mat !== st.jump[i].mat)) {
        const b = longest({ ...st, jump }, progress);
        if (b) tips.push({ kind: "stiffer", for: "length", patch: { ...ropePatch({ ...st, jump }, "jump", b.L) }, title: ru("Прыжковая жёстче ({0}) и длиной {1} м", ru(RJ_ROPES[jump[0].mat]?.name || ""), fmt(b.L, 2)), text: ru("Свободное падение {0} → {1} м, рывок {2} G, нарастание {3} G/с, при худшем обрыве до земли {4} м.", fmt(n.freeFall), fmt(b.freeFall), fmt(b.G), fmt(b.onset), fmt(b.clear)), ok: true });
      }
    }
    return tips;
  }

  /* ways to try for a remark, at once and without a count (user, 19.12.2026: every remark offers changes, three to five, the plain ones
     first). The tips of advise() are counted and come before these; which of these helps, the count after the change shows.
     issue: one of rate().issues, or { todo: "wall" | "rest" } of the page */
  const SOFTER = { hmpe: "static", htp: "static", static: "dyn", dyn: "dynSoft" }, HARDER = { dynSoft: "dyn", dyn: "static", static: "htp" };
  function ideas(st, out, issue, most = 5) {
    const list = [], seen = new Set(), g = out.g, L0 = jumpLen(st), sys = st.sys, H = g.H;
    const add = (patch, title) => {
      if (!patch || list.length >= most) return;
      const g2 = geometry({ ...st, ...patch });
      /* a change that breaks the geometry takes along what mends it, and says so */
      if (g2.errors.length) { const fx = fixes({ ...st, ...patch }, g2, 1)[0]; if (!fx || !fx.key) return; patch = { ...patch, ...fx.patch }; title = ""; }
      const id = JSON.stringify(patch), text = title || describe(st, patch).map(c => c.text).join("; ");
      if (!text || seen.has(id) || seen.has(text)) return;
      seen.add(id); seen.add(text);
      list.push({ title: text, patch });
    };
    /* the ropes of some parts by one step softer or harder */
    const swap = (parts, map) => {
      const patch = {}, names = [];
      for (const p of parts) {
        if (!Array.isArray(st[p]) || !st[p].some(t => map[t.mat] || t.mat.startsWith("web:") && map === HARDER)) continue;
        patch[p] = st[p].map(t => map[t.mat] ? { ...t, mat: map[t.mat] } : t);
        names.push(`${partName(st, p)}: ${matDef(patch[p].find((t, i) => t.mat !== st[p][i].mat)?.mat || patch[p][0].mat).name}`);
      }
      if (names.length) add(patch, names.join("; "));
    };
    const bases = sys === "p" ? [] : sys === "a" ? ["base", "base2"] : BLK(sys) ? ["base", "stop"] : ["base"];
    const tens = k => { if (sys === "p") return; if (SKT(sys) && !knotted(st)) { move("up", k < 1 ? 3 : -3); return; } const p = { T0: put(Math.max(0.05, num(st.T0) * k)) }; if (sys === "a") p.T02 = put(Math.max(0.05, num(st.T02) * k)); add(p); };
    const rope = (part, k) => { const L = Math.round(2 * k * ropeTotal(st, part)) / 2; if (L >= LIMITS.ROPE_MIN) add(ropePatch(st, part, L)); };
    const move = (key, d) => { const v = at(st, key); add(BOTH[key] ? BOTH[key].patch(st, Math.max(0, BOTH[key].cur(st) + d)) : valuePatch(st, key, put((Number.isFinite(v) ? v : 0) + d))); };
    const ext20 = k => { if (!st.ext?.[k]) add({ ext: { ...st.ext, [k]: k === "P" ? { mat: "dyn", len: "", ang: "90", at: "ground", side: "10" } : { mat: "dyn", len: "20", ang: "90" } } }, ru(k === "P" ? ruN("Удлинение прыжковой за анкером: динамика до земли") : k === "S" ? ruN("Удлинение стоповой за анкером: 20 м динамики") : ruN("Удлинение базы у A: 20 м динамики через блочок"))); };
    const oneRope = () => { for (const p of bases) if (st[p]?.length > 1) { const big = st[p].reduce((m, t) => (num(t.len) || 1e9) > (num(m.len) || 1e9) ? t : m); add({ [p]: [{ mat: big.mat.startsWith("bun:") ? "dyn" : big.mat, len: "" }] }, ru("{0}: одной верёвкой, без узла", partName(st, p))); } };
    const knots = () => { oneRope(); const p = bases.find(p => st[p]?.length > 1); if (p) for (const d of [10, -10, 20]) { const L = num(st[p][0].len) + d; if (L > 0) add({ [p]: st[p].map((t, i) => i ? t : { ...t, len: put(L) }) }, ru("Узел базы в {0} м от A вместо {1}", fmt(L), fmt(num(st[p][0].len)))); } };
    const softer = () => { swap(["jump"], SOFTER); swap(bases, SOFTER); tens(0.5); if (sys === "p") ext20("P"); if (sys === "h" || sys === "i") ext20("A"); if (sys === "p") move("dist", 3); else if (sys !== "a") move("yE", 2); else { move("BB", 8); move("span", 2); } };
    const i = issue;
    switch (i.todo) {
      case "soft": softer(); rope("jump", 0.9); break;
      case "shorter": rope("jump", 0.9); rope("jump", 0.8); if (sys === "i" && !st.stopAuto) rope("stop", 0.9); tens(1.5); swap(["jump"], HARDER); swap(bases, HARDER); break;
      case "gear": case "anchor": {
        const part = String(i.part || ""), own = part.startsWith("@") ? { S: sys === "pl" ? "sec" : "stop" }[part[1]] || (sys === "p" ? "jump" : part === "@A2" && sys === "a" || part === "@B2" ? "base2" : "base") : part.replace(/^ext.$/, p => p === "extS" ? "stop" : p === "extP" || p === "extJ" ? "jump" : "base");
        if (own === "sling" && !st.spiderDyn) add({ spiderDyn: true }, ru("Стропы паука из динамики"));
        if (/^ext/.test(part)) { const k = part.slice(3), e = st.ext?.[k]; if (e && SOFTER[e.mat]) add(extPatch(st, k, { mat: SOFTER[e.mat] }), `${partName(st, part)}: ${matDef(SOFTER[e.mat]).name}`); }
        if (st[own]) swap([own], SOFTER);
        softer(); if (own === "stop" && sys === "i") ext20("S");
        break;
      }
      case "bungee": {
        const p = i.part, k = (st[p] || []).findIndex(t => t.mat.startsWith("bun:")), t = st[p]?.[k];
        if (!t) break;
        const set = more => ({ [p]: st[p].map((q, n) => n === k ? { ...q, ...more } : q) }), lim = num(t.limit) || 150, up = { "bun:s2": "bun:s3", "bun:t4": "bun:t6" }[t.mat];
        for (const d of [25, 50]) if (lim - d >= 25) add(set({ limit: put(lim - d) }), ru("Бэкап банджи короче: {0} % вместо {1}", fmt(lim - d, 0), fmt(lim, 0)));
        for (const q of [1.5, 2]) add(set({ len: put(num(t.len) * q) }), ru("Банджи длиннее: {0} м вместо {1}", fmt(num(t.len) * q), fmt(num(t.len))));
        if (up) add(set({ mat: up }), matDef(up).name);
        break;
      }
      case "knot": knots(); break;
      case "under": for (const id of [].concat(i.part)) { const key = { A: "hA", B: sys === "h" ? "hBa" : "hB", S: "sH", C: "hC", B2: "hB2" }[id]; if (key) add(valuePatch(st, key, put(/^(hB|hB2|hC)$/.test(key) ? H : -H))); if (id === "J") { add(extPatch(st, "J", { ang: "90" })); add(extPatch(st, "J", { len: put(num((st.ext.J || JX_DEF).len) / 2) })); } }
        { const z = Math.min(0, ...[g.A, g.B, g.A2, g.B2, g.S, g.jx?.far].filter(Boolean).map(p => p[2])); if (-z > H) add({ H: put(Math.ceil(-z)) }); } break;
      case "geom": tens(1.5); tens(2); tens(3); break;
      case "knotbase": add({ att: "pulley" }, ru("Прыжковую на блочок")); if (sys !== "pl") add({ att: "jx" }, ru("Узел с блочком и удлинение прыжковой")); break;
      case "stopside": if (sys === "pl") { move("hC", 5); move("sSide", 3); move("hC", 10); move("sAlong", 5); } else { move("sH", -5); move("sH", -10); move("sSide", 2); move("sAlong", -3); } break;
      case "stoplen": if (!st.stopAuto) add({ stopAuto: true }, BOTH.stopAuto.text()); for (const k of [1.1, 1.2]) { const L = Math.round(2 * k * L0) / 2, was = st.stopAuto ? g.stopLen : ropeTotal(st, "stop"); if (Math.abs(L - was) > 0.3) add(ropePatch(st, "stop", L), ru("Стоповая: {0} м вместо {1}", fmt(L), fmt(was))); } rope("jump", 0.9); break;
      case "lower": if (st.base.length > 1) knots(); else { const d = H - num(st.hB); if (d > 0.5) { add({ hB: put(H - 1) }); add({ hB: put(num(st.hB) + d / 2) }); } move("AB", 10); rope("jump", 1.1); } break;
      case "rq": for (const d of [2, 4, -2]) add(ropePatch(st, "sec", ropeTotal(st, "sec") + d)); move("hC", 2); move("sAlong", 2); break;
      case "contact": {
        const [a, b] = i.part, hit = a + "|" + b;
        if (hit === "base|stop" && hasStop(st)) { for (const L of [1, LEG_TIP]) if (L > legOf(st)) add({ leg: put(L) }); move("sH", -4); move("sSide", 1.5); move("sAlong", -2); }
        else if (sys === "p") { const e = st.ext?.P; if (e) { const s = num(e.side) || 0; add(extPatch(st, "P", { side: put(-s) })); for (const d of [5, 10]) add(extPatch(st, "P", { side: put(s + (s < 0 ? -d : d)) })); add({ ext: { ...st.ext, P: null } }, ru("Без удлинения прыжковой")); } }
        else if (sys === "a") { move("BB", 5); move("BB", -5); move("span", 2); rope("jump", 0.9); }
        else { if (sys === "pl" || BLK(sys)) move("yE", 1.5); for (const d of [15, -15, 30, -30]) { const v = (num(st.jAng) || 0) + d; if (Math.abs(v) <= 90) add({ jAng: put(v) }); } rope("jump", 0.9); }
        break;
      }
      case "wall": if (num(st.jAng)) add({ jAng: "0" }); if (sys === "p") { move("dist", 3); move("dist", 6); } else if (sys === "a") { move("BB", 8); move("wB1", 4); } else { if (sys === "i") { if (!st.stopAuto) add({ stopAuto: true }, BOTH.stopAuto.text()); move("sAlong", 4); } move("yE", 2); move("yE", 4); } rope("jump", 0.9); rope("jump", 0.8); break;
      case "rest": rope("jump", 1.05); rope("jump", 1.1); if (sys === "p") move("dist", -2); else if (sys !== "a") move("yE", -2); break;
    }
    return list;
  }

  /* the most a part carries (kN per rope), in the normal jump and in the failures */
  const partLoad = (runs, part) => {
    const of = r => Math.max(0, ...Object.entries(r.ropes).filter(([k]) => k.split(" ")[0] === part).map(([, v]) => v));
    return { normal: of(runs[0]), fail: Math.max(0, ...runs.slice(1).map(of)) };
  };
  const PART_ACC = { sec: ruN("вторичную"), base: ruN("базу"), base2: ruN("базу 2"), stop: ruN("стоповую"), jump: ruN("прыжковую") };
  /* the exit moved further from the pulleys (bases) or the anchor (pendulum) by d, the jump rope as it is */
  function further(st, g, d) {
    const L = jumpLen(st);
    if (st.sys === "p") {
      const dp = num(st.dist), hA = num(st.hA), max = Math.sqrt(Math.max(0, (0.98 * L) ** 2 - hA * hA));
      const to = Math.min(max, dp + d);
      if (!(to > dp + 0.2)) return null;
      return { title: ru("Экзит дальше от анкера: {0} м по горизонтали", fmt(to)), patch: { dist: String(+to.toFixed(2)), jumpAuto: false, jump: resolve(st).jump } };
    }
    if (st.sys !== "h") return null;
    /* across the base, at the same place along it */
    const A = g.A, ABp = g.ABp, up = Math.hypot(g.u[0], g.u[1]), uP = [g.u[0] / up, g.u[1] / up];
    const xE = -(A[0] * uP[0] + A[1] * uP[1]), y = Math.hypot(A[0] + uP[0] * xE, A[1] + uP[1] * xE);
    const h = A[2], max = Math.sqrt(Math.max(0, (0.98 * L) ** 2 - h * h));
    const to = Math.min(max, y + d);
    if (!(to > y + 0.2)) return null;
    const EA = Math.hypot(xE, to), EB = Math.hypot(ABp - xE, to);
    return { title: ru("Экзит дальше от базы: {0} м вместо {1}", fmt(to), fmt(y)), patch: { EA: String(+EA.toFixed(2)), EB: String(+EB.toFixed(2)) } };
  }

  /* ---------- the wall under the exit ---------- */
  /* how often the jumper comes back to the wall, when the push at the exit, the ropes and the pretension are not exactly as set */
  /* runs from..to-1 of the N: the page splits them between Workers (16.12.2026); the same draws whatever the split */
  function wallRisk(st, N = 16, progress = () => {}, from = 0, to = N) {
    const g = geometry(st);
    if (g.errors.length) return null;
    const near = Math.max(LIMITS.WALL[0], LIMITS.WALL[1] * g.Lj);
    let rnd = 12345;
    const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
    for (let i = 0; i < 4 * from; i++) rand();
    let hits = 0, closest = Infinity, speed = 0;
    for (let i = from; i < to; i++) {
      const push = 2.5 * rand(), turn = (rand() - 0.5) * 40 * Math.PI / 180, stiff = 0.85 + 0.3 * rand(), pre = 0.7 + 0.6 * rand();
      const n = [g.n[0] * Math.cos(turn) - g.n[1] * Math.sin(turn), g.n[0] * Math.sin(turn) + g.n[1] * Math.cos(turn), 0];
      const cfg = config(st, g, { share: 0.5, h: 2, stiff, pre });
      cfg.v0 = [n[0] * push, n[1] * push, 0];
      const r = RJE.run(cfg);
      if (r.wallMin < near) { hits++; speed = Math.max(speed, r.wallV); }
      closest = Math.min(closest, r.wallMin);
      progress(i + 1 - from, to - from);
    }
    return { N: to - from, hits, p: hits / (to - from), closest, speed, near };
  }

  return { cdaOf, fallOf, swingOf, fixes, scaleTo, describe, ideas, needOf, oldRoom, FIX, JX_DEF, triA, wallA, turnA, wB1For, BLK, SKT, knotted, LIMITS, PULLEY, STOP_K, partName, optimize, optList, optRow, optMore, optNow, optJoin, lowering, required, defaults, geometry, config, evaluate, jumpsOf, runOf, join, advise, wallRisk, optShown, optRig, longest, test, menu, bungees, matDef, setData, jumpLen, autoJump, autoJumpLen, resolve, num, fmt, situations, PARTS, farAnchor, extFar, legOf, relabel, contacts, CONTACT };
})();

if (typeof module !== "undefined") module.exports = RJ;
}],
"model/zip/engine.js": [{"../phys.js":"model/phys.js","../rj/materials.js":"model/rj/materials.js"}, function (module, exports, require) {
"use strict";
/* The trolley (zipline) tab: the cable, the trolley on it, the air and the brake. Physics and sources: ../../PHYSICS.md, «Троллей».
   Plane x (from the exit to the landing), y up, 0 = the ground at the landing. Forces in N, masses in kg, lengths in m; kN only in the settings.
   The cable is quasi-static: at every place of the trolley it hangs in balance (the waves in it are faster than the trolley). The path of the
   trolley is therefore not given, it follows from the weight. Along that path the speed is counted in time: gravity, the support of the cable,
   air, rolling, brake. */
var ZIP = (() => {
  const P = typeof PHYS !== "undefined" ? PHYS : require("../phys.js"), ruN = s => s;
  const ROPES = typeof RJ_ROPES !== "undefined" ? RJ_ROPES : require("../rj/materials.js").RJ_ROPES;
  const G = P.G, KMH = 3.6, NECK = 2, CREEP = 0.7; /* the trolley starts and ends so far from the anchors, m: at the anchor itself the cable makes a kink */

  /* ---------- what can be chosen ---------- */
  /* steel: gm g/m, mbs kN (class 1770); stiffness from the metal in a metre: E 100 GPa of a worked-in rope (90–110) */
  const steel = (name, d, gm, mbs) => ({ name, kind: "steel", d, gm, mbs, EA: 100e9 * gm / 1000 / 7850 / 1.03 });
  /* ropes always come in twos, each with its own trolley and its own anchors (user, 19.12.2026); all the numbers here are of one of them */
  const rope = (key, name, d, n = 2) => { const r = ROPES[key]; return { name, kind: key, d, n, gm: r.gm, mbs: r.mbs, pts: [[0, 0], ...r.pts.map(([F, e]) => [F * 1000, e])] }; };
  const CABLES = {
    s10: steel(ruN("Сталь 10 мм, 6×19"), 10, 400, 63), s12: steel(ruN("Сталь 12 мм, 6×19"), 12, 576, 90.7),
    static: rope("static", ruN("Статика 10–11 мм, две верёвки"), 10.5), htp: rope("htp", ruN("Суперстатика 9 мм, две верёвки"), 9),
  };
  /* how many lines carry the person, and these lines as one: the same tension in each, so weight, stiffness and force go by their number */
  const lines = s => CABLES[s.cable].n || 1;
  const bundle = (c, n) => n === 1 ? c : { ...c, gm: c.gm * n, pts: c.pts.map(([F, e]) => [F * n, e]) };
  /* what is left of the strength where the line is fixed, %: clamps on steel, knots on a rope */
  const ENDS = { steel: 80, rope: 65 }, endsOf = cable => CABLES[cable].kind === "steel" ? ENDS.steel : ENDS.rope;
  /* mu: rolling resistance as a share of the force on the trolley; vmax km/h; wll: working load, kN */
  const TROLLEYS = {
    small: { name: "Petzl Tandem Speed", kg: 0.27, mu: 4, vmax: 72, wll: 10, dmax: 13 },
    trac: { name: "Petzl TRAC", kg: 0.49, mu: 3, vmax: 90, wll: 1.4, dmax: 13 },
    big: { name: ruN("Каретка 100 мм"), kg: 2.5, mu: 1.6, vmax: 140, wll: 5, dmax: 22, steel: true },
  };
  /* the drag area of a person of 80 kg, m²; low: how far the lowest point of the body is under the harness point, m */
  const POSES = {
    sit: { name: ruN("Сидя, ноги вперёд"), cda: 0.35, low: 1 }, tuck: { name: ruN("Полулёжа, поджав ноги"), cda: 0.25, low: 0.6 },
    prone: { name: ruN("Лёжа, головой вперёд"), cda: 0.17, low: 0.4 }, star: { name: ruN("Сидя, руки и ноги в стороны"), cda: 0.5, low: 1 },
  };
  /* share: which part of the given travel the heaviest one may use when the strength is chosen by itself */
  const BRAKES = {
    none: { name: ruN("Без тормоза") }, magnet: { name: ruN("Магнитный"), unit: ruN("Н на м/с"), vmax: 72 },
    spring: { name: ruN("Пружина или банджи"), unit: ruN("Н/м") }, rub: { name: ruN("Трение"), unit: ruN("Н") },
  };
  const LIMITS = { D: [10, 3000], hA: [1, 1500], hB: [0.5, 1000], gA: [-500, 1500], dip: [-200, 1000], T: [0.2, 200], mass: [20, 200], mMin: [20, 200], mMax: [20, 200], wind: [-20, 20], lan: [0.1, 5], tm: [0.1, 30], mu: [0.1, 15], vmax: [10, 250], wll: [0.5, 100],
    bStart: [2, 200], bTravel: [1, 200], bK: [1, 1e5], need: [0, 100], sf: [1, 20], eff: [20, 100], gmax: [0.2, 6] };
  const SAG_MAX = 0.12; /* the deepest sag of the empty cable, share of the span: the parabola is exact to 0,1 % of the length there */
  const DEFAULTS = { D: 150, hA: 17, hB: 4, gA: 0, dip: 8, cable: "s12", T: 2, mass: 80, mMin: 40, mMax: 120, pose: "sit", wind: 0, lan: 0.5, trolley: "trac", tm: 0.49, mu: 3, vmax: 90, wll: 1.4,
    brake: "magnet", bStart: 27, bTravel: 25, bK: "", need: 1, sf: 5, eff: 80, gmax: 2.5 };

  /* ---------- the cable ---------- */
  function strainOf(c) {
    if (c.EA) return F => F / c.EA;
    const p = c.pts, last = p[p.length - 1], prev = p[p.length - 2], k = (last[1] - prev[1]) / (last[0] - prev[0]);
    return F => { if (F >= last[0]) return last[1] + k * (F - last[0]); for (let i = 1; i < p.length; i++) if (F <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (Math.max(F, 0) - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); };
  }
  /* a hanging piece: l across, h down from one end to the other, horizontal force H: its length (a parabola over the chord) */
  const arc = (l, h, H, w) => { const c = Math.hypot(l, h); return c + w * w * l ** 4 / (24 * H * H * c); };
  /* rising root of f between lo and hi: false position with a bisection every third step */
  function root(f, lo, hi, tol) {
    let a = f(lo), b = f(hi), side = 0;
    for (let i = 0; i < 100 && hi - lo > tol; i++) {
      const x = i % 3 === 2 || !(b > a) ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, (lo * b - hi * a) / (b - a))), v = f(x);
      if (v < 0) { lo = x; a = v; if (side < 0) b /= 2; side = -1; } else { hi = x; b = v; if (side > 0) a /= 2; side = 1; }
    }
    return (lo + hi) / 2;
  }
  /* the empty cable: T at the upper anchor. null: no balance with this tension (the cable is heavier than that) */
  function empty(c, D, h, T) {
    const w = c.gm / 1000 * G, chord = Math.hypot(D, h), ww = w * chord / D, top = H => Math.hypot(H, H * Math.abs(h) / D + ww * D / 2);
    const low = ww * D / (8 * SAG_MAX); /* the horizontal force of the deepest sag allowed */
    if (!(top(low) <= T)) return null;
    const H = root(x => top(x) - T, low, T, 1e-7 * T), mean = T - w * Math.abs(h) / 2;
    return { H, w, sag: ww * D * D / (8 * H), chord, L0: arc(D, h, H, w) / (1 + strainOf(c)(mean)), T };
  }
  /* least tension that this function takes, N */
  const leastT = (c, D, h) => { const w = c.gm / 1000 * G * Math.hypot(D, h) / D, H = w * D / (8 * SAG_MAX); return Math.hypot(H, H * Math.abs(h) / D + w * D / 2); };

  /* the tension at the upper anchor with which the empty cable sags so much, N */
  const tensionFor = (c, D, h, sag) => { const ww = c.gm / 1000 * G * Math.hypot(D, h) / D, H = ww * D * D / (8 * sag); return Math.hypot(H, H * Math.abs(h) / D + ww * D / 2); };

  /* heights are given over the ground at each end; everything is counted from the ground at the landing */
  const topOf = s => s.gA + s.hA;
  /* the ground at x: from the exit to the landing, with a hollow (or a hill, dip < 0) between them */
  const ground = (s, x) => { const k = Math.min(1, Math.max(0, x / s.D)); return s.gA * (1 - k) - 4 * s.dip * k * (1 - k); };
  /* the line with the trolley at x: y of the trolley, T of the cable at it, N: the force of the cable on the trolley, and its direction.
     Without friction in the trolley both sides pull alike and the support lies on the bisector; the weight along the cable is what drives. */
  function Line(s, M, n = lines(s)) { /* n: how many of the lines hold; T is given for each */
    const c = bundle(CABLES[s.cable], n), D = s.D, A = topOf(s), e = empty(c, D, A - s.hB, s.T * 1000 * n), w = e.w, strain = strainOf(c), L0 = e.L0, W = M * G;
    const side = (l, h, T) => { let H = T; const ww = w * Math.hypot(l, h) / l; let t = h / l; for (let i = 0; i < 4; i++) { t = (h / l) - ww * l / (2 * H); H = T / Math.hypot(1, t); } return [1 / Math.hypot(1, t), t / Math.hypot(1, t), H]; };
    const at = (x, y, T) => {
      const a = side(x, A - y, T), b = side(D - x, s.hB - y, T), tx = b[0] + a[0], ty = b[1] - a[1], k = Math.hypot(tx, ty);
      const nx = -ty / k, ny = tx / k; /* across the bisector, up */
      return { nx, ny, N: T * ((b[0] - a[0]) * nx + (a[1] + b[1]) * ny), H1: a[2], H2: b[2] };
    };
    const yOf = (x, T) => {
      const f = y => { const q = at(x, y, T); return W * q.ny - q.N; }; /* rises with y: higher, the cable holds less */
      let hi = A + (s.hB - A) * x / D + 1e-6, step = (W + w * D) * D / (4 * T) + 0.01, lo = hi - step;
      for (let i = 0; i < 40 && f(lo) > 0; i++) { hi = lo; step *= 2; lo -= step; }
      return root(f, lo, hi, 1e-7 * D);
    };
    const need = (x, y, T) => {
      const q = at(x, y, T), l1 = arc(x, A - y, q.H1, w), l2 = arc(D - x, s.hB - y, q.H2, w);
      return l1 / (1 + strain(T + w * (A - y) / 2)) + l2 / (1 + strain(T + w * (s.hB - y) / 2));
    };
    let last = e.T, lastY = null, lastX = 0, rate = 0;
    const result = (x, y, T) => { const q = at(x, y, T); if (lastY !== null && x > lastX) rate = (y - lastY) / (x - lastX); last = T; lastY = y; lastX = x; return { x, y, T, N: q.N, nx: q.nx, ny: q.ny, TA: T + w * (A - y), TB: T + w * (s.hB - y) }; };
    /* Newton for both unknowns from the place before; null where it does not settle */
    function quick(x) {
      if (lastY === null) return null;
      const res = (y, lg) => { const T = Math.exp(lg), q = at(x, y, T); return [(W * q.ny - q.N) / W, (L0 - need(x, y, T)) / L0 * 100]; };
      let y = lastY + rate * (x - lastX), lg = Math.log(last);
      for (let i = 0; i < 12; i++) {
        const f = res(y, lg), dy = 1e-6 * D, a = res(y + dy, lg), b = res(y, lg + 1e-6), a1 = (a[0] - f[0]) / dy, a2 = (a[1] - f[1]) / dy, b1 = (b[0] - f[0]) / 1e-6, b2 = (b[1] - f[1]) / 1e-6, det = a1 * b2 - a2 * b1;
        const sy = (f[0] * b2 - f[1] * b1) / det, sl = (a1 * f[1] - a2 * f[0]) / det;
        if (!(Math.abs(sl) < 2) || !Number.isFinite(sy)) return null;
        y -= sy; lg -= sl;
        if (Math.abs(sy) < 1e-8 * D && Math.abs(sl) < 1e-8) return lg > 0 && y < A + (s.hB - A) * x / D + 1e-6 * D ? result(x, y, Math.exp(lg)) : null;
      }
      return null;
    }
    function solve(x) {
      const fast = quick(x); if (fast) return fast;
      const f = lg => { const T = Math.exp(lg); return L0 - need(x, yOf(x, T), T); }; /* rises with T */
      let lo = Math.log(last / 1.05), hi = Math.log(last * 1.05);
      for (let i = 0; i < 60 && f(lo) > 0; i++) lo -= 0.1 * 1.3 ** i; for (let i = 0; i < 60 && f(hi) < 0; i++) hi += 0.1 * 1.3 ** i;
      const T = Math.exp(root(f, lo, hi, 1e-6));
      return result(x, yOf(x, T), T);
    }
    /* the trolley held at x and y, lower than its balance: the tension and the force up */
    const hold = (x, y, from) => {
      const f = lg => L0 - need(x, y, Math.exp(lg)); let lo = Math.log(from) - 0.02, hi = lo + 0.1;
      for (let i = 0; i < 40 && f(lo) > 0; i++) lo -= 0.1; for (let i = 0; i < 60 && f(hi) < 0; i++) hi += 0.1 * 1.3 ** i;
      const T = Math.exp(root(f, lo, hi, 1e-6)), a = side(x, A - y, T), b = side(D - x, s.hB - y, T);
      return { T, F: T * (a[1] + b[1]), TA: T + w * (A - y), TB: T + w * (s.hB - y) };
    };
    return { solve, hold, empty: e, slow: x => { lastY = null; return solve(x); } };
  }
  /* one of two ropes breaks with the person at x: they drop onto the other one, which keeps its length. The lowest point and the greatest pull by
     energy: the weight works all the way down, the rope takes it back; nothing is lost, so this is the upper edge. Only up and down */
  function snap(s, M, x) {
    const two = Line(s, M).slow(x), one = Line(s, M, 1), y1 = one.slow(x).y, W = M * G, dy = Math.max(0.005, (two.y - y1) / 12);
    let y = two.y, q = one.hold(x, y, two.T / 2), E = 0;
    for (let i = 0; i < 400; i++) {
      const p = one.hold(x, y - dy, q.T), dE = (W - (q.F + p.F) / 2) * dy;
      if (E + dE < 0) { const k = E / -dE; y -= k * dy; q = one.hold(x, y, q.T); break; }
      E += dE; y -= dy; q = p;
    }
    return { x, y0: two.y, y, still: y1, T: Math.max(q.TA, q.TB), g: q.F / W };
  }
  /* the path: places from one end to the other, closer together at the ends, with the pull along the path (per kg) and its slope */
  function track(s, M, n = 121) {
    const line = Line(s, M), x0 = NECK, x1 = s.D - NECK, p = [];
    for (let i = 0; i < n; i++) p.push(line.solve(x0 + (x1 - x0) * (0.5 - 0.5 * Math.cos(Math.PI * i / (n - 1)))));
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[Math.min(n - 1, i + 1)];
      const d1 = i ? (b.y - a.y) / (b.x - a.x) : NaN, d2 = i < n - 1 ? (c.y - b.y) / (c.x - b.x) : NaN, h1 = b.x - a.x, h2 = c.x - b.x;
      b.dy = i === 0 ? d2 : i === n - 1 ? d1 : (d1 * h2 + d2 * h1) / (h1 + h2);
      b.bend = i === 0 || i === n - 1 ? 0 : 2 * (d2 - d1) / (h1 + h2) / (1 + b.dy ** 2) ** 1.5;
    }
    if (n > 2) { p[0].dy += (p[0].dy - p[1].dy); p[n - 1].dy += (p[n - 1].dy - p[n - 2].dy); p[0].bend = p[1].bend; p[n - 1].bend = p[n - 2].bend; }
    for (const q of p) { const c = Math.hypot(1, q.dy); q.pull = -G * q.dy / c + q.N / M * (q.nx + q.ny * q.dy) / c; }
    return { p, M, empty: line.empty };
  }
  /* the values of the path at x */
  function look(tr, x) {
    const p = tr.p; let lo = 0, hi = p.length - 1;
    while (hi - lo > 1) { const m = lo + hi >> 1; if (p[m].x <= x) lo = m; else hi = m; }
    const a = p[lo], b = p[hi], k = Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x))), mix = f => a[f] + (b[f] - a[f]) * k;
    /* the height by the slopes at both ends, so that the picture has no corners */
    const h = b.x - a.x, y = a.y * (1 + 2 * k) * (1 - k) ** 2 + h * a.dy * k * (1 - k) ** 2 + b.y * k * k * (3 - 2 * k) - h * b.dy * k * k * (1 - k);
    return { x, y, dy: mix("dy"), T: mix("T"), N: mix("N"), pull: mix("pull"), bend: mix("bend"), TA: mix("TA"), TB: mix("TB") };
  }

  /* the waves: on a loose cable a fast heavy rider pulls more than the balance says. Share to add to the tension, from the chain of masses
     (studies/waves.js, studies/tension.js): 11·(v/c)²·W/T0, c the speed of the wave in the empty cable; it fits 26 rides within 0,12 */
  const bounce = (s, M, v) => { const n = lines(s), T0 = s.T * 1000 * n, c2 = T0 / (CABLES[s.cable].gm * n / 1000); return 0.01 + 11 * v * v / c2 * M * G / T0; };

  /* ---------- the ride ---------- */
  const area = (pose, m) => POSES[pose].cda * (m / 80) ** (2 / 3);
  function brakeForce(s, k, into, v) {
    if (into <= 0 || into > s.bTravel || s.brake === "none" || !(k > 0)) return 0;
    return s.brake === "magnet" ? k * v : s.brake === "spring" ? k * into : k;
  }
  /* where the ground is watched: from 6 m after the exit to 3 m before the end, where the platforms are */
  const watched = s => [Math.min(6, s.D / 4), s.D - 3];
  const lowOf = s => s.lan + POSES[s.pose].low;
  /* from x0 with the speed v0 to a stop or to the end of the line; with from.ground also to the place where the body meets the ground. m: the person; tr: the path of that weight */
  function ride(s, tr, m, k, from = {}, film) {
    const M = tr.M, cda = area(s.pose, m), mu = s.mu / 100, end = s.D - NECK, bx = s.D - s.bStart, len = s.lan + 0.4, wind = s.wind, low = lowOf(s), [g0, g1] = watched(s);
    let x = from.x ?? NECK, v = from.v ?? 0, t = 0, th = 0, om = 0, top = 0, topX = x, dec = 0, swing = 0, sup = 0, out = "", into = 0, vb = null, next = 0;
    const acc = (x, v, dir) => {
      const q = look(tr, x), air = v + wind, N = q.N + M * v * v * q.bend, b = v > 0 ? brakeForce(s, k, x - bx, v) / M : s.brake === "spring" && v < 0 ? 0.6 * brakeForce(s, k, x - bx, v) / M : 0;
      const drag = 0.5 * P.RHO * cda * air * Math.abs(air) / M, rub = mu * Math.max(0, N) / M;
      return { q, N, b, drag, rub, a: q.pull - drag - b - dir * rub };
    };
    const tMax = 60 + 8 * s.D / 3;
    for (let i = 0; i < 4e5 && t < tMax; i++) {
      const now = acc(x, v, v >= 0 ? 1 : -1);
      if (film && t >= next) { film.push({ t, x, y: now.q.y, v, T: now.q.T, b: now.b, th }); next += s.D > 600 ? 0.1 : 0.05; }
      /* steps short against the brake and the swing: 0,02 s on the way, down to 0,5 ms in a hard brake */
      const inB = s.brake !== "none" && x > bx - Math.max(0.5, v * 0.05), dt = inB ? Math.min(0.004, 0.02 * Math.max(0.2, s.brake === "magnet" ? Math.max(0.005, 5 * M / k) : 1), 0.1 / Math.max(1, v), s.brake === "magnet" ? 0.3 * M / k : 1) : Math.min(0.02, 0.4 / Math.max(1, v));
      const mid = acc(x + v * dt / 2 / Math.hypot(1, now.q.dy), v + now.a * dt / 2, 1), v1 = v + mid.a * dt;
      /* a stop; also the endless creep to the place where the wind and the slope are equal */
      if (v1 <= 0 && (v > 0 || now.a <= 0) || v < 0.05 && t > 5 && now.a <= 0) { out = "stop"; break; }
      const at = -mid.a - (mid.drag); /* the body swings: forward when the trolley slows down, back in the wind */
      om += (-(G / len) * Math.sin(th) + at / len * Math.cos(th) - 0.6 * om) * dt; th += om * dt;
      x += (v + v1) / 2 * dt / Math.hypot(1, mid.q.dy); v = v1; t += dt;
      if (mid.N > sup) sup = mid.N;
      if (v > top) { top = v; topX = x; }
      if (vb === null && x >= bx) vb = v;
      /* a magnetic brake only slows: the last creep down the slope is for the instructor or the end stop */
      if (s.brake === "magnet" && mid.b > 0 && v < CREEP) { v = 0; out = "stop"; into = Math.max(into, x - bx); break; }
      if (mid.b > 0) { dec = Math.max(dec, mid.b / G); into = Math.max(into, Math.min(s.bTravel, x - bx)); swing = Math.max(swing, Math.abs(th)); }
      if (s.brake !== "none" && x - bx >= s.bTravel) { x = bx + s.bTravel; out = "end"; break; }
      if (from.ground && x >= g0 && x <= g1 && look(tr, x).y - low <= ground(s, x)) { out = "ground"; break; }
      if (from.until !== undefined && x >= from.until) { out = "until"; break; }
      if (x >= end) { x = end; out = "end"; break; }
    }
    if (film) film.push({ t, x, y: look(tr, x).y, v: out === "end" || out === "ground" ? v : 0, T: look(tr, x).T, b: 0, th });
    return { m, x, t, v: out && out !== "stop" ? v : 0, out: out || "stop", top, topX, sup, dec, swing: swing * 180 / Math.PI, into, vb };
  }
  /* the speed at the brake; null: does not get there */
  function arrival(s, tr, m) {
    const r = ride(s, tr, m, 0, { until: s.D - s.bStart });
    return r.out === "until" ? r.v : null;
  }
  /* the strength of the brake with which the heaviest one uses 85 % of the travel */
  function autoBrake(s, tr, m) {
    if (s.brake === "none") return 0;
    const v = arrival(s, tr, m) ?? 3, used = k => { const r = ride(s, tr, m, k, { x: s.D - s.bStart, v }); return r.out === "end" ? Infinity : r.into; };
    let lo = 0.1, hi = 10;
    while (used(hi) > 0.85 * s.bTravel && hi < 1e6) { lo = hi; hi *= 3; }
    for (let i = 0; i < 24 && hi / lo > 1.005; i++) { const c = Math.sqrt(lo * hi); if (used(c) > 0.85 * s.bTravel) lo = c; else hi = c; }
    return hi;
  }

  return { G, KMH, NECK, CREEP, SAG_MAX, ENDS, endsOf, steel, rope, lines, tensionFor, snap, watched, lowOf, topOf, ground, CABLES, TROLLEYS, POSES, BRAKES, LIMITS, DEFAULTS, strainOf, arc, root, empty, leastT, Line, track, look, ride, autoBrake, arrival, bounce, area, brakeForce };
})();
if (typeof module !== "undefined") module.exports = ZIP;
}],
"model/zip/model.js": [{"./engine.js":"model/zip/engine.js"}, function (module, exports, require) {
"use strict";
/* The trolley tab without the page: the check of the settings, the whole ride for three weights, what is wrong with it and what helps.
   Every remedy is counted before it is offered: it takes its trouble away and brings no worse one. Physics: ../../PHYSICS.md, «Троллей». */
var ZIPM = (() => {
  const Z = typeof ZIP !== "undefined" ? ZIP : require("./engine.js"), L = typeof RJ_LANG !== "undefined" ? RJ_LANG : { ru: (t, ...v) => t.replace(/\{(\d+)\}/g, (a, i) => v[i] ?? a), dec: s => s };
  const ru = L.ru, ruN = s => s, { G, KMH, LIMITS, CABLES, TROLLEYS, BRAKES, POSES } = Z;
  const num = v => typeof v === "number" ? v : /^\s*[-+−]?(\d+([.,]\d*)?|[.,]\d+)\s*$/.test(String(v ?? "")) ? +String(v).trim().replace("−", "-").replace(",", ".") : NaN;
  const fmt = (v, d = 1) => Number.isFinite(v) ? L.dec(v.toFixed(d).replace(".", ",").replace("-", "−")) : "—";
  const kmh = v => fmt(v * KMH, 0);
  /* name, unit, and the step of − and + */
  const FIELDS = {
    D: [ruN("Расстояние"), ruN("м"), 5], hA: [ruN("Высота старта"), ruN("м"), 1], hB: [ruN("Высота остановки"), ruN("м"), 0.5],
    gA: [ruN("Перепад земли"), ruN("м"), 1], dip: [ruN("Глубина низины"), ruN("м"), 1], T: [ruN("Преднатяжение"), ruN("кН"), 0.5],
    mass: [ruN("Вес человека"), ruN("кг"), 5], mMin: [ruN("Самый лёгкий"), ruN("кг"), 5], mMax: [ruN("Самый тяжёлый"), ruN("кг"), 5], wind: [ruN("Встречный ветер"), ruN("м/с"), 1], lan: [ruN("От троса до обвязки"), ruN("м"), 0.1],
    tm: [ruN("Вес блочка"), ruN("кг"), 0.1], mu: [ruN("Сопротивление качению"), "%", 0.5], vmax: [ruN("Предел скорости"), ruN("км/ч"), 5], wll: [ruN("Рабочая нагрузка"), ruN("кН"), 0.5],
    bStart: [ruN("От тормоза до финиша"), ruN("м"), 1], bTravel: [ruN("Ход тормоза"), ruN("м"), 1], bK: [ruN("Сила тормоза"), "", 1],
    need: [ruN("Запас до земли"), ruN("м"), 0.5], sf: [ruN("Запас прочности от"), "", 0.5], eff: [ruN("Прочность концов троса"), "%", 5], gmax: [ruN("Торможение до"), "G", 0.1],
  };
  const NUMS = Object.keys(FIELDS);
  FIELDS.sag = [ruN("Провис без человека"), ruN("м"), 0.1]; /* the tension told another way: the page turns one into the other */
  /* the settings as numbers; errors: { field: text }; block: a text about the whole line */
  function read(raw) {
    const s = { ...Z.DEFAULTS }, err = {}, mend = {}; /* mend: the nearest value that is all right */
    for (const k of ["cable", "pose", "trolley", "brake"]) if (raw[k] !== undefined) s[k] = raw[k];
    if (!CABLES[s.cable]) s.cable = Z.DEFAULTS.cable; if (!POSES[s.pose]) s.pose = "sit"; if (!BRAKES[s.brake]) s.brake = "none"; if (s.trolley !== "own" && !TROLLEYS[s.trolley]) s.trolley = "own";
    for (const k of NUMS) {
      const text = raw[k] ?? Z.DEFAULTS[k], off = s.brake === "none" && /^b[A-Z]/.test(k);
      if (k === "bK" && String(text).trim() === "") { s.bK = ""; continue; }
      const v = num(text), [a, b] = LIMITS[k];
      if (off) { s[k] = Number.isFinite(v) ? v : Z.DEFAULTS[k]; continue; }
      if (!Number.isFinite(v)) { err[k] = ru("Нужно число"); mend[k] = Z.DEFAULTS[k]; continue; }
      if (v < a || v > b) { err[k] = ru("От {0} до {1}", fmt(a, a % 1 ? 1 : 0), fmt(b, 0)); mend[k] = v < a ? a : b; }
      s[k] = v;
    }
    if (s.brake === "none") Object.assign(s, { bStart: Math.min(5, s.D / 3), bTravel: 1, bK: "" });
    const bad = k => err[k] !== undefined;
    if (!bad("mMin") && !bad("mMax") && s.mMin > s.mMax) { err.mMax = ru("Меньше, чем самый лёгкий"); mend.mMax = s.mMin; }
    if (s.brake !== "none" && !bad("bStart") && !bad("bTravel") && !bad("D")) {
      if (s.bStart > s.D * 0.6) { err.bStart = ru("Не больше {0} м: 60 % линии", fmt(Math.floor(s.D * 0.6), 0)); mend.bStart = Math.floor(s.D * 0.6); }
      else if (s.bTravel > s.bStart - Z.NECK) {
        /* the last 2 m before the anchor are not for the trolley */
        if (s.bStart <= Z.NECK) { err.bStart = ru("Нужно больше 2 м: ближе к анкеру блочок не подъезжает"); mend.bStart = 5; }
        else { err.bTravel = ru("Не больше {0} м: последние 2 м до анкера блочок не проходит", fmt(s.bStart - Z.NECK, s.bStart % 1 ? 1 : 0)); mend.bTravel = s.bStart - Z.NECK; }
      }
    }
    if (!Object.keys(err).length) {
      const h = Z.topOf(s) - s.hB, least = Z.leastT(CABLES[s.cable], s.D, h) / 1000;
      if (Math.abs(h) > s.D) { err.hA = ru("Линия круче 45°: такие троллеи калькулятор не считает"); const to = s.hA - Math.sign(h) * (Math.abs(h) - s.D); if (to >= LIMITS.hA[0]) mend.hA = Math.floor(to); }
      else if (s.T <= least) err.T = ru("Нужно больше {0} кН: иначе трос под своим весом провиснет больше чем на {1} % длины", fmt(least, 1), 100 * Z.SAG_MAX), mend.T = Math.ceil(least * 10.5) / 10;
      else if (s.T > CABLES[s.cable].mbs) { err.T = ru("Больше прочности троса ({0} кН)", fmt(CABLES[s.cable].mbs, 0)); mend.T = Math.max(Math.ceil(least * 10.5) / 10, Math.round(CABLES[s.cable].mbs / 10)); }
    }
    return { s, err, mend, ok: !Object.keys(err).length };
  }

  /* the ride of the lightest, of the person and of the heaviest; rough: fewer places of the path, for the search of remedies; film: frames for the play */
  function evaluate(s, rough, film) {
    const n = rough ? 49 : 161, all = [s.mMin, s.mass, s.mMax], heavy = Math.max(...all), two = Z.lines(s), tracks = new Map(all.map(m => [m, Z.track(s, m + two * s.tm, n)]));
    const k = s.brake === "none" ? 0 : s.bK !== "" ? s.bK : Z.autoBrake(s, tracks.get(heavy), heavy), cable = CABLES[s.cable], w = cable.gm * two / 1000 * G, low = Z.lowOf(s), [g0, g1] = Z.watched(s), bx = s.brake === "none" ? s.D - Z.NECK : s.D - s.bStart;
    const riders = all.map((m, i) => {
      const tr = tracks.get(m), M = m + two * s.tm; let frames = film ? [] : null, r = Z.ride(s, tr, m, k, {}, frames);
      let clear = Infinity, clearX = 0, TA = 0, TB = 0, tx = 0;
      for (const p of [...tr.p.filter(p => p.x < r.x), Z.look(tr, r.x)]) { /* watched as far as they get and no further */
        if (p.x >= g0 && p.x <= g1) { const c = p.y - low - Z.ground(s, p.x); if (c < clear) { clear = c; clearX = p.x; } }
        if (p.TA > TA) { TA = p.TA; tx = p.x; } if (p.TB > TB) TB = p.TB;
      }
      /* the ride ends where the body meets the ground; how deep it would be under it stays in clear */
      if (clear < 0) { if (film) frames = []; r = Z.ride(s, tr, m, k, { ground: true }, frames); if (r.out !== "ground") clear = 0; }
      const more = 1 + Z.bounce(s, M, r.top), got = r.out !== "ground" && r.x >= bx - 0.01, fail = s.brake === "none" ? r : Z.ride({ ...s, brake: "none" }, tr, m, 0), at = Z.look(tr, r.x);
      return { ...r, i, got, low, clear, clearX, N: r.sup / 1000 / two, TA: TA * more / 1000 / two, TB: TB * more / 1000 / two, tx, more, hold: at.pull * M - (s.brake === "spring" ? Z.brakeForce(s, k, r.x - bx, 0) : 0),
        /* what is left of the speed at the end of the line if the brake does not work */
        noBrake: fail.out === "end" ? fail.v : 0, frames, sag: (Z.topOf(s) + (s.hB - Z.topOf(s)) * at.x / s.D) - at.y, track: tr };
    });
    const force = Math.max(...riders.map(r => Math.max(r.TA, r.TB))), e = tracks.get(heavy).empty;
    /* one of two ropes breaks: the heaviest one drops onto the other */
    let broken = null;
    if (two > 1) {
      const far = Math.min(g1, Math.max(bx, riders.find(r => r.m === heavy).x)), many = rough ? 5 : 15, at = Array.from({ length: many }, (_, i) => Z.snap(s, heavy + two * s.tm, g0 + Math.max(0, far - g0) * i / (many - 1)));
      for (const q of at) q.clear = q.y - low - Z.ground(s, q.x);
      const worst = at.reduce((a, b) => b.clear < a.clear ? b : a), T = Math.max(...at.map(q => q.T)) / 1000;
      broken = { at, clear: worst.clear, x: worst.x, T, sf: cable.mbs * s.eff / 100 / T, g: Math.max(...at.map(q => q.g)), drop: Math.max(...at.map(q => q.y0 - q.y)) };
    }
    /* 20 °C colder: only steel shrinks enough to say so */
    let cold = null;
    if (cable.EA) { const f = T => { const q = Z.empty(cable, s.D, Z.topOf(s) - s.hB, T); return q ? q.L0 - e.L0 * (1 - 12e-6 * 20) : 1; }; let a = e.T, b = e.T * 1.2 + cable.EA * 3e-4; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (f(c) > 0) a = c; else b = c; } cold = b / 1000; }
    return { s, riders, k, force, broken, lines: two, L0: e.L0, chord: e.chord, sf: cable.mbs * s.eff / 100 / force, sag0: e.sag, cold, slope: 100 * (Z.topOf(s) - s.hB) / s.D, H: e.H, w };
  }

  /* ---------- what is wrong ---------- */
  const SNAP = 2; /* the strength left in the second rope after the first one broke (Claude, 19.12.2026) */
  const TUG = { steel: ruN("Трос тянет до {0} кН, запас {1} при нужном {2}. Прочность троса {3} кН, на концах остаётся {4} %."), rope: ruN("Каждая верёвка тянет до {0} кН, запас {1} при нужном {2}. Прочность верёвки {3} кН, на концах остаётся {4} %.") };
  const WEAK = 1.5; /* m/s at the brake: less than that is no reserve */
  const LEVEL = { severe: 3, fix: 2, minor: 1 };
  const weight = r => ru("{0} кг", fmt(r.m, 0));
  function issues(o) {
    const { s, riders } = o, out = [], add = (key, level, title, text) => out.push({ key, level, title, text }), cable = CABLES[s.cable];
    const uniq = riders.filter((r, i) => riders.findIndex(q => q.m === r.m) === i).sort((a, b) => a.m - b.m), worst = (f, sg = 1) => uniq.reduce((a, b) => sg * f(b) > sg * f(a) ? b : a), list = rs => rs.map(weight).join(", ");
    const short = uniq.filter(r => !r.got && r.out !== "ground"), mine = riders[1];
    const down = uniq.filter(r => r.out === "ground");
    if (short.length) { const r = short.reduce((a, b) => b.x < a.x ? b : a); add("stall", mine.got ? "fix" : "severe", mine.got ? ru("Доедут не все") : ru("Человек не доедет до конца"), ru("{0}: остановка за {1} м до конца линии, дальше человек откатится к самому низкому месту. Его придётся вытаскивать.", list(short), fmt(s.D - r.x, 0))); }
    const weak = short.length || s.brake === "none" ? [] : uniq.filter(r => r.vb !== null && r.vb < WEAK);
    if (weak.length) add("stall", "fix", ru("Доедет на пределе"), ru("{0}: у тормоза остаётся {1} км/ч. Встречный ветер или тугой блочок остановят раньше.", list(weak), fmt(Math.min(...weak.map(r => r.vb)) * KMH, 0)));
    const hit = uniq.filter(r => r.out === "end");
    if (hit.length) {
      const r = hit.reduce((a, b) => b.v > a.v ? b : a), v = r.v * KMH;
      if (v > 10) add("hit", "severe", s.brake === "none" ? ru("Удар в конце линии") : ru("Тормозу не хватает хода"), s.brake === "none" ? ru("{0}: к концу линии скорость {1} км/ч. Ногами такую не погасить, нужен тормоз.", weight(r), fmt(v, 0)) : ru("{0}: тормоз кончился, а скорость ещё {1} км/ч. Дальше удар об упор.", weight(r), fmt(v, 0)));
      else if (v > 3) add("hit", "minor", ru("Придётся тормозить ногами"), ru("{0}: к концу линии скорость {1} км/ч, её гасят ногами о площадку или руками инструктора.", weight(r), fmt(v, 0)));
    }
    const dec = worst(r => r.dec); if (dec.dec > s.gmax) add("dec", dec.dec > 6 ? "severe" : "fix", ru("Слишком резкое торможение"), ru("{0}: {1} G при вашем пределе {2} G.", weight(dec), fmt(dec.dec), fmt(s.gmax)));
    const sw = worst(r => r.swing); if (sw.swing > 55 && sw.dec <= s.gmax) add("swing", sw.swing > 70 ? "fix" : "minor", ru("На тормозе сильно раскачает вперёд"), sw.swing > 70 ? ru("{0}: до {1}° от вертикали. Человек достанет до троса.", weight(sw), fmt(Math.min(sw.swing, 180), 0)) : ru("{0}: до {1}° от вертикали. Пусть держится за стропу, а не за трос.", weight(sw), fmt(sw.swing, 0)));
    const cl = worst(r => r.clear, -1);
    if (cl.clear < 0) { const first = down.reduce((a, b) => b.v > a.v ? b : a, down[0] || cl); add("clear", "severe", ru("Человек ударится о землю"), ru("{0}: удар в {1} м от экзита на скорости {2} км/ч. Высоты не хватает {3} м.", list(down.length ? down : [cl]), fmt(first.x, 0), fmt(first.v * KMH, 0), fmt(-cl.clear))); }
    else if (cl.clear < s.need) add("clear", "fix", ru("Мало места до земли"), ru("{0}: в {1} м от экзита остаётся {2} м, а нужно {3} м.", weight(cl), fmt(cl.clearX, 0), fmt(cl.clear), fmt(s.need)));
    const bk = o.broken;
    if (bk && cl.clear >= 0 && bk.clear < s.need) add("snap", bk.clear < 0 ? "severe" : "fix", bk.clear < 0 ? ru("Если одна верёвка порвётся, человек ударится о землю") : ru("Если одна верёвка порвётся, до земли останется мало"), bk.clear < 0 ? ru("{0} в {1} м от экзита падает на вторую верёвку и проседает на {2} м. Высоты не хватает {3} м.", ru("{0} кг", fmt(Math.max(s.mMin, s.mass, s.mMax), 0)), fmt(bk.x, 0), fmt(bk.drop), fmt(-bk.clear)) : ru("{0} в {1} м от экзита падает на вторую верёвку и проседает на {2} м. До земли остаётся {3} м, а нужно {4} м.", ru("{0} кг", fmt(Math.max(s.mMin, s.mass, s.mMax), 0)), fmt(bk.x, 0), fmt(bk.drop), fmt(bk.clear), fmt(s.need)));
    if (bk && bk.sf < SNAP) add("hold", bk.sf < 1.5 ? "severe" : "fix", ru("Вторая верёвка может не выдержать"), ru("Если одна порвётся, на вторую придёт до {0} кН, запас {1}. Здесь нужен запас не меньше {2}.", fmt(bk.T), fmt(bk.sf), fmt(SNAP, 0)));
    if (o.sf < s.sf) add("sf", o.sf < 3 ? "severe" : "fix", cable.kind === "steel" ? ru("Мал запас прочности троса") : ru("Мал запас прочности верёвки"), ru(cable.kind === "steel" ? TUG.steel : TUG.rope, fmt(o.force), fmt(o.sf), fmt(s.sf), fmt(cable.mbs, 0), fmt(s.eff, 0)) + (s.D > 800 && cable.kind === "steel" ? " " + ru("На линиях длиннее километра запас 5 редко достижим: почти всю силу даёт вес самого троса. Такие линии проектируют инженеры.") : ""));
    const N = Math.max(...uniq.map(r => r.N)); if (N > s.wll) add("wll", N > 2 * s.wll ? "severe" : "fix", ru("Блочок перегружен"), ru("На него приходится до {0} кН при рабочей нагрузке {1} кН.", fmt(N, 2), fmt(s.wll)));
    const v = worst(r => r.top), vt = v.top * KMH;
    if (vt > s.vmax) add("fast", "fix", ru("Слишком быстро для блочка"), ru("{0}: до {1} км/ч, а блочок рассчитан на {2} км/ч. Подшипники перегреются.", weight(v), fmt(vt, 0), fmt(s.vmax, 0)));
    else if (vt > 0.85 * s.vmax) add("fast", "minor", ru("Скорость близка к пределу блочка"), ru("{0}: до {1} км/ч из {2}.", weight(v), fmt(vt, 0), fmt(s.vmax, 0)));
    const vb = Math.max(...uniq.map(r => r.vb || 0)) * KMH; if (s.brake === "magnet" && vb > BRAKES.magnet.vmax) add("magnet", "fix", ru("Слишком быстро для магнитного тормоза"), ru("У тормоза {0} км/ч, а самые быстрые магнитные тормоза для троллеев рассчитаны на {1} км/ч.", fmt(vb, 0), BRAKES.magnet.vmax));
    const own = TROLLEYS[s.trolley]; if (own?.steel && cable.kind !== "steel") add("fit", "fix", ru("Блочок не подходит к верёвке"), ru("Каретки с большими колёсами делают под стальной трос."));
    if (own && cable.d > own.dmax) add("fit", "fix", ru("Блочок не подходит к тросу"), ru("Он рассчитан на диаметр до {0} мм, а трос {1} мм.", own.dmax, fmt(cable.d, cable.d % 1 ? 1 : 0)));
    if (cable.kind !== "steel" && s.brake === "rub") add("heat", "fix", ru("Трение плавит верёвку"), ru("Тормоз трением греет верёвку и портит оплётку на одном и том же месте."));
    /* the pull back: who catches the rider */
    const back = worst(r => r.got && r.out === "stop" ? -r.hold : -1e9), F = -back.hold;
    if (back.got && back.out === "stop" && F > 100) add("back", "minor", ru("После остановки потянет назад"), s.brake === "spring" ? ru("{0}: с силой {1} Н, больше всего тянет сам сжатый тормоз. Нужен фиксатор, который не пустит блочок обратно.", weight(back), fmt(F, 0)) : ru("{0}: с силой {1} Н, потому что трос здесь идёт в гору. Нужен фиксатор или инструктор, который сразу поймает блочок.", weight(back), fmt(F, 0)));
    const b = Math.max(...uniq.map(r => r.more - 1)); if (b > 0.6) add("wave", "minor", ru("Натяжение посчитано грубо"), ru("Трос провисает сильно, а человек едет быстро, поэтому трос раскачивается. К натяжению прибавлено {0} % на волны, точнее эта модель не умеет.", fmt(100 * b, 0)));
    return out.sort((a, c) => LEVEL[c.level] - LEVEL[a.level]);
  }
  const score = list => list.reduce((a, i) => a + (i.level === "severe" ? 100 : i.level === "fix" ? 10 : 1), 0);

  /* ---------- remedies ---------- */
  const tidy = (v, step) => +(Math.round(v / step) * step).toFixed(3);
  /* what a patch changes, as text; where the brake starts follows from its travel */
  function describe(s, patch) {
    const named = { cable: [ruN("Трос"), CABLES], trolley: [ruN("Блочок"), TROLLEYS], brake: [ruN("Тормоз"), BRAKES], pose: [ruN("Поза"), POSES] };
    const braked = patch.brake !== undefined && patch.bTravel !== undefined;
    return Object.keys(patch).filter(k => patch[k] !== s[k] && !(k === "bStart" && patch.bTravel !== undefined) && !(k === "bTravel" && braked) && !(patch.trolley && /^(tm|mu|vmax|wll)$/.test(k)) && !(patch.cable && k === "eff") && !(k === "bK" && patch[k] === "")).map(k => k === "brake" && braked ? ru("Тормоз: {0}, ход {1} м", ru(BRAKES[patch.brake].name), fmt(patch.bTravel, 0)) : named[k] ? `${ru(named[k][0])}: ${ru(named[k][1][patch[k]].name)}`
      : `${ru(FIELDS[k][0])}: ${fmt(s[k], s[k] % 1 ? 1 : 0)} → ${fmt(patch[k], patch[k] % 1 ? 1 : 0)} ${ru(FIELDS[k][1])}`.trim()).join("; ");
  }
  const trolleyPatch = key => { const t = TROLLEYS[key]; return { trolley: key, tm: t.kg, mu: t.mu, vmax: t.vmax, wll: t.wll }; };
  /* another cable; the strength of its ends changes only together with the kind of cable */
  const cablePatch = (s, cable) => ({ cable, ...(CABLES[s.cable] && (CABLES[s.cable].kind === "steel") !== (CABLES[cable].kind === "steel") ? { eff: Z.endsOf(cable) } : {}) });
  const look = (s, patch, rough = true) => { const r = read({ ...s, ...patch }); if (!r.ok) return null; const o = evaluate(r.s, rough), list = issues(o); return { o, list, score: score(list) }; };
  /* the values a remedy of a trouble may take, from the nearest one on */
  function ladders(s, key) {
    const up = (k, to, step, n = 8) => Array.from({ length: n }, (_, i) => tidy(s[k] + (to - s[k]) * ((i + 1) / n) ** 1.6, step)).filter((v, i, a) => v > s[k] && a.indexOf(v) === i).map(v => ({ [k]: v }));
    const down = (k, to, step, n = 8) => Array.from({ length: n }, (_, i) => tidy(s[k] + (to - s[k]) * ((i + 1) / n) ** 1.6, step)).filter((v, i, a) => v < s[k] && v >= LIMITS[k][0] && a.indexOf(v) === i).map(v => ({ [k]: v }));
    const h = Z.topOf(s) - s.hB, big = Math.min(s.D * 0.5, 2 * Math.abs(h) + 0.1 * s.D), room = Math.max(3, Math.floor(0.4 * s.D)), thick = k => CABLES[k].mbs * Z.endsOf(k) > CABLES[s.cable].mbs * Z.endsOf(s.cable);
    const longer = s.brake === "none" ? [] : [1.25, 1.5, 2, 2.5, 3, 4].map(k => Math.ceil(s.bTravel * k)).filter(v => v + Z.NECK <= room && v <= 200).map(v => ({ bTravel: v, bStart: Math.max(s.bStart, v + Z.NECK), bK: "" }));
    const brakes = ["magnet", "spring"].filter(b => b !== s.brake).map(brake => [8, 10, 15, 20, 30, 40, 60].filter(v => v + Z.NECK <= room).map(v => ({ brake, bTravel: v, bStart: v + Z.NECK, bK: "" }))), auto = s.brake !== "none" && s.bK !== "" ? [[{ bK: "" }]] : [];
    const cables = [Object.keys(CABLES).filter(thick).sort((a, b) => CABLES[a].mbs - CABLES[b].mbs).map(cable => cablePatch(s, cable))], trolleys = [Object.keys(TROLLEYS).filter(t => t !== s.trolley && !(TROLLEYS[t].steel && CABLES[s.cable].kind !== "steel")).map(trolleyPatch)];
    const slower = [down("hA", Math.max(LIMITS.hA[0], s.hB - s.gA + 0.02 * s.D), 0.5), down("T", s.T * 0.3, 0.1), up("hB", s.hB + Math.max(1, 0.8 * h), 0.5)];
    return {
      stall: [up("hA", s.hA + big, 0.5), up("T", s.T * 4, 0.5), down("hB", Math.max(LIMITS.hB[0], s.hB - big), 0.5), [{ pose: "tuck" }, { pose: "prone" }], CABLES[s.cable].kind === "steel" ? [trolleyPatch("big")] : []],
      hit: [...auto, ...brakes, longer, ...slower], dec: [...auto, longer, ...brakes, ...slower], swing: [...auto, longer, ...brakes, ...slower], magnet: [...slower, ...brakes.slice(0, 1)],
      clear: [up("T", s.T * 5, 0.1, 12), up("hB", s.hB + 0.15 * s.D + 3, 0.5), up("hA", s.hA + 0.15 * s.D + 3, 0.5), [{ pose: "tuck" }, { pose: "prone" }]],
      sf: [down("T", Math.max(LIMITS.T[0], s.T * 0.1), 0.1, 12), ...cables],
      snap: [up("T", s.T * 5, 0.1, 12), s.cable === "static" ? [0, 1, 2, 3, 4, 6].flatMap(d => [1, 0.8].map(k => ({ ...cablePatch(s, "htp"), T: tidy(Math.max(LIMITS.T[0], s.T * k), 0.1), hB: s.hB + d }))) : [], up("hB", s.hB + 0.15 * s.D + 3, 0.5), up("hA", s.hA + 0.15 * s.D + 3, 0.5), cables[0].filter(p => CABLES[p.cable].kind === "steel")], hold: [down("T", Math.max(LIMITS.T[0], s.T * 0.1), 0.1, 12), ...cables],
      wll: [...trolleys], fast: [...trolleys, ...slower], fit: [...trolleys], heat: [...brakes], back: [], wave: [up("T", s.T * 4, 0.1, 10)],
    }[key] || [];
  }
  /* how far a change goes from the line as it is: small and single changes come first */
  const cost = (s, patch) => Object.keys(patch).filter(k => patch[k] !== s[k] && !/^(tm|mu|vmax|wll|bStart|bK)$/.test(k)).reduce((a, k) => a + 2 + (typeof patch[k] === "number" && !(k === "bTravel" && patch.brake) ? 3 * Math.min(3, Math.abs(patch[k] - s[k]) / Math.max(2, Math.abs(s[k]))) : k === "pose" ? 3 : 0), 0);
  /* for each trouble: up to `most` changes that take it away; a change may need a second one for the trouble it brings */
  function* adviser(s, list, most = 4) {
    const s0 = score(list), seen = new Set(), out = [], short = list.some(q => q.key === "stall" && q.level === "severe") && evaluate(s, true).riders.map(r => r.x);
    for (const is of list) {
      const fixes = [];
      /* where somebody does not arrive, no change may make the ride shorter still */
      const cured = r => r && !(short && r.o.riders.some((q, i) => q.x < short[i] - 1)) && !r.list.some(q => q.key === is.key && (is.level === "minor" || q.level !== "minor" && LEVEL[q.level] >= Math.min(2, LEVEL[is.level])));
      /* new troubles of a change: none may be worse than what was there */
      /* what the rough count found is counted once more in full before it is offered: the rough one can miss the lowest place (user, 19.12.2026) */
      const sure = patch => { const r = look(s, patch, false); return !!r && cured(r) && !brought(r).length; };
      const brought = r => r.list.filter(q => { const was = list.find(p => p.key === q.key); return q.level !== "minor" && (!was || LEVEL[q.level] > LEVEL[was.level]); });
      for (const ladder of ladders(s, is.key)) {
        if (fixes.length >= most) break;
        const tried = ladder.map(patch => ({ patch, r: null }));
        let best = null;
        /* first one change alone, the nearest that does; then the same with a second one for the trouble it brings */
        for (const x of tried) { x.r = look(s, x.patch); if (cured(x.r) && !brought(x.r).length && x.r.score < s0 && sure(x.patch)) { best = { patch: x.patch, score: x.r.score }; break; } }
        if (!best) search: for (const x of tried) {
          if (!cured(x.r)) continue;
          const s1 = read({ ...s, ...x.patch }).s, next = brought(x.r)[0];
          for (const lad of next ? ladders(s1, next.key) : []) for (const p2 of lad.filter((_, i) => i % 2 === 0)) {
            if (Object.keys(p2).some(k => k in x.patch)) continue;
            const r2 = look(s1, p2);
            if (cured(r2) && r2.score < s0 && !brought(r2).length && sure({ ...x.patch, ...p2 })) { best = { patch: { ...x.patch, ...p2 }, score: r2.score }; break search; }
          }
        }
        if (!best) continue;
        const text = describe(s, best.patch);
        if (text && !seen.has(is.key + text)) { seen.add(is.key + text); fixes.push({ ...best, cost: cost(s, best.patch), text }); }
      }
      out.push({ ...is, fixes: fixes.sort((a, b) => a.score + a.cost - b.score - b.cost) });
      yield out[out.length - 1];
    }
    return out;
  }
  const run = g => { let r; while (!(r = g.next()).done); return r.value; };
  const advise = (s, list = issues(evaluate(s, true)), most) => run(adviser(s, list, most));

  /* the fastest ride at the given heights: tension, brake and its travel; everything within the limits and the spread of the weights small */
  function* optimizer(s) {
    const c = CABLES[s.cable], least = Z.leastT(c, s.D, Z.topOf(s) - s.hB) / 1000, most = c.mbs * s.eff / 100 / s.sf, travels = [5, 8, 10, 15, 20, 30, 40, 60].filter(v => v + Z.NECK <= Math.max(7, 0.3 * s.D)), now = look(s, {}), rows = [];
    const Ts = Array.from({ length: 14 }, (_, i) => tidy(1.02 * least * (Math.max(1.1, most / least)) ** (i / 13) + 0.05, 0.1)).filter((v, i, a) => a.indexOf(v) === i && v > least && v >= LIMITS.T[0]);
    let n = 0; const total = Ts.length * 2 * travels.length;
    for (const T of Ts) for (const brake of ["magnet", "spring"]) for (const bTravel of travels) {
      const patch = { T, brake, bTravel, bStart: bTravel + Z.NECK, bK: "" }, r = look(s, patch);
      yield ++n / total;
      if (r && r.list.every(i => i.level === "minor")) rows.push({ patch, o: r.o, list: r.list, top: r.o.riders[1].top, spread: Math.abs(r.o.riders[2].top - r.o.riders[0].top), dec: Math.max(...r.o.riders.map(q => q.dec)), score: r.score });
    }
    const pick = f => rows.reduce((a, b) => !a || f(b) > f(a) + 1e-9 ? b : a, null);
    return { now, fastest: pick(r => r.top - 0.02 * r.patch.bTravel - 0.3 * r.dec), softest: pick(r => -r.dec + 0.02 * r.top - 0.005 * r.patch.bTravel), rows: rows.length, total };
  }
  const optimize = s => run(optimizer(s));

  /* the long searches as one stream of messages (22.12.2026): the page runs it in a Worker, so that the picture does not stand still for seconds on a phone;
     without Workers the page runs the same stream itself, piece by piece. m.kind: "tips" → { fix: { key, fixes } } for each trouble; "opt" → { share }, at the
     end { opt }; "all" → { all: patch }: the best remedy of the troubles, again and again, until nothing yellow or red is left */
  function* work(m) {
    if (m.kind === "tips") { for (const x of adviser(m.s, m.list)) yield { fix: { key: x.key, fixes: x.fixes } }; return; }
    if (m.kind === "opt") { const g = optimizer(m.s); let x, was = -1; while (!(x = g.next()).done) { const p = Math.floor(100 * x.value); if (p !== was) { was = p; yield { share: x.value }; } } yield { opt: x.value }; return; }
    let s = m.s, all = {};
    for (let i = 0; i < 6; i++) {
      const list = issues(evaluate(s, true)).filter(x => x.level !== "minor"); if (!list.length) break;
      const fix = advise(s, list, 3).flatMap(x => x.fixes).sort((a, b) => a.score + a.cost - b.score - b.cost)[0]; if (!fix) break;
      all = { ...all, ...fix.patch }; s = read({ ...s, ...fix.patch }).s; yield {};
    }
    yield { all };
  }

  return { read, evaluate, issues, advise, adviser, optimize, optimizer, work, describe, trolleyPatch, cablePatch, score, FIELDS, NUMS, fmt, num, kmh, LEVEL };
})();
if (typeof module !== "undefined") module.exports = ZIPM;
}],
"model/ind/engine.js": [{"../phys.js":"model/phys.js","../rj/materials.js":"model/rj/materials.js"}, function (module, exports, require) {
"use strict";
/* Haul systems of industrial climbing: cross haul, controlled deviation, trolley, skate block, and a cross haul pulled out of its plane (3D). Physics and sources: ../../PHYSICS.md, «Промальп».
   Plane x (from the left anchor), y up, 0 = the ground. Metres, kilonewtons, kilograms. Every rope is static and only pulls. A load at rest hangs as
   on ideal pulleys (friction may hold it a little to either side); the losses of the pulleys count when a rope is moved and when a trolley rolls free.
   The system rests where its energy is least: ropes stretched along their way plus the height of the load. This energy is convex in the place of the
   pulley or the plate for all the systems, so there is one answer and a descent always finds it.
   With two contours everything is doubled side by side: the same lengths, half of the load on each; the forces given are those of one contour.
   A second contour left slack (loose) carries nothing until the first one breaks. */
var IND = (() => {
  const P = typeof PHYS !== "undefined" ? PHYS : require("../phys.js"), ROPES = typeof RJ_ROPES !== "undefined" ? RJ_ROPES : require("../rj/materials.js").RJ_ROPES, ruN = s => s;
  const G = P.G / 1000, GROUND = 300, TINY = 1e-5, KNOT = 0.4; /* kN per kg; stiffness of the ground, kN/m; what keeps a load on slack ropes in its place, kN/m; least way from the pulley to the load, m */
  const SYS = {
    trolley: { name: ruN("Троллей"), ropes: { m: ruN("Троллей"), l: ruN("Управляющая левая"), r: ruN("Управляющая правая") } },
    guy: { name: ruN("Управляемая оттяжка"), ropes: { l: ruN("Оттяжка"), r: ruN("Рабочая верёвка") } },
    cross: { name: ruN("Перекрёстное вытягивание"), ropes: { l: ruN("Левая верёвка"), r: ruN("Правая верёвка") } },
    skate: { name: ruN("Скейтблок"), ropes: { m: ruN("Верёвка") } },
    tri: { name: ruN("Вытягивание из плоскости"), ropes: { l: ruN("Левая верёвка"), r: ruN("Правая верёвка"), g: ruN("Оттяжка") } },
  };
  /* SLIP, STIFF: the rope begins to run through an I'D S, and the handle is hard to move (tests by Petzl); ONE, TWO: working load of an I'D S, kg; HAND: what a person pulls with
     both hands, kg (Petzl: 20–40); SAG: the least sag under a load in the middle, of the span (ICOP, annex L); GRIP: what a hanging person holds himself on the rope with, kg; KNOTTED: rope with knots, kN */
  const LIMITS = { STIFF: 5, SLIP: 6.4, ONE: 150, TWO: 250, HAND: 40, SAG: 0.1, GRIP: 20, KNOTTED: 15, TMAX: 12, KNOTS: 2, eta: [20, 99], spare: [0.02, 5], from: [0.5, 99.5], xC: [-50, 150], zC: [0.5, 60], hC: [0.3, 120], D: [2, 100], hA: [1, 120], hB: [0.3, 120], mass: [10, 500], low: [0, 5], men: [1, 4], hold: [0.5, 15] };
  /* what the pull of the hands becomes at the rope: 3:1 through an I'D S, which lets a third through (33 %, RopeLab), a pulley 90 %; 6:1 is one more pulley on the tail */
  const ETA = 0.9, ID = 0.33, GAIN = { 1: ID, 3: 1 + ETA + ETA * ID, 6: (1 + ETA + ETA * ID) * (1 + ETA) };

  /* efficiency at a turn of 180°, %: the maker's figures (Petzl) for the pulleys, tests of RopeLab for the light pulley wheel and the carabiner */
  const PULLEYS = {
    97: [ruN("шкив 51 мм на подшипнике"), "Petzl MINDER L1"], 95: [ruN("шкив 38 мм на подшипнике"), "Petzl RESCUE M, TANDEM SPEED"], 91: [ruN("шкив 25 мм на подшипнике"), "Petzl RESCUE S, SPIN S1"],
    71: [ruN("втулка вместо подшипника"), "Petzl FIXE, MOBILE"], 65: [ruN("ролик в карабине"), "Petzl ULTRALÉGÈRE"], 42: [ruN("карабин без блочка"), ""],
  };
  const CARABINER = 42;
  /* the force at which the rope begins to run through the device that holds it, kN (user, 23.12.2026; the data and their sources: SLIP.md): slow pulls, the least where the sources
     differ. As the pulleys: chosen from the list or one's own number. PEAK: in a jerk the force gets that much over it (I'D S: 1,2–1,4 by Petzl) */
  const GRIPS = {
    8.5: ruN("Petzl MAESTRO S, верёвка 10 мм"), 8.4: ruN("Petzl I'D L, верёвка 12,5 мм"), 7.3: ruN("CMC CLUTCH, верёвка 10,5–11 мм"), 6.4: ruN("Petzl I'D S, верёвка 11 мм"), 5: ruN("Petzl I'D S, верёвка 10,5 мм; ISC D4"),
    3.9: ruN("CMC MPD, верёвка 11 мм"), 3.8: ruN("Petzl I'D S, мягкая новая верёвка 11 мм"), 2.3: ruN("Petzl SHUNT, верёвка 10,5–11 мм"),
  }, PEAK = 1.4;
  /* what is left of the tension behind a pulley that turns the rope by so many radians while it runs. A wheel loses in its axle, by the force on it: T1 − T2 = c·|T1 + T2|, c from
     the figure at 180°. A carabiner rubs along the arc: e^(−μθ). */
  function left(eta, turn) {
    const e = eta / 100; if (eta === CARABINER) return e ** (turn / Math.PI);
    const c = (1 - e) / (1 + e), q = Math.cos(turn); let k = e;
    for (let i = 0; i < 30; i++) k = 1 - c * Math.sqrt(Math.max(0, 1 + k * k - 2 * k * q));
    return k;
  }
  /* control from below (user, 20.12.2026): a controlled rope turns over a pulley at its anchor and goes straight down to the descender on the ground. The lengths stay those
     beyond the anchor; the pulley adds its loss to the pull at the descender and carries the vector sum of the two strands: T·√(2 − 2·sin of the rope over the horizontal) */
  const BELOW = ["trolley", "guy", "cross", "tri"], below = s => !!s.below && BELOW.includes(s.sys);
  function down(s, o, dir) {
    if (!below(s)) return; o.redir = {};
    for (const [k, r] of Object.entries(o.ropes)) {
      const u = dir[r.at]; if (!u) continue;
      const turn = Math.acos(Math.max(-1, Math.min(1, u[1]))), q = left(s.eta, turn), on = (t, t2) => Math.hypot(u[0] * t, u[1] * t - t2, (u[2] || 0) * t), T = r.T, H = o.haul[k];
      o.redir[k] = { at: r.at, T: on(T, T), haul: on(H, H / q), turn: turn * 180 / Math.PI, k: q };
      o.anchors[r.at] = on((s.sys === "trolley" ? o.anchors[r.at] : o.anchors[r.at] - T) + T, T); o.haul[k] = H / q; o.keep[k] *= q;
    }
  }
  /* how many contours carry the load */
  const load = s => s.two && !s.loose ? 2 : 1;
  /* the one that is left when the other breaks; the slack one has its slack */
  const rest = s => s.loose ? { ...s, h0: undefined, x0: undefined, L: Object.fromEntries(Object.entries(s.L).map(([k, v]) => [k, v + s.spare])) } : s;

  /* ---------- the rope ---------- */
  const pts = [[0, 0], ...ROPES.static.pts.filter(p => p[0] > 0)], N = pts.length;
  /* tension of one rope by its strain */
  function pull(e) {
    if (!(e > 0)) return 0;
    let i = 1; while (i < N - 1 && e > pts[i][1]) i++;
    const [F0, e0] = pts[i - 1], [F1, e1] = pts[i];
    return F0 + (F1 - F0) * (e - e0) / (e1 - e0);
  }
  function strain(F) {
    if (!(F > 0)) return 0;
    let i = 1; while (i < N - 1 && F > pts[i][0]) i++;
    const [F0, e0] = pts[i - 1], [F1, e1] = pts[i];
    return e0 + (e1 - e0) * (F - F0) / (F1 - F0);
  }

  /* ---------- the balance ---------- */
  /* least of a convex function of two variables by its gradient: Newton's direction, or straight down where that fails, and the place along it where the slope is gone */
  function settle(grad, x, y) {
    let g = grad(x, y);
    for (let i = 0; i < 200; i++) {
      const size = Math.hypot(g[0], g[1]); if (size < 1e-9) break;
      const h = 1e-6, a = grad(x + h, y), b = grad(x, y + h), xx = (a[0] - g[0]) / h, xy = (a[1] - g[1] + b[0] - g[0]) / 2 / h, yy = (b[1] - g[1]) / h, det = xx * yy - xy * xy;
      let dx = -(yy * g[0] - xy * g[1]) / det, dy = -(xx * g[1] - xy * g[0]) / det;
      if (!(det > 1e-12) || !(dx * g[0] + dy * g[1] < 0) || !(Math.hypot(dx, dy) < 50)) { dx = -g[0] / size; dy = -g[1] / size; }
      const slope = t => { const q = grad(x + t * dx, y + t * dy); return q[0] * dx + q[1] * dy; };
      let lo = 0, hi = 1, s = slope(1);
      if (s < 0) { for (let k = 0; k < 40 && s < 0; k++) { lo = hi; hi *= 2; s = slope(hi); } }
      let t = hi; if (Math.abs(s) > 1e-3 * Math.abs(g[0] * dx + g[1] * dy)) { for (let k = 0; k < 40; k++) { t = (lo + hi) / 2; if (slope(t) > 0) hi = t; else lo = t; } }
      x += t * dx; y += t * dy; g = grad(x, y);
      if (t * Math.hypot(dx, dy) < 1e-11) break;
    }
    return [x, y];
  }
  const to = (x, y, a) => { const d = Math.max(1e-9, Math.hypot(a[0] - x, a[1] - y)); return [(a[0] - x) / d, (a[1] - y) / d, d]; };
  const anchors = s => ({ A: [0, s.hA], B: [s.D, s.hB] });
  /* where the system rests. n: contours that hold */
  function solve(s, n = load(s)) {
    if (Number.isFinite(s.h0) && RUNS.includes(s.sys)) { const o = stuck(s, n); if (o) return o; }
    if (s.sys === "tri") return solve3(s, n);
    if (parked(s)) return read(s, n, s.from, heightAt(s, s.from, n));
    if (s.sys === "trolley" && Number.isFinite(s.x0)) { const o = rub(s, n); if (o) return o; }
    const { A, B } = anchors(s), W = s.mass * G, low = s.low, T = (len, L) => n * pull(len / L - 1), mid = s.D / 2, hold = x => TINY * (x - mid), up = y => y < low ? GROUND * (low - y) : 0;
    let grad;
    if (s.sys === "cross") grad = (x, y) => { const a = to(x, y, A), b = to(x, y, B), Ta = T(a[2], s.L.l), Tb = T(b[2], s.L.r); return [hold(x) - Ta * a[0] - Tb * b[0], W - up(y) - Ta * a[1] - Tb * b[1]]; };
    else if (s.sys === "trolley") grad = (x, y) => {
      const a = to(x, y, A), b = to(x, y, B), Tm = T(a[2] + b[2], s.L.m), Ta = Tm + (s.left ? T(a[2], s.L.l) : 0), Tb = Tm + (s.right ? T(b[2], s.L.r) : 0);
      return [hold(x) - Ta * a[0] - Tb * b[0], W - up(y) - Ta * a[1] - Tb * b[1]];
    };
    else if (s.sys === "skate") grad = (x, y) => { const a = to(x, y, A), b = to(x, y, B), t = T(2 * a[2] + b[2], s.L.m); return [hold(x) - 2 * t * a[0] - t * b[0], W - up(y) - 2 * t * a[1] - t * b[1]]; };
    else {
      /* the deviation: the load hangs on the working rope under the pulley, so the rope carries its weight, whatever the place of the pulley. Only the knot
         at the pulley (the rope pulls more) or the ground (it pulls less) change that. What is left to find is the place of the pulley */
      const free = s.L.r * (1 + strain(W / n));
      grad = (x, y) => {
        const a = to(x, y, A), b = to(x, y, B), Ta = T(a[2], s.L.l), drop = free - b[2];
        const jam = drop < KNOT, t = jam ? T(b[2] + KNOT, s.L.r) : y - drop < low ? T(b[2] + Math.max(KNOT, y - low), s.L.r) : W;
        /* the pulley never lies lower than the load standing on the ground */
        /* with the load on the ground and the ropes slack the pulley falls by its own weight (19.12.2026: it stayed in the air) */
        const down = jam ? W - (y - KNOT < low ? up(y - KNOT) : 0) : t + PULLEY * Math.max(0, 1 - t / W) + (y - low < KNOT ? -GROUND * (KNOT - (y - low)) : 0);
        return [hold(x) - Ta * a[0] - t * b[0], down - Ta * a[1] - t * b[1]];
      };
    }
    const [x, y] = settle(grad, s.D * 0.45, Math.max(low + 0.5, Math.min(s.hA, s.hB) * 0.5));
    return read(s, n, x, y);
  }
  /* ---------- friction keeps the pulley from its balance ---------- */
  /* Guy, skate block, pull out of the plane: the rope that is hauled or paid out runs over the pulley only when the tensions of its two sides differ enough; until then the pulley
     travels with the rope, and after it stops it stays off the place of the balance. h0 is the unstretched rope beyond the pulley (the side of the load). With h0 as it was the two
     sides are two separate ropes; where their tensions differ more than the friction holds, rope runs over until they differ just as much (19.12.2026, the idea of the user) */
  const RUNS = ["guy", "skate", "tri"], PULLEY = 0.002;
  /* the two sides with h0 fixed: the place, the tension at the descender and beyond, what it may differ by */
  function split(s, n, h0) {
    if (s.sys === "tri") { const o = solve3(s, n, h0); return { o, x: o.x, y: o.y, near: o.ropes.r.T, far: o.far, k: left(s.eta, o.turn * Math.PI / 180) }; }
    const { A, B } = anchors(s), W = s.mass * G, mid = s.D / 2, hold = x => TINY * (x - mid), Lb = Math.max(0.05, s.L[s.sys === "guy" ? "r" : "m"] - h0), T = (len, L) => n * pull(len / L - 1), two = s.sys === "skate";
    const [x, y] = settle((x, y) => { const a = to(x, y, A), b = to(x, y, B), t = T(b[2], Lb), Ta = two ? 2 * T(2 * a[2], h0) : T(a[2], s.L.l); return [hold(x) - Ta * a[0] - t * b[0], W - Ta * a[1] - t * b[1]]; }, s.D * 0.45, Math.max(s.low + 0.5, Math.min(s.hA, s.hB) * 0.5));
    const a = to(x, y, A), b = to(x, y, B), turn = two ? Math.PI - Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) : Math.PI - Math.acos(Math.max(-1, Math.min(1, -b[1])));
    /* the skate block: the two strands over it together, the upper pulley takes its part as well */
    const k1 = left(s.eta, turn), k2 = left(s.eta, Math.PI); return { x, y, near: pull(b[2] / Lb - 1), far: two ? pull(2 * a[2] / h0 - 1) : W / n, k: two ? k1 * (1 + k2) / 2 : k1, back: two ? (1 / k1) * (1 + 1 / k2) / 2 : 1 / k1 };
  }
  function stuck(s, n) {
    const base = { ...s, h0: undefined }, even = solve(base, n), key = s.sys === "skate" ? "m" : "r"; if (even.down || even.near || even.ropes[key].slack || !(even.h0 > 0.05)) return null;
    /* over 0: hauled more than the friction holds; under 0: paid out more */
    const off = q => { const r = Math.log(Math.max(1e-6, q.near) / Math.max(1e-6, q.far)), up = -Math.log(q.k), dn = -Math.log(q.back ?? 1 / q.k); return { up: r - up, dn: r - dn }; };
    const h = Math.min(s.L[key] - 0.05, Math.max(0.05, s.h0)); let q = split(s, n, h), e = off(q), at = h;
    if (e.up > 1e-6 || e.dn < -1e-6) { const side = e.up > 0 ? "up" : "dn"; let a = h, b = even.h0; for (let i = 0; i < 26; i++) { at = (a + b) / 2; q = split(s, n, at); if ((off(q)[side] > 0) === (side === "up")) a = at; else b = at; } }
    const o = q.o || read(s, n, q.x, q.y, { h0: at, near: q.near, far: q.far }); if (o.down || o.jam || !Number.isFinite(o.x + o.y) || s.sys === "guy" && (o.hang < KNOT || o.load[1] < s.low)) return null;
    o.h0 = at; o.even = even; const P = v => s.sys === "tri" ? v.V : [v.x, v.y]; o.shift = Math.hypot(...P(o).map((v, i) => v - P(even)[i])); o.moved = Math.hypot(...o.load.map((v, i) => v - even.load[i]));
    return o;
  }
  /* The trolley with control ropes: its own pulley rubs on the main rope and holds it where it stands (x0) until the pull along the rope is larger; then it goes only so far that the
     friction holds it again. A carabiner stays where it is when a control rope is paid out, a pulley rolls after the rope (user, 20.12.2026). At every x the height is the one at which
     all the ropes carry the weight; what is left along the rope, over, falls with x, as the energy is convex */
  function rub(s, n) {
    const even = solve({ ...s, x0: undefined }, n); if (even.down || even.near) return null;
    const { A, B } = anchors(s), W = s.mass * G, T = (len, L) => n * pull(len / L - 1), parts = (x, y) => { const a = to(x, y, A), b = to(x, y, B), Tm = T(a[2] + b[2], s.L.m); return { a, b, Tm, Ta: Tm + (s.left ? T(a[2], s.L.l) : 0), Tb: Tm + (s.right ? T(b[2], s.L.r) : 0) }; };
    const high = x => { let lo = s.low, hi = Math.max(s.hA, s.hB); for (let i = 0; i < 44; i++) { const c = (lo + hi) / 2, q = parts(x, c); if (q.Ta * q.a[1] + q.Tb * q.b[1] > W) lo = c; else hi = c; } return (lo + hi) / 2; };
    const at = x => { const y = high(x), q = parts(x, y), d = 0.01, slope = (high(x + d) - high(x - d)) / 2 / d, over = (q.Ta * q.a[0] + q.Tb * q.b[0]) / Math.hypot(1, slope); return { x, y, over, fric: rubs(s, q.a, q.b, q.Tm) }; };
    let q = at(clampTo(s.x0, [0.02 * s.D, 0.98 * s.D]));
    if (Math.abs(q.over) > q.fric) { let a = q.x, b = even.x; for (let i = 0; i < 30; i++) { q = at((a + b) / 2); if (Math.abs(q.over) > q.fric) a = q.x; else b = q.x; } q = at(b); }
    if (q.y - s.low < 0.02) return null;
    const o = read(s, n, q.x, q.y, { over: q.over / n }); o.even = even; o.shift = o.moved = Math.hypot(q.x - even.x, q.y - even.y); return o;
  }
  /* what the pulley of a trolley holds on the main rope, kN; a, b: the directions to the anchors, T: the tension */
  const rubs = (s, a, b, T) => { const e = s.eta / 100; if (s.eta !== CARABINER) return (1 - e) / (1 + e) * T * Math.hypot(a[0] + b[0], a[1] + b[1]); const k = left(s.eta, Math.PI - Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1])))); return 2 * T * (1 - k) / (1 + k); };
  /* the state with the place kept by friction as it is now, for another length of a rope */
  const kept = (s, n) => RUNS.includes(s.sys) ? { ...s, h0: solve(s, n).h0 } : s.sys === "trolley" && !parked(s) ? { ...s, x0: solve(s, n).x } : s;
  /* a rope is hauled in or paid out: the new lengths, and where the rope on the pulley has come to */
  function run(s, L) {
    const next = { ...s, L: { ...s.L, ...L } };
    if (s.sys === "trolley") { if (next.at && !parked(next)) {
        /* the control rope has come tight and takes the trolley along; at the lowest place it is an ordinary trolley again */
        let a = 0.02 * s.D, b = 0.98 * s.D; for (let i = 0; i < 40; i++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (heightAt(next, p) < heightAt(next, q)) b = q; else a = p; }
        let lo = (a + b) / 2, hi = next.from; if (!parked({ ...next, from: lo })) { next.at = false; next.x0 = lo; } else { for (let i = 0; i < 30; i++) { const c = (lo + hi) / 2; if (parked({ ...next, from: c })) lo = c; else hi = c; } next.from = lo; }
      } else if (!parked(s)) next.x0 = solve(s).x;
      if (!parked(next)) next.x0 = solve(next).x;
      return next; }
    if (!RUNS.includes(s.sys)) return next;
    next.h0 = solve(s).h0; next.h0 = solve(next).h0; return next;
  }
  /* ---------- a trolley nobody holds ---------- */
  const free = s => s.sys === "trolley" && !s.left && !s.right;
  /* held by nothing but the friction and the hands: no control ropes at all, or put where the one it has does not pull (at), as long as that one stays slack */
  const parked = s => free(s) || s.sys === "trolley" && !!s.at && (() => { const { A, B } = anchors(s), y = heightAt(s, s.from); return (!s.left || s.L.l >= to(s.from, y, A)[2]) && (!s.right || s.L.r >= to(s.from, y, B)[2]); })();
  /* how hard it is pulled down along the rope at x, and what the friction of the pulley holds, kN; side: the way it would roll */
  function grip(s, x = s.from, n = load(s)) {
    const { A, B } = anchors(s), d = 0.01, y = heightAt(s, x, n), a = to(x, y, A), b = to(x, y, B), T = n * pull((a[2] + b[2]) / s.L.m - 1), F = T * (a[0] + b[0]), slope = (heightAt(s, x + d, n) - heightAt(s, x - d, n)) / 2 / d, e = s.eta / 100;
    const k = left(s.eta, Math.PI - Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1])))), f = s.eta === CARABINER ? 2 * T * (1 - k) / (1 + k) : (1 - e) / (1 + e) * Math.hypot(F, T * (a[1] + b[1]));
    return { pull: Math.abs(F) / Math.hypot(1, slope), fric: f, side: F > 0 ? "r" : "l" };
  }
  /* the main rope alone, the pulley held at x: how high it hangs */
  function heightAt(s, x, n = load(s)) {
    const { A, B } = anchors(s), W = s.mass * G; let lo = s.low, hi = Math.max(s.hA, s.hB);
    const up = y => { const a = to(x, y, A), b = to(x, y, B), T = n * pull((a[2] + b[2]) / s.L.m - 1); return T * (a[1] + b[1]); };
    if (up(lo) < W) return lo; for (let i = 0; i < 50; i++) { const c = (lo + hi) / 2; if (up(c) > W) lo = c; else hi = c; } return (lo + hi) / 2;
  }
  /* let go at s.from: down the rope and up the other side, by the energy that the axle leaves (no air), back again, until the slope no longer moves it. turns: where it stops on the way */
  function roll(s) {
    const n = load(s), { A, B } = anchors(s), N = 240, e = 0.6, e0 = s.eta / 100, c = (1 - e0) / (1 + e0), W = s.mass * G, at = i => e + (s.D - 2 * e) * i / N, F = [], f = [], ys = [];
    for (let i = 0; i <= N; i++) {
      const x = at(i), y = heightAt(s, x, n), a = to(x, y, A), b = to(x, y, B), T = n * pull((a[2] + b[2]) / s.L.m - 1), R = Math.hypot(T * (a[0] + b[0]), T * (a[1] + b[1])); ys.push(y); F.push(T * (a[0] + b[0]));
      f.push(s.eta === CARABINER ? 2 * T * (1 - left(s.eta, Math.PI - Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))))) / (1 + left(s.eta, Math.PI - Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))))) : c * R);
    }
    for (let i = 0; i <= N; i++) { const j = Math.min(N, i + 1), k = Math.max(0, i - 1); f[i] *= Math.hypot(1, (ys[j] - ys[k]) / (at(j) - at(k))); }
    const val = (v, x) => { const q = Math.min(N - 1e-9, Math.max(0, (x - e) / (s.D - 2 * e) * N)), i = Math.floor(q); return v[i] + (v[i + 1] - v[i]) * (q - i); }, h = (s.D - 2 * e) / N / 4;
    let x = Math.min(s.D - e, Math.max(e, s.from ?? 1)); const turns = [], on = ys.some(y => y <= s.low + 1e-6); let vmax = 0, stop = "";
    for (let k = 0; k < 400; k++) {
      const F0 = val(F, x); if (Math.abs(F0) <= val(f, x)) break;
      const sg = Math.sign(F0); let K = 0, x1 = x; for (;;) { const q = x1 + sg * h; if (q < e || q > s.D - e) { stop = q < e ? "A" : "B"; break; } const d = (sg * val(F, q - sg * h / 2) - val(f, q - sg * h / 2)) * h; if (K + d <= 0) { x1 += sg * h * (d < 0 ? Math.max(0, K / -d) : 1); break; } K += d; x1 = q; vmax = Math.max(vmax, K); }
      if (turns.length < 40) turns.push(x1); if (Math.abs(x1 - x) < 1e-4) break; x = x1; if (stop) break;
    }
    let lo = null, hi = null; for (let i = 0; i <= N; i++) if (Math.abs(F[i]) <= f[i]) { lo ??= at(i); hi = at(i); }
    return { from: s.from, turns, rest: x, zone: [lo ?? x, hi ?? x], speed: Math.sqrt(2 * vmax * 1000 / s.mass), hits: stop, ground: on };
  }

  /* ---------- three dimensions: z across the plane of A and B, towards the anchor C of the guy ---------- */
  const anchors3 = s => ({ A: [0, s.hA, 0], B: [s.D, s.hB, 0], C: [s.xC, s.hC, s.zC] });
  const V3 = { sub: (a, b) => a.map((v, i) => v - b[i]), add: (a, b) => a.map((v, i) => v + b[i]), mul: (a, k) => a.map(v => v * k), dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(...a) };
  V3.unit = a => V3.mul(a, 1 / Math.max(1e-12, V3.len(a)));
  const stiff = e => { if (!(e > 0)) return 0; let i = 1; while (i < N - 1 && e > pts[i][1]) i++; return (pts[i][0] - pts[i - 1][0]) / (pts[i][1] - pts[i - 1][1]); };
  function linear(M, b) { /* Gauss with pivots */
    const n = b.length, a = M.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j; [a[i], a[p]] = [a[p], a[i]]; if (Math.abs(a[i][i]) < 1e-14) return null; for (let j = i + 1; j < n; j++) { const k = a[j][i] / a[i][i]; if (k) for (let m = i; m <= n; m++) a[j][m] -= k * a[i][m]; } }
    const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let v = a[i][n]; for (let j = i + 1; j < n; j++) v -= a[i][j] * x[j]; x[i] = v / a[i][i]; } return x;
  }
  /* the plate P and the pulley V of the guy on the right rope: the least energy in six variables, Newton with the exact second derivatives */
  function solve3(s, n = load(s), h0) {
    const { A, B, C } = anchors3(s), W = s.mass * G, ropes = [[s.L.l, [["P", A]]], ...(h0 ? [[h0, [["P", "V"]]], [s.L.r - h0, [["V", B]]]] : [[s.L.r, [["P", "V"], ["V", B]]]]), [s.L.g, [["V", C]]]];
    const full = v => {
      const g = Array(6).fill(0), H = Array.from({ length: 6 }, () => Array(6).fill(0)), at = p => p === "P" ? v.slice(0, 3) : p === "V" ? v.slice(3) : p, off = p => p === "P" ? 0 : p === "V" ? 3 : -1; let E = W * v[1];
      const bend = (T, u, d, i, j) => { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const q = T * ((a === b ? 1 : 0) - u[a] * u[b]) / d; if (i >= 0) H[i + a][i + b] += q; if (j >= 0) H[j + a][j + b] += q; if (i >= 0 && j >= 0) { H[i + a][j + b] -= q; H[j + a][i + b] -= q; } } };
      for (const [L, segs] of ropes) {
        const dl = Array(6).fill(0), hold = []; let len = 0;
        for (const [p, q] of segs) { const e = V3.sub(at(p), at(q)), d = Math.max(1e-6, V3.len(e)), u = V3.mul(e, 1 / d), i = off(p), j = off(q); len += d; for (let a = 0; a < 3; a++) { if (i >= 0) dl[i + a] += u[a]; if (j >= 0) dl[j + a] -= u[a]; } hold.push([u, d, i, j]); }
        const e = len / L - 1; if (e <= 0) continue; const T = n * pull(e), K = n * stiff(e) / L; E += n * L * work(e);
        for (let a = 0; a < 6; a++) { g[a] += T * dl[a]; if (dl[a]) for (let b = 0; b < 6; b++) H[a][b] += K * dl[a] * dl[b]; } for (const h of hold) bend(T, ...h);
      }
      g[1] += W; if (v[1] < s.low) { const d = s.low - v[1]; E += GROUND * d * d / 2; g[1] -= GROUND * d; H[1][1] += GROUND; }
      /* the knot under the load keeps the pulley off */
      const e = V3.sub(v.slice(0, 3), v.slice(3)), d = Math.max(1e-6, V3.len(e)); if (d < KNOT) { const u = V3.mul(e, 1 / d), F = GROUND * (KNOT - d); E += F * F / GROUND / 2; for (let a = 0; a < 3; a++) { g[a] -= F * u[a]; g[3 + a] += F * u[a]; for (let b = 0; b < 3; b++) { const q = GROUND * u[a] * u[b]; H[a][b] += q; H[3 + a][3 + b] += q; H[a][3 + b] -= q; H[3 + a][b] -= q; } } }
      const mid = [s.D / 2, v[1], 0, (s.D / 2 + B[0]) / 2, v[4], 0]; for (let a = 0; a < 6; a++) { const r = v[a] - mid[a]; E += TINY * r * r / 2; g[a] += TINY * r; H[a][a] += TINY + 1e-9; }
      return { E, g, H };
    };
    let v = s._at ? [...s._at] : [s.D * 0.45, Math.max(s.low + 0.5, Math.min(s.hA, s.hB) * 0.5), 0.1 * s.zC, s.D * 0.72, Math.min(s.hA, s.hB) * 0.75, 0.15 * s.zC], q = full(v), mu = 1e-4;
    for (let i = 0; i < 300; i++) {
      if (Math.hypot(...q.g) < 1e-8) break;
      const M = q.H.map((r, a) => r.map((x, b) => a === b ? x + mu : x)), d = linear(M, q.g.map(x => -x)); if (!d) { mu *= 10; continue; }
      const big = Math.hypot(...d), k = big > 5 ? 5 / big : 1, next = v.map((x, a) => x + k * d[a]), w = full(next);
      if (w.E < q.E + 1e-13 * Math.abs(q.E)) { v = next; q = w; mu = Math.max(1e-10, mu / 5); if (big < 1e-10) break; } else { mu = Math.max(mu * 6, 1e-8); if (mu > 1e9) break; }
    }
    return read3(s, n, v.slice(0, 3), v.slice(3), h0);
  }
  /* energy of a metre of rope stretched by e */
  function work(e) { let a = 0; for (let i = 1; i < N; i++) { const [F0, e0] = pts[i - 1], [F1, e1] = pts[i], top = i === N - 1 ? e : Math.min(e, e1); if (top <= e0) break; a += (top - e0) * (F0 + F0 + (F1 - F0) * (top - e0) / (e1 - e0)) / 2; } return a; }
  function read3(s, n, P, V, h0) {
    const { A, B, C } = anchors3(s), d = (a, b) => V3.len(V3.sub(a, b)), u = (a, b) => V3.unit(V3.sub(b, a)), deg = 180 / Math.PI, o = { n, x: P[0], y: P[1], z: P[2], load: P, V, W: s.mass * G, ropes: {}, anchors: {} };
    const way = (k, len, at) => { const T = pull(len / s.L[k] - 1); o.ropes[k] = { T, L: s.L[k], len, at, slack: T < 0.005 }; return T; };
    o.anchors = { A: way("l", d(P, A), "A"), B: way("r", d(P, V) + d(V, B), "B"), C: way("g", d(V, C), "C") };
    if (h0) { const T = pull(d(V, B) / (s.L.r - h0) - 1); o.far = pull(d(P, V) / h0 - 1); o.ropes.r.T = o.anchors.B = T; o.ropes.r.slack = T < 0.005; } else { o.far = o.ropes.r.T; o.h0 = d(P, V) / (1 + strain(o.far)); }
    const up = (a, b) => Math.asin(Math.max(-1, Math.min(1, u(a, b)[1]))) * deg; o.rise = { l: up(P, A), r: up(V, B), g: up(V, C) };
    const v1 = u(V, P), v2 = u(V, B), between = Math.acos(Math.max(-1, Math.min(1, V3.dot(v1, v2)))); o.turn = 180 - between * deg;
    o.open = Math.acos(Math.max(-1, Math.min(1, V3.dot(u(P, A), u(P, V))))) * deg;
    const k = left(s.eta, Math.PI - between); o.haul = { l: o.anchors.A, r: o.far / k, g: o.anchors.C }; o.keep = { l: o.anchors.A, r: o.far * k, g: o.anchors.C };
    o.pulleys = { V: { T: V3.len(V3.add(V3.mul(v1, o.far), V3.mul(v2, o.anchors.B))) } }; down(s, o, { A: u(A, P), B: u(B, V), C: u(C, V) });
    o.jam = d(P, V) < KNOT + 1e-3 && !o.ropes.g.slack; { const q = P[0] / s.D; o.flat = (s.hA + (s.hB - s.hA) * q - P[1]) / s.D / evenly(q); } o.height = P[1] - s.low; o.down = o.height < 0.02; o.near = Math.min(d(P, A), d(V, B), d(V, C)) < 0.6; o.hand = key => o.haul[key] / (GAIN[s.gain] * s.men) / G;
    return o;
  }
  /* the lengths that bring the load to P. The plate, A and the vertical lie in one plane, the pulley, B and C in another through the plate: the right rope leaves along the line where
     they cross, and the pulley sits on it where the guy pulls along the bisector */
  function forces3(s, P) {
    const { A, B, C } = anchors3(s), W = s.mass * G / load(s), n1 = V3.cross(V3.sub(A, P), [0, 1, 0]), n2 = V3.cross(V3.sub(B, P), V3.sub(C, P)); let d = V3.cross(n1, n2); if (V3.len(d) < 1e-9) return null; d = V3.unit(d);
    if (V3.dot(d, V3.sub(B, P)) < 0) d = V3.mul(d, -1);
    /* in the plane of A: T_l·a + T_r·d = W up */
    const a = V3.unit(V3.sub(A, P)), h = V3.unit([A[0] - P[0], 0, A[2] - P[2]]), ah = V3.dot(a, h), dh = V3.dot(d, h), det = ah * d[1] - dh * a[1]; if (Math.abs(det) < 1e-9) return null;
    const l = -dh * W / det, r = ah * W / det; if (!(l >= -1e-9) || !(r >= 0)) return null;
    const far = 3 * (s.D + s.zC), side = t => { const V = V3.add(P, V3.mul(d, t)), f = V3.add(V3.unit(V3.sub(B, V)), V3.mul(d, -1)), c = V3.unit(V3.sub(C, V)), n = V3.unit(n2); return { V, v: V3.dot(V3.cross(f, c), n), pull: V3.dot(f, c), f: V3.len(f) }; };
    let was = side(KNOT), t0 = KNOT; for (let i = 1; i <= 400; i++) { const t = KNOT + (far - KNOT) * (i / 400) ** 2, q = side(t); if (was.v * q.v <= 0 && q.pull < 0) { let lo = t0, hi = t; for (let j = 0; j < 50; j++) { const c = (lo + hi) / 2; if (side(c).v * was.v > 0) lo = c; else hi = c; } const e = side((lo + hi) / 2); if (e.pull < 1e-9) return { V: e.V, l, r, g: r * e.f }; } was = q; t0 = t; }
    return null;
  }
  function place3(s, P) {
    const { A, B, C } = anchors3(s), d = (a, b) => V3.len(V3.sub(a, b)), len = (v, T) => v / (1 + strain(T)), ok = p => { const q = forces3(s, p); return q && Math.max(q.l, q.r, q.g) <= LIMITS.TMAX && Math.min(d(q.V, C), d(q.V, B), d(p, A)) > 0.6 ? q : null; }, edge = 0.02 * s.D;
    const x = clampTo(P[0], [edge, s.D - edge]), z = Math.max(0.002 * s.zC, P[2] ?? 0); let y = Math.max(s.low + 0.001, P[1]);
    /* not out of reach: the reachable point nearest to the one asked for, lower or nearer to the plane of A and B (review 23.12.2026: the first one lower was taken,
       1–2 m under a place that a little nearer to the plane could hold) */
    let best = null;
    /* 0: in the plane of A and B, the rope to C slack */
    for (const kz of [1, 0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.35, 0.2, 0.1, 0.03, 0]) {
      if (best && z * (1 - kz) >= best.miss) break;
      const at = Y => [x, Y, z * kz]; let Y = y, q = ok(at(Y)); if (!q) { let hi = Y, lo = null; for (let i = 1; i <= 30; i++) { const c = Y - (Y - s.low) * i / 30; if (ok(at(c))) { lo = c; break; } hi = c; } if (lo === null) continue; for (let i = 0; i < 30; i++) { const c = (lo + hi) / 2; if (ok(at(c))) lo = c; else hi = c; } Y = lo; q = ok(at(Y)); }
      const miss = Math.hypot(y - Y, z * (1 - kz));
      if (!best || miss < best.miss) best = { miss, P: at(Y), q };
      if (miss < 1e-9) break;
    }
    if (best) { const { P: p, q } = best; return { ...s, L: { l: len(d(p, A), q.l), r: len(d(p, q.V) + d(q.V, B), q.r), g: len(d(q.V, C), q.g) } }; }
    return s;
  }

  /* ---------- the rope runs through the device ---------- */
  /* the tension of this rope at which its device lets it run. Controlled from below, the pulley at the anchor takes a part of the pull off the device */
  const holds = (s, o, k) => s.slip ? s.hold / (Object.values(o.redir || {}).length && o.redir[k] ? o.redir[k].k : 1) : Infinity;
  /* the same state after the rope has run: every rope that is pulled harder than its device holds gets longer until it is not. What went out does not come back.
     out: { rope: { m: metres, want: the tension it would have had } }; fell: nothing held, the load stands on the ground */
  function creep(s, n = load(s)) {
    let o = solve(s, n), out = {}, to = s; if (!s.slip) return { to, o, out };
    const over = (q, k) => !q.down && q.ropes[k] && q.ropes[k].T > holds(s, q, k) * (1 + 1e-3);
    for (let i = 0; i < 80; i++) {
      /* all that are over the edge run together, as they do; when one of them holds again the others go on */
      const ks = Object.keys(o.ropes).filter(k => over(o, k)); if (!ks.length) break;
      const from = to.L, at = d => solve({ ...to, L: { ...from, ...Object.fromEntries(ks.map(k => [k, from[k] + d])) } }, n), still = q => ks.every(k => over(q, k));
      for (const k of ks) out[k] ||= { m: 0, want: o.ropes[k].T };
      let a = 0, b = Math.max(0.001, Math.min(...ks.map(k => o.ropes[k].len / (1 + strain(holds(s, o, k))) - from[k]))), q = at(b);
      for (let j = 0; j < 40 && still(q); j++) { a = b; b *= 2; q = at(b); }
      /* the least length at which one of them holds, or on which the load stands on the ground */
      for (let j = 0; j < 40 && b - a > 1e-4; j++) { const c = (a + b) / 2, p = at(c); if (still(p)) a = c; else { b = c; q = p; } }
      /* ropes that let each other go in turn, a hair at a time: not less than a step that grows, up to 3 cm */
      if (i > 8) { const step = Math.min(0.03, 0.0005 * 1.25 ** (i - 8)); if (b < step) q = at(b = step); }
      for (const k of ks) out[k].m += b; to = { ...to, L: { ...from, ...Object.fromEntries(ks.map(k => [k, from[k] + b])) } }; o = q;
    }
    return { to, o, out, fell: o.down && Object.keys(out).length > 0 };
  }
  /* the one contour that is left, at rest */
  const alone = s => creep(rest(s), 1).o;

  /* the sag of a load that hangs at the share q of the span, beside the sag in the middle at the same pull along the line */
  const evenly = q => Math.max(0.05, 4 * q * (1 - q));
  /* everything that follows from the place of the pulley or the plate */
  function read(s, n, x, y, cut) {
    const { A, B } = anchors(s), a = to(x, y, A), b = to(x, y, B), W = s.mass * G, deg = 180 / Math.PI, t = {}, o = { n, x, y, load: [x, y], W, ropes: {}, anchors: {} };
    const one = (len, L) => pull(len / L - 1), way = (k, len, at) => { t[k] = one(len, s.L[k]); o.ropes[k] = { T: t[k], L: s.L[k], len, at, slack: t[k] < 0.005 }; };
    if (s.sys === "cross") { way("l", a[2], "A"); way("r", b[2], "B"); o.anchors = { A: t.l, B: t.r }; }
    if (s.sys === "trolley") {
      way("m", a[2] + b[2], ""); if (s.left) way("l", a[2], "A"); if (s.right) way("r", b[2], "B");
      o.anchors = { A: t.m, B: t.m }; o.sag = (s.hA + (s.hB - s.hA) * x / s.D - y) / s.D; o.flat = ((s.hA + s.hB) / 2 - heightAt(s, s.D / 2, n)) / s.D;
      o.pulleys = { P: { T: t.m * Math.hypot(a[0] + b[0], a[1] + b[1]) } }; if (parked(s)) o.grip = grip(s, x, n);
    }
    if (s.sys === "skate") { way("m", 2 * a[2] + b[2], "B"); if (cut) t.m = o.ropes.m.T = cut.near; o.upT = cut ? cut.far : t.m; o.h0 = cut ? cut.h0 : 2 * a[2] / (1 + strain(t.m)); o.anchors = { A: 2 * o.upT, B: t.m }; o.lean = Math.atan2(x, s.hA - y) * deg; }
    if (s.sys === "guy") {
      const free = s.L.r * (1 + strain(W / n)), hang = cut ? cut.h0 * (1 + strain(W / n)) : Math.max(KNOT, Math.min(free - b[2], Math.max(KNOT, y - s.low)));
      way("l", a[2], "A"); way("r", b[2] + hang, "B"); if (cut) t.r = o.ropes.r.T = cut.near; o.load = [x, y - hang]; o.hang = hang; o.jam = !cut && free - b[2] < KNOT - 1e-4; o.h0 = cut ? cut.h0 : s.L.r - b[2] / (1 + strain(t.r));
      o.far = cut ? W / n : t.r; o.pulleys = { P: { T: Math.hypot(b[0] * t.r, b[1] * t.r - o.far) } };
      o.turn = 180 - Math.acos(Math.max(-1, Math.min(1, -b[1]))) * deg; /* how far the pulley turns the rope from straight on */
      o.anchors = { A: t.l, B: t.r };
    }
    if (s.sys === "cross" || o.jam) o.flat = (s.hA + (s.hB - s.hA) * x / s.D - y) / s.D / evenly(x / s.D);
    o.turnAt = [Math.atan2(a[1], -a[0]) * deg, Math.atan2(b[1], b[0]) * deg]; /* the ropes over the horizontal, to the left and to the right */
    o.open = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) * deg;
    o.height = o.load[1] - s.low; o.down = o.height < 0.02; o.near = Math.min(a[2], b[2]) < 0.6;
    /* at this place: what hauling a rope in takes at its descender, and what is left to hold while it is paid out */
    o.haul = { ...t }; o.keep = { ...t }; const open = o.open / deg, sq = (p, q) => Math.hypot(p[0] + q[0], p[1] + q[1]);
    if (s.sys === "guy" && !o.jam) { const turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, -b[1]))), k = left(s.eta, turn), T = o.far; o.haul.r = T / k; o.keep.r = T * k; o.haul.l = sq([0, -T], [b[0] * T / k, b[1] * T / k]); o.keep.l = sq([0, -T], [b[0] * T * k, b[1] * T * k]); }
    if (s.sys === "skate") { const k1 = left(s.eta, Math.PI - open), k2 = left(s.eta, Math.PI), f = k => W / n / (b[1] + k(k1) * (1 + k(k2)) * a[1]); o.haul.m = o.down ? t.m : f(k => k); o.keep.m = o.down ? t.m : f(k => 1 / k);
      /* the upper pulley carries two strands, the one on the block three; haul: while the rope is hauled in and every pulley takes its part */
      const H = o.haul.m * k1; o.pulleys = { A: { T: 2 * o.upT, haul: H * (1 + k2) }, P: { T: sq([b[0] * t.m, b[1] * t.m], [2 * a[0] * o.upT, 2 * a[1] * o.upT]), haul: sq([b[0] * o.haul.m, b[1] * o.haul.m], [a[0] * H * (1 + k2), a[1] * H * (1 + k2)]) } }; }
    if (s.sys === "trolley") { const e = s.eta / 100, R = t.m * sq(a, b), F = s.eta === CARABINER ? (k => 2 * t.m * (1 - k) / (1 + k))(left(s.eta, Math.PI - open)) : R * (1 - e) / (1 + e); /* held off its balance by friction: a part of it is already used up */
      for (const k of ["l", "r"]) if (k in t) { const T = t[k] + (cut ? cut.over : 0) * (k === "l" ? 1 : -1); o.haul[k] = Math.max(0, T + F); o.keep[k] = Math.max(0, T - F); } }
    down(s, o, { A: [-a[0], -a[1]], B: [-b[0], -b[1]] });
    o.hand = k => o.haul[k] / (GAIN[s.gain] * s.men) / G;
    return o;
  }

  /* ---------- backwards ---------- */
  const clampTo = (v, [a, b]) => Math.min(b, Math.max(a, v));
  /* the length with which this rope pulls T; the longer the rope the less it pulls. null: no length does that */
  function lengthFor(s, k, T, n) {
    s = kept(s, n); /* with the friction of the pulley, from where it is now */
    const at = L => { const q = solve({ ...s, L: { ...s.L, [k]: L } }, n).ropes[k]; return q ? q.T : 0; };
    let lo = 0.3, hi = 3 * (s.D + s.hA + s.hB);
    if (at(hi) > T || at(lo) < T) return null;
    for (let i = 0; i < 50; i++) { const c = (lo + hi) / 2; if (at(c) > T) lo = c; else hi = c; }
    const L = (lo + hi) / 2; return Math.abs(at(L) - T) < 0.02 + 0.01 * T ? L : null;
  }
  const TOP = LIMITS.TMAX;
  /* the lengths that bring the load to x, y, or as near to it as the system can; with the height of the load's own point */
  function place(s, x, y, z) { const next = put({ ...s, at: false, h0: undefined, x0: undefined }, x, y, z); return next; }
  function put(s, x, y, z) {
    if (s.sys === "tri") return place3(s, [x, y, z ?? solve(s).z]);
    const n = load(s), { A, B } = anchors(s), W = s.mass * G / n, L = { ...s.L }, len = (d, T) => d / (1 + strain(T)), edge = 0.02 * s.D;
    const chord = X => s.hA + (s.hB - s.hA) * X / s.D; y = Math.max(s.low + 0.001, y);
    if (s.sys === "skate") {
      /* one rope, one way: the place on it nearest to the one asked for. Pulled about, the load stops where the rope is as tight as Petzl allows, or at the block
         (user, 20.12.2026: it could be drawn into the upper pulley, to 15 kN); a load that takes more than that everywhere, where the others stop */
      const full = 2 * Math.hypot(0, s.hA - s.low) + Math.hypot(s.D, s.hA - s.hB) + 4, cost = l => { const q = solve({ ...s, L: { m: l } }); return q.ropes.m.T > cap || q.near ? Infinity : Math.hypot(q.x - x, q.y - y); };
      let best = [Infinity, full], cap = LIMITS.STIFF; { const q = solve({ ...s, L: { m: full * 0.8 } }); if (q.ropes.m.T > cap) cap = TOP; } const M = 60, d0 = Math.hypot(s.D, s.hA - s.hB) * 0.9; for (let i = 0; i <= M; i++) { const l = d0 + (full - d0) * i / M, c = cost(l); if (c < best[0]) best = [c, l]; }
      let h = (full - d0) / M; for (let i = 0; i < 24; i++) { for (const l of [best[1] - h, best[1] + h]) { const c = cost(l); if (c < best[0]) best = [c, l]; } h *= 0.7; }
      return { ...s, L: { m: best[1] } };
    }
    if (s.sys === "guy") {
      /* the rope with the weight in it turns over the pulley; its push has the direction of the bisector, and the guy must lie on it */
      x = clampTo(x, [edge, s.D - edge]);
      const side = Y => { const b = to(x, Y, B), a = to(x, Y, A), fx = b[0], fy = b[1] - 1; return fx * a[1] - fy * a[0]; }; /* zero where the guy is in line with that push */
      const top = Math.max(s.hA, s.hB) + s.D; let bestY = null, was = null;
      for (let i = 0; i <= 200; i++) { const Y = top - (top + 2 * s.D) * i / 200, v = side(Y), a = to(x, Y, A), b = to(x, Y, B); if (was && was[1] * v <= 0 && b[0] * a[0] + (b[1] - 1) * a[1] < 0) { let lo = was[0], hi = Y, f = was[1]; for (let k = 0; k < 50; k++) { const c = (lo + hi) / 2; if (side(c) * f > 0) lo = c; else hi = c; } bestY = (lo + hi) / 2; break; } was = [Y, v]; }
      if (bestY === null) return s;
      /* over the place of the pulley: the knot is against it and lifts it, both ropes hold the load, as in a cross haul */
      if (y > bestY - KNOT + 1e-6) {
        const at = Y => { const a = to(x, Y, A), b = to(x, Y, B), det = a[0] * b[1] - b[0] * a[1]; return { a, b, l: -b[0] * W / det, r: a[0] * W / det }; }, ok = Y => { const q = at(Y); return q.l >= 0 && q.r >= 0 && Math.max(q.l, q.r) <= TOP; };
        let Y = Math.min(y + KNOT, chord(x) - 0.001); if (!ok(Y)) { let lo = bestY, hi = Y; for (let i = 0; i < 40; i++) { const c = (lo + hi) / 2; if (ok(c)) lo = c; else hi = c; } Y = lo; }
        const q = at(Y); if (ok(Y) && q.r >= W) return { ...s, L: { l: len(q.a[2], q.l), r: len(q.b[2] + KNOT, q.r) } };
      }
      const a = to(x, bestY, A), b = to(x, bestY, B), T = W * Math.hypot(b[0], b[1] - 1), hang = Math.max(KNOT + 0.01, bestY - y);
      if (bestY - hang < s.low) return s;
      return { ...s, L: { l: len(a[2], T), r: len(b[2] + hang, W) } };
    }
    x = clampTo(x, [edge, s.D - edge]);
    if (s.sys === "cross") {
      const at = Y => { const a = to(x, Y, A), b = to(x, Y, B), det = a[0] * b[1] - b[0] * a[1]; return { a, b, l: -b[0] * W / det, r: a[0] * W / det }; };
      /* not higher than the ropes can hold, nor so low over an anchor that one of them would have to push */
      const ok = Y => { const q = at(Y); return q.l >= 0 && q.r >= 0 && Math.max(q.l, q.r) <= TOP; };
      let Y = Math.min(y, chord(x) - 0.001); if (!ok(Y)) { let lo = s.low, hi = Y; for (let i = 0; i < 40; i++) { const c = (lo + hi) / 2; if (ok(c)) lo = c; else hi = c; } Y = lo; }
      const q = at(Y); return { ...s, L: { l: len(q.a[2], q.l), r: len(q.b[2], q.r) } };
    }
    /* the trolley: the main rope pulls alike to both sides, one of the control ropes holds the rest; the other one is left slack */
    const at = (X, Y) => {
      const a = to(X, Y, A), b = to(X, Y, B), sx = a[0] + b[0], sy = a[1] + b[1], right = sx < 0, c = right ? b : a, det = sx * c[1] - c[0] * sy;
      return Math.abs(sx) < 1e-9 ? { a, b, m: W / sy, c: 0, right } : { a, b, m: -c[0] * W / det, c: sx * W / det, right };
    };
    const alone = y => { let lo = Math.max(s.low, Math.min(s.hA, s.hB) - 1.5 * s.D), hi = Math.min(y, chord(x) - 0.001); const T = Y => W / (to(x, Y, A)[1] + to(x, Y, B)[1]), far = Y => { const t = T(Y); return !(t > 0 && t <= TOP); }; if (far(hi)) { for (let i = 0; i < 40; i++) { const c = (lo + hi) / 2; if (far(c)) hi = c; else lo = c; } hi = lo; }      const a = to(x, hi, A)[2], b = to(x, hi, B)[2]; return { ...s, from: x, at: !free(s), L: { m: len(a + b, T(hi)), l: 1.05 * a + 0.3, r: 1.05 * b + 0.3 } }; };
    if (free(s)) return alone(y);
    /* on the side where the rope that would hold it is missing the friction and the hands hold it, or it rolls down (user, 19.12.2026) */
    const has = q => q.c < 1e-6 || (q.right ? s.right : s.left); if (!has(at(x, Math.min(y, chord(x) - 0.001)))) return alone(y);
    const tight = Y => { const q = at(x, Y); return !(q.m >= 0 && Math.max(q.m, q.c) <= TOP); };
    let Y = Math.min(y, chord(x) - 0.001); if (tight(Y)) { let lo = Math.max(s.low, Math.min(s.hA, s.hB) - 1.5 * s.D), hi = Y; for (let i = 0; i < 40; i++) { const c = (lo + hi) / 2; if (tight(c)) hi = c; else lo = c; } Y = lo; }
    const q = at(x, Y), slack = (d, on) => len(d, on) + (on > 1e-6 ? 0 : 0.02 * d + 0.1);
    return { ...s, L: { m: len(q.a[2] + q.b[2], q.m), l: slack(q.a[2], q.right ? 0 : q.c), r: slack(q.b[2], q.right ? q.c : 0) } };
  }
  /* another span, height or drop of the load: the load keeps its share of the span and its distance under the line between the anchors */
  function moved(s, patch) {
    if (s.sys === "tri") { const o = solve(s), next = { ...s, ...patch }, k = o.x / s.D, line = q => q.hA + (q.hB - q.hA) * k; return place3(next, [k * next.D, line(next) - (line(s) - o.y), o.z / s.zC * next.zC]); }
    if (parked(s)) { const next = { ...s, ...patch }, k = next.D / s.D, x = s.from * k, y = heightAt(s, s.from), line = (q, v) => q.hA + (q.hB - q.hA) * v / q.D; return place(next, x, line(next, x) - (line(s, s.from) - y)); }
    const o = solve(s), next = { ...s, ...patch }, line = (q, x) => q.hA + (q.hB - q.hA) * x / q.D, x = o.load[0] / s.D * next.D;
    return place(next, x, line(next, x) - (line(s, o.load[0]) - o.load[1]));
  }
  /* what this rope does: the places of the load while it is hauled in and paid out. over: the part where the knot has reached the pulley and lifts it (deviation) */
  function trail(s, k) {
    const L0 = s.L[k], o = solve(s), go = []; s = kept(s);
    const over = [], knot = s.sys === "guy" && k === "r", M = 18;
    /* on the ground it stops where the way meets it: what follows is the slack rope sliding about */
    const down = (a, first) => { const at = first ? 0 : a.length - 1, d = first ? 1 : -1, p = a[at + d], q = a[at + 2 * d]; if (!p) return; if (!q || Math.abs(p[1] - q[1]) < 1e-6) { a[at] = [p[0], s.low, ...p.slice(2)]; return; } const k = (p[1] - s.low) / (q[1] - p[1]); a[at] = p.map((v, i) => i === 1 ? s.low : v - (q[i] - v) * k); };
    const step = L => { if (L < 0.3) return null; const q = solve({ ...s, L: { ...s.L, [k]: L } }); return Object.values(q.ropes).some(r => r.T > TOP) ? null : q; };
    let meet = knot ? L0 - (o.hang - KNOT) / (1 + strain(o.W / o.n)) : 0; /* the length at which the knot comes to the pulley */
    /* with friction the pulley goes along, and more rope is hauled before the knot gets there */
    if (knot && !o.jam) { let a = L0, b = meet; for (let i = 0; i < 12; i++) { const q = step(b); if (!q || q.jam) break; a = b; b -= 0.1 + 0.15 * o.hang; } for (let i = 0; i < 12; i++) { const c = (a + b) / 2, q = step(c); if (!q || q.jam) b = c; else a = c; } meet = a; }
    if (!(knot && o.jam)) for (let i = 1; i <= M; i++) { const L = knot ? L0 - (L0 - meet) * i / M : L0 - s.D * 0.5 * (i / M) ** 1.6, q = step(L); if (!q) break; go.unshift(q.load); if (q.down) down(go, true); if (q.down || q.near || q.ropes[k].slack) break; }
    go.push(o.load);
    if (knot) { const L1 = o.jam ? L0 : meet; over.push(o.jam ? o.load : go[0]); for (let i = 1; i <= M; i++) { const q = step(L1 - 0.5 * s.D * (i / M) ** 1.8); if (!q || q.near) break; over.push(q.load); } }
    for (let i = 1; i <= M; i++) { const q = step(L0 + s.D * 0.5 * (i / M) ** 1.6); if (!q) break; go.push(q.load); if (q.down) down(go); if (q.down || q.ropes[k].slack) break; }
    return { go, over };
  }
  /* to the ground straight down from here: the rope each descender must still have */
  function lowering(s) {
    const o = solve(s), t = s.sys === "skate" ? null : place(s, o.load[0], s.low + 0.005, o.z), L = t ? { ...t.L } : { m: s.L.m };
    if (!t) { let a = s.L.m, b = a; while (!solve({ ...s, L: { m: b } }).down && b < 2000) { a = b; b += 2; } for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (solve({ ...s, L: { m: c } }).down) b = c; else a = c; } L.m = b; }
    return Object.fromEntries(Object.keys(o.ropes).map(k => [k, { now: s.L[k], more: Math.max(0, L[k] - s.L[k]), all: Math.max(s.L[k], L[k]) + LIMITS.KNOTS + (below(s) && o.ropes[k].at ? { A: s.hA, B: s.hB, C: s.hC }[o.ropes[k].at] : 0) }]));
  }
  /* the same job in another system: what both know goes over, the load stays where it is if the other system can hold it there */
  function convert(s, sys) {
    const d = defaults(sys), o = solve(s), next = { ...d }, skip = k => (sys === "skate" || s.sys === "skate") && k === "hB";
    for (const k of ["D", "hA", "hB", "mass", "low", "two", "loose", "spare", "gain", "men", "eta", "below", "slip", "hold"]) if (!skip(k) && s[k] !== undefined) next[k] = s[k];
    if (sys !== "skate" && s.sys === "skate") next.hB = s.hA;
    if (sys === "skate") next.hB = Math.min(d.hB, s.hA - 2 > 0.3 ? s.hA - 2 : 0.3);
    if (sys === "tri") {
      /* the guy goes over as the guy with its rope and its anchor, the trolley and the cross haul as the two ropes of the cross haul; the rope that is not in use hangs loose (user, 19.12.2026) */
      const far = (a, b) => 1.15 * V3.len(V3.sub(a, b)) + 1;
      if (s.sys === "guy") {
        Object.assign(next, { xC: 0.2 * s.D, zC: 0.6 * s.D, hC: s.hA, hA: s.hB, h0: s.h0 }); const { A, B, C } = anchors3(next), P = V3.add(C, V3.mul(V3.sub(B, C), o.load[0] / s.D)); P[1] = o.load[1];
        next.L = { l: far(A, P), r: s.L.r, g: s.L.l }; next._at = undefined; const q = solve(next); return { to: next, kept: Math.hypot(q.y - o.load[1], q.x - P[0], q.z - P[2]) < 0.1, skipped: false, loose: "l" };
      }
      Object.assign(next, { xC: 0.75 * s.D, zC: 0.6 * s.D, hC: s.hB }); const c = place({ ...next, sys: "cross", L: {} }, o.load[0], o.load[1]), { C } = anchors3(next); next.L = { l: c.L.l, r: c.L.r, g: far(C, [...o.load, 0]) };
      const q = solve(next); return { to: next, kept: Math.hypot(q.x - o.load[0], q.y - o.load[1]) < 0.1, skipped: skip("hB"), loose: "g" };
    }
    const to_ = place({ ...next, L: { ...d.L } }, o.load[0], o.load[1]); let q = solve(to_);
    /* a skate block cannot hold the load that far to the side: its nearest place is on the ground. Haul in until it hangs */
    if (sys === "skate" && !o.down) for (let i = 0; i < 80 && (q.down || q.height < 0.5) && to_.L.m > 1; i++) { to_.L.m *= 0.97; q = solve(to_); }
    return { to: to_, kept: Math.hypot(q.load[0] - o.load[0], q.load[1] - o.load[1]) < 0.1 && Math.abs((q.load[2] || 0) - (o.load[2] || 0)) < 0.1, skipped: skip("hB") };
  }

  /* ---------- the settings ---------- */
  const MORE = { loose: false, spare: 0.2, eta: 95, below: false, slip: false, hold: 6.4 };
  const start = {
    trolley: place({ sys: "trolley", D: 20, hA: 9, hB: 9, mass: 100, low: 1.5, two: true, ...MORE, left: true, right: true, from: 2, gain: 3, men: 1, L: {} }, 8, 6),
    guy: place({ sys: "guy", D: 8, hA: 9, hB: 10, mass: 100, low: 1.5, two: true, ...MORE, gain: 3, men: 1, L: {} }, 3.5, 3.5),
    cross: place({ sys: "cross", D: 12, hA: 9, hB: 9, mass: 100, low: 1.5, two: true, ...MORE, gain: 3, men: 1, L: {} }, 5, 5),
    skate: place({ sys: "skate", D: 10, hA: 12, hB: 1, mass: 100, low: 1.5, two: true, ...MORE, gain: 3, men: 1, L: {} }, 3, 6),
    tri: place3({ sys: "tri", D: 12, hA: 9, hB: 9, xC: 9, hC: 7, zC: 6, mass: 100, low: 1.5, two: true, ...MORE, gain: 3, men: 1, L: {} }, [5, 4, 1.5]),
  };
  const defaults = sys => structuredClone(start[sys]);

  /* ---------- what is wrong and what helps ---------- */
  const { ru } = typeof RJ_LANG !== "undefined" ? RJ_LANG : { ru: (t, ...v) => t.replace(/\{(\d+)\}/g, (a, i) => v[i] ?? a) }, dec = typeof RJ_LANG !== "undefined" ? RJ_LANG.dec : t => t;
  const fmt = (v, d = 1) => Number.isFinite(v) ? dec(v.toFixed(d).replace(".", ",").replace("-", "−")) : "—";
  const LEVEL = { severe: 3, fix: 2, minor: 1 }, score = list => list.reduce((a, i) => a + (i.level === "severe" ? 100 : i.level === "fix" ? 10 : 1), 0);
  /* The peak when one contour breaks (user, 21.12.2026): the whole load falls on the other one at once, through its slack if it hung free.
     Energy: the load sinks until the work of the ropes left, ∫F·dδ, takes all the height it lost, W·δ. F(δ) is the statics of the contour left
     under λ·W: at λ the load stands δ lower. Friction, the mass of the ropes and the swing aside are left out, so the peak is an upper bound */
  const LAMS = [0.02, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.3, 2.7, 3.2, 4, 5, 6.5, 8], shocks = new Map();
  function shock(s, o = solve(s)) {
    if (!s.two) return null;
    const id = JSON.stringify(s); if (shocks.has(id)) return shocks.get(id); if (shocks.size > 400) shocks.clear();
    if (s.slip) { const out = shockSlip(s, o); shocks.set(id, out); return out; }
    const r = rest(s), W = s.mass * G, H0 = o.load[1], at = lam => solve({ ...r, mass: s.mass * lam }, 1);
    let prev = null, E = 0, low = false, out = null;
    for (const lam of LAMS) {
      const q = at(lam), d = H0 - q.load[1], p = { d, F: lam * W, lam, q };
      if (q.down) { out = { ground: true, lam, sink: Math.max(0, d), q }; break; }
      if (prev && d > prev.d && d > 0) {
        /* from the start (δ = 0) or from the last point: the force goes linearly between the points */
        const a = prev.d < 0 ? { d: 0, F: prev.F + (p.F - prev.F) * (0 - prev.d) / (d - prev.d), lam: prev.lam + (lam - prev.lam) * (0 - prev.d) / (d - prev.d) } : prev;
        const e1 = E + (a.F + p.F) / 2 * (d - a.d) - W * (d - a.d); if (e1 < 0) low = true;
        if (low && e1 >= 0) {
          /* the root inside: E(x) = E + F_a·x + (F_p − F_a)·x²/(2·Δ) − W·x */
          const D = d - a.d, k2 = (p.F - a.F) / (2 * D), k1 = a.F - W, x = k2 > 1e-12 ? (-k1 + Math.sqrt(Math.max(0, k1 * k1 - 4 * k2 * E))) / (2 * k2) : -E / k1, t = Math.min(1, Math.max(0, x / D)), lm = a.lam + (lam - a.lam) * t;
          out = { lam: lm, sink: a.d + x, q: at(lm) }; break;
        }
        E = e1;
      }
      prev = p;
    }
    if (!out) out = { beyond: true, lam: LAMS[LAMS.length - 1], sink: prev?.d ?? 0, q: prev?.q };
    out.height = o.height - out.sink; shocks.set(id, out); return out;
  }
  /* The same when the ropes may run through their devices (user, 23.12.2026: the energy spent on it lessens the jerk). F(δ) is again the statics under λ·W, now with the ropes that
     have run: the work of the devices, their force times the rope that went through, is inside ∫F·dδ. Where no λ is held any more the load goes on down against the greatest force that was.
     The forces shown: PEAK times the slow pull, never more than without running. The way down is counted by the slow pull itself */
  function shockSlip(s, o) {
    const plain = shock({ ...s, slip: false }, o), r = rest(s), W = s.mass * G, H0 = o.load[1]; let L = r.L, seen = {};
    const at = (lam, from) => { const c = creep({ ...r, L: from, mass: s.mass * lam }, 1); return { d: H0 - c.o.load[1], F: lam * W, lam, q: c.o, L: c.to.L, fell: c.fell, ran: Object.keys(c.out).length > 0 }; };
    /* the devices hold the whole jerk: nothing runs, nothing more to count */
    if (plain.q && !plain.ground && !plain.beyond && Object.entries(plain.q.ropes).every(([k, x]) => x.T <= holds(s, plain.q, k))) return plain;
    const height = o.height, ground = p => ({ ground: true, runs: true, lam: p?.lam ?? 0, sink: height, q: p?.q, height: 0, slid: ran(p?.L || L) }), ran = l => Object.fromEntries(Object.keys(l).map(k => [k, l[k] - r.L[k]]).filter(x => x[1] > 0.001));
    const E1 = (a, p) => (a.F + p.F) / 2 * (p.d - a.d) - W * (p.d - a.d);
    let prev = null, E = 0, low = false; const list = [...LAMS];
    while (list.length) {
      const lam = list.shift(), p = at(lam, prev ? prev.L : L);
      if (p.q.down && !p.fell && !p.ran) return plain.ground ? plain : ground(prev);
      if (p.q.down) {
        /* between the last λ and this one the devices stop holding: the greatest load they hold */
        let a = prev, lo = prev ? prev.lam : 0, hi = lam; for (let i = 0; i < 8 && hi - lo > 0.01; i++) { const c = (lo + hi) / 2, x = at(c, prev ? prev.L : L); if (x.q.down) hi = c; else { lo = c; a = x; } }
        if (!a || a.lam <= 1.0001) return ground(a);
        const e = E + (prev && a !== prev ? E1(prev, a) : 0); if (e >= 0) { list.unshift(a.lam); if (prev && a.lam - prev.lam < 1e-6) return ground(a); continue; }
        const sink = a.d - e / (a.F - W); return sink >= height ? ground(a) : done(a, sink);
      }
      /* small steps where the rope starts to run: there the way down turns sharply */
      if (prev && (p.d - prev.d > 0.2 && lam - prev.lam > 0.03 || p.ran && lam - prev.lam > 0.02)) { list.unshift((lam + prev.lam) / 2, lam); continue; }
      if (prev && p.d > prev.d && p.d > 0) {
        const a = prev.d < 0 ? { d: 0, F: prev.F + (p.F - prev.F) * (0 - prev.d) / (p.d - prev.d) } : prev, e1 = E + E1(a, p); if (e1 < 0) low = true;
        if (low && e1 >= 0) { const D = p.d - a.d, k2 = (p.F - a.F) / (2 * D), k1 = a.F - W, x = k2 > 1e-12 ? (-k1 + Math.sqrt(Math.max(0, k1 * k1 - 4 * k2 * E))) / (2 * k2) : -E / k1, t = Math.min(1, Math.max(0, x / D)); const sink = a.d + x; if (!p.ran) return done(at(prev.lam + (lam - prev.lam) * t, prev.L), sink);
          /* the state that has come down as far: near the edge of the device the load hardly grows while the rope runs */
          let lo = prev.lam, hi = lam, c = p; for (let i = 0; i < 16 && Math.abs(c.d - sink) > 0.003; i++) { const l = (lo + hi) / 2; c = at(l, prev.L); if (c.d > sink) hi = l; else lo = l; } return done(c, sink); }
        E = e1;
      }
      prev = p;
    }
    return { beyond: true, lam: LAMS[LAMS.length - 1], sink: prev?.d ?? 0, q: prev?.q, height: height - (prev?.d ?? 0), slid: ran(prev?.L || L) };
    function done(p, sink) {
      const slid = ran(p.L); if (!Object.keys(slid).length) return plain; /* it did not run: the jerk is the one counted without it */
      const top = (v, w) => Math.min(PEAK * v, Number.isFinite(w) ? w : Infinity), q = p.q, w = plain.ground ? null : plain.q, part = (a, b) => Object.fromEntries(Object.entries(a || {}).map(([k, x]) => [k, { ...x, T: top(x.T, b?.[k]?.T) }]));
      return { lam: p.lam, sink, height: height - sink, slid, plain, q: { ...q, ropes: part(q.ropes, w?.ropes), pulleys: q.pulleys && part(q.pulleys, w?.pulleys), ...(q.redir ? { redir: part(q.redir, w?.redir) } : {}), anchors: Object.fromEntries(Object.entries(q.anchors).map(([k, v]) => [k, top(v, w?.anchors[k])])) } };
    }
  }
  /* how far one contour may still swing down when the other one breaks */
  const shockOf = shock, lowest = (o, b, s, moving) => { const k = s && !(moving && s.slip) && shock(s, o); return k ? k.ground ? -1 : o.height - k.sink : o.height - 2 * Math.max(0, o.height - b.height); };
  function issues(s, o = solve(s), b = s.two ? alone(s) : null, moving = false) {
    /* moving: something is being dragged, the jerk when a contour breaks is left for later: with running ropes it takes up to a second */
    const shock = moving && s.slip ? () => null : shockOf;
    const out = [], add = (key, level, title, text) => out.push({ key, level, title, text }), top = Object.values(o.ropes).reduce((a, r) => r.T > a.T ? r : a), L = LIMITS;
    if (o.near) add("near", "fix", ru("Груз подтянут к самому анкеру"), ru("Дальше тянуть нельзя: узел или блочок упрётся в анкер, и натяжение вырастет рывком."));
    const edge = s.slip && !o.down && Object.entries(o.ropes).find(([k, r]) => r.T > 0.98 * holds(s, o, k));
    if (edge) add("edge", "fix", ru("Верёвка на пределе устройства"), ru("В ней {0} кН, и устройство держит столько же. Сильнее не натянуть: верёвка пойдёт через него.", fmt(edge[1].T)));
    else if (!s.slip && top.T > L.SLIP) add("tight", "severe", ru("Верёвка перетянута"), ru("В ней {0} кН. В тестах Petzl новая верёвка 11 мм начинала ползти через I'D S с {1} кН, а более тонкая или мягкая раньше.", fmt(top.T), fmt(L.SLIP)));
    else if (top.T > L.STIFF) add("tight", "fix", ru("Верёвка натянута слишком туго"), ru("В ней {0} кН. Petzl не советует больше {1} кН: ручку спускового устройства трудно провернуть.", fmt(top.T), fmt(L.STIFF, 0)));
    if (o.flat !== undefined && !o.down && o.flat < L.SAG - 1e-3 && !(s.sys === "tri" && o.ropes.l.slack)) add("sag", "fix", ru("Соотношение провиса к длине меньше 1:10"), o.flat > 0.002 ? ru("Сейчас 1:{0}, если считать для груза посередине. Чем меньше провис, тем быстрее растёт натяжение: при 1:10 каждая верёвка уже тянет в 2,5 раза сильнее веса.", fmt(1 / o.flat, 0)) : ru("Провиса почти нет. Чем он меньше, тем быстрее растёт натяжение: при 1:10 каждая верёвка уже тянет в 2,5 раза сильнее веса."));
    if (o.jam) add("jam", "minor", ru("Груз поднят до самого блочка"), s.sys === "tri" ? ru("Блочок оттяжки прижат к узлу на грузе. Дальше он уходит вверх вместе с грузом.") : ru("Дальше блочок уходит вверх вместе с грузом. Теперь груз держат обе верёвки, как при перекрёстном вытягивании: сила в каждой зависит от угла и растёт, пока груз приближается к прямой между анкерами."));
    if (s.mass > L.TWO) add("heavy", "severe", ru("Груз тяжелее, чем держит спусковое устройство"), ru("У I'D S рабочая нагрузка {0} кг, а при обрыве одного контура весь груз останется на втором.", L.TWO));
    else if (s.mass > L.ONE) add("heavy", "minor", ru("Груз тяжелее одного человека"), ru("От {0} до {1} кг на I'D S опускают только с дополнительным трением: верёвку пускают ещё через карабин.", L.ONE, L.TWO));
    if (s.gain * s.men > 6) add("crew", "fix", ru("Слишком сильная тяга"), ru("Полиспаст {0}:1 и людей {1}: вместе {2}. В ICOP верёвки троллея натягивают с произведением не больше 6, иначе систему легко перетянуть.", s.gain, s.men, s.gain * s.men));
    /* the rope of the trolley that carries is tightened before the load is on it */
    const hard = Object.keys(o.ropes).filter(k => !o.ropes[k].slack && !(s.sys === "trolley" && k === "m")).map(k => [o.hand(k), k]).sort((p, q) => q[0] - p[0])[0];
    if (hard && hard[0] > L.HAND && !o.down) add("hand", "fix", ru("Столько не вытянуть"), ru("«{0}»: полиспаст {1}:1, тянет людей: {2}. Чтобы выбрать верёвку здесь, каждому нужна сила {3} кг, а двумя руками человек тянет 20–40 кг.", ru(SYS[s.sys].ropes[hard[1]]), s.gain, s.men, fmt(hard[0], 0)));
    const r = parked(s) && !o.down ? roll(s) : null, g = o.grip, kg = v => fmt(v / G, 0), goes = r && !r.hits ? " " + ru("Если отпустить, груз покатится сам: до {0} м от левого анкера, потом обратно, и встанет в {1} м. Наибольшая скорость {2} км/ч.", fmt(r.turns[0] ?? r.rest), fmt(r.rest), fmt(r.speed * 3.6, 0)) : "";
    if (r && g.pull > g.fric + L.GRIP * G) add("rolls", "fix", ru("Груз скатится вниз"), ru("Здесь его тянет вдоль троллея с силой {0} кг. Трение блочка держит {1} кг, руками человек удержит ещё около {2} кг. Нужна управляющая верёвка {3}.", kg(g.pull), kg(g.fric), L.GRIP, g.side === "r" ? ru("слева") : ru("справа")) + goes);
    else if (r && g.pull > g.fric) add("grip", "minor", ru("Здесь нужно держаться руками"), ru("Вниз тянет {0} кг, трение блочка держит {1} кг. Остальные {2} кг человек держит руками; больше {3} кг долго не удержать.", kg(g.pull), kg(g.fric), fmt(Math.max(1, (g.pull - g.fric) / G), 0), L.GRIP) + goes);
    if (r?.hits) add("hits", "severe", ru("Троллей доедет до анкера"), ru("Если его отпустить, у {0} анкера у него ещё есть скорость. Нужна управляющая верёвка.", r.hits === "A" ? ru("левого") : ru("правого")));
    if (o.shift > 0.15 && s.sys === "trolley") add("stuck", "minor", ru("Трение держит троллей на месте"), ru("Без трения он откатился бы ещё на {0} м. Держит только то, что {1} плохо скользит по верёвке: от рывка или толчка груз может поехать, пока его не остановит управляющая верёвка.", fmt(o.shift, 2), s.eta === CARABINER ? ru("карабин") : ru("блочок")));
    else if (o.shift > 0.15) add("stuck", "minor", ru("Трение держит блочок в стороне"), ru("Верёвка не побежала через блочок, а потащила его за собой: он в {0} м от места, где встал бы без трения, груз в {1} м. Верёвка у спускового устройства натянута на {2} кН, за блочком на {3} кН.", fmt(o.shift, 2), fmt(o.moved, 2), fmt(s.sys === "skate" ? o.ropes.m.T : o.ropes.r.T, 2), fmt(s.sys === "skate" ? o.upT : o.far, 2)));
    if (s.sys === "skate" && !o.down && !o.near && o.lean > 27) add("lean", "minor", ru("Дальше вбок почти не сдвинуть"), ru("Верх отклонён на {0}° из 30° возможных. Если выдать ещё верёвки, груз пойдёт почти прямо вниз.", fmt(o.lean, 0)));
    if (o.down) add("down", "minor", ru("Груз стоит на земле"), ru("Верёвки его не держат или держат не полностью."));
    if (s.two && s.loose && !o.down) add("loose", "minor", ru("Второй контур не натянут"), ru("Весь груз держит первый. Если он порвётся, груз сначала пролетит слабину, а потом его поймает второй."));
    if (!s.two) add("single", "fix", ru("Нет второго контура"), ru("Если верёвка или анкер не выдержат, груз упадёт. Эти схемы собирают в два одинаковых контура."));
    else if (!o.down && s.slip && shock(s, o)?.runs) add("runs", "severe", ru("При обрыве контура устройство не удержит груз"), ru("Весь груз придётся на второй контур. Устройство держит {0} кН, верёвка пойдёт через него, пока груз не встанет на землю: до неё {1} м.", fmt(s.hold), fmt(o.height, 2)));
    else if (!o.down && lowest(o, b, s, moving) < 0) add("fall", "fix", ru("При обрыве контура груз достанет до земли"), ru("Он просядет на {0} м, в рывке до {1} м, а до земли {2} м.", fmt(o.height - b.height, 2), fmt(Math.min(o.height, shock(s, o)?.sink ?? o.height), 2), fmt(o.height, 2)));
    { const k = s.slip && !o.down ? shock(s, o) : null, l = k && !k.ground ? Object.entries(k.slid || {}).sort((x, y) => y[1] - x[1])[0] : null; if (l) add("slides", "minor", ru("При обрыве контура верёвка пойдёт через устройство"), ru("«{0}»: выйдет {1} м, и груз остановится. Просядет он на {2} м вместо {3} м. Petzl предупреждает: рассчитывать на проскальзывание как на защиту нельзя.", ru(SYS[s.sys].ropes[l[0]]), fmt(l[1], 2), fmt(k.sink, 2), k.plain.ground ? "—" : fmt(k.plain.sink, 2))); }
    { const k = shock(s, o), T = k && !k.ground && k.q ? Math.max(...Object.values(k.q.ropes).map(r => r.T)) : 0; if (!o.down && T > L.KNOTTED) add("shock", "severe", ru("Рывок при обрыве контура больше прочности верёвки с узлом"), ru("Если один контур порвётся, во втором верёвка в рывке натянется до {0} кН, а с узлом она держит около {1} кН.", fmt(T), fmt(L.KNOTTED))); }
    return out.sort((a, c) => LEVEL[c.level] - LEVEL[a.level]);
  }
  /* for each remark the nearest change that takes it away and brings no new one */
  function advise(s, list = issues(s)) {
    const o = solve(s), was = score(list), [x, y] = o.load, drops = [0.02, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8].map(k => k * Math.max(0.5, y - s.low));
    const go = (dx, dy) => place(s, x + dx, y + dy), mid = (s.D / 2 - x);
    const lower = () => drops.map(d => [ru("Опустить груз на {0} м", fmt(d, d < 1 ? 2 : 1)), () => go(0, -d), d]), higher = () => drops.map(d => [ru("Поднять груз на {0} м", fmt(d, d < 1 ? 2 : 1)), () => go(0, d), d]), middle = () => [0.1, 0.25, 0.5, 0.75, 1].map(k => [ru("Сдвинуть груз к середине на {0} м", fmt(Math.abs(k * mid))), () => go(k * mid, 0), Math.abs(k * mid)]);
    const set = (text, patch) => [[text, { ...s, ...patch }, 0]], tries = {
      near: () => [lower()], tight: () => [lower(), middle()], edge: () => [lower(), middle()], runs: () => [higher()], sag: () => [lower()], rolls: () => tries.grip(), stuck: () => [set(ru("Качнуть верёвку, чтобы блочок встал на место"), { h0: undefined, x0: undefined })], jam: () => [[0.2, 0.5, 1, 2].map(d => [ru("Выдать {0} м рабочей верёвки", fmt(d)), { ...s, L: { ...s.L, r: s.L.r + d } }, d])],
      grip: () => [set(ru("Добавить управляющие верёвки"), {})].map(() => [[ru("Добавить управляющие верёвки"), () => { const t = { ...s, left: true, right: true, L: { ...s.L, l: 1, r: 1 } }; return place(t, o.load[0], o.load[1]); }, 0]]),
      hits: () => tries.grip(), loose: () => [set(ru("Натянуть оба контура одинаково"), { loose: false })], heavy: () => [],
      crew: () => [...(s.men > 1 ? [set(ru("Людей на верёвке: {0}", Math.max(1, Math.floor(6 / s.gain))), { men: Math.max(1, Math.floor(6 / s.gain)) })] : []), ...(s.gain > 3 ? [set(ru("Полиспаст {0}:1", 3), { gain: 3 })] : [])],
      hand: () => [...(s.gain < 6 ? [set(ru("Полиспаст {0}:1", s.gain < 3 ? 3 : 6), { gain: s.gain < 3 ? 3 : 6 })] : []), set(ru("Людей на верёвке: {0}", s.men + 1), { men: s.men + 1 })], lean: () => [], down: () => [higher()], single: () => [set(ru("Добавить второй контур"), { two: true })], fall: () => [higher(), middle()],
    };
    return list.map(i => ({ ...i, fixes: (tries[i.key]?.() || []).map(ladder => {
      for (const [text, make, size] of ladder) {
        const next = typeof make === "function" ? make() : make;
        if (next === s || size < 0.015 && size > 0 || !Object.values(next.L).every(Number.isFinite)) continue;
        const q = solve(next), now = issues(next, q); if (now.some(k => k.key === i.key) || score(now) >= was) continue;
        /* the load really went there: it may not reach the place asked for */
        if (/^(near|tight|sag|down|fall)$/.test(i.key) && Math.abs(Math.hypot(q.load[0] - x, q.load[1] - y) - size) > 0.15 * size + 0.02) continue;
        return { text, to: next };
      }
      return null;
    }).filter(Boolean) }));
  }
  /* the shortest and the longest this rope can sensibly be, the others left as they are: to the tension at which it slips or to the anchor, and to the ground or till it is slack */
  function span(s, k) {
    const L0 = s.L[k], end = (sg, over) => { let a = L0, b = L0, st = 0.02 * (s.D + s.hA); for (let i = 0; i < 80; i++) { b = a + sg * st; if (b < 0.4 || over(solve({ ...s, L: { ...s.L, [k]: b } }))) break; a = b; } b = Math.max(0.4, b); for (let i = 0; i < 14; i++) { const c = (a + b) / 2; if (over(solve({ ...s, L: { ...s.L, [k]: c } }))) b = c; else a = c; } return a; };
    return [end(-1, o => o.near || Object.values(o.ropes).some(r => r.T > (s.slip ? s.hold : LIMITS.SLIP))), end(1, o => o.down || o.ropes[k].slack)];
  }

  return { shock, creep, alone, holds, GRIPS, PEAK, BELOW, below, PULLEYS, CARABINER, left, load, rest, free, parked, grip, run, stuck, roll, heightAt, solve3, forces3, anchors3, work, lowering, convert, issues, advise, score, LEVEL, span, lowest, fmt, G, SYS, LIMITS, GAIN, KNOT, pull, strain, settle, solve, read, lengthFor, place, moved, trail, defaults, anchors };
})();
if (typeof module !== "undefined") module.exports = IND;
}],
"model/highline.js": [{"./phys.js":"model/phys.js","./engine.js":"model/engine.js"}, function (module, exports, require) {
"use strict";
/* GENERATED by tools/sync.js: the scenario layer of the highline calculator, declarations taken unchanged out of its src/app.js.
   DATA: { mat, avg, bun, web, ropes, typical } as in data.json. */
const PHYS = require("./phys.js"), { G, makeCurve, makeMix, lineLength, split, makeSystem, hang, catchSliding, weightOf, emptyTension, emptyExcess, along } = require("./engine.js");
module.exports = DATA => {
const N = s => s;
const MAT = {
  dyn: N("Cuerda dinámica"), static: N("Cuerda estática"), flat: N("Cinta de nylon plana"), tub: N("Cinta de nylon tubular"),
  soft: N("Cinta de poliéster blanda"), hard: N("Cinta de poliéster rígida"), dy: N("Cinta de Dyneema o mezcla con Vectran")
};
/* both are also part of the keys of MODELS and of the saved lines: translate them only where they are shown */
const AVERAGE = N("Promedio por tipo"), BUNGEE = N("Amortiguador");
const MODELS = {};
for (const [k, n] of Object.entries(MAT)) MODELS["avg|" + k] = { brand: AVERAGE, n, p: DATA.mat[k], s: DATA.avg[k].mbs, w: DATA.avg[k].w, d: DATA.avg[k].d, m: DATA.avg[k].m, q: "a", kind: "avg" };
for (const w of DATA.web) MODELS[w.b + "|" + w.n] = { ...w, brand: w.b, kind: "web" };
for (const r of DATA.ropes) MODELS["Cuerda " + r.b + "|" + r.n] = { ...r, brand: "Cuerda " + r.b, kind: "rope" };
for (const b of Object.values(DATA.bun)) {
  MODELS[BUNGEE + "|" + b.name] = { brand: BUNGEE, n: b.name, p: b.p, tail: b.tail, top: b.top, s: b.mbs, w: b.gm, m: "", q: "p", kind: "bun" };
}
const isBun = key => MODELS[key].kind === "bun";
/* A webbing made of several pieces in a row (user, 20.12.2026) is a model of its own for the rest of the page: its curve is theirs in series
   (makeMix in engine.js), it breaks where the weakest piece does. Key: "mix|" and the pieces [[key, share of the length], …] in order from anchor A;
   not enumerable, so that no list of models shows it. At least two pieces, no shock absorbers: those are segments of their own */
let mixCount = 0;
function mixKey(list) {
  const sum = list.reduce((a, [, len]) => a + len, 0), parts = list.map(([k, len]) => [k, Math.round(1e7 * len / sum) / 1e7]).filter(p => p[1] > 1e-6);
  if (parts.length < 2) return (parts[0] || list[0])[0];
  const key = "mix|" + JSON.stringify(parts);
  if (!MODELS[key]) {
    const all = parts.map(([k, u]) => [MODELS[k], u, k]), known = all.map(([m]) => m.s).filter(Boolean), mean = f => all.reduce((a, [m, u, k]) => a + u * f(m, k), 0);
    const value = { kind: "mix", parts, brand: "", n: "", q: "", p: [], s: known.length ? Math.min(...known) : null, w: mean((m, k) => gramsPerMetre(k)), d: mean(m => m.d || 25), m: new Set(all.map(([m]) => m.m)).size === 1 ? all[0][0].m : "" };
    Object.defineProperty(MODELS, key, { value, enumerable: false, configurable: true });
    mixCount++;
  }
  return key;
}
/* typing a length makes a key for every digit: the old ones go when nothing counted before is in use any more */
function forgetMixes() { if (mixCount > 400) { for (const k of Object.getOwnPropertyNames(MODELS)) if (isMix(k)) delete MODELS[k]; mixCount = 0; } }
const isMix = k => !!MODELS[k]?.parts;
const partsOf = k => isMix(k) ? MODELS[k].parts : [[k, 1]];
/* the materials of a webbing, each once */
const flatKeys = k => k ? [...new Set(partsOf(k).map(p => p[0]))] : [];
const curveCache = {};
function curveOf(key, stiffness) {
  if (isMix(key)) return makeMix(partsOf(key).map(([k, share]) => ({ curve: curveOf(k, stiffness), share, gm: gramsPerMetre(k) })));
  const id = key + "@" + stiffness;
  return curveCache[id] || (curveCache[id] = makeCurve([...MODELS[key].p, ...(MODELS[key].tail || [])], stiffness));
}
const STIFF = [1, 1.5];
/* Standing still, webbing that has already carried load is stiffer than the maker's slow-pull curve: with that curve the calculation gave less than
   the dynamometer in 32 of 36 cases, on 18 of 20 lines. About twice as stiff fits best: chosen on 28 cases, it took the mean error of 8 others
   from 11 to 5 % (calc/review/stiff_scan.js). Only the force of a person standing uses it: for falls it is worse (anchor error 22 to 39 %), and the
   depth keeps STIFF, which is the safe side. Shock absorbers keep STIFF too: no such measurement has one. */
const STIFF_STANDING = [1.5, 2.5];
const LEASH_M = PHYS.LEASH; /* usual leash length, no longer an input; of dynamic rope (engine.js leashSpring) */
const BODY_M = 1; /* height of the body's centre above the line when a leash fall starts */
const FEET_M = 2.7; /* soles below the line when hanging: leash and its stretch, plus about 1 m from the harness down */
/* What to count on, given how far the calculation was from 61 anchor, 33 leash and 11 depth measurements (calc/review/field_margin.js): the upper
   number of the range times FORCE is passed by 1 of 61 and 2 of 33; the deepest one times SAG by none of 11. Only shown: no limit or verdict uses it. */
const SPARE = { FORCE: 1.3, SAG: 4 / 3 };
const LINE_SHARE = 0.5; /* the line follows a triangle when pulled down at one point: on average it drops half as far as the load */
/* grams per metre; a model without a published weight gets the typical one of its kind. Shock absorbers weigh a few hundred grams: ignored. */
const gramsPerMetre = key => { const m = MODELS[key]; return m.kind === "mix" ? m.w : m.kind === "bun" ? 0 : m.w ?? DATA.typical[m.kind === "rope" ? "rope" : "web"]; };
/* rig: scale the webbing so that the line, sagging under its own weight, spans D with the tension T0 at the anchor */
function buildSegments(cfg, stiffness, scale, rubber = stiffness) { /* rubber: stiffness of the shock absorbers */
  const curve = key => curveOf(key, isBun(key) ? rubber : stiffness);
  return cfg.segs.map(s => {
    const mainLen = s.bun ? s.len : s.len * scale;
    return {
      main: curve(s.main), mainLen,
      back: s.back ? curve(s.back) : null, backLen: s.back ? mainLen * (1 + s.extra / 100) : 0,
      mainGm: gramsPerMetre(s.main), backGm: s.back ? gramsPerMetre(s.back) : 0
    };
  });
}
function rig(cfg, stiffness, rubber) {
  const at = scale => {
    const segs = buildSegments(cfg, stiffness, scale, rubber), W = weightOf(segs), T = emptyTension(cfg.T0, W);
    return { segs, W, T, long: lineLength(segs, T) > cfg.D * (1 + emptyExcess(T, W)) };
  };
  let lo = 0.02, hi = 200;
  if (at(lo).long || !at(hi).long) return null;
  for (let i = 0; i < 45; i++) {
    const mid = Math.sqrt(lo * hi);
    if (at(mid).long) hi = mid; else lo = mid;
  }
  const { segs, W, T } = at(Math.sqrt(lo * hi));
  /* T: mean tension of the empty line; sag: its own sag; floor: what the anchor shows if T0 is out of reach */
  return { segs, T, sag: W ? W * cfg.D / (8 * T) : 0, floor: W > cfg.T0 ? W : 0 };
}
/* weight of the rigged line (a broken main stays: it hangs from the anchor); LINE_SHARE of it moves with the person */
const lineKgOf = segs => segs.reduce((t, p) => t + (p.mainLen * p.mainGm + p.backLen * p.backGm) / 1000, 0);
/* The pull on the person on a long line. The energy balance treats the line as one spring. A long one answers piece by piece: the waves need
   seconds to reach the anchors and back, and the leash first meets the mass of the webbing nearby. From the time model with a sliding ring
   (calc/review/jolt.js; 210 random lines of 80 to 1500 m, calc/review/jolt_series.js):
   - leash fall: never below about twice the weight, 0.36 + 1.55 P (kN), however soft the line is;
   - broken main, first second: the tight webbing recoils and whips the ring, 0.34 + 0.42 P + 0.34 T (T: anchor force when standing);
   - broken main, deep fall: the air takes most of the energy (lowestInAir in engine.js), so the depth and the anchor force drop too;
   - broken main, loose webbing that tightens at the end: the person drags its mass along (snap in engine.js), at most the energy balance without air.
   The second number of the range (stiffer webbing) carries a margin, SAFE for the snap: it is the one that must not fall short.
   Up to 150 m nothing changes; from 250 m it counts in full. Extreme lines up to 5 km: calc/review/extreme_series.js and sanity.js. */
const WAVES = { FROM: 150, FULL: 250 }, SAFE = 1.25;
const wavesShare = D => Math.min(1, Math.max(0, (D - WAVES.FROM) / (WAVES.FULL - WAVES.FROM)));
function withWaves(o, cfg, stand, stiffness, snap) {
  const share = wavesShare(cfg.D);
  if (!share) return o;
  const P = cfg.mass * G / 1000, safe = stiffness > 1;
  const pull = snap ? Math.max(o.leash, (safe ? SAFE : 1) * snap.pull, (safe ? 1 : .34) + .42 * P + .34 * stand.anchor)
    : Math.max(o.leash, (safe ? .56 : .36) + 1.55 * P);
  /* the tension of that jolt reaches the anchor too */
  const more = snap ? Math.max(1, share * (safe ? SAFE : 1) * snap.T / o.anchor) : 1;
  return { ...o, leash: o.leash + share * (pull - o.leash), anchor: o.anchor * more, ends: o.ends.map(e => ({ side: e.side * more, down: e.down * more, total: e.total * more })) };
}
/* a state of the line as the page shows it. s.V also carries the line's own share of the weight (line): the person feels the rest */
const outcomeOf = (s, line) => ({ anchor: Math.max(s.anchorA, s.anchorB), ends: s.ends.map((e, i) => ({ ...e, total: i ? s.anchorB : s.anchorA })), leash: s.V - line * G / 1000, sag: s.y, x: s.x, len: s.len, dips: [s.dipA, s.dipB] });
/* the person standing, with the webbing as stiff as measured in use: for the force, not for the depth. null if that line cannot be rigged */
function standingForce(cfg, stiffness) {
  const line0 = rig(cfg, STIFF_STANDING[STIFF.indexOf(stiffness)], stiffness);
  if (!line0) return null;
  const line = LINE_SHARE * lineKgOf(line0.segs);
  return outcomeOf(hang(makeSystem(line0.segs, cfg.D, line0.T, cfg.pos * cfg.D, -1), cfg.mass + line, cfg.D), line);
}
/* «leash» is the leash fall onto the intact line; «stand» the person standing (depth, and the start of every fall), «force» the same for its force */
function simulate(cfg, stiffness) {
  const line0 = rig(cfg, stiffness);
  if (!line0) return null;
  const { segs, T } = line0, x0 = cfg.pos * cfg.D, drop = cfg.drop;
  const base = makeSystem(segs, cfg.D, T, x0, -1);
  const lineKg = lineKgOf(segs), line = LINE_SHARE * lineKg, known = { intact: base, stand: hang(base, cfg.mass + line, cfg.D) };
  const outcome = s => outcomeOf(s, line);
  /* every fall is the same balance: it differs in where the person starts and in what is left of the line */
  /* at the lowest point the leash carries at least the weight (far from it only on lines of 1 km hanging by their own weight) */
  const heavy = o => ({ ...o, leash: Math.max(o.leash, cfg.mass * G / 1000) });
  const standing = outcome(known.stand);
  const stopped = (index, rise) => {
    const { peak, snap } = catchSliding(segs, cfg.D, T, x0, cfg.mass, index, drop, rise, LEASH_M, line, known, wavesShare(cfg.D), cfg.dyn);
    return withWaves(heavy(outcome(peak)), cfg, standing, stiffness, snap);
  };
  const broken = i => ({ stand: stopped(i, 0), bounce: stopped(i, cfg.rise) });
  const force = () => known.force || (known.force = standingForce(cfg, stiffness) || standing);
  /* after a leash fall the person hangs from the same line, so its anchor takes no less than standing. It only matters on lines of about 1 km
     (calc/review/stand_force.js), where the fall adds little and the stiffer webbing of standingForce weighs more */
  const held = o => {
    const more = cfg.D > WAVES.FULL ? Math.max(1, force().anchor / o.anchor) : 1;
    return more === 1 ? o : { ...o, anchor: o.anchor * more, ends: o.ends.map(e => ({ side: e.side * more, down: e.down * more, total: e.total * more })) };
  };
  const r = {
    segs, T, emptySag: line0.sag, floor: line0.floor, drop, lineKg,
    stand: standing,
    get force() { return force(); }, /* only when asked for: the advice simulates many lines */
    leash: held(stopped(-1, 0)),
    leashBounce: held(stopped(-1, cfg.rise)),
    cut: cfg.segs.map((s, i) => s.back ? broken(i) : null),
    all: null
  };
  if (cfg.segs.length > 1 && cfg.segs.every(s => s.back)) r.all = broken("all");
  return r;
}
/* The backup of a segment takes load as soon as the line tension stretches the main past the backup's length, that is at the
   tension where main.strain = backLen / mainLen - 1 (the «backup tight» condition of the ISA simulator).
   Checked with the person standing or walking at 10–90 % of the span, and at the lowest point of a bounce (half the bounce
   below the standing position) at the chosen position. Static weight only: the push of the steps is not in it. */
function backupLoad(cfg, stiffness) {
  const line0 = rig(cfg, stiffness);
  if (!line0) return null;
  const { segs, T } = line0, D = cfg.D, line = LINE_SHARE * lineKgOf(segs);
  const tensions = (x0, st) => {
    const t = segs.map(() => 0);
    split(segs, T, along(segs, D, T, x0)).forEach((side, k) => side.forEach(p => { t[p.i] = Math.max(t[p.i], k ? st.Tb : st.Ta); }));
    return t;
  };
  const walk = [];
  for (let pos = 10; pos <= 90; pos += 5) {
    const x0 = pos / 100 * D;
    walk.push({ pos, t: tensions(x0, hang(makeSystem(segs, D, T, x0, -1), cfg.mass + line, D)) });
  }
  const x0 = cfg.pos * D, base = makeSystem(segs, D, T, x0, -1);
  const low = cfg.rise > 0 ? tensions(x0, base.at(hang(base, cfg.mass + line, D).y + cfg.rise)) : null;
  return segs.map((p, i) => {
    if (!p.back) return null;
    const limit = p.main.force(p.backLen / p.mainLen - 1), hit = walk.filter(w => w.t[i] > limit);
    return {
      limit, walkMax: Math.max(...walk.map(w => w.t[i])),
      from: hit.length ? hit[0].pos : null, to: hit.length ? hit[hit.length - 1].pos : null,
      lowT: low ? low[i] : 0
    };
  });
}
/* weakest published breaking strength among the webbings that can take load; cut = index, "all" or -1 */
function weakest(cfg, cut) {
  const found = [];
  cfg.segs.forEach((s, i) => {
    if (!(cut === "all" || cut === i)) found.push(...flatKeys(s.main));
    if (s.back) found.push(...flatKeys(s.back));
  });
  const known = found.filter(k => MODELS[k].s);
  return known.length ? known.reduce((a, k) => MODELS[k].s < MODELS[a].s ? k : a) : null;
}
const cutsOf = r => r.cut.map((c, i) => ({ c, i })).filter(o => o.c);
/* from standing on the same webbing as in the fall (review 23.12.2026: from `force`, standing on the stiffer webbing ×1,5–2,5, the rise came out
   2–9 % slower; height-physics counted it so since 0.1.2) */
function onsetOf(cfg, o, stand) {
  const W = cfg.mass * G / 1000, dF = o.leash - W, dx = o.sag - stand.sag;
  if (!(dF > 0) || !(dx > 0.01)) return NaN;
  const t = Math.PI / 2 * Math.sqrt(cfg.mass / (1000 * dF / dx));
  return dF / W / t;
}
/* Side wind on the empty line, kN added at the anchor. The drag area of a metre of webbing is its width (from the maker, WIDTH in db.py; 25 mm if
   unknown) times a coefficient of 1.4. Flat against the wind it would be 2, but the line turns. The 3042 m line of Thacker Pass (2024, 18.9 mm
   wide: 0.0265 m2) fits 0.024 to 0.029: 17.8 kN measured with gusts of 9.8 m/s and 19.2 kN with 10.7 m/s (calc/review/wind_big.js). A rope has
   less, about 1.2 times its diameter. The line hangs in the direction of weight and wind together, so it is the empty line of rig()
   with a heavier load. Checked against the exact curve (calc/review/wind.js): 0 to 5 % more. A gust adds no swing: the air stops it
   (calc/review/gust.js). Only a warning: no number of the page includes it. */
const WIND = { SPEED: 10, FROM: 200, DRAG: 1.4 };
const widthOfWeb = key => (MODELS[key].d || 25) / 1000; /* m */
function windLoad(cfg, r) {
  const area = WIND.DRAG * r.segs.reduce((sum, p, i) => sum + p.mainLen * widthOfWeb(cfg.segs[i].main) + (p.back ? p.backLen * widthOfWeb(cfg.segs[i].back) : 0), 0);
  const W = Math.hypot(weightOf(r.segs), .5 * 1.2 * WIND.SPEED ** 2 * area / 1000);
  let lo = .01, hi = 100;
  for (let i = 0; i < 50; i++) { const T = (lo + hi) / 2; if (lineLength(r.segs, T) > cfg.D * (1 + emptyExcess(T, W))) hi = T; else lo = T; }
  return Math.hypot(lo, W / 2) - Math.max(cfg.T0, r.floor);
}
return { MODELS, curveCache, STIFF, STIFF_STANDING, LEASH_M, BODY_M, FEET_M, SPARE, WIND, WAVES, G, isBun, isMix, mixKey, forgetMixes, flatKeys, curveOf, gramsPerMetre, simulate, backupLoad, weakest, cutsOf, onsetOf, windLoad };
};
}],
"model/engine.js": [{"./phys.js":"model/phys.js"}, function (module, exports, require) {
"use strict";
/* Quasi-static highline model: segmented main + backup, point load anywhere, energy method.
   Units: m, kN, kg, J. A curve is [[kN, strain fraction], ...] starting at [0, 0].
   Inlined into calculadora.html by build.py; also loaded by node for validation. */
/* the constants both calculators share (phys.js; the page puts it before this file) */
if (typeof PHYS === "undefined") var PHYS = require("./phys.js");
const G = PHYS.G;

function lin(xs, ys, x) {
  let i = 1, j = xs.length - 1;
  while (i < j) { const m = (i + j) >> 1; if (x > xs[m]) i = m + 1; else j = m; }
  return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1] || 1e-12);
}

let curveCount = 0;
/* stiffness factor k > 1 makes the webbing stiffer than its slow-pull curve */
function makeCurve(points, k) {
  const f = [0], e = [0];
  for (const [kn, strain] of points) {
    if (kn <= 0) continue;
    f.push(kn);
    e.push(Math.max(strain / (k || 1), e[e.length - 1] + 1e-6));
  }
  /* beyond the data: slope of the upper half of the curve, but never below half the overall secant,
     so that a curve that levels off (HMPE) does not turn into an infinitely stiff line */
  const max = f[f.length - 1], top = e[e.length - 1];
  let m = 0;
  while (m < f.length - 2 && f[m] < max / 2) m++;
  const slope = Math.max((top - e[m]) / (max - f[m]), 0.5 * top / max);
  return {
    id: curveCount++, f, e, max, slope: () => slope,
    strain: F => F <= 0 ? 0 : F <= max ? lin(f, e, F) : top + slope * (F - max),
    force: s => s <= 0 ? 0 : s <= top ? lin(e, f, s) : max + (s - top) / slope
  };
}

/* Pieces of webbing one after another, joined only to each other (PHYSICS.md, 20.12.2026): they share the tension, so their strains add up, each with
   its share of the unloaded length. The curves are polylines: the sum is one too, with the knots of all of them, so it is exact.
   parts: [{ curve, share, gm }], the shares add up to 1, in order from anchor A; gm: grams per metre */
const mixes = new Map();
function makeMix(parts) {
  const key = parts.map(p => p.curve.id + ":" + p.share.toFixed(7) + ":" + (p.gm || 0)).join("|");
  let mix = mixes.get(key);
  if (mix) return mix;
  const f = [...new Set(parts.flatMap(p => p.curve.f))].sort((a, b) => a - b), sum = F => parts.reduce((s, p) => s + p.share * p.curve.strain(F), 0), e = f.map(sum);
  const max = f[f.length - 1], top = e[e.length - 1], slope = parts.reduce((s, p) => s + p.share * p.curve.slope(), 0);
  mix = { id: curveCount++, f, e, max, slope: () => slope, parts, gm: parts.reduce((s, p) => s + p.share * (p.gm || 0), 0),
    strain: F => F <= 0 ? 0 : F <= max ? lin(f, e, F) : top + slope * (F - max),
    force: s => s <= 0 ? 0 : s <= top ? lin(e, f, s) : max + (s - top) / slope };
  if (mixes.size > 400) mixes.clear();
  mixes.set(key, mix);
  return mix;
}
/* the two ends of a webbing of length len cut at the share r of its length under the tension T (0: of its unloaded length): { curve, len, gm } */
function cutMix(curve, len, r, T, gm) {
  if (!curve || !curve.parts) return [{ curve, len: len * r, gm }, { curve, len: len * (1 - r), gm }];
  const long = curve.parts.map(p => p.share * (1 + p.curve.strain(T))), cut = r * long.reduce((a, b) => a + b, 0), ends = [[], []];
  let done = 0;
  curve.parts.forEach((p, i) => {
    const u = Math.min(1, Math.max(0, (cut - done) / long[i]));
    if (u > 1e-9) ends[0].push({ ...p, share: p.share * u });
    if (u < 1 - 1e-9) ends[1].push({ ...p, share: p.share * (1 - u) });
    done += long[i];
  });
  return ends.map(list => {
    const all = list.reduce((s, p) => s + p.share, 0);
    if (!list.length) return { curve, len: 0, gm };
    if (list.length === 1) return { curve: list[0].curve, len: len * all, gm: list[0].gm };
    const mix = makeMix(list.map(p => ({ ...p, share: p.share / all })));
    return { curve: mix, len: len * all, gm: mix.gm };
  });
}

/* Root of a rising function between lo and hi: false position (Illinois), with a bisection every third step for the kinks of the curves.
   side(x) answers for a place where f is exactly 0 over a stretch: true = go down. */
function rise(f, lo, hi, tol, side) {
  let fl = NaN, fh = NaN, last = 0;
  for (let i = 0; i < 80 && hi - lo > tol; i++) {
    let x = (lo + hi) / 2;
    if (i % 3 !== 2 && fl === fl && fh === fh) { const g = (lo * fh - hi * fl) / (fh - fl); if (g > lo && g < hi) x = g; }
    const v = f(x);
    if (v === 0 && !side) return x;
    if (v > 0 || v === 0 && side(x)) { hi = x; fh = v; if (last > 0) fl /= 2; last = 1; } else { lo = x; fl = v; if (last < 0) fh /= 2; last = -1; }
    if (v !== 0 && Math.abs(v) < 1e-12) return x;
  }
  return (lo + hi) / 2;
}

/* length of one segment (main and backup in parallel) at line tension T */
function segmentLength(p, T) {
  const useMain = p.main && !p.broken;
  if (!useMain && !p.back) return Infinity;
  if (!useMain) return p.backLen * (1 + p.back.strain(T));
  const alone = p.mainLen * (1 + p.main.strain(T));
  if (!p.back || alone <= p.backLen) return alone;
  let lo = p.backLen, hi = alone;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const F = p.main.force(mid / p.mainLen - 1) + p.back.force(mid / p.backLen - 1);
    if (F > T) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

const T_GRID = (() => {
  const g = [];
  for (let t = 0; t < 12; t += 0.05) g.push(t);
  for (let t = 12; t < 40; t += 0.25) g.push(t);
  for (let t = 40; t <= 120; t += 1) g.push(t);
  return g;
})();

/* value of a T_GRID table at tension T: the place in the grid is computed, not searched */
function atTension(ys, T) {
  const i = T < 12 ? Math.floor(T / 0.05) : T < 40 ? 240 + Math.floor((T - 12) / 0.25) : 352 + Math.floor(T - 40);
  const j = Math.max(1, Math.min(T_GRID.length - 1, T_GRID[i] > T ? i : i + 1));
  return ys[j - 1] + (ys[j] - ys[j - 1]) * (T - T_GRID[j - 1]) / (T_GRID[j] - T_GRID[j - 1]);
}

/* Lengths of a segment over T_GRID, per metre of its main (or of its backup when the main is gone). They depend only on the curves and on how
   much longer the backup is, so every split and every trial length of the same webbing shares one table: this is where the time went. */
const unitTables = new Map();
function unitLengths(p) {
  const useMain = p.main && !p.broken, ratio = useMain && p.back ? Math.round(1e9 * p.backLen / p.mainLen) / 1e9 : 0;
  const key = (useMain ? p.main.id : "-") + "|" + (p.back ? p.back.id : "-") + "|" + ratio;
  let table = unitTables.get(key);
  if (!table) {
    const unit = useMain ? { main: p.main, mainLen: 1, back: p.back, backLen: ratio } : { back: p.back, backLen: 1 };
    table = Float64Array.from(T_GRID, t => segmentLength(unit, t));
    if (unitTables.size > 400) unitTables.clear();
    unitTables.set(key, table);
  }
  return table;
}

/* one side of the line: tension and stored energy as functions of its stretched length */
function makeSide(pieces) {
  const n = T_GRID.length, S = new Float64Array(n), U = new Float64Array(n);
  for (const p of pieces) {
    const useMain = p.main && !p.broken, len = useMain ? p.mainLen : p.backLen;
    if (!(len > 0)) continue; /* a load right on a joint leaves nothing of the segment on one side */
    const table = unitLengths(p);
    for (let i = 0; i < n; i++) S[i] += len * table[i];
  }
  for (let i = 1; i < n; i++) {
    if (S[i] < S[i - 1] + 1e-9) S[i] = S[i - 1] + 1e-9;
    U[i] = U[i - 1] + 0.5 * (T_GRID[i] + T_GRID[i - 1]) * 1000 * (S[i] - S[i - 1]);
  }
  return {
    S0: S[0],
    length: T => atTension(S, T),
    tension: len => len <= S[0] ? 0 : lin(S, T_GRID, len),
    energy: len => len <= S[0] ? 0 : lin(S, U, len)
  };
}

function lineLength(segs, T) { return segs.reduce((s, p) => s + segmentLength(p, T), 0); }

/* split the line at horizontal position x0 of the unloaded, pretensioned line */
function split(segs, T0, x0) {
  const A = [], B = [];
  let done = 0, passed = false;
  segs.forEach((p, i) => {
    const l = segmentLength({ ...p, broken: false }, T0);
    if (passed) B.push({ ...p, i });
    else if (done + l >= x0 || i === segs.length - 1) {
      const r = Math.min(1, Math.max(0, (x0 - done) / l));
      if (p.main && p.main.parts || p.back && p.back.parts) {
        /* each side gets its own pieces; the backup is taped along the main, so it is cut at the same share of its own length */
        const m = cutMix(p.main, p.mainLen, r, T0, p.mainGm), b = cutMix(p.back, p.backLen, r, 0, p.backGm);
        [A, B].forEach((side, k) => side.push({ ...p, i, main: m[k].curve, mainLen: m[k].len, mainGm: m[k].gm, back: b[k].curve, backLen: b[k].len, backGm: b[k].gm }));
      } else {
        A.push({ ...p, i, mainLen: p.mainLen * r, backLen: p.backLen * r });
        B.push({ ...p, i, mainLen: p.mainLen * (1 - r), backLen: p.backLen * (1 - r) });
      }
      passed = true;
    } else A.push({ ...p, i });
    done += l;
  });
  return [A, B];
}

/* Weight of the line, kN. Pieces without mainGm / backGm (grams per metre) are weightless: the line is then straight, as in the
   test benches this engine is checked against. */
const weightOf = pieces => pieces.reduce((t, p) => t + p.mainLen * (p.mainGm || 0) + (p.backLen || 0) * (p.backGm || 0), 0) * G / 1e6;

/* mean tension of the empty line that shows T0 at the anchor. Hardly tensioned, a line hangs by its own weight and the anchor
   cannot show less than about 0.8 of that weight: the model stops at the weight itself. */
const emptyTension = (T0, W) => { const T = Math.max(T0, W); return Math.sqrt(T * T - W * W / 4); };
/* how much longer than its span the empty line is because it sags (parabola) */
const emptyExcess = (T, W) => W ? W * W / (24 * T * T) : 0;

/* a sagging line is longer than its span: position x0 along the span, measured along the line */
const along = (segs, D, T0, x0) => weightOf(segs) ? x0 * lineLength(segs, T0) / D : x0;

/* One side of the line with its own weight W hangs as a shallow arc below the straight line between its ends (chord c,
   horizontal projection h). With the mean tension T:
     its length is  c + K / T²,  K = W² h² / (24 c),  and the arc lowers its weight by an energy of 2 K / T.
   Both come from the same parabola, so that the energy stays the integral of the force. The other part of the weight, half of it
   on the load point, is added to the person's mass by whoever calls (see «line» in catchPerson). */
function heldAt(side, W, h, c) {
  if (!W || !(h > 0)) return { T: side.tension(c), len: c, U: side.energy(c), dip: 0 };
  const s = springAt(side, c, W * W * h * h / (24 * c), W);
  return { ...s, dip: W * c / (8 * s.T) };
}

/* tension T of a spring `side` whose stretched length is c + K / T² */
function springAt(side, c, K, W) {
  const straight = side.tension(c);
  if (!(K > 0)) return { T: straight, len: c, U: side.energy(c) };
  const miss = T => side.length(T) - c - K / (T * T);
  let lo = Math.max(straight, 1e-6), hi = Math.max(2 * lo, W);
  while (miss(hi) < 0 && hi < 1e4) { lo = hi; hi *= 2; }
  let fl = miss(lo), fh = miss(hi), T = hi;
  if (fl >= 0) T = lo;
  else for (let i = 0, last = 0; i < 60 && hi - lo > 1e-9 * hi; i++) {
    /* false position; a bisection every third step, for the steep start of K / T² */
    T = i % 3 === 2 ? (lo + hi) / 2 : (lo * fh - hi * fl) / (fh - fl);
    const f = miss(T);
    if (Math.abs(f) < 1e-10) break;
    if (f < 0) { lo = T; fl = f; if (last < 0) fh /= 2; last = -1; } else { hi = T; fh = f; if (last > 0) fl /= 2; last = 1; }
  }
  const len = side.length(T);
  return { T, len, U: side.energy(len) - 2000 * K / T };
}

const isBroken = (broken, i) => broken === "all" || broken === i;

/* a line of span D with the load at x0 and the mean tension T0 when empty; broken = index of the segment whose main is cut, -1, or "all" */
function makeSystem(segs, D, T0, x0, broken) {
  const pieces = split(segs, T0, along(segs, D, T0, x0)), [Wa, Wb] = pieces.map(weightOf);
  const parts = pieces.map(side => makeSide(side.map(p => ({ ...p, broken: isBroken(broken, p.i) }))));
  const [a, b] = parts;
  function at(y) {
    const x = rise(x => {
      const la = Math.hypot(x, y), lb = Math.hypot(D - x, y);
      return heldAt(a, Wa, x, la).T * x / la - heldAt(b, Wb, D - x, lb).T * (D - x) / lb;
    }, 0, D, 1e-9, x => x >= x0), la = Math.hypot(x, y), lb = Math.hypot(D - x, y);
    const A = heldAt(a, Wa, x, la), B = heldAt(b, Wb, D - x, lb), Ta = A.T, Tb = B.T;
    /* pull on an anchor: sideways and down; the weight of its side of the line adds to the pull down */
    const pull = (T, h, c, W) => ({ side: T * h / (c || 1), down: T * y / (c || 1) + W / 2 }), ends = [pull(Ta, x, la, Wa), pull(Tb, D - x, lb, Wb)];
    return {
      x, y, la, lb, Ta, Tb, V: Ta * y / (la || 1) + Tb * y / (lb || 1), U: A.U + B.U, len: A.len + B.len,
      ends, anchorA: Math.hypot(ends[0].side, ends[0].down), anchorB: Math.hypot(ends[1].side, ends[1].down), dipA: A.dip, dipB: B.dip
    };
  }
  return { a, b, at, restEnergy: a.energy(x0) + b.energy(D - x0) };
}

const solve = (f, lo, hi) => rise(f, lo, hi, 1e-7, () => false);

const hang = (sys, mass, D) => sys.at(solve(y => sys.at(y).V * 1000 - mass * G, 0, 3 * D));

/* lowest point of a weight released `drop` m above the unloaded line (a hoisted test weight; a person starts from
   the sagging line instead: see catchPerson) */
const fall = (sys, mass, D, drop, rest) => sys.at(solve(y => sys.at(y).U - rest - mass * G * (drop + y), 0, 3 * D));

/* energy stored in the main of segment `index` at the state `s` (lost when that main breaks) */
function mainEnergy(segs, D, T0, x0, index, s) {
  let total = 0;
  split(segs, T0, along(segs, D, T0, x0)).forEach((side, k) => side.forEach(p => {
    if (!isBroken(index, p.i) || !p.main) return;
    const T = k ? s.Tb : s.Ta, len = segmentLength({ ...p, broken: false }, T);
    const e = len / (p.mainLen || 1e-12) - 1;
    for (let j = 1; j <= 60; j++) total += 1000 * p.main.force(e * (j - 0.5) / 60) * p.mainLen * e / 60;
  }));
  return total;
}

/* A person who starts at rest `rise` m above the standing position (0 = standing) comes down and is stopped by the
   line, with the main of segment `index` gone ("all": every main; -1: nothing breaks).
   Energy balance between the two instants of rest:
     U_after(y) - U_start = g (m (y - y_stand + free + rise) + line (y - y_stand))
   free = height of the body's centre above the line when standing + leash below it when caught.
   U_start = energy held at the start by whatever survives; what the lost main had stored leaves with it.
   Same convention as the ISA backup-fall simulator for a bounce: the line starts as it is when standing and the
   person only gains the height `rise` (half of the bounce amplitude).
   `line` = mass of the line that moves with the load point. A line pulled down at one point follows a triangle, so on
   average it drops half as far as the load: line = half of its weight (checked against a chain of masses). The same
   mass weighs on the standing position. The sag of the line under its own weight is in U (see heldAt).
   `known` = { intact, stand } of the same line and person, to save computing them again for every fall. */
function catchPerson(segs, D, T0, x0, mass, index, free, rise, line = 0, known = null) {
  const intact = known ? known.intact : makeSystem(segs, D, T0, x0, -1);
  const stand = known ? known.stand : hang(intact, mass + line, D);
  const E = stand.U - mainEnergy(segs, D, T0, x0, index, stand);
  const after = index === -1 ? intact : makeSystem(segs, D, T0, x0, index);
  const y = solve(v => after.at(v).U - E - G * (mass * (v - stand.y + free + rise) + line * (v - stand.y)), stand.y, 3 * D);
  return { stand, peak: after.at(y) };
}

/* Friction between the leash ring and the webbing: the value that fits the ISA tests best (review/sliding_ring.js). */
const RING_FRICTION = 0.1;

/* Where the leash ring stops, for a person at (px, py) on a leash of length l, when the side of anchor A carries k times the
   tension of the other side. k = 1 is a ring without friction: it goes where the two straight sides are shortest together and
   the leash halves the angle between them. Pure geometry, whatever the webbing. */
function ringSpot(D, px, py, l, k = 1) {
  let lo = -1.5, hi = 1.5, s;
  for (let i = 0; i < 34; i++) {
    const phi = (lo + hi) / 2, x = px + l * Math.sin(phi), y = py - l * Math.cos(phi), la = Math.hypot(x, y) || 1e-9, lb = Math.hypot(D - x, y) || 1e-9;
    s = { phi, x, y, la, lb };
    /* pull of the two sides along the circle the ring can move on */
    if ((-k * x / la + (D - x) / lb) * Math.cos(phi) - (k * y / la + y / lb) * Math.sin(phi) > 0) lo = phi; else hi = phi;
  }
  return s;
}

/* tension of one side whose ends are a chord c apart (horizontal projection h), sagging under its weight W as in heldAt */
function sideTension(pieces, W, h, c) {
  const K = c > 0 ? W * W * h * h / (24 * c) : 0;
  /* the shared tables of makeSide: on a line of 50 segments this was most of the time */
  const { length } = makeSide(pieces);
  let lo = 1e-6, hi = 200;
  for (let i = 0; i < 32; i++) { const T = Math.sqrt(lo * hi); if (length(T) - K / (T * T) > c) hi = T; else lo = T; }
  return Math.sqrt(lo * hi);
}

/* The same line as one spring: the webbing runs through the ring.
   Without friction its tension is the same from anchor to anchor. With friction the two sides may differ by up to e^(friction · wrap
   angle), as a rope around a post: see hold(). The spring then works at the mean tension of the two sides, weighted by their lengths. */
function makeSliding(segs, D, leash, broken) {
  const pieces = segs.map((p, i) => ({ ...p, broken: isBroken(broken, i) })), W = weightOf(segs), spring = makeSide(pieces);
  return {
    D, length: spring.length,
    /* y = depth of the person minus the leash, so that it is the depth of the ring when the leash hangs straight */
    at(px, y, k = 1) {
      const r = ringSpot(D, px, y + leash, leash, k), chord = r.la + r.lb, Wa = W * r.la / chord, Wb = W - Wa;
      const K = W ? (Wa * Wa * r.x * r.x / r.la + Wb * Wb * (D - r.x) * (D - r.x) / r.lb) / 24 : 0;
      const h = springAt(spring, chord, K, W), Tb = h.T * chord / (k * r.la + r.lb), Ta = k * Tb;
      /* the near side is steeper, so it pulls its anchor down more */
      const pull = (T, span, c, w) => ({ side: T * span / c, down: T * r.y / c + w / 2 }), ends = [pull(Ta, r.x, r.la, Wa), pull(Tb, D - r.x, r.lb, Wb)];
      return {
        x: r.x, y: r.y, phi: r.phi, la: r.la, lb: r.lb, Ta, Tb, len: h.len, U: h.U, V: Ta * r.y / r.la + Tb * r.y / r.lb,
        ends, anchorA: Math.hypot(ends[0].side, ends[0].down), anchorB: Math.hypot(ends[1].side, ends[1].down), dipA: W ? Wa * r.la / (8 * Ta) : 0, dipB: W ? Wb * r.lb / (8 * Tb) : 0
      };
    },
    /* How many times the tension of the other side the side of A carries once friction stops the ring in the state s. If the ring had stayed on
       the webbing under the person's feet (T0, x0), the sides would differ by `stuck`; the ring slips until the difference is what friction holds. */
    hold(s, T0, x0) {
      const wrap = Math.PI - Math.acos(Math.max(-1, Math.min(1, (s.x * (s.x - D) + s.y * s.y) / (s.la * s.lb)))), limit = Math.exp(RING_FRICTION * wrap);
      const [a, b] = split(segs, T0, along(segs, D, T0, x0)).map(side => side.map(p => ({ ...p, broken: isBroken(broken, p.i) })));
      const stuck = sideTension(a, weightOf(a), s.x, s.la) / sideTension(b, weightOf(b), D - s.x, s.lb);
      return Math.min(limit, Math.max(1 / limit, stuck));
    }
  };
}

/* lowest state of a fall: miss(state) > 0 once the line has taken all the energy. First without friction; the sides it leaves unequal are then
   kept unequal on a second pass. The heat of that friction is not subtracted. */
function lowest(line, px, miss, from, to, T0, x0) {
  const find = k => line.at(px, solve(y => miss(line.at(px, y, k)), from, to), k), free = find(1), k = line.hold(free, T0, x0);
  return Math.abs(k - 1) < 1e-3 ? free : find(k);
}

/* Air. Person: drag area PHYS.BODY_CDA, 0.7 m2 (it was 0.4, upright in a harness; 0.7 is what the free falls and the long rope jumps give,
   16.12.2026: see phys.js); webbing: 25 mm wide, drag coefficient 1.2 (flat against the wind 2, but it turns). */
const AIR = { DENSITY: PHYS.RHO, BODY: PHYS.BODY_CDA, WEB: PHYS.CD_ROPE * .025 };

/* lowest(), with the air taking part of the energy on the way down. The line follows a triangle: at a share s of its length it moves at s times
   the speed of the person. From that its air drag counts for a quarter of its length and its mass for a third. Only the part of the speed
   across the webbing is braked, hence the cube of the cosine. Along the way the speed obeys  dE/dy = force - drag · speed²:
   a long fall ends in a steady speed instead of gathering energy for ever. `share` (0 to 1) scales the drag. */
function lowestInAir(line, px, miss, from, to, T0, x0, mass, lineMass, share) {
  const find = k => {
    const moving = mass + lineMass / 3, steps = 60;
    let y = from, s = line.at(px, y, k), before = miss(s), lost = 0;
    for (let i = 0, dy = Math.max(.25, (to - from) / 4000); i < 400 && y < to; i++) {
      const cosA = s.x / (s.la || 1), cosB = (line.D - s.x) / (s.lb || 1);
      const drag = share * AIR.DENSITY / 2 * (AIR.BODY + AIR.WEB * (s.la * cosA ** 3 + s.lb * cosB ** 3) / 4);
      /* kinetic energy now, and after a step with this drag */
      const energy = Math.max(0, -before - lost), next = line.at(px, y + dy, k), after = miss(next), z = 2 * drag * dy / moving, fade = z > 1e-9 ? (1 - Math.exp(-z)) / z : 1;
      const left = energy * Math.exp(-z) + (before - after) * fade;
      if (left <= 0) {
        if (dy < 1e-4 || i > 390) return next;
        dy /= 3; /* the stop is inside this step */
        continue;
      }
      lost = -after - left;
      y += dy; s = next; before = after;
      dy = Math.min(dy * 1.35, (to - from) / steps, Math.max(.25, (y - from) / 6));
    }
    return s;
  };
  const free = find(1), k = line.hold(free, T0, x0);
  return Math.abs(k - 1) < 1e-3 ? free : find(k);
}

/* The jolt of a long fall, when the falling person tightens webbing that hangs back in the air. It has two upper limits:
     the energy: the pull without any air, `free`;
     the mass of the webbing. A string pulled lengthwise at the speed u answers with the tension T for which  u = ∫ sqrt(dT · dε / mass per metre)
     from 0 to T, whatever its length (the formula for a weight that hits a cable; with a constant stiffness T = u · sqrt(stiffness · mass per metre)).
   The body moves at the speed v, u = v · cos, and the leash gets both sides, 2 T cos; cos: how steep the sides are at the lowest point.
   v: the speed of a body that has fallen so far through the air; its limit for 80 kg is 57 m/s. Returns the pull on the leash and the tension of the line, kN. */
function snap(line, free, mass, lineMass, height) {
  const limit = 2 * mass * G / (AIR.DENSITY * AIR.BODY), v = Math.sqrt(limit * (1 - Math.exp(-2 * G * height / limit)));
  const cos = (free.y / (free.la || 1) + free.y / (free.lb || 1)) / 2, step = .1, full = line.length(0);
  let T = 0, u = 0, before = full;
  while (u < v * cos && T < 60) {
    const next = line.length(T += step);
    u += Math.sqrt(1000 * step * (next - before) / lineMass);
    before = next;
  }
  const pull = Math.min(free.V, 2 * T * cos);
  return { pull, T: pull / (2 * cos || 1) };
}

/* `fall` with a ring that slides: a test weight released `drop` m above where the empty line catches it (bench tests only) */
function fallSliding(segs, D, T0, x0, mass, drop, leash) {
  const line = makeSliding(segs, D, leash, -1), rest = makeSystem(segs, D, T0, x0, -1).restEnergy;
  const s = lowest(line, x0, q => q.U - rest - mass * G * (drop + q.y + leash * Math.cos(q.phi) - leash), 0, 3 * D, T0, x0);
  return { ...s, V: s.V / Math.cos(s.phi) };
}

/* What gives way between the line and the person (16.12.2026): the body in its harness, a spring of PHYS.BODY_K, always; with `dyn` also a leash
   of dynamic rope (PHYS.DYN), in series. At the pull F (kN) along the leash they stretch x m and hold U J. The damping of the body takes some
   energy away: left out, which is the cautious side. The rope-jumping engine has the same body (calc/rj/engine.js).
   Against the field data (review/field_margin.js, field_leash.js): the body alone moves the leash force by 1 to 4 %, mean error 25,7 → 25,4 %;
   a dynamic leash on every test takes the ISA tests from 19 to 12 % but the hall tests with a stiff leash from 10 to 40 %, so it is a choice. */
function leashSpring(leash, dyn = false) {
  const { k1, k3 } = PHYS.DYN, K = PHYS.BODY_K;
  return F => {
    if (!(F > 0)) return { x: 0, U: 0 };
    if (!dyn) return { x: 1000 * F / K, U: (1000 * F) ** 2 / (2 * K) };
    let lo = 0, hi = 1;
    for (let i = 0; i < 40; i++) { const e = (lo + hi) / 2; if (k1 * e + k3 * e ** 3 < F) lo = e; else hi = e; }
    const e = (lo + hi) / 2;
    return { x: leash * e + 1000 * F / K, U: 1000 * leash * (k1 * e * e / 2 + k3 * e ** 4 / 4) + (1000 * F) ** 2 / (2 * K) };
  };
}

/* catchPerson with a ring that slides. The person comes straight down: the catch lasts about a second, too short to swing far
   sideways (checked in time with review/sliding_ring.js). In the middle of the line it is the same balance as catchPerson.
   In the result V is the pull along the leash plus the weight of `line`, as in catchPerson. `air`: see lowestInAir. */
function catchSliding(segs, D, T0, x0, mass, index, freeFall, rise, leash, line = 0, known = null, air = 0, dyn = false) {
  const intact = known ? known.intact : makeSystem(segs, D, T0, x0, -1);
  const stand = known ? known.stand : hang(intact, mass + line, D);
  const E = stand.U - mainEnergy(segs, D, T0, x0, index, stand), after = makeSliding(segs, D, leash, index);
  /* depth of the person less the leash = s.y + leash cos(phi) - leash. The search starts at the standing depth: higher up there is a second
     solution, the top of the rebound */
  const w = line * G / 1000, spring = leashSpring(leash, dyn);
  /* the leash and the body stretch by x along the leash at the pull on the person, (V - w) / cos */
  const miss = s => { const p = spring((s.V - w) / Math.cos(s.phi)); return s.U + p.U - E - G * (mass * (s.y + (leash + p.x) * Math.cos(s.phi) - leash - stand.y + freeFall + rise) + line * (s.y - stand.y)); };
  /* a long backup lets the person down several times the span */
  const bottom = 3 * D + segs.reduce((t, p) => t + p.backLen, 0);
  const onLeash = s => ({ ...s, V: (s.V - w) / Math.cos(s.phi) + w });
  const free = air && index === -1 ? null : lowest(after, stand.x, miss, stand.y, bottom, T0, x0);
  if (!air) return { stand, peak: onLeash(free) };
  const peak = onLeash(lowestInAir(after, stand.x, miss, stand.y, bottom, T0, x0, mass, 2 * line, air));
  return { stand, peak, snap: free && snap(after, { ...free, V: onLeash(free).V - w }, mass, 2 * line, free.y - stand.y + freeFall + rise) };
}

if (typeof module !== "undefined") {
  module.exports = { G, leashSpring, makeCurve, makeMix, cutMix, segmentLength, lineLength, split, makeSystem, hang, fall, catchPerson, catchSliding, fallSliding, makeSliding, ringSpot, RING_FRICTION, AIR, weightOf, emptyTension, emptyExcess, along };
}
}],
"src/schema.js": [{}, function (module, exports, require) {
"use strict";
/* The input of the four calculations as JSON Schema (draft 2020-12). The units stand in the names. The same objects check the input (validate.js), are written to
   schema/ by tools/build.js and can be handed to an MCP server as the inputSchema of its tools. */
const n = (description, minimum, maximum, def) => ({ type: "number", description, ...(minimum !== undefined ? { minimum } : {}), ...(maximum !== undefined ? { maximum } : {}), ...(def !== undefined ? { default: def } : {}) });
const b = (description, def) => ({ type: "boolean", description, default: def });
const e = (description, list, def) => ({ type: "string", enum: list, description, ...(def !== undefined ? { default: def } : {}) });
const o = (description, properties, required = []) => ({ type: "object", description, properties, required, additionalProperties: false });
const mat = description => ({ type: "string", description: description + " An id from materials(), or the id of one of your own in `materials`." });
const LANG = e("Language of the texts in the answer.", ["en", "es", "ru"], "en");
const OWN = {
  type: "array", maxItems: 100, description: "Webbings and ropes of your own, for this calculation only; use their id wherever a material is asked for.",
  items: o("A webbing or a rope.", {
    id: { type: "string", description: "Any name that is not in materials()." },
    kind: e("Webbing or rope: sets the usual weight, width and hysteresis where they are not given.", ["web", "rope"], "web"),
    fibre: e("Sets the hysteresis in rope jumping.", ["nylon", "polyester", "hmpe"], "nylon"),
    dynamic: b("A dynamic rope: more hysteresis in rope jumping.", false),
    curve: { type: "array", minItems: 1, maxItems: 200, description: "Points [force in kN, elongation in per cent of the unloaded length] of the first loading, both rising, without 0.", items: { type: "array", minItems: 2, maxItems: 2, items: n("kN, then %", 0) } },
    weight_g_per_m: n("Weight, grams per metre.", 1, 5000), width_mm: n("Width of a webbing or diameter of a rope, for the wind and the air.", 1, 100), strength_kN: n("Breaking strength.", 0.1, 1000),
  }, ["id", "curve"]),
};

/* ---------- highline ---------- */
const pieces = what => ({ type: "array", minItems: 2, maxItems: 20, description: `${what} made of several pieces one after another, from anchor A; joined only to each other. No shock absorbers.`, items: o("A piece.", { material: mat("Webbing."), length_m: n("Unloaded length. Only the shares of the pieces count: they are fitted to the length of the segment.", 0.01, 5000) }, ["material", "length_m"]) });
const highline = {
  $id: "highline", title: "Highline: person standing, leash fall, broken main", ...o("Loads and depths on a highline with main and backup.", {
    tension_kN: n("Tension of the empty line at the anchor.", 0, 15), mass_kg: n("The person with the gear.", 20, 250, 80), position_pct: n("Where the person is, per cent of the span from anchor A.", 1, 99, 50),
    bounce_m: n("Height of the whole swing of a bounce. A fall from its top starts half of it above the standing position.", 0, 10, 1), dynamicLeash: b("Leash of dynamic rope (1.5 m). false: does not stretch.", true),
    segments: { type: "array", minItems: 1, maxItems: 50, description: "From anchor A to anchor B. At the joints main and backup are connected. A shock absorber is a segment of its own. Together 3 to 5000 m.", items: o("A segment.", {
      length_m: n("Its length along the line.", 0.01, 5000),
      main: { anyOf: [mat("Webbing, rope or shock absorber."), pieces("Main")], description: "The main." },
      backup: { anyOf: [mat("Webbing or rope, \"same\" as the main (the default; under a main of pieces, its first piece) or \"none\"."), pieces("Backup")], description: "The backup.", default: "same" },
      backupExtra_pct: n("How much longer the backup is than the main, per cent. Without it 8, and 150 under a shock absorber.", 0, 400),
    }, ["length_m", "main"]) },
    materials: OWN, lang: LANG,
  }, ["tension_kN", "segments"]),
};

/* ---------- rope jumping ---------- */
const section = (what, more = "") => ({ type: "array", minItems: 1, maxItems: 20, description: what, items: o("A section of rope.", { material: mat("Rope, webbing (web:…) or bungee (bun:…)."), length_m: n("Unloaded length." + more, 0.01, 3000), bungeeLimit_pct: n("Only for a bungee: the elongation at which its backup takes over.", 10, 400, 150) }, ["material"]) });
const LAST = " The last section may go without: it fills what is left.";
const ext = what => o(what, { material: mat("Rope."), length_m: n("Length of the extension.", 0.1, 3000), angle_deg: n("How far below the straight line on it goes, degrees.", -180, 180, 0) }, ["material", "length_m"]);
/* name: [key of the engine, schema, systems that have it] */
const all = "p h i b s a pl", RIG = {
  exitHeight_m: ["H", n("The exit above the ground.", 7, 1000), all],
  mass_kg: ["mass", n("The jumper with the gear.", 20, 220), all],
  runUp_mps: ["runup", n("Speed of the run-up, for the extra jump with one.", 0, 10), all],
  baseLength_m: ["AB", n("Length of the bases between the anchors A and B; block and skateblock: from the upper to the lower anchor.", 0.5, 3000), "h i b s pl"],
  baseTension_kN: ["T0", n("Tension of one base at its upper anchor A before the jump.", 0.01, 10), "h i b s a pl"],
  anchorAAboveExit_m: ["hA", n("Anchor A above the exit; negative: below.", -1000, 1000), all],
  anchorBAboveExit_m: ["hBa", n("Horizontal bases: anchor B above the exit; negative: below.", -1000, 1000), "h"],
  anchorBBelowExit_m: ["hB", n("Anchor B below the exit.", -1000, 2000), "i b s a pl"],
  exitToA_m: ["EA", n("From the exit to anchor A in plan (horizontally).", 0, 3000), "h i b s pl"],
  exitToB_m: ["EB", n("From the exit to anchor B in plan.", 0, 3000), "h i b s pl"],
  exitToAnchor_m: ["dist", n("Pendulum: from the exit to the anchor in plan.", 0, 3000), "p"],
  base: ["base", section("One base from A to B; block: the upper half-base; skateblock: its rope.", LAST), "h i b s a pl"],
  lowerBase: ["stop", section("Block system: the lower half-base.", LAST), "b"],
  jumpRope: ["jump", section("One jump rope, from the rig to the jumper."), all],
  upper_m: ["up", n("Block: length of the upper half-base. Skateblock: how far the block hangs below the upper anchor.", 0.1, 3000), "b s"],
  knotAbovePulley: ["kn", b("Skateblock: a knot above the pulley of the block, so that the rope can be tensioned. Without it a weight holds the block and the tension is not used.", true), "s"],
  blockWeight_kg: ["wt", n("Skateblock: weight added to the block.", 0, 200), "s"],
  sling_m: ["leg", n("From the pulley to the knot of the jump rope.", 0, 5), "i s"],
  attachment: ["att", e("How the jump rope holds to the base: a pulley, a knot, or a pulley on a knot with the extension of the jump rope through it.", ["pulley", "knot", "extended"]), "h i pl"],
  knotAt_pct: ["kPos", n("With \"extended\": where the knot is on the base, per cent from A. Without it, across from the exit.", 1, 99), "h i"],
  exitToKnot_m: ["dist", n("Inclined bases with \"knot\": from the exit to the knot. Without it, 0.85 of the jump rope.", 0.1, 3000), "i"],
  jumpExtension: ["ext.J", o("With \"extended\": the rest of the jump rope from the knot to its own anchor.", { material: mat("Rope."), length_m: n("Its length.", 0.1, 3000), angle_deg: n("From the vertical: 0 straight up, 90 level.", 0, 180, 90), planAngle_deg: n("In plan from the direction A to B: 90 across the base towards the wall, -90 away. Without it the angle is found so that the knot is loaded across the base.", -180, 180) }, ["material", "length_m"]), "h i pl"],
  stopper: ["stop", section("Inclined bases: the stopper. Without it, static rope of 1.15 of the jump rope; with the exit above 50 m no longer than 0.8 of its height less the jump rope, and not shorter than 3 m.", LAST), "i"],
  stopperAnchorAlong_m: ["sAlong", n("Anchor of the stopper (Polish rig: anchor C of the secondary) along the base from A in plan.", -3000, 3000), "i pl"],
  stopperAnchorAside_m: ["sSide", n("The same anchor aside from the line of the base, positive towards the exit.", -3000, 3000), "i pl"],
  stopperAnchorAboveExit_m: ["sH", n("Anchor of the stopper above the exit; negative: below.", -1000, 1000), "i"],
  secondary: ["sec", section("Polish rig: one secondary base, from its anchor C to the pulley on the main base."), "pl"],
  anchorCBelowExit_m: ["hC", n("Polish rig: anchor C of the secondary below the exit.", -1000, 1000), "pl"],
  pendulumExtension: ["ext.P", { anyOf: [{ type: "null" }, o("Pendulum: the jump rope goes on over the anchor to another one.", { material: mat("Rope."), to: e("The second anchor is on the ground under the first or at the height of the exit, or else at a length and an angle.", ["ground", "exit", "angle"], "ground"), side_m: n("ground, exit: how far aside from the plane of the jump it stands, positive to the right.", -3000, 3000, 0), length_m: n("angle: length of the extension.", 0.1, 3000), angle_deg: n("angle: how far below the straight line on it goes.", -180, 180, 0) }, ["material"])], description: "The jump rope goes on over the anchor. null: tied to the anchor." }, "p"],
  extensionA: ["ext.A", ext("The base goes on over a redirect at A."), "h i"], extensionB: ["ext.B", ext("The base goes on over a redirect at B."), "h i"], extensionStopper: ["ext.S", ext("The stopper goes on over a redirect at its anchor."), "i"],
  base2: ["base2", section("A-bases: one base of the second pair.", LAST), "a"], base2Length_m: ["AB2", n("A-bases: length of the bases of the second pair.", 0.5, 3000), "a"],
  base1Length_m: ["AB", n("A-bases: length of the bases of the first pair.", 0.5, 3000), "a"], base2Tension_kN: ["T02", n("A-bases: tension of a base of the second pair at its upper anchor.", 0.01, 10), "a"],
  anchorA1Right_m: ["yA", n("A-bases: upper anchor A1 to the right of the exit for one looking out from the wall.", -1000, 1000), "a"], anchorA2AboveA1_m: ["dAh", n("A-bases: A2 above A1.", -1000, 1000), "a"], anchorA2RightOfA1_m: ["dAy", n("A-bases: A2 to the right of A1.", -1000, 1000), "a"],
  anchorB2BelowExit_m: ["hB2", n("A-bases: lower anchor B2 below the exit (B1: anchorBBelowExit_m).", -1000, 2000), "a"], b1ToB2_m: ["BB", n("A-bases: between the lower anchors, straight.", 0.1, 3000), "a"], b1FromWall_m: ["wB1", n("A-bases: B1 from the plane of the wall.", 0, 3000), "a"], b2FromWall_m: ["wB2", n("A-bases: B2 from the plane of the wall. It follows from the rest; it only chooses between two solutions.", 0, 3000), "a"], b1Side: ["side", e("A-bases: the side of B1 for one looking out from the wall.", ["left", "right"]), "a"],
  spiderSpan_m: ["span", n("A-bases: how far apart the pulleys of one spider stand with the slings straight.", 0.1, 500), "a"], dynamicSpider: ["spiderDyn", b("A-bases: slings of the spider of dynamic rope; false: rigid.", false), "a"],
  jumpDirection_deg: ["jAng", n("The jump and the wall turned in plan; plus: towards B, on a pendulum to the left of one looking out.", -90, 90), "p h i b s pl"],
  wind_mps: ["windV", n("Speed of a level, steady wind.", 0, 25), all], windDirection_deg: ["windDir", n("Where it blows to: 0 straight out of the wall, 90 along it to the left of one looking out.", -360, 360), all],
  glideRatio: ["glide", n("Adds a jump with tracking at this glide ratio (0.7 without a suit, 1.1 tracking suit, 1.9 wingsuit).", 0, 4), all],
  drogueDiameter_m: ["medusaD", n("A round drag chute of this diameter on the jumper.", 0.1, 5), all],
  clearance_m: ["needN", n("Room to the ground asked for in a normal jump. Only the remarks use it.", 0, 500), all], clearance_pct: ["needNp", n("The same, per cent of the height of the exit; the larger counts.", 0, 100), all],
  clearanceFailure_m: ["needF", n("Room asked for after a failure.", 0, 500), all], clearanceFailure_pct: ["needFp", n("The same, per cent of the height of the exit.", 0, 100), all],
};
const RJ_SYSTEMS = { pendulum: "p", horizontal: "h", inclined: "i", block: "b", skateblock: "s", aBases: "a", polish: "pl" };
const sysOf = k => Object.keys(RJ_SYSTEMS).filter(x => RIG[k][2].split(" ").includes(RJ_SYSTEMS[x]));
const ropeJump = {
  $id: "ropeJump", title: "Rope jumping: a jump on one of seven rigs, counted in time", ...o("A jump and the failures of one part, every rope as a chain of masses in 3D.", {
    system: e("The rig: pendulum from one anchor; horizontal or inclined bases; block system; skateblock; A-shaped bases with a spider; Polish rig with a secondary base.", Object.keys(RJ_SYSTEMS)),
    rig: o("What differs from the default rig of the system (an exit 50 m up; defaults(\"ropeJump\", system) shows it). A name that this system does not have is an error. Everything is doubled: two equal contours, the forces given are those of one rope.",
      Object.fromEntries(Object.entries(RIG).map(([k, [, s, on]]) => [k, on === all ? s : { ...s, description: `${s.description} [${sysOf(k).join(", ")}]` }]))),
    series: b("Add the curves in time and the path of the jumper.", false), materials: OWN, lang: LANG,
  }, ["system"]),
};

/* ---------- zipline ---------- */
const ZIPF = {
  span_m: ["D", n("Horizontal distance between the anchors.", 10, 3000, 150)], startHeight_m: ["hA", n("The upper anchor above the ground there.", 1, 1500, 17)], endHeight_m: ["hB", n("The lower anchor above the ground there.", 0.5, 1000, 4)],
  groundDrop_m: ["gA", n("The ground at the start above the ground at the end.", -500, 1500, 0)], hollow_m: ["dip", n("How deep the ground lies in the middle under the straight line between its ends; negative: a hill.", -200, 1000, 8)],
  cable: ["cable", e("steel10, steel12: one steel cable 6x19; static, superstatic: two equal ropes of 10-11 mm and 9 mm, each with its trolley.", ["steel10", "steel12", "static", "superstatic"], "steel12")],
  tension_kN: ["T", n("Tension of the empty cable (of each rope) at the upper anchor.", 0.2, 200, 2)],
  mass_kg: ["mass", n("The person.", 20, 200, 80)], massMin_kg: ["mMin", n("The lightest person who will ride.", 20, 200, 40)], massMax_kg: ["mMax", n("The heaviest one.", 20, 200, 120)],
  pose: ["pose", e("Pose of the body, sets the drag.", ["sit", "tuck", "prone", "star"], "sit")], headwind_mps: ["wind", n("Headwind; negative: from behind.", -20, 20, 0)], lanyard_m: ["lan", n("From the cable to the harness.", 0.1, 5, 0.5)],
  trolley: ["trolley", e("small: Petzl Tandem Speed; trac: Petzl TRAC; big: carriage with 100 mm wheels; own: the four numbers below.", ["small", "trac", "big", "own"], "trac")],
  trolleyMass_kg: ["tm", n("Mass of the trolley.", 0.1, 30)], rolling_pct: ["mu", n("Rolling resistance, per cent of the force on the trolley.", 0.1, 15)], trolleyMaxSpeed_kmh: ["vmax", n("Greatest speed allowed for it.", 10, 250)], trolleyLoad_kN: ["wll", n("Its working load.", 0.5, 100)],
  brake: ["brake", e("Brake at the end.", ["none", "magnet", "spring", "friction"], "magnet")], brakeStart_m: ["bStart", n("From the start of the brake to the end of the line.", 2, 200, 27)], brakeTravel_m: ["bTravel", n("Travel of the brake.", 1, 200, 25)],
  brakeStrength: ["bK", n("magnet: N per m/s; spring: N/m; friction: N. Without it: so strong that the heaviest rider uses 85 % of the travel.", 1, 1e5)],
  clearance_m: ["need", n("Room asked for under the feet. This and the next three are used only by the remarks and the safety factor.", 0, 100, 1)], safetyFactor: ["sf", n("Asked for: strength with its ends over the greatest tension.", 1, 20, 5)], endStrength_pct: ["eff", n("What is left of the strength where the cable is fixed; 80 for steel, 65 for a rope with a knot.", 20, 100)], maxBraking_g: ["gmax", n("Greatest braking asked for.", 0.2, 6, 2.5)],
};
const zipline = { $id: "zipline", title: "Zipline: a ride along a cable or two ropes", ...o("The ride of the lightest, the given and the heaviest person.", { ...Object.fromEntries(Object.entries(ZIPF).map(([k, [, s]]) => [k, s])), lang: LANG }) };

/* ---------- rope access ---------- */
const IND_SYSTEMS = { trolley: "trolley", deviation: "guy", crossHaul: "cross", skateblock: "skate", offPlane: "tri" };
const INDF = {
  span_m: ["D", n("Horizontal distance between the anchors A (left) and B (right).", 2, 100), "trolley guy cross skate tri"], heightA_m: ["hA", n("Anchor A above the ground (skateblock: the upper one).", 1, 120), "trolley guy cross skate tri"], heightB_m: ["hB", n("Anchor B above the ground (skateblock: the descender).", 0.3, 120), "trolley guy cross skate tri"],
  anchorCAlong_m: ["xC", n("Off-plane: anchor C of the guy along A to B, from A.", -50, 150), "tri"], anchorCOut_m: ["zC", n("Off-plane: C out of the plane of A and B.", 0.5, 60), "tri"], anchorCHeight_m: ["hC", n("Off-plane: C above the ground.", 0.3, 120), "tri"],
  mass_kg: ["mass", n("The load.", 10, 500), "trolley guy cross skate tri"], loadBelowPoint_m: ["low", n("From the point where the load hangs to its lowest part.", 0, 5), "trolley guy cross skate tri"],
  pulleyEfficiency_pct: ["eta", n("Of the pulleys at a turn of 180 degrees; 42 is a bare carabiner and counts as rubbing along the arc.", 20, 99), "trolley guy cross skate tri"],
  controlFromBelow: ["below", b("The controlled ropes turn over a pulley at their anchor down to a descender on the ground.", false), "trolley guy cross tri"],
  leftControl: ["left", b("Trolley: a control rope from the left.", true), "trolley"], rightControl: ["right", b("Trolley: a control rope from the right.", true), "trolley"],
  deviceHolds_kN: ["hold", n("Slip: the pull at which a rope starts to run through its descender or belay device (a slow pull, as the makers give it). When given, a rope pulled harder runs until its pull falls to this, at rest and after a contour breaks; a pulley at the anchor of a rope controlled from below takes its part of the pull off the device. Not given: the ropes never run.", 0.5, 15), "trolley guy cross skate tri"],
  haulRatio: ["gain", { type: "number", enum: [1, 3, 6], description: "Mechanical advantage of the haul system on the rope: 1, 3 or 6.", default: 3 }, "trolley guy cross skate tri"], people: ["men", { type: "integer", enum: [1, 2, 3, 4], description: "How many people pull.", default: 1 }, "trolley guy cross skate tri"],
};
INDF.people[1].type = "number";
const ropeAccess = { $id: "ropeAccess", title: "Rope access: a load held by ropes between anchors", ...o("The balance at rest of a load on one of five haul systems of static rope 10-11 mm; the ropes themselves weigh nothing.", {
  system: e("trolley: a carrying rope with control ropes; deviation: a working rope through a pulley on a guy; crossHaul: two ropes to one point; skateblock: one rope over an upper pulley; offPlane: a cross haul pulled out of its plane, 3D.", Object.keys(IND_SYSTEMS)),
  ...Object.fromEntries(Object.entries(INDF).map(([k, [, s]]) => [k, s])),
  contours: e("two: two equal systems, half of the load on each; twoLoose: the second hangs slack; one.", ["two", "twoLoose", "one"], "two"), slack_m: n("twoLoose: how much longer the ropes of the second contour are.", 0.02, 5, 0.2),
  load: o("Where the load hangs: the lengths of the ropes that hold it there are found. Without this and ropes_m, the place of the default. If it cannot hang there, the nearest place found; `atAsked` says so.", { x_m: n("From A.", -50, 150), y_m: n("Above the ground.", 0, 200), z_m: n("offPlane: out of the plane.", 0, 60) }, ["x_m", "y_m"]),
  ropes_m: o("Or the unloaded lengths of the ropes, from the anchor to the knot; those not given stay as in the default. Not together with `load`.", { carrying: n("trolley, skateblock: the carrying rope.", 0.4, 1000), left: n("The left control rope, the left rope or the guy of the deviation.", 0.4, 1000), right: n("The right control rope, the right rope or the working rope.", 0.4, 1000), guy: n("offPlane: the guy.", 0.4, 1000) }),
  lang: LANG,
}, ["system"]) };

const $schema = "https://json-schema.org/draft/2020-12/schema", schemas = Object.fromEntries(Object.entries({ highline, ropeJump, zipline, ropeAccess }).map(([k, s]) => [k, { $schema, ...s }]));
module.exports = { schemas, RIG, RJ_SYSTEMS, ZIPF, IND_SYSTEMS, INDF };
}],
"src/validate.js": [{}, function (module, exports, require) {
"use strict";
/* The part of JSON Schema that schema.js uses: type, properties, required, additionalProperties, enum, minimum, maximum, items, minItems, maxItems, anyOf.
   Returns [{ path, message }]. Nothing is guessed or converted: "80" is not a number, an unknown name is an error. */
const kindOf = v => v === null ? "null" : Array.isArray(v) ? "array" : typeof v;
function validate(schema, v, path = "", out = []) {
  const bad = message => { out.push({ path: path || "(input)", message }); return out; }, kind = kindOf(v);
  if (schema.anyOf) {
    const tries = schema.anyOf.map(s => validate(s, v, path, []));
    if (tries.some(t => !t.length)) return out;
    /* the errors of the branch of the same kind say more than "none fits" */
    const near = tries.filter((t, i) => [].concat(schema.anyOf[i].type || []).includes(kind)).sort((a, b) => a.length - b.length)[0];
    if (near) { out.push(...near); return out; }
    return bad(`expected ${schema.anyOf.map(s => s.enum ? s.enum.map(x => JSON.stringify(x)).join(" or ") : s.type).join(", or ")}`);
  }
  if (schema.type && ![].concat(schema.type).includes(kind)) return bad(`expected ${[].concat(schema.type).join(" or ")}, got ${kind}`);
  if (schema.enum && !schema.enum.includes(v)) return bad(`expected one of ${schema.enum.map(x => JSON.stringify(x)).join(", ")}`);
  if (kind === "number") {
    if (!Number.isFinite(v)) return bad("expected a finite number");
    if (schema.minimum !== undefined && v < schema.minimum || schema.maximum !== undefined && v > schema.maximum) return bad(`expected ${schema.minimum ?? "-∞"} to ${schema.maximum ?? "∞"}, got ${v}`);
  }
  if (kind === "array") {
    if (v.length < (schema.minItems ?? 0) || v.length > (schema.maxItems ?? Infinity)) return bad(`expected ${schema.minItems ?? 0} to ${schema.maxItems ?? "any number of"} items, got ${v.length}`);
    if (schema.items) v.forEach((x, i) => validate(schema.items, x, `${path}[${i}]`, out));
  }
  if (kind === "object" && schema.properties) {
    for (const k of schema.required || []) if (v[k] === undefined) out.push({ path: path ? path + "." + k : k, message: "is required" });
    for (const [k, x] of Object.entries(v)) {
      const p = path ? path + "." + k : k;
      if (x === undefined) continue;
      if (Object.prototype.hasOwnProperty.call(schema.properties, k)) validate(schema.properties[k], x, p, out);
      else if (schema.additionalProperties === false) out.push({ path: p, message: `unknown name; known here: ${Object.keys(schema.properties).join(", ")}` });
    }
  }
  return out;
}
module.exports = validate;
}],
"src/materials.js": [{"../model/averages.json":"model/averages.json","./engines.js":"src/engines.js"}, function (module, exports, require) {
"use strict";
/* The materials the calculations know, and those a caller brings along */
const MORE = require("../model/averages.json"), { DATA, RJ, RJ_ROPES, RJ_ROPE_ORDER, HL, speak } = require("./engines.js");
const EN = { dyn: "Dynamic rope (PMI 10.6 mm, slow pull)", static: "Static rope, median of three", flat: "Flat nylon webbing, median of four", tub: "Tubular nylon webbing, median of eight", soft: "Soft polyester webbing, median of three", hard: "Stiff polyester webbing, median of five", dy: "Dyneema or Vectran webbing, median of two" };
/* averages of the library only: id in the highline, id in rope jumping, name */
const EXTRA = { nylon: ["avg:nylon", "web:nylon", "Nylon webbing of any weave"], polyester: ["avg:polyester", "web:polyester", "Polyester webbing of any kind"], nylonPolyester: ["avg:nylonPolyester", "web:nylonPolyester", "Webbing of nylon and polyester"], dyneema: ["avg:dyneema", "web:dyneema", "Dyneema webbing"], dyneemaPolyester: ["avg:dyneemaPolyester", "web:dyneemaPolyester", "Webbing of Dyneema and polyester"], vectran: ["avg:vectran", "web:vectran", "Webbing of Dyneema and Vectran"], semistatic: ["avg:semistatic", "semistatic", "Semi-static rope 10-13 mm"] };
const MODELS_OF = { dyn: 1, static: 3, flat: 4, tub: 8, soft: 3, hard: 5, dy: 2 }, COUNT = { 3: "three", 4: "four", 5: "five" }, title = k => `${EXTRA[k][2]}, median of ${COUNT[MORE[k].models] || MORE[k].models}`;
const extraOf = (id, i) => Object.keys(EXTRA).find(k => EXTRA[k][i] === id);
/* the engines get them the way they get a material of the caller: those named in the input, as entries of the catalogue */
function extras(input, i) { const ids = new Set(); (function walk(v) { if (typeof v === "string") { if (extraOf(v, i)) ids.add(v); } else if (v && typeof v === "object") Object.values(v).forEach(walk); })(i ? input.rig : input.segments); return [...ids].map(id => { const { m, k, p, w, s, d } = MORE[extraOf(id, i)]; return { id, rope: !!k, entry: { b: "own", n: id, m, k, w, s, p, q: "c", x: "", d } }; }); }
const listed = i => Object.keys(EXTRA).map(k => { const m = MORE[k]; return { id: EXTRA[k][i], name: title(k), kind: m.k ? "rope" : "web", curve: pct(m.p), weight_g_per_m: m.w, width_mm: m.d, strength_kN: m.s, models: m.models, ...(i ? { source: "medians of published elongation tables, DATA.md" } : {}) }; });
const BUN = "Amortiguador|", pct = p => p.map(([f, e]) => [f, +(100 * e).toFixed(3)]);
/* public id -> key of the highline model */
/* own keys only: "avg:constructor" is no material (Object.hasOwn) */
const hlKey = id => id.startsWith("avg:") && Object.hasOwn(DATA.mat, id.slice(4)) ? "avg|" + id.slice(4) : id.startsWith("bun:") && Object.hasOwn(DATA.bun, id.slice(4)) ? BUN + DATA.bun[id.slice(4)].name : null;
const rjKey = id => Object.hasOwn(RJ_ROPES, id) || id.startsWith("web:") && Object.hasOwn(DATA.mat, id.slice(4)) && !["dyn", "static"].includes(id.slice(4)) || id.startsWith("bun:") && Object.hasOwn(DATA.bun, id.slice(4)) ? id : null;
/* { highline: […], ropeJump: […] }: id, name, curve [[kN, % of length]], weight, width, strength, of how many models it is the median */
function materials(lang = "en") {
  return speak(lang, () => {
    const hl = [...Object.keys(DATA.mat).map(k => ["avg:" + k, EN[k]]), ...Object.keys(DATA.bun).map(k => ["bun:" + k, RJ.matDef("bun:" + k).name])].map(([id, name]) => { const m = HL.MODELS[hlKey(id)]; return { id, name, kind: m.kind === "bun" ? "bungee" : /^avg:(dyn|static)$/.test(id) ? "rope" : "web", curve: pct([...m.p, ...(m.tail || [])]), weight_g_per_m: m.w ?? null, width_mm: m.d ?? null, strength_kN: m.s ?? null, ...(id.startsWith("avg:") ? { models: MODELS_OF[id.slice(4)] } : {}) }; });
    const rj = [...RJ_ROPE_ORDER, ...["flat", "tub", "soft", "hard", "dy"].map(k => "web:" + k), ...Object.keys(DATA.bun).map(k => "bun:" + k)].map(id => { const m = RJ.matDef(id); return { id, name: m.name, kind: m.kind === "bun" ? "bungee" : m.kind, curve: pct(m.pts), weight_g_per_m: m.gm, width_mm: m.d, strength_kN: m.mbs, source: m.src }; });
    return { highline: [...hl, ...listed(0)], ropeJump: [...rj, ...listed(1)] };
  });
}
/* the caller's own: checks beyond the schema; [{ path, message }] */
function check(list = [], known) {
  const out = [], seen = new Set();
  list.forEach((m, i) => {
    const at = `materials[${i}]`;
    if (!m.id.trim() || known(m.id) || seen.has(m.id) || ["same", "none"].includes(m.id)) out.push({ path: at + ".id", message: "empty, used twice, or the id of a built-in material" }); seen.add(m.id);
    m.curve.forEach((q, j) => { const w = m.curve[j - 1] || [0, 0]; if (!(q[0] > w[0]) || !(q[1] > w[1])) out.push({ path: `${at}.curve[${j}]`, message: "force and elongation must rise from point to point, from above 0" }); });
  });
  return out;
}
/* as an entry of the catalogue, in the form the engines read */
const FIBRE = { nylon: "PA", polyester: "PES", hmpe: "HMPE" };
const entry = m => ({ b: "own", n: m.id, m: FIBRE[m.fibre || "nylon"], k: m.kind === "rope" ? m.dynamic ? "dynamic" : "static" : "", w: m.weight_g_per_m ?? null, s: m.strength_kN ?? null, p: m.curve.map(([f, e]) => [f, e / 100]), q: "c", x: "", d: m.width_mm ?? (m.kind === "rope" ? 10 : 25) });
module.exports = { materials, hlKey, rjKey, extras, extraOf, check, entry };
}],
"model/averages.json": [{}, function (module, exports, require) {
module.exports = {"nylon":{"m":"PA","k":"","models":22,"makers":5,"at4":[0.0524,0.171],"p":[[1,0.0286],[2,0.0493],[3,0.0698],[4,0.08945],[5,0.10595],[6,0.11915],[8,0.14265],[10,0.1598],[12,0.1728]],"w":54,"s":26.3,"d":25},"polyester":{"m":"PES","k":"","models":22,"makers":3,"at4":[0.011,0.055],"p":[[1,0.00835],[2,0.01535],[3,0.0214],[4,0.0275],[5,0.0325],[6,0.0388],[8,0.0508],[10,0.0648],[12,0.0768]],"w":54,"s":28,"d":25},"nylonPolyester":{"m":"PES+PA","k":"","models":3,"makers":2,"at4":[0.0267,0.0307],"p":[[1,0.0096],[2,0.016],[3,0.022],[4,0.029],[5,0.036],[6,0.0463],[8,0.0686],[10,0.0836],[12,0.0966]],"w":55,"s":27,"d":25},"dyneema":{"m":"HMPE","k":"","models":4,"makers":2,"at4":[0.0111,0.031],"p":[[1,0.00365],[2,0.00745],[3,0.0112],[4,0.01443],[5,0.01733],[6,0.01927],[8,0.02292],[10,0.0252],[12,0.0279]],"w":31.5,"s":40,"d":19.7},"dyneemaPolyester":{"m":"HMPE+PES","k":"","models":3,"makers":3,"at4":[0.008,0.04],"p":[[1,0.011],[2,0.02],[3,0.027],[4,0.0312],[5,0.0347],[6,0.0371],[8,0.0415],[10,0.0459],[12,0.0486]],"w":33,"s":30,"d":20},"vectran":{"m":"HMPE+LCP","k":"","models":3,"makers":2,"at4":[0.0109,0.0225],"p":[[1,0.006],[2,0.012],[3,0.016],[4,0.02],[5,0.0239],[6,0.0279],[8,0.0328],[10,0.0368],[12,0.0407]],"w":33,"s":33,"d":20},"semistatic":{"m":"PA","k":"static","models":5,"makers":3,"at4":[0.0732,0.1061],"p":[[1,0.02961],[2,0.05446],[3,0.07555],[4,0.09443],[5,0.10851],[6,0.11795],[8,0.13504],[10,0.14726],[12,0.15664]],"w":92,"s":35.6,"d":11.6}};
}],
"model/SOURCE.json": [{}, function (module, exports, require) {
module.exports = {"commit":"8c06da0997ed13eaafa5b9a01fbdd043db30a439","uncommitted":[],"synced":"2026-12-24"};
}],
"package.json": [{}, function (module, exports, require) {
module.exports = {"version":"0.7.0"};
}],
"src/ropejump.js": [{"./engines.js":"src/engines.js","./text.js":"src/text.js","./schema.js":"src/schema.js","./materials.js":"src/materials.js"}, function (module, exports, require) {
"use strict";
const { RJ, DATA } = require("./engines.js"), { say } = require("./text.js"), { RIG, RJ_SYSTEMS } = require("./schema.js"), { rjKey, extras, extraOf, check, entry } = require("./materials.js");
const has = (k, sys) => RIG[k][2].split(" ").includes(sys), str = v => String(v), LEVEL = ["note", "caution", "serious", "danger"], plain = s => String(s ?? "").replace(/<[^>]+>/g, "");
const num = v => { const t = String(v ?? "").trim(); return t === "" ? null : RJ.num(t); };
const sections = l => (l || []).map(t => ({ material: t.mat.replace(/^db:own /, ""), ...(num(t.len) ? { length_m: num(t.len) } : {}), ...(t.mat.startsWith("bun:") ? { bungeeLimit_pct: num(t.limit) || 150 } : {}) }));
/* the state of the calculator as the rig of this interface */
function show(st) {
  const out = {};
  for (const [k, [key]] of Object.entries(RIG)) {
    if (!has(k, st.sys)) continue;
    let v;
    if (["base", "base2", "jump", "stop", "sec"].includes(key)) v = st.sys === "i" && key === "stop" && st.stopAuto && !num(st.stop?.[0]?.len) ? undefined : sections(st[key]);
    else if (key === "ext.P") { const x = st.ext.P; v = x ? x.at ? { material: x.mat, to: x.at, side_m: num(x.side) ?? 0 } : { material: x.mat, to: "angle", length_m: num(x.len), angle_deg: num(x.ang) ?? 0 } : null; }
    else if (key === "ext.J") { const x = st.att === "jx" ? st.ext.J : null; if (x) v = { material: x.mat, length_m: num(x.len), angle_deg: num(x.ang), ...(x.across === false ? { planAngle_deg: num(x.az) } : {}) }; }
    else if (key.startsWith("ext.")) { const x = st.ext[key.slice(4)]; if (x) v = { material: x.mat, length_m: num(x.len), angle_deg: num(x.ang) ?? 0 }; }
    else if (key === "att") v = { pulley: "pulley", knot: "knot", jx: "extended" }[st.att];
    else if (key === "side") v = st.side === "r" ? "right" : "left";
    else if (key === "kn") v = st.kn !== false;
    else if (key === "spiderDyn") v = !!st.spiderDyn;
    else if (key === "glide") v = st.track ? num(st.glide) : undefined;
    else if (key === "medusaD") v = st.medusa ? num(st.medusaD) : undefined;
    else if (key === "sSide") v = (num(st.sSide) || 0) * (st.sDir === "away" ? -1 : 1);
    else if (key === "dist" && st.sys === "i") v = st.att === "knot" && !st.distAuto ? num(st.dist) : undefined;
    else v = num(st[key]) ?? undefined;
    if (v !== undefined) out[k] = v;
  }
  return out;
}
const defaults = system => ({ system, rig: show(RJ.defaults(RJ_SYSTEMS[system])) });

function ropeJump(input) {
  const sys = RJ_SYSTEMS[input.system], more = extras(input, 1), own = new Set([...(input.materials || []), ...more].map(m => m.id)), errors = check(input.materials, id => rjKey(id) || extraOf(id, 1)), rig = input.rig || {}, st = RJ.defaults(sys);
  st.ext = { ...st.ext };
  const mat = (id, path) => { if (own.has(id)) return "db:own " + id; if (!rjKey(id)) errors.push({ path, message: `unknown material "${id}"` }); return id; };
  for (const [k, v] of Object.entries(rig)) {
    if (v === undefined) continue;
    const path = "rig." + k, key = RIG[k][0];
    if (!has(k, sys)) { errors.push({ path, message: `the system "${input.system}" has no such value` }); continue; }
    if (["base", "base2", "jump", "stop", "sec"].includes(key)) {
      /* only a part that fills a known distance may leave its last length open */
      const open = key !== "jump" && key !== "sec";
      st[key] = v.map((t, i) => { if (t.length_m === undefined && !(open && i === v.length - 1)) errors.push({ path: `${path}[${i}].length_m`, message: open ? "only the last section may go without a length" : "is required" }); if (t.bungeeLimit_pct !== undefined && !t.material.startsWith("bun:")) errors.push({ path: `${path}[${i}].bungeeLimit_pct`, message: "only for a bungee" }); return { mat: mat(t.material, `${path}[${i}].material`), len: t.length_m === undefined ? "" : str(t.length_m), ...(t.bungeeLimit_pct !== undefined ? { limit: str(t.bungeeLimit_pct) } : {}) }; });
      if (key === "stop") st.stopAuto = v[v.length - 1].length_m === undefined;
    } else if (key === "ext.P") {
      if (v === null) { st.ext.P = null; continue; }
      const to = v.to ?? "ground"; if (to === "angle" && v.length_m === undefined) errors.push({ path: path + ".length_m", message: "is required with \"angle\"" });
      st.ext.P = { mat: mat(v.material, path + ".material"), len: str(v.length_m ?? ""), ang: str(v.angle_deg ?? 0), ...(to === "angle" ? {} : { at: to, side: str(v.side_m ?? 0) }) };
    } else if (key === "ext.J") st.ext.J = { mat: mat(v.material, path + ".material"), len: str(v.length_m), ang: str(v.angle_deg ?? 90), az: str(v.planAngle_deg ?? 90), across: v.planAngle_deg === undefined };
    else if (key.startsWith("ext.")) st.ext[key.slice(4)] = { mat: mat(v.material, path + ".material"), len: str(v.length_m), ang: str(v.angle_deg ?? 0) };
    else if (key === "att") st.att = { pulley: "pulley", knot: "knot", extended: "jx" }[v];
    else if (key === "side") st.side = v[0];
    else if (key === "kn" || key === "spiderDyn") st[key] = v;
    else if (key === "glide") { st.track = true; st.glide = str(v); }
    else if (key === "medusaD") { st.medusa = true; st.medusaD = str(v); }
    else if (key === "sSide") { st.sDir = "to"; st.sSide = str(v); }
    else { st[key] = str(v); if (key === "dist") st.distAuto = false; }
  }
  if (rig.jumpExtension && st.att !== "jx") errors.push({ path: "rig.jumpExtension", message: "only with attachment \"extended\"" });
  if (st.att === "jx" && !rig.jumpExtension) errors.push({ path: "rig.jumpExtension", message: "is required with attachment \"extended\"" });
  if (rig.knotAt_pct !== undefined && st.att !== "jx") errors.push({ path: "rig.knotAt_pct", message: "only with attachment \"extended\"" });
  if (rig.exitToKnot_m !== undefined && st.att !== "knot") errors.push({ path: "rig.exitToKnot_m", message: "only with attachment \"knot\"" });
  if (sys === "i" && st.att !== "pulley") for (const k of ["stopper", "extensionStopper"]) if (rig[k]) errors.push({ path: "rig." + k, message: "there is a stopper only with attachment \"pulley\"" });
  if (errors.length) return { ok: false, errors };
  const mine = [...(input.materials || []).map(m => [m.kind === "rope", entry(m)]), ...more.map(m => [m.rope, m.entry])];
  if (mine.length) RJ.setData({ ...DATA, web: mine.filter(x => !x[0]).map(x => x[1]), ropes: mine.filter(x => x[0]).map(x => x[1]) });
  try {
    const o = RJ.evaluate(st);
    if (o.errors) { const back = Object.fromEntries(Object.entries(RIG).filter(([k]) => has(k, sys)).map(([k, [key]]) => [key, k])); return { ok: false, errors: o.errors.map(message => ({ path: "rig", message: plain(message), concerns: [...new Set((o.keys || []).map(k => back[k] || back[k.split(".").slice(0, 2).join(".")]).filter(Boolean))].map(k => "rig." + k) })) }; }
    const run = r => {
      const sw = RJ.swingOf(r);
      return {
        id: r.id, name: r.name, ...(r.what ? { what: r.what } : {}), peak_g: r.G, peak_kN: r.kN, peakAt_s: r.tPeak, onset_g_per_s: r.onset, freeFall_m: r.freeFall, fall_m: RJ.fallOf(r), clearance_m: r.clear,
        swing_m: sw ? sw.w : null, backToWall_m: Number.isFinite(r.wall) ? r.wall : null, ...(Number.isFinite(r.wall) ? { backToWall_mps: r.wallV, backToWallAt_s: r.wallT } : {}), ropes_kN: r.ropes, anchors_kN: r.anchors, pulley_kN: r.pulley, ...(r.pulleyQ !== undefined ? { pulleyQ_kN: r.pulleyQ, pulleyR_kN: r.pulleyR } : {}), ...(r.blowup ? { unstable: true } : {}),
        ...(input.series ? { series: { columns: ["t_s", "g", "base_kN", "stopper_kN", "jumpRope_kN", "speed_mps"], rows: r.series }, path: { columns: ["t_s", "x_m", "y_m", "z_m"], rows: r.frames.map(f => [f.t, ...f.J]) } } : {}),
      };
    };
    /* back to the wall in the normal jump: the limit of the page (LIMITS.WALL), which the model only uses for its advice */
    const n = o.runs[0], near = Math.max(RJ.LIMITS.WALL[0], RJ.LIMITS.WALL[1] * o.g.Lj), fmt = RJ.fmt;
    const wall = Number.isFinite(n.wall) && n.wall < near ? [{ level: "danger", title: say(n.wall <= 0 ? "Удар о стену" : "Близко к стене"), text: n.wall <= 0 ? say("{0}: через {1} с после прыжка прыгун возвращается к стене под экзитом и бьётся о неё со скоростью {2} м/с.", n.name, fmt(n.wallT), fmt(n.wallV || 0))
      : say("{0}: через {1} с после прыжка прыгун проходит в {2} м от стены под экзитом со скоростью {3} м/с. Ближе {4} м мы считаем возвратом к стене.", n.name, fmt(n.wallT), fmt(n.wall), fmt(n.wallV || 0), fmt(near)), todo: "wall" }] : [];
    /* a run that diverged (blowup): its numbers mean nothing, and the remarks made from them neither */
    const lost = [...o.runs, o.runup].filter(r => r.blowup), unstable = lost.length ? [{ level: "danger", title: say("Расчёт разошёлся"), text: say("{0}: модель не справилась с этой навеской, числам не верьте. Так бывает, когда своя верёвка слишком лёгкая для своей жёсткости: проверьте её вес и кривую.", lost.map(r => r.name).join(", ")), todo: "unstable" }] : [];
    return { ok: true, result: {
      rig: { system: input.system, ...show(st) }, fromDefaults: Object.keys(show(st)).filter(k => !(k in rig)),
      jumps: [...o.runs, o.runup].map(run),
      remarks: [...unstable, ...o.rate.issues.map(i => ({ level: LEVEL[i.level] ?? "danger", title: plain(i.title), text: plain(i.text), ...(i.todo ? { todo: plain(i.todo) } : {}) })), ...wall, ...(o.g.warn || []).map(w => ({ level: "caution", title: plain(w.title), text: plain(w.text) })).filter(w => !o.rate.issues.some(i => plain(i.title) === w.title))],
      clearanceAsked_m: { normal: o.rate.needN, failure: o.rate.needF },
    } };
  } finally { if (mine.length) RJ.setData(DATA); }
}
module.exports = { ropeJump, defaults, state: show };
}],
"src/text.js": [{"./engines.js":"src/engines.js"}, function (module, exports, require) {
"use strict";
/* Texts of the remarks the interface adds to those of the model. As in the model (model/rj/lang.js), the Russian text is the key: say("Текст {0} м", fmt(x)) */
const { lang } = require("./engines.js");
const TEXT = {
  "Удар о стену": { en: "Hit on the wall", es: "Golpe contra la pared" },
  "Близко к стене": { en: "Close to the wall", es: "Cerca de la pared" },
  "{0}: через {1} с после прыжка прыгун проходит в {2} м от стены под экзитом со скоростью {3} м/с. Ближе {4} м мы считаем возвратом к стене.": {
    en: "{0}: {1} s after the jump the jumper passes {2} m from the wall under the exit, at {3} m/s. Closer than {4} m counts as a swing back to the wall.",
    es: "{0}: {1} s después del salto la persona pasa a {2} m de la pared bajo la salida, a {3} m/s. A menos de {4} m lo contamos como regreso a la pared." },
  "{0}: через {1} с после прыжка прыгун возвращается к стене под экзитом и бьётся о неё со скоростью {2} м/с.": {
    en: "{0}: {1} s after the jump the jumper swings back and hits the wall under the exit at {2} m/s.",
    es: "{0}: {1} s después del salto la persona vuelve y golpea la pared bajo la salida a {2} m/s." },
  "Расчёт разошёлся": { en: "The computation diverged", es: "El cálculo se desbarató" },
  "{0}: модель не справилась с этой навеской, числам не верьте. Так бывает, когда своя верёвка слишком лёгкая для своей жёсткости: проверьте её вес и кривую.": {
    en: "{0}: the model could not handle this rig, do not trust the numbers. This happens when a rope of your own is too light for its stiffness: check its weight and curve.",
    es: "{0}: el modelo no pudo con este montaje, no confíes en los números. Pasa cuando una cuerda propia es demasiado liviana para su rigidez: revisá su peso y su curva." },
  "Линия провисает под своим весом": { en: "The line hangs by its own weight", es: "La línea cuelga por su propio peso" },
  "Линия весит {0} кг и сама натягивает анкер не меньше чем на {1} кН, а задано {2} кН. Всё посчитано для {1} кН.": {
    en: "The line weighs {0} kg and by itself pulls its anchor with at least {1} kN, while {2} kN is given. Everything is counted for {1} kN.",
    es: "La línea pesa {0} kg y por sí sola tira de su anclaje con al menos {1} kN, y se indicaron {2} kN. Todo está calculado para {1} kN." },
};
const say = (text, ...v) => { const l = lang(), t = l === "ru" ? text : TEXT[text]?.[l] ?? text; return t.replace(/\{(\d+)\}/g, (a, i) => v[i] ?? a); };
module.exports = { say, TEXT };
}],
"src/zipline.js": [{"./engines.js":"src/engines.js","./schema.js":"src/schema.js"}, function (module, exports, require) {
"use strict";
const { ZIP: Z, ZIPM: M } = require("./engines.js"), { ZIPF } = require("./schema.js");
const CABLE = { steel10: "s10", steel12: "s12", static: "static", superstatic: "htp" }, LEVEL = { severe: "danger", fix: "serious", minor: "caution" }, FREE = ["trolleyMass_kg", "rolling_pct", "trolleyMaxSpeed_kmh", "trolleyLoad_kN"];
const val = (key, v) => key === "cable" ? CABLE[v] : key === "brake" && v === "friction" ? "rub" : v, back = (key, v) => key === "cable" ? Object.keys(CABLE).find(k => CABLE[k] === v) : v === "rub" ? "friction" : v;
const show = s => Object.fromEntries(Object.entries(ZIPF).map(([k, [key]]) => [k, back(key, s[key])]).filter(([k, v]) => v !== "" && !(s.brake === "none" && /^brake./.test(k))));

function zipline(input) {
  const raw = {}, trolley = input.trolley ?? "trac", errors = [];
  if (trolley === "own") { for (const k of FREE) if (input[k] === undefined) errors.push({ path: k, message: "is required with trolley \"own\"" }); raw.trolley = "own"; }
  else { Object.assign(raw, M.trolleyPatch(trolley)); if (FREE.some(k => input[k] !== undefined && input[k] !== raw[ZIPF[k][0]])) raw.trolley = "own"; }
  if (input.brake === "none") for (const k of ["brakeStart_m", "brakeTravel_m", "brakeStrength"]) if (input[k] !== undefined) errors.push({ path: k, message: "there is no brake" });
  if (errors.length) return { ok: false, errors };
  for (const [k, [key]] of Object.entries(ZIPF)) if (input[k] !== undefined && key !== "trolley") raw[key] = val(key, input[k]);
  if (input.endStrength_pct === undefined) raw.eff = Z.endsOf(raw.cable || Z.DEFAULTS.cable);
  const name = Object.fromEntries(Object.entries(ZIPF).map(([k, [key]]) => [key, k])), given = k => input[name[k]] !== undefined, fitted = new Set();
  /* the lightest and the heaviest are those of the person too: a default range that leaves the person out is widened, a given one is an error */
  const mass = input.mass_kg ?? Z.DEFAULTS.mass, lo = input.massMin_kg ?? Z.DEFAULTS.mMin, hi = input.massMax_kg ?? Z.DEFAULTS.mMax;
  if (mass < lo) { if (input.massMin_kg !== undefined) return { ok: false, errors: [{ path: "mass_kg", message: `expected massMin_kg to massMax_kg (${lo} to ${hi}), got ${mass}` }] }; raw.mMin = mass; fitted.add("massMin_kg"); }
  if (mass > hi) { if (input.massMax_kg !== undefined) return { ok: false, errors: [{ path: "mass_kg", message: `expected massMin_kg to massMax_kg (${lo} to ${hi}), got ${mass}` }] }; raw.mMax = mass; fitted.add("massMax_kg"); }
  /* a default that does not suit the line given (a brake of 27 m on 30 m, the tension of a long cable) takes the nearest value the model allows; a value given is never changed */
  let r = M.read(raw);
  for (let i = 0; i < 5 && !r.ok; i++) {
    const fix = Object.keys(r.err).filter(k => !given(k) && r.mend[k] !== undefined);
    if (!fix.length) break;
    for (const k of fix) { raw[k] = r.mend[k]; fitted.add(name[k] || k); }
    r = M.read(raw);
  }
  const { s, err, ok } = r;
  if (!ok) return { ok: false, errors: Object.entries(err).map(([k, message]) => ({ path: name[k] || k, message })) };
  const e = M.evaluate(s), END = { end: "end", stop: "stopped", ground: "ground" };
  return { ok: true, result: {
    input: show(s), fittedDefaults: [...fitted], lines: e.lines, slope_pct: e.slope, emptySag_m: e.sag0, unloadedLength_m: e.L0, greatestTension_kN: e.force, safetyFactor: e.sf, brakeStrength: s.brake === "none" ? null : e.k, tension20CColder_kN: e.cold,
    riders: e.riders.map((r, i) => ({ who: ["lightest", "person", "heaviest"][i], mass_kg: r.m, reachesBrake: r.got, endsAs: END[r.out] || r.out, endsAt_m: r.x, time_s: r.t, topSpeed_kmh: r.top * Z.KMH, topSpeedAt_m: r.topX, speedAtBrake_kmh: r.vb === null || s.brake === "none" ? null : r.vb * Z.KMH, speedAtEnd_kmh: r.v * Z.KMH, speedAtEndWithoutBrake_kmh: r.noBrake * Z.KMH, braking_g: r.dec, brakeUsed_m: r.into, swing_deg: r.swing, clearance_m: Number.isFinite(r.clear) ? r.clear : null, clearanceAt_m: r.clearX, trolley_kN: r.N, tensionA_kN: r.TA, tensionB_kN: r.TB })),
    ropeBreaks: e.broken ? { clearance_m: e.broken.clear, at_m: e.broken.x, tension_kN: e.broken.T, safetyFactor: e.broken.sf, peak_g: e.broken.g, drop_m: e.broken.drop } : null,
    remarks: M.issues(e).map(i => ({ level: LEVEL[i.level], title: i.title, text: i.text })),
  } };
}
module.exports = { zipline, defaults: () => { const s = M.read({}).s; return show(s); } };
}],
"src/ropeaccess.js": [{"./engines.js":"src/engines.js","./schema.js":"src/schema.js"}, function (module, exports, require) {
"use strict";
const { IND: I } = require("./engines.js"), { INDF, IND_SYSTEMS } = require("./schema.js");
const LEVEL = { severe: "danger", fix: "serious", minor: "caution" }, ROPE = { m: "carrying", l: "left", r: "right", g: "guy" }, KEY = { carrying: "m", left: "l", right: "r", guy: "g" }, has = (k, sys) => INDF[k][2].split(" ").includes(sys);
const show = (system, s) => ({ system, ...Object.fromEntries(Object.entries(INDF).filter(([k]) => has(k, s.sys) && (k !== "deviceHolds_kN" || s.slip)).map(([k, [key]]) => [k, s[key]])), contours: s.two ? s.loose ? "twoLoose" : "two" : "one", ...(s.loose ? { slack_m: s.spare } : {}) });
const names = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [ROPE[k], v]));
/* the ropes this state has */
const ropesOf = s => Object.keys(s.L).filter(k => !(s.sys === "trolley" && (k === "l" && !s.left || k === "r" && !s.right)));

function ropeAccess(input) {
  const sys = IND_SYSTEMS[input.system], errors = [], d = I.defaults(sys), at0 = I.solve(d).load; let s = { ...d, L: { ...d.L } };
  for (const [k, [key]] of Object.entries(INDF)) if (input[k] !== undefined) { if (!has(k, sys)) errors.push({ path: k, message: `the system "${input.system}" has no such value` }); else s[key] = input[k]; }
  if (input.deviceHolds_kN !== undefined) s.slip = true;
  s.two = (input.contours ?? "two") !== "one"; s.loose = input.contours === "twoLoose"; if (input.slack_m !== undefined) { if (!s.loose) errors.push({ path: "slack_m", message: "only with contours \"twoLoose\"" }); s.spare = input.slack_m; }
  if (input.load && input.ropes_m) errors.push({ path: "load", message: "give either load or ropes_m" });
  if (input.load?.z_m !== undefined && sys !== "tri") errors.push({ path: "load.z_m", message: "only for offPlane" });
  if (input.ropes_m) for (const [k, v] of Object.entries(input.ropes_m)) if (v !== undefined) { if (!ropesOf(s).includes(KEY[k])) errors.push({ path: "ropes_m." + k, message: `this rig has the ropes ${ropesOf(s).map(x => ROPE[x]).join(", ")}` }); else s.L[KEY[k]] = v; }
  if (errors.length) return { ok: false, errors };
  const want = input.load ? [input.load.x_m, input.load.y_m, ...(sys === "tri" ? [input.load.z_m ?? at0[2]] : [])] : input.ropes_m ? null : at0;
  if (want) s = I.place(s, ...want);
  if (!Object.values(s.L).every(Number.isFinite)) return { ok: false, errors: [{ path: "load", message: "the load cannot hang there" }] };
  /* slip: the ropes pulled harder than their devices hold run through them first; the lengths that follow are the ones at rest */
  const c = s.slip ? I.creep(s) : null; if (c) s = c.to;
  const o = I.solve(s), one = s.two ? s.slip ? I.alone(s) : I.solve(I.rest(s), 1) : null, k = I.shock(s, o), off = want ? Math.hypot(...want.map((v, i) => v - o.load[i])) : 0;
  const tension = q => names(Object.fromEntries(Object.entries(q.ropes).map(([x, r]) => [x, r.T])));
  return { ok: true, result: {
    input: { ...show(input.system, s), ropes_m: names(Object.fromEntries(ropesOf(s).map(x => [x, s.L[x]]))) },
    ...(c ? { ranThrough: { ropes_m: names(Object.fromEntries(Object.entries(c.out).map(([x, v]) => [x, v.m]))), wanted_kN: names(Object.fromEntries(Object.entries(c.out).map(([x, v]) => [x, v.want]))), fell: !!c.fell } } : {}),
    load_m: { x: o.load[0], y: o.load[1], ...(sys === "tri" ? { z: o.load[2] } : {}) }, ...(want ? { atAsked: off < 0.05 } : {}), height_m: o.height, onGround: !!o.down, contoursCarrying: o.n,
    ropes: names(Object.fromEntries(Object.entries(o.ropes).map(([x, r]) => [x, { tension_kN: r.T, unloaded_m: r.L, slack: r.slack, ...(Number.isFinite(o.haul?.[x]) ? { toHaul_kN: o.haul[x], toLower_kN: o.keep[x], perPerson_kg: o.hand(x) } : {}) }]))),
    anchors_kN: o.anchors, pulleys_kN: Object.fromEntries(Object.entries(o.pulleys || {}).map(([x, p]) => [x === "V" ? "P" : x, p.T])), ...(o.redir ? { anchorPulleys_kN: Object.fromEntries(Object.values(o.redir).map(r => [r.at, r.T])) } : {}),
    contourBreaks: s.two ? { afterwards: { height_m: one.height, onGround: !!one.down, ropes_kN: tension(one), anchors_kN: one.anchors }, peak: k && k.q && !k.ground ? { lowestHeight_m: k.height, times: k.lam, ropes_kN: tension(k.q), ...(k.beyond ? { atLeast: true } : {}), ...(k.slid && Object.keys(k.slid).length ? { ranThrough_m: names(k.slid), sink_m: k.sink } : {}) } : null, hitsGround: !!k?.ground, ...(s.slip && k?.ground && k.runs ? { runsToGround: true } : {}) } : null,
    remarks: I.issues(s, o).map(i => ({ level: LEVEL[i.level], title: i.title, text: i.text })),
  } };
}
module.exports = { ropeAccess, defaults: system => { const s = I.defaults(IND_SYSTEMS[system]); return { ...show(system, s), ropes_m: names(s.L) }; } };
}],
"src/highline.js": [{"./engines.js":"src/engines.js","./text.js":"src/text.js","./materials.js":"src/materials.js"}, function (module, exports, require) {
"use strict";
const { HL, RJ } = require("./engines.js"), { say } = require("./text.js"), { hlKey, extras, extraOf, check, entry } = require("./materials.js");
const span = (a, f) => { const v = a.map(f); return { min: Math.min(...v), max: Math.max(...v) }; };

function highline(input) {
  const own = new Map((input.materials || []).map((m, i) => [m.id, `own|${i}`])), errors = check(input.materials, id => hlKey(id) || extraOf(id, 0)), M = HL.MODELS, more = extras(input, 0);
  const key = (id, path) => { const k = own.get(id) || hlKey(id); if (!k) errors.push({ path, message: `unknown material "${id}"` }); return k; };
  const drop = () => { for (const k of own.values()) { delete M[k]; for (const s of Object.keys(HL.curveCache)) if (s.startsWith(k + "@")) delete HL.curveCache[s]; } for (const k of Object.getOwnPropertyNames(M)) if (k.startsWith("mix|") && k.includes('"own|')) delete M[k]; };
  for (const m of input.materials || []) M[own.get(m.id)] = { ...entry(m), brand: "own", kind: m.kind === "rope" ? "rope" : "web" };
  for (const m of more) { own.set(m.id, "own|" + m.id); M["own|" + m.id] = { ...m.entry, brand: "own", kind: m.rope ? "rope" : "web" }; }
  try {
    const whole = (v, path) => {
      if (typeof v === "string") return key(v, path);
      const list = v.map((p, i) => [key(p.material, `${path}[${i}].material`), p.length_m, i]); if (list.some(p => !p[0])) return null;
      for (const [k, , i] of list) if (HL.isBun(k)) { errors.push({ path: `${path}[${i}].material`, message: "a shock absorber cannot be a piece: make it a segment of its own" }); return null; }
      return HL.mixKey(list.map(([k, l]) => [k, l]));
    };
    const segs = input.segments.map((s, i) => {
      /* the first piece is the backup "same": its error, if any, is told by whole() already */
      const at = `segments[${i}]`, main = whole(s.main, at + ".main"), first = typeof s.main === "string" ? main : main ? own.get(s.main[0].material) || hlKey(s.main[0].material) : null, want = s.backup ?? "same";
      const back = want === "none" ? null : want === "same" ? first : whole(want, at + ".backup"), bun = !!main && HL.isBun(main);
      if (bun && want === "same") errors.push({ path: at + ".backup", message: "a shock absorber needs a backup of webbing or rope, or \"none\"" });
      else if (back && HL.isBun(back)) errors.push({ path: at + ".backup", message: "a shock absorber cannot be a backup" });
      /* a shock absorber needs a backup much longer than it is, as on the page (newAbsorber: 150 %); 8 % would hold it still */
      return { len: s.length_m, main, back, extra: back ? s.backupExtra_pct ?? (bun ? 150 : 8) : 0, bun };
    });
    const D = segs.reduce((a, s) => a + s.len, 0); if (!(D >= 3 && D <= 5000)) errors.push({ path: "segments", message: `the line must be 3 to 5000 m long, this one is ${+D.toFixed(2)} m` });
    /* the webbing is what the model stretches to the tension: shock absorbers keep their length (model/highline.js, buildSegments) */
    if (segs.length && segs.every(s => s.bun)) errors.push({ path: "segments", message: "a line of shock absorbers only cannot be brought to a tension: add a segment of webbing or rope" });
    if (errors.length) return { ok: false, errors };
    /* the same values as expertConfig() of the page */
    const cfg = { T0: input.tension_kN, mass: input.mass_kg ?? 80, bounce: input.bounce_m ?? 1, pos: (input.position_pct ?? 50) / 100, drop: HL.LEASH_M + HL.BODY_M, dyn: input.dynamicLeash ?? true, segs, D }; cfg.rise = cfg.bounce / 2;
    const res = HL.STIFF.map(k => HL.simulate(cfg, k));
    if (res.some(r => !r)) return { ok: false, errors: [{ path: "tension_kN", message: "these segments do not reach this tension on this length: lower the tension or look at the shock absorbers" }] };
    const W = cfg.mass * HL.G / 1000, F = HL.SPARE.FORCE, S = HL.SPARE.SAG;
    const forces = (v, cut) => {
      const end = i => ({ total_kN: span(v, o => o.ends[i].total), horizontal_kN: span(v, o => o.ends[i].side), vertical_kN: span(v, o => o.ends[i].down) }), k = HL.weakest(cfg, cut), a = span(v, o => o.anchor), l = span(v, o => o.leash);
      return { anchor_kN: { ...a, withMargin: a.max * F }, anchorA: end(0), anchorB: end(1), person_kN: { ...l, withMargin: l.max * F }, person_g: span(v, o => o.leash / W), weakestStrength_kN: k ? HL.MODELS[k].s : null, strengthRatio: k ? HL.MODELS[k].s / a.max : null };
    };
    const depth = v => { const s = span(v, o => o.sag); return { ...s, withMargin: s.max * S }; };
    /* the rise of the force: a spring from standing to the lowest point, both on the same webbing; the force standing (res.force) is that of a stiffer one */
    const fall = (pick, cut) => { const v = res.map(pick), on = v.map((o, i) => HL.onsetOf(cfg, o, res[i].stand)); return { ...forces(v, cut), depth_m: depth(v), onset_g_per_s: on.every(Number.isFinite) ? span(on, x => x) : null }; };
    const tight = HL.STIFF.map(k => HL.backupLoad(cfg, k)), broken = segs.map((s, i) => s.back ? { segment: i, standing: fall(r => r.cut[i].stand, i), fromBounce: fall(r => r.cut[i].bounce, i) } : null).filter(Boolean);
    const out = {
      span_m: D, line: { weight_kg: span(res, r => r.lineKg), emptySag_m: span(res, r => r.emptySag), leastAnchor_kN: Math.max(...res.map(r => r.floor)) || null },
      standing: { ...forces(res.map(r => r.force), -1), depth_m: depth(res.map(r => r.stand)) },
      leashFall: fall(r => r.leash, -1), leashFallFromBounce: fall(r => r.leashBounce, -1),
      mainBreaks: broken, allMainsBreak: res[0].all ? { standing: fall(r => r.all.stand, "all"), fromBounce: fall(r => r.all.bounce, "all") } : null,
      noBackup: segs.map((s, i) => s.back ? -1 : i).filter(i => i >= 0),
      backup: segs.map((s, i) => { const t = tight.map(x => x[i]); return t[0] ? { segment: i, tightFrom_kN: span(t, x => x.limit), walking_kN: span(t, x => x.walkMax), tightWhileWalking: t.some(x => x.from !== null) } : null; }).filter(Boolean),
      wind: { speed_mps: HL.WIND.SPEED, extraAnchor_kN: span(res, r => HL.windLoad(cfg, r)), matters: D >= HL.WIND.FROM },
      person: { feetBelowLine_m: HL.FEET_M, margin: { force: F, depth: S } },
    };
    /* the line is heavier than the tension asked for: the model counts with its weight instead (model/engine.js, emptyTension) */
    const least = out.line.leastAnchor_kN;
    out.remarks = least ? [{ level: "caution", title: say("Линия провисает под своим весом"), text: say("Линия весит {0} кг и сама натягивает анкер не меньше чем на {1} кН, а задано {2} кН. Всё посчитано для {1} кН.", RJ.fmt(out.line.weight_kg.max, 0), RJ.fmt(least, 2), RJ.fmt(input.tension_kN, 2).replace(/[.,]?0+$/, "")), todo: "tension" }] : [];
    return { ok: true, result: out };
  } finally { drop(); HL.forgetMixes(); }
}
module.exports = highline;
}]
};
function load(id) { if (!cache[id]) { var m = cache[id] = { exports: {} }; defs[id][1].call(m.exports, m, m.exports, function (r) { return load(defs[id][0][r]); }); } return cache[id].exports; }
return load("src/index.js");
});
