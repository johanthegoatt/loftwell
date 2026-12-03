"use strict";
const test = require("node:test");
const assert = require("node:assert");
const L = require("../src/core.js");

test("toM converts units and keeps metres", () => {
  assert.strictEqual(L.toM(5, "m"), 5);
  assert.ok(Math.abs(L.toM(300, "cm") - 3) < 1e-9);
  assert.ok(Number.isNaN(L.toM("", "m")));
});

test("coverageFor gives the standard roll coverages", () => {
  assert.strictEqual(L.coverageFor(100), 8.0);
  assert.strictEqual(L.coverageFor(170), 5.6);
  assert.strictEqual(L.coverageFor(200), 4.7);
  // An odd thickness interpolates to a sensible positive coverage.
  assert.ok(L.coverageFor(120) > L.coverageFor(170));
});

test("uValue falls as the wool gets thicker", () => {
  const bare = L.uValue(0, 0.044);
  const some = L.uValue(100, 0.044);
  const full = L.uValue(270, 0.044);
  assert.ok(bare > some && some > full);
  // 270 mm of 0.044 wool lands near the Part L 0.16 target.
  assert.ok(Math.abs(full - 0.16) < 0.03);
});

test("plan returns null without an area", () => {
  assert.strictEqual(L.plan({}), null);
  assert.strictEqual(L.plan({ length: "5" }), null);
});

test("plan tops a bare loft up to the recommended depth", () => {
  const r = L.plan({ length: "8", width: "6", unit: "m", existingMm: "0", rollMm: "170" });
  assert.strictEqual(r.areaM2, 48);
  assert.strictEqual(r.targetMm, 270);
  assert.strictEqual(r.topUpMm, 270);
  assert.strictEqual(r.done, false);
  // 270 mm in 170 mm rolls = 2 layers; 48 m2 / 5.6 = 9 rolls per layer.
  assert.strictEqual(r.layers, 2);
  assert.strictEqual(r.rollsPerLayer, 9);
  assert.strictEqual(r.rolls, 18);
});

test("plan splits the laying between and over the joists", () => {
  // 0 existing, 100 mm joists, 270 target: 100 between, 170 over.
  const r = L.plan({ area: "48", unit: "m", existingMm: "0", joistMm: "100" });
  assert.strictEqual(r.betweenMm, 100);
  assert.strictEqual(r.overMm, 170);
});

test("plan tops up an existing layer, not from scratch", () => {
  // 120 mm already down, target 270: only 150 mm to add, all over the joists.
  const r = L.plan({ area: "48", unit: "m", existingMm: "120", joistMm: "100", rollMm: "170" });
  assert.strictEqual(r.topUpMm, 150);
  assert.strictEqual(r.betweenMm, 0);   // joists already full
  assert.strictEqual(r.overMm, 150);
  assert.strictEqual(r.layers, 1);
});

test("plan says when the loft already meets the depth", () => {
  const r = L.plan({ area: "48", unit: "m", existingMm: "300" });
  assert.strictEqual(r.done, true);
  assert.strictEqual(r.topUpMm, 0);
  assert.strictEqual(r.rolls, 0);
});

test("plan reports the heat-loss cut and the Part L check", () => {
  const r = L.plan({ area: "48", unit: "m", existingMm: "0" });
  assert.ok(r.uBefore > r.uAfter);
  assert.ok(r.lossCutPct > 50);        // bare to 270 mm is a big cut
  assert.strictEqual(r.meetsPartL, true);
});

test("a deeper existing layer leaves less to add", () => {
  const thin = L.plan({ area: "48", unit: "m", existingMm: "50" });
  const thick = L.plan({ area: "48", unit: "m", existingMm: "200" });
  assert.ok(thin.topUpMm > thick.topUpMm);
  assert.ok(thin.rolls >= thick.rolls);
});

test("boarding raises the boards clear of the insulation with loft legs", () => {
  const b = L.boarding(270, 100, 0.044);
  assert.strictEqual(b.needsLegs, true);
  assert.strictEqual(b.legHeightMm, 200); // 270 + 25 gap over a 100 mm joist, to a tidy size
  assert.strictEqual(b.flatInsulMm, 100); // flat boarding keeps only the joist depth
  assert.ok(b.uFlat > b.uRaised);         // crushing the wool loses heat
  assert.ok(b.extraLossPct > 100);        // boarding flat more than doubles the loss
});

test("no legs are needed when the joists already stand over the insulation", () => {
  const b = L.boarding(270, 300, 0.044);
  assert.strictEqual(b.needsLegs, false);
  assert.strictEqual(b.legHeightMm, 0);
  assert.strictEqual(b.flatInsulMm, 270);
  assert.strictEqual(b.uFlat, b.uRaised);
  assert.strictEqual(b.extraLossPct, 0);
});

test("plan carries the boarding figures through", () => {
  const r = L.plan({ area: "48", unit: "m", existingMm: "0", joistMm: "100", board: "1" });
  assert.strictEqual(r.wantBoard, true);
  assert.strictEqual(r.legHeightMm, 200);
  assert.strictEqual(r.flatInsulMm, 100);
  assert.ok(r.uBoardFlat > r.uBoardRaised);
});

test("eaves ventilation: a 50mm air gap, 10mm vent for a normal pitch, trays per bay", () => {
  const e = L.eavesVent({ length: 8, width: 6, unit: "m" });
  assert.strictEqual(e.haveDims, true);
  assert.strictEqual(e.eavesRunM, 16);          // two 8 m sides
  assert.strictEqual(e.airGapMm, 50);
  assert.strictEqual(e.ventGapMm, 10);
  assert.strictEqual(e.shallow, false);
  assert.strictEqual(e.rafterTrays, 27);        // ceil(16000 / 600)
});

test("eaves ventilation: a shallow roof needs a 25mm vent gap", () => {
  assert.strictEqual(L.eavesVent({ length: 8, width: 6, unit: "m", shallowRoof: true }).ventGapMm, 25);
  assert.strictEqual(L.eavesVent({ length: 8, width: 6, unit: "m", pitch: 10 }).ventGapMm, 25);
  assert.strictEqual(L.eavesVent({ length: 8, width: 6, unit: "m", pitch: 30 }).ventGapMm, 10);
});

test("eaves ventilation: no dimensions means the guidance still comes back without metres", () => {
  const e = L.eavesVent({ area: 48, unit: "m" });
  assert.strictEqual(e.haveDims, false);
  assert.strictEqual(e.eavesRunM, 0);
  assert.strictEqual(e.airGapMm, 50);
});

test("coldLoftKit: lag the pipes and jacket the tank once the loft runs cold", () => {
  const k = L.coldLoftKit({ pipeRunM: 6 });
  assert.strictEqual(k.jacketTank, true);
  assert.strictEqual(k.noInsulationUnderTank, true);
  assert.strictEqual(k.pipeRunM, 6);
  assert.strictEqual(k.laggingLengths, 6);   // 1 m lengths
  assert.strictEqual(k.laggingLengthM, 1);
});

test("coldLoftKit: no pipe run still gives the tank advice, zero lagging", () => {
  const k = L.coldLoftKit({});
  assert.strictEqual(k.laggingLengths, 0);
  assert.strictEqual(k.pipeRunM, 0);
  assert.strictEqual(k.jacketTank, true);
});

test("coldLoftKit: a part-metre run rounds up to a whole length", () => {
  assert.strictEqual(L.coldLoftKit({ pipeRunM: 4.2 }).laggingLengths, 5);
});
