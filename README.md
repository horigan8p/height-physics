# height-physics

The physical model behind a set of rope calculators: highlines, rope jumping, ziplines, and the haul systems of rope access. One JavaScript file without dependencies, for Node and the browser. Plain JSON in, plain JSON out, with the units in the names of the fields. A small [MCP server](#mcp-server) gives the same calculations to Claude and other assistants.

[![test](https://github.com/horigan8p/height-physics/actions/workflows/test.yml/badge.svg)](https://github.com/horigan8p/height-physics/actions/workflows/test.yml)

[Русская версия ниже](#по-русски)

> [!CAUTION]
> **This is an estimate, not a safety device.** The numbers can be wrong by a third and more, in either direction, even with correct input. In published highline tests one measured force was more than twice the upper number of the model. No load measurements of rope jumping were found at all, so that part has only been compared with other calculations.
> Do not decide from these numbers alone whether a rig is safe. They replace neither a load cell, nor a test with a dead weight, nor a competent person on the spot. There is no warranty of any kind.

## Contents

- [Use](#use)
- [Input and output](#input-and-output)
- [MCP server](#mcp-server)
- [What is counted](#what-is-counted)
- [What is not counted](#what-is-not-counted)
- [Comparison with measurements](#comparison-with-measurements)
- [Sources](#sources)
- [Where the code comes from](#where-the-code-comes-from)
- [Licence](#licence)
- [По-русски](#по-русски)

## Use

Take `dist/height-physics.js` (Node `require`, or a `<script>` that defines `HeightPhysics`) or `dist/height-physics.mjs` (`import`). Nothing has to be installed or built.

```js
const { highline } = require("./dist/height-physics.js");

const a = highline({
  tension_kN: 2,
  mass_kg: 75,
  segments: [{ length_m: 60, main: "avg:soft", backup: "avg:flat", backupExtra_pct: 6 }],
});

console.log(a.result.standing.anchor_kN);                    // { min: 2.98, max: 3.36, withMargin: 4.37 }
console.log(a.result.leashFall.anchor_kN);                   // { min: 4.65, max: 5.39, withMargin: 7.01 }
console.log(a.result.leashFall.person_kN);                   // { min: 2.13, max: 2.26, withMargin: 2.94 }
console.log(a.result.mainBreaks[0].standing.depth_m);        // { min: 14.4, max: 15, withMargin: 20.1 }
```

```js
const { ropeJump } = require("./dist/height-physics.js");

const a = ropeJump({
  system: "pendulum",
  rig: {
    exitHeight_m: 60,
    exitToAnchor_m: 30,
    anchorAAboveExit_m: 8,
    jumpRope: [{ material: "dyn", length_m: 43 }],
    pendulumExtension: null,
  },
});

const jump = a.result.jumps[0];
console.log(jump.peak_g, jump.fall_m, jump.clearance_m);     // 5.16 39.6 18.9
console.log(jump.ropes_kN);                                  // { jump: 2.23 }
console.log(a.result.fromDefaults);                          // [ 'mass_kg', 'runUp_mps', 'jumpDirection_deg', 'wind_mps', 'windDirection_deg' ]
```

```js
const { zipline, ropeAccess } = require("./dist/height-physics.js");

const ride = zipline({ span_m: 200, startHeight_m: 20, endHeight_m: 5 });
console.log(ride.result.remarks[0].level, ride.result.remarks[0].title);   // danger The rider will hit the ground

const load = ropeAccess({ system: "crossHaul", span_m: 12, mass_kg: 100, load: { x_m: 5, y_m: 6 } });
console.log(load.result.ropes.left.tension_kN);              // 0.556
```

A highline, a zipline or a rope access rig takes less than a tenth of a second. Rope jumping steps through time and through every failure of the rig: a few seconds for the simple systems, one to two minutes for the A-shaped bases. In a page, run it in a Worker. Old engines are several times slower: Node 20 needed five minutes for what Node 24 does in one.

## Input and output

| Function | Input | Schema |
|---|---|---|
| `highline(input)` | tension, person, segments of main and backup | [schema/highline.json](schema/highline.json) |
| `ropeJump(input)` | one of 7 systems and its measures | [schema/ropeJump.json](schema/ropeJump.json) |
| `zipline(input)` | line, riders, trolley, brake | [schema/zipline.json](schema/zipline.json) |
| `ropeAccess(input)` | one of 5 systems, the place of the load or the lengths of the ropes | [schema/ropeAccess.json](schema/ropeAccess.json) |
| `calculate(kind, input)` | the same four by name | |
| `defaults(kind, system)` | gives a complete input that can be counted as it is | |
| `materials(lang)` | gives the built-in ropes and webbings: id, curve, weight, strength | |

The schemas describe every field with its unit, range and default. The same objects are in `schemas`.

A field that is missing gets its default. In rope jumping these fields are listed in `fromDefaults`: a default belongs to a rig for an exit of 50 m and need not suit yours. An unknown name, a text instead of a number or a value out of range is an error and is never repaired silently.

```js
const { calculate } = require("./dist/height-physics.js");

console.log(calculate("highline", { tension_kN: 2, segments: [{ length_m: 60, main: "nylon" }] }).errors);
// [ { path: 'segments[0].main', message: 'unknown material "nylon"' } ]
```

Every answer is `{ ok: true, kind, model, notice, result }` or `{ ok: false, kind, errors: [{ path, message }] }`. `model` says which version of the source was used. `notice` is the warning above in one sentence: show it next to the numbers. A value that does not exist is `null`.

**Units and directions.** Names end in `_m`, `_kN`, `_kg`, `_g` (multiples of gravity), `_g_per_s`, `_mps`, `_kmh`, `_s`, `_deg`, `_pct`. A force at an anchor is the force along the rope unless it is called horizontal or vertical. Where a rope goes on over the anchor to another one (an extension, a redirect, a control rope from below), it is the force of both strands of the rope together on the anchor.

### highline

`standing`, `leashFall`, `leashFallFromBounce`, `mainBreaks[]` (one per segment) and `allMainsBreak` have the same fields:

| Field | Meaning |
|---|---|
| `anchor_kN` | force at the anchor that takes more; `anchorA`, `anchorB`: each end, total, horizontal, vertical |
| `person_kN`, `person_g` | force on the person |
| `depth_m` | how far the line goes down under the anchors; the feet are `person.feetBelowLine_m` lower |
| `onset_g_per_s` | how fast the force grows from the weight to the peak, taking the line as a spring between standing and the lowest point |
| `strengthRatio` | strength of the weakest webbing over the force at the anchor, without knots and connectors |

The rest of the answer: `span_m`; `line`: its `weight_kg`, `emptySag_m` (its own sag without the person) and `leastAnchor_kN`, the least force its anchor can show from the weight of the line alone, or `null` when the tension asked for is above it. A tension below it cannot be rigged: everything is then counted with `leastAnchor_kN` instead, and a remark says so. `noBackup`: the segments without a backup. `backup[]`, per segment: `tightFrom_kN`, the tension of the line at which the backup starts to carry, `walking_kN`, the greatest tension while walking, and `tightWhileWalking`. `wind`: the extra force at the anchor of a steady side wind of `speed_mps` (`extraAnchor_kN`), and whether it `matters` on a line this long. `person`: `feetBelowLine_m` and the `margin` factors of `withMargin`. `remarks`, below.

`min` and `max` come from two stiffnesses of the webbing: as published and 1.5 times stiffer (1.5 and 2.5 times for standing). They are not error bounds. `withMargin` is the upper number times 1.3 for forces and 4/3 for depth, chosen from the comparison below.

A segment has `main` and `backup`, each a material id or a list of pieces in a row. `backup: "same"` is the material of the main, `"none"` is a line without a backup. A shock absorber (`bun:…`) is a segment of its own and keeps its length, while the webbing is stretched to the tension, so a line of shock absorbers only is refused. Its backup is 150 % longer unless `backupExtra_pct` says otherwise, and the highline counts it as weightless, whatever weight `materials()` gives.

### ropeJump

Systems: `pendulum`, `horizontal`, `inclined`, `block`, `skateblock`, `aBases`, `polish`. `jumps[0]` is the normal jump, then come the failures (one of the two systems fails, a stopper fails and so on) and the jump with a run-up. A rig is taken as two equal systems, and `ropes_kN` is the force in one rope of one system.

`fall_m` is from the exit to the lowest point, for the same point of the body. `clearance_m` is what remains under the feet. `peak_kN` is the whole force on the jumper. `backToWall_m` is the smallest distance to the wall on the way back; closer than 1.5 m or 5 % of the jump rope, whichever is more, in the normal jump is a remark of the level `danger` (`todo: "wall"`). `pulley_kN` is the largest load on a pulley of the rig, the redirects aside; in the Polish rig it is the larger of two, `pulleyQ_kN` on the pulley Q of the main base, where the secondary ends, and `pulleyR_kN` on R, where the jump rope hangs on the secondary (with `attachment: "knot"` a knot, not a pulley). A jump whose calculation diverged has `unstable: true`, and the first remark says so (`todo: "unstable"`): its numbers mean nothing. With `series: true` each jump also has its curves in time and the path of the jumper.

### zipline

`riders` has the lightest, the given and the heaviest person: speed, place and time of the stop, braking, swing, clearance, tension. `mass_kg` must lie between `massMin_kg` and `massMax_kg`. Without a brake `speedAtBrake_kmh` is `null`. On ropes the rider hangs on two of them, and `ropeBreaks` is the break of one.

`input` is the whole line as counted. A default that does not suit the line given, such as a brake that starts 27 m before the end of a line of 30 m, the tension of a long cable, or a range of riders without the person given, takes the nearest value that does, and its name is in `fittedDefaults`. A value you give is never changed.

### ropeAccess

Systems: `trolley`, `deviation`, `crossHaul`, `skateblock`, `offPlane`. Give the place of the load (`load`) or the unloaded lengths of the ropes (`ropes_m`). `atAsked: false` means that the load cannot be held where you asked, and `load_m` is where it hangs. On a trolley the place along the carrying rope is where its control ropes or the hands hold it: `atAsked` stays `true` without a control rope, and a remark says whether it rolls away when let go. `toHaul_kN` and `toLower_kN` include the friction of the pulleys. `contourBreaks` is the failure of one of two systems: the rest afterwards and the peak.

Slip: give `deviceHolds_kN`, the slow pull at which a rope starts to run through its descender or belay device (makers give it for their devices; the page's default is 6.4). A rope pulled harder runs until its pull falls to that value: `ranThrough` says how far each rope ran at rest, what it would have pulled (`wanted_kN`) and whether the load went down to the ground (`fell`); the lengths in `input.ropes_m` and the place are those after it ran. After a contour breaks, the energy spent on the rope that runs lessens the jerk: `peak.ranThrough_m` and `peak.sink_m` say how far, and the forces shown are at most 1.4 times `deviceHolds_kN`. `runsToGround: true` means the devices cannot stop the load before the ground. A rope controlled from below takes a part of the pull off its device at the pulley of its anchor. Do not count on slip as protection: makers warn against it. Without `deviceHolds_kN` nothing runs.

### Remarks

`remarks` in all four have one scale: `note`, `caution`, `serious`, `danger`. No remarks does not mean that the rig is safe; a highline has only a few of them. `todo`, where there is one, says in one word what the remark is about. The texts are in English, Spanish or Russian (`lang`).

### Your own ropes and webbings

```js
const { highline } = require("./dist/height-physics.js");

const a = highline({
  tension_kN: 3,
  materials: [{ id: "mine", curve: [[2, 1.1], [5, 2.4], [10, 4.6]], weight_g_per_m: 60, strength_kN: 32 }],
  segments: [{ length_m: 80, main: "mine", backup: "avg:soft" }],
});
console.log(a.result.standing.strengthRatio.toFixed(1));     // 5.0
```

`curve` is force in kN against elongation in per cent, from the maker's table. The built-in averages are medians of 2 to 22 models and are meant for a first look: a kind of webbing (`avg:flat`, `avg:soft`) or, if you know only the fibre, `avg:nylon`, `avg:polyester` and others. A single polyester webbing stretches from 1.1 to 5.5 % at 4 kN, while the average says 2.8 %. For a real line take the curve of your own webbing.

### Stability

Names in the schemas and the fields above change only with a new major version. While the version is 0.x they may still change with a minor one. `engines` gives access to the engines themselves and has no such promise.

## MCP server

[mcp/server.js](mcp/server.js) lets a language model do these calculations as tools instead of guessing: `highline`, `rope_jump`, `zipline`, `rope_access`, and two helpers, `list_materials` and `example_input`. It only counts: it reads no files, opens no network connections and remembers nothing. It needs Node 22 or newer and nothing else.

In Claude Code, from a copy of this repository:

```
claude mcp add height-physics -- node /path/to/height-physics/mcp/server.js
```

In Claude Desktop, in `claude_desktop_config.json`:

```json
{ "mcpServers": { "height-physics": { "command": "node", "args": ["/path/to/height-physics/mcp/server.js"] } } }
```

The numbers are those of the library, rounded to five digits. Every answer carries the notice, and the server tells the model to pass it on, to name the values it assumed and never to call a rig safe. A model can still misread your rig: check the input it used.

A jump on A-shaped bases takes one to two minutes, and some clients stop waiting sooner. The server reports progress and can be cancelled. Curves in time (`series`) are left to the library, they are too long for a conversation. It speaks MCP 2026-07-28 and the older versions from 2024-11-05 on, over stdio only.

## What is counted

Four engines, because the four problems differ:

- **Highline**: energy balance between two moments of rest. The person falls from standing or from the top of a bounce and stops at the lowest point. The leash ring slides along the webbing with friction 0.1. Between line and person stand the leash of dynamic rope and the body as a spring of 40 kN/m. Half the weight of the line moves with the person. On lines from 150 m the effects of waves and air are added by formulas fitted to a separate time-stepping model.
- **Rope jumping**: every rope is a chain of masses in 3D, stepped through time. It has pulleys with friction (efficiency 0.85 at 180°, see below), redirects, loss of energy in the rope on unloading, air on the body and the ropes, wind, and tracking in the air.
- **Zipline**: the cable finds its balance at each place of the trolley, and the ride is stepped through time with air, rolling, brake and swing. A term for the waves is added to the tension.
- **Rope access**: static balance of straight stretching ropes, with pulley friction for hauling and lowering. The peak when one system fails comes from an energy balance.

Pulley efficiency, one rule for every model: the efficiency η is given for a 180° turn of the rope, the way makers measure it (Petzl: a 1:1 redirect, 100 kg lifted at 1.5 m/min, efficiency = load / pull; RopeLab: 180°, 100 kg, 11 mm rope, efficiency = √(lowering / raising)). EN 12278 does not test efficiency. A wheel loses in its axle by the force on it, T₁ − T₂ = c·|T⃗₁ + T⃗₂| with c = (1 − η)/(1 + η): η at 180°, nothing for a straight rope; what is left behind it at a turn θ is k = [(1 − c²cos θ) − √((1 − c²cos θ)² − (1 − c²)²)] / (1 − c²). A carabiner, a fixed surface, follows Euler, k = η^(θ/π). A descender (an I'D S or any other) is always taken as at 180°, whatever the angle; today only the rope access haul systems have one (the 3:1 through an I'D S, 0.33). Test: `test/efficiency.js`. For η 0.85: k is 0.9396 at 45°, 0.8914 at 90°, 0.8606 at 135°. Before 0.4.0 rope jumping used Euler with 0.85 per full turn (0.92 at 180°).

Shared assumptions: g 9.81 m/s², air 1.2 kg/m³, drag area of a falling person 0.7 m², drag coefficient of a rope 1.2, leash 1.5 m. They are in [model/phys.js](model/phys.js) with their reasons.

## What is not counted

- Knots, sewn loops, connectors, edges, ageing and wet ropes. `strengthRatio` is that of a new webbing without knots. The zipline is the exception: `endStrength_pct`.
- Anchors that give way. All anchors are rigid.
- Highline: wind is only a separate number (`wind.extraAnchor_kN`) for a steady 10 m/s, and it matters from 200 m. The energy of the broken main is left out. In the time-stepping model it changed the peak by −15 to +11 %.
- Rope jumping: turning and spinning of the body, uneven ground and wall, gusts. The loss of energy in static ropes is an estimate. Makers do not publish the strength of dynamic ropes, so 17 to 20 kN is an estimate too.
- Zipline: heating of the rope, wear, anchors with counterweights. The numbers for rolling are calculated, not measured.
- Rope access: weight and sag of the ropes, and swinging. On a slack rope the force comes out too high.

## Comparison with measurements

**Highline.** 61 forces at the anchor, 33 on the leash and 11 depths from eleven published sources (listed in [DATA.md](DATA.md#measurements)). Each case was counted with the leash and height of the test.

| | Anchor | Leash | Depth |
|---|---|---|---|
| Measurements | 61 | 33 | 11 |
| Mean error of the model, published stiffness | 21 % | 25 % | 13 % |
| Measured more than the upper number (`max`) | 23 | 6 | 7 |
| Measured more than `withMargin` | 1 | 2 | 0 |
| Largest measured / upper number | 1.47 | 2.15 | 1.32 |

The margin was chosen on these same tests, so they do not prove it independently. The calculator did this comparison with the curves of the individual webbings, which are not in this repository. Part of the tests did not publish everything, and the missing values were assumed. The stiffness for standing (1.5 to 2.5 times) was fitted to measurements; the cause is not known.

**Rope jumping.** No measured loads were found. Compared with the calculations of others:

| | This model | Other |
|---|---|---|
| Horizontal bases 80 m, offset 40 / 30 / 20 / 10 m (article "Нагрузка и рывки") | 2.63 / 4.65 / 5.84 / 7.01 g | 2.7 / 4.4 / 5.7 / 6.4 g |
| Straight double rope 78 m, 50 / 70 / 100 kg (Seregin's book) | 5.25 / 4.83 / 4.10 g | 5.45 / 4.80 / 4.23 g |

Tracking without a rope was fitted to GPS tracks of 55 BASE jumps.

**Zipline and rope access.** A person in the middle of 25 m of 11 mm static rope at 3 kN (bergundsteigen 3/05): measured sag about 1.5 m and 3.3 kN, model 1.41 m and 3.53 kN. At 1 kN of tension the model is stiffer: 2.15 kN against 1.6. The speeds published for three large ziplines came out within a third; the pose, wind and tension there are unknown.

**Tests.** `npm test` counts the reference values of the calculator with its tolerances, 80 random highlines that must agree with the calculator to nine digits, and the unit tests of the engines (balances of forces, energy, formulas with a known answer). They show that the code does what the model says. They do not show that the model is right.

## Sources

Ropes and webbings are in [DATA.md](DATA.md), with what was left out and why. The rest:

- Dynamic ropes under a jerk: U. Leuthäusser, 2017 (Edelrid Cobra 10.3, Beal Joker 9.1).
- Free fall and jumps: A. Seregin, [«Физические основы теории роупджампинга»](https://risk.ru/blog/217097), 2019; timed long rope jumps; the BASE freefall chart (base-book.com); public GPS tracks on [skyderby.io](https://skyderby.io/tracks).
- Pulleys: [RopeLab](https://www.ropelab.com.au/pulley-efficiency/); Petzl [Tandem Speed](https://www.petzl.com/CA/en/Operators/Pulleys/TANDEM-SPEED), [TRAC](https://www.petzl.com/US/en/Operators/Pulleys/TRAC-GUIDE-LT).
- Zipline: Vladić et al., [Acta Technica Corviniensis](https://acta.fih.upt.ro/pdf/2020-1/ACTA-2020-1-03.pdf), 2020; safety factor 5: [WorkSafe Queensland](https://www.worksafe.qld.gov.au/news-and-events/alerts/workplace-health-and-safety-alerts/2019/safety-alert-zip-line-terminations); [sag and slope](https://www.ziplinegear.com/blogs/engineering-and-design/zipline-slope-sag-guide); brakes: [zipSTOP](https://headrushtech.com/zipstop-speed). EN 15567 was not read, and of the ACCT standard only a draft.
- Tensioned ropes: [Petzl](https://www.petzl.com/INT/en/Professional/Tensioning-a-tyrolean-with-MAESTRO--I-D--RIG); bergundsteigen 3/05; ICOP, annex L (from lecture notes, not from the original).

Limits such as 6 g, 7 times the strength of a rope or 1 m of room are choices of the author of the calculator. They only decide which remarks appear.

## Where the code comes from

The calculator itself is developed in another repository, `highline-calc`, which is not public. The physics is changed there and copied here:

- `model/` is a copy. Do not edit it: CI compares every file with the checksums in [model/SOURCE.json](model/SOURCE.json), where the source commit is recorded too, and whether it had uncommitted changes. The comments inside are the author's own notes, partly about files that are not here.
- `src/` is the interface around it: names, units, checks. No physics. `mcp/` is the server on top of it. Node can load `src/index.js` without the build; it then puts the few names the engines share (`RJE`, `RJ_LANG` and others) among the globals, which `dist/` keeps to itself.
- `dist/` and `schema/` are built from the two.

```
node tools/sync.js [path to highline-calc]   copy the model again
node tools/build.js                          build dist/ and schema/
npm test                                     two to four minutes on eight cores
```

A fix for a formula is welcome as an issue with a counterexample. It has to go into the calculator first.

## Licence

The code is under the [MIT licence](LICENSE): use it as you like and keep the notice. The author's own data are under [CC BY 4.0](LICENSE-DATA.md): use them and name the source. Both come without any warranty.

## По-русски

> [!CAUTION]
> **Это оценка, а не средство обеспечения безопасности.** Числа могут ошибаться на треть и больше в обе стороны, даже если всё введено верно. В опубликованных замерах хайлайна одна сила оказалась вдвое больше верхнего числа модели. Замеров нагрузок в роупджампинге не нашлось совсем, эта часть сверена только с чужими расчётами. Не решайте по этим числам, безопасна ли навеска: они не заменяют динамометр, пробный сброс груза и опытного человека на месте.

Здесь физическая модель высотного калькулятора: хайлайн, роупджампинг, троллей и промальп. Это один файл JavaScript без зависимостей, он работает в Node и в браузере. На входе и на выходе простой JSON, единицы измерения стоят в названиях полей. Описание каждого поля лежит в [schema/](schema), примеры выше.

**Что считает.** Хайлайн: силы на анкерах и на человеке, глубину провиса стоя, при срыве на лиш и при обрыве мейна. Роупджампинг: прыжок во времени для семи систем, с обрывами, запасом до земли и возвратом к стене. Троллей: поездку, скорость, торможение, натяжение троса. Промальп: натяжение верёвок, усилие на выборку и выдачу, обрыв одного контура.

**Для нейросетей.** В [mcp/server.js](mcp/server.js) лежит небольшой сервер MCP: Claude и другие помощники вызывают через него те же расчёты. Файлов он не читает и в сеть не ходит. Как подключить, написано [выше](#mcp-server).

**Чего не считает.** Узлы, соединения, перегибы, старые и мокрые верёвки, податливость анкеров, вращение тела, порывы ветра.

**Сверка с замерами.** Для хайлайна взят 61 замер на анкере, 33 на лише и 11 по глубине. Средняя ошибка 21, 25 и 13 %. Верхнее число с запасом (`withMargin`) превышено в одном случае из 61 на анкере и в двух из 33 на лише. Запас подобран по этим же замерам, независимого подтверждения у него нет.

**Источник правды** — калькулятор `highline-calc`. Физика меняется там и копируется сюда скриптом `tools/sync.js`; из какого коммита она взята, записано в [model/SOURCE.json](model/SOURCE.json). Тексты замечаний есть на русском: `lang: "ru"`.

**Материалы.** Встроены средние кривые: по видам строп (`avg:flat`, `avg:soft` и другие) и по волокну (`avg:nylon`, `avg:polyester` и другие), по 2–22 моделям. Для настоящей линии возьмите таблицу своей стропы и передайте её в `materials`. Откуда взяты числа, описано в [DATA.md](DATA.md).

**Лицензия.** Код под [MIT](LICENSE), собственные данные под [CC BY 4.0](LICENSE-DATA.md). Без каких-либо гарантий.
