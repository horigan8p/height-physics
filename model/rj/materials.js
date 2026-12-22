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
