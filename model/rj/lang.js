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
