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
