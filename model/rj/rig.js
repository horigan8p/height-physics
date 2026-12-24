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
