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
