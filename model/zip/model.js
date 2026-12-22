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
