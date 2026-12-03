// Loftwell core: how much loft insulation to buy to reach the recommended
// depth, how to lay it, and how much it cuts the heat lost through the roof.
// No DOM in here, so the same file runs in the page and under `node --test`.
//
// The idea in plain terms. Heat rises, so an uninsulated loft is where a lot of
// a home's warmth escapes. Mineral-wool loft roll slows that down, and the
// thicker the layer the slower the loss, up to a point of diminishing returns.
// The current recommendation is about 270 mm of mineral wool at ceiling level.
// If there's already some down, you top it up to 270 rather than start again.
//
// Three steps:
//   1) The top-up. 270 mm (the recommended depth) less whatever's already
//      there is the depth to add. If it's already at or over 270, you're done.
//   2) How to lay it. The first layer goes between the ceiling joists; once
//      that's full to the top of the joists, the rest goes over the joists at
//      right angles, so the timber is covered too (bare joists are a cold
//      bridge). So the build is "so much between, so much over".
//   3) The rolls. Loft roll is sold by how much floor one roll covers at its
//      thickness, so the rolls are the area over that coverage, times the
//      number of layers the top-up takes at the roll you're buying.
//
// It also works out the U-value (how much heat gets through per square metre
// per degree) before and after, from the depth and the wool's conductivity,
// and the drop in roof heat loss. The 270 mm figure and the two-layer method
// follow the Energy Saving Trust and the National Insulation Association; the
// 0.16 W/m2K benchmark is the Building Regs Part L target for an insulated
// roof. Conductivity, coverage and the target are all inputs you can edit.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Loftwell = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var FT = 0.3048, YD = 0.9144;
  var TO_M = { m: 1, cm: 0.01, mm: 0.001, ft: FT, yd: YD };

  function num(v) {
    var n = typeof v === "number" ? v : parseFloat(String(v == null ? "" : v).replace(",", "."));
    return isFinite(n) ? n : NaN;
  }
  function toM(value, unit) {
    var n = num(value), k = TO_M[unit];
    if (!isFinite(n) || !k) return NaN;
    return n * k;
  }
  function round1(x) { return Math.round(x * 10) / 10; }
  function round2(x) { return Math.round(x * 100) / 100; }
  function round3(x) { return Math.round(x * 1000) / 1000; }

  // The recommended finished depth, in mm. 270 mm of mineral wool is the figure
  // the Energy Saving Trust and the insulation trade quote for a loft.
  var TARGET_MM = 270;
  // Mineral (glass) wool conductivity, W per metre per kelvin. Typical 0.040-0.044.
  var LAMBDA = 0.044;
  // The fixed resistances of the ceiling build and the air surfaces, m2K/W,
  // everything but the insulation itself. A rough but standard allowance.
  var R_OTHER = 0.18;
  // The Building Regs Part L benchmark U-value for an insulated roof.
  var PART_L_U = 0.16;

  // Typical coverage of one loft roll (m2 of floor) by its thickness in mm.
  // Manufacturer figures vary a little; these are mid-range and editable.
  var ROLL_COVERAGE = { 100: 8.0, 150: 6.0, 170: 5.6, 200: 4.7 };
  function coverageFor(thicknessMm) {
    var t = num(thicknessMm);
    if (ROLL_COVERAGE[t]) return ROLL_COVERAGE[t];
    // Interpolate: coverage is roughly inversely proportional to thickness
    // (a roll is a fixed volume), anchored on the 170 mm figure.
    return t > 0 ? round1(ROLL_COVERAGE[170] * 170 / t) : ROLL_COVERAGE[170];
  }

  // U-value of the ceiling with a given insulation depth (mm) of wool.
  function uValue(depthMm, lambda) {
    var d = num(depthMm); if (!(d >= 0)) d = 0;
    var lam = num(lambda) > 0 ? num(lambda) : LAMBDA;
    var rInsul = (d / 1000) / lam;
    return 1 / (R_OTHER + rInsul);
  }

  // Boarding the loft for storage. The trap is that the joists are shallower
  // than the insulation (a joist is often ~100 mm, the insulation 270 mm), so
  // laying boards straight onto the joists squashes the wool down to the joist
  // depth and crushed wool stops insulating, so you throw away most of the
  // depth you just paid for. The fix the insulation trade and the Energy Saving
  // Trust point to is raised loft boarding: plastic legs that stand on the
  // joists and lift the boards above the full insulation depth, so the wool
  // keeps its loft and the boards still bear on something solid.
  //
  // This works out how tall those legs need to be (the insulation depth over
  // the joist top, rounded up to a tidy size), and shows the heat penalty of
  // boarding flat instead: the insulation squashed to the joist depth, with the
  // worse U-value that leaves. A small air gap over the wool is kept so the
  // boards don't ride on it and press it down.
  var BOARD_GAP_MM = 25; // clearance kept above the wool under the boards
  function boarding(targetMm, joistMm, lambda) {
    var t = num(targetMm) > 0 ? num(targetMm) : TARGET_MM;
    var j = num(joistMm) > 0 ? num(joistMm) : 100;
    var lam = num(lambda) > 0 ? num(lambda) : LAMBDA;

    // Legs lift the board to the insulation top plus a clearance gap. If the
    // joists already stand proud of the insulation, no legs are needed.
    var raiseRaw = Math.max(0, t + BOARD_GAP_MM - j);
    var legHeightMm = raiseRaw > 0 ? Math.ceil(raiseRaw / 10) * 10 : 0;

    // Flat boarding keeps only the joist depth of wool (the rest is crushed).
    var flatInsulMm = Math.min(t, j);
    var uFlat = uValue(flatInsulMm, lam);
    var uRaised = uValue(t, lam);

    return {
      legHeightMm: legHeightMm,
      needsLegs: legHeightMm > 0,
      flatInsulMm: Math.round(flatInsulMm),
      uFlat: round2(uFlat),
      uRaised: round2(uRaised),
      extraLossPct: uRaised > 0 ? Math.round((uFlat / uRaised - 1) * 100) : 0
    };
  }

  // Area from a length and width, or a ready area, in square metres.
  function areaFromInput(input, unit) {
    if (input.area != null && String(input.area) !== "") {
      var a = num(input.area);
      var f = toM(1, unit);
      if (a > 0 && isFinite(f)) return a * f * f;
    }
    var l = toM(input.length, unit), w = toM(input.width, unit);
    if (l > 0 && w > 0) return l * w;
    return NaN;
  }

  // Eaves ventilation. Topping the insulation right out to the eaves can push
  // the wool into the gap over the wall plate and block the airflow that keeps a
  // cold loft dry. Warm, damp air from the house then condenses on the cold
  // underside of the roof and the timbers get wet. BS 5250 and NHBC want a clear
  // air path at the eaves: hold the insulation back with eaves (rafter) trays so
  // there's at least a 50 mm gap above it, and vent the eaves along both sides.
  // A pitch of 15 degrees or more needs ventilation equal to a continuous 10 mm
  // gap; a shallower roof needs 25 mm. Trays go in every rafter bay (~600 mm).
  var EAVES = { airGapMm: 50, ventSteepMm: 10, ventShallowMm: 25, pitchBreak: 15, bayMm: 600 };

  function eavesVent(input) {
    input = input || {};
    var unit = TO_M[input.unit] ? input.unit : "m";
    var l = toM(input.length, unit), w = toM(input.width, unit);
    var shallow = !!input.shallowRoof;
    if (num(input.pitch) > 0) shallow = num(input.pitch) < EAVES.pitchBreak;
    var haveDims = l > 0 && w > 0;
    var eavesRunM = haveDims ? Math.max(l, w) * 2 : 0; // both sides under the slopes
    var trays = haveDims ? Math.ceil(eavesRunM * 1000 / EAVES.bayMm) : 0;
    return {
      haveDims: haveDims,
      eavesRunM: round1(eavesRunM),
      airGapMm: EAVES.airGapMm,
      ventGapMm: shallow ? EAVES.ventShallowMm : EAVES.ventSteepMm,
      shallow: shallow,
      rafterTrays: trays,
      bayMm: EAVES.bayMm
    };
  }

  // The cold side of insulating a loft. Once the wool is down, the house heat
  // that used to leak up and warm the loft stays below it, so the loft runs
  // colder — and any cold water tank or pipes up there are now at more risk of
  // freezing. So lag the pipes and jacket the tank, and leave the wool OUT from
  // directly under the tank, so a little house heat still rises to keep it above
  // freezing. (Energy Saving Trust.) Pipe lagging is sold in 1 m lengths; given
  // the pipe run this counts the lengths to buy.
  var LAGGING_LENGTH_M = 1;

  function coldLoftKit(opts) {
    opts = opts || {};
    var pipeM = num(opts.pipeRunM);
    var hasPipe = pipeM > 0;
    return {
      jacketTank: true,
      noInsulationUnderTank: true,
      pipeRunM: hasPipe ? round1(pipeM) : 0,
      laggingLengths: hasPipe ? Math.ceil(pipeM / LAGGING_LENGTH_M - 1e-9) : 0,
      laggingLengthM: LAGGING_LENGTH_M
    };
  }

  // The whole plan. Everything arrives as strings from the form.
  function plan(input) {
    input = input || {};
    var unit = TO_M[input.unit] ? input.unit : "m";

    var areaM2 = areaFromInput(input, unit);
    if (!(areaM2 > 0)) return null;

    var existing = num(input.existingMm);
    if (!(existing >= 0)) existing = 0;
    var target = num(input.targetMm);
    if (!(target > 0)) target = TARGET_MM;
    var joist = num(input.joistMm);
    if (!(joist > 0)) joist = 100;
    var lambda = num(input.lambda) > 0 ? num(input.lambda) : LAMBDA;

    var topUp = Math.max(0, target - existing);
    var done = topUp <= 0;

    // Laying: fill between the joists first (up to the joist depth), then lay
    // the rest over the joists crosswise to cover the timber.
    var betweenToFill = Math.max(0, Math.min(topUp, joist - existing));
    var overJoists = Math.max(0, topUp - betweenToFill);

    // Rolls: the depth to add takes this many layers of the roll you're buying,
    // and each layer is the area over the roll's coverage.
    var rollMm = num(input.rollMm) > 0 ? num(input.rollMm) : (topUp >= 170 ? 170 : 100);
    var coverage = num(input.coverage) > 0 ? num(input.coverage) : coverageFor(rollMm);
    var layers = done ? 0 : Math.max(1, Math.ceil(topUp / rollMm - 1e-9));
    var rollsPerLayer = Math.ceil(areaM2 / coverage - 1e-9);
    var rolls = done ? 0 : rollsPerLayer * layers;
    var boughtDepth = layers * rollMm;

    // Heat loss: U-value before and after, and the drop in loss through the roof.
    var uBefore = uValue(existing, lambda);
    var uAfter = uValue(Math.max(existing, target), lambda);
    var lossCut = uBefore > 0 ? Math.round((1 - uAfter / uBefore) * 100) : 0;

    // Boarding the loft for storage, when asked for: the raised-leg height and
    // the heat penalty of boarding flat on the joists instead.
    var wantBoard = !!input.board;
    var board = boarding(target, joist, lambda);

    return {
      wantBoard: wantBoard,
      legHeightMm: board.legHeightMm,
      needsLegs: board.needsLegs,
      flatInsulMm: board.flatInsulMm,
      uBoardFlat: board.uFlat,
      uBoardRaised: board.uRaised,
      boardExtraLossPct: board.extraLossPct,
      unit: unit,
      areaM2: round2(areaM2),
      existingMm: Math.round(existing),
      targetMm: Math.round(target),
      joistMm: Math.round(joist),
      lambda: round3(lambda),
      topUpMm: Math.round(topUp),
      done: done,
      betweenMm: Math.round(betweenToFill),
      overMm: Math.round(overJoists),
      rollMm: Math.round(rollMm),
      coverage: round1(coverage),
      layers: layers,
      rollsPerLayer: rollsPerLayer,
      rolls: rolls,
      boughtDepthMm: Math.round(boughtDepth),
      uBefore: round2(uBefore),
      uAfter: round2(uAfter),
      lossCutPct: lossCut,
      partLU: PART_L_U,
      meetsPartL: uAfter <= PART_L_U + 1e-9
    };
  }

  return {
    toM: toM,
    coverageFor: coverageFor,
    uValue: uValue,
    boarding: boarding,
    eavesVent: eavesVent,
    coldLoftKit: coldLoftKit,
    areaFromInput: areaFromInput,
    plan: plan,
    EAVES: EAVES,
    TARGET_MM: TARGET_MM,
    LAMBDA: LAMBDA,
    PART_L_U: PART_L_U,
    ROLL_COVERAGE: ROLL_COVERAGE
  };
});
