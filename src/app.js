// Loftwell page glue: read the form, run the engine in core.js, show the rolls
// to buy and how to lay them, draw a to-scale section through the loft floor
// with the existing and new insulation, keep a share link in the URL, and tell
// Woolly what's happening. The sums all live in core.js.
(function () {
  "use strict";
  var L = window.Loftwell;
  var $ = function (id) { return document.getElementById(id); };
  var ids = ["length", "width", "unit", "existing", "target", "joist", "roll", "coverage", "board", "shallowRoof", "coldLoft", "pipeRun"];
  var el = {};
  ids.forEach(function (id) { el[id] = $(id); });
  var out = $("out");

  function readState() {
    var s = {};
    ids.forEach(function (id) {
      s[id] = el[id].type === "checkbox" ? (el[id].checked ? "1" : "") : el[id].value;
    });
    return s;
  }

  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]; }); }

  // A section through the loft floor: the ceiling joists, the wool already
  // between them, and the new layer laid over the top, drawn to scale against a
  // depth ruler up to the recommended target.
  function drawSection(r) {
    var vw = 320, vh = 200, pad = 18;
    var floorY = vh - 34;                 // top of the ceiling/joist line
    var maxMm = Math.max(r.targetMm, r.existingMm, r.joistMm) * 1.1;
    var scale = (floorY - pad) / maxMm;   // px per mm
    function y(mm) { return floorY - mm * scale; }
    var x0 = pad + 36, x1 = vw - pad;
    var g = ['<svg class="plan" viewBox="0 0 ' + vw + ' ' + vh + '" role="img" aria-label="Section through the loft: ' + r.existingMm + ' mm of insulation now, topped up to ' + r.targetMm + ' mm">'];

    // target line
    g.push('<line x1="' + x0 + '" y1="' + y(r.targetMm).toFixed(1) + '" x2="' + x1 + '" y2="' + y(r.targetMm).toFixed(1) + '" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 3"/>');
    g.push('<text x="' + x1 + '" y="' + (y(r.targetMm) - 4).toFixed(1) + '" text-anchor="end" font-size="10" fill="var(--accent)">' + r.targetMm + ' mm target</text>');

    // new layer over the joists (from existing up to target), crosshatched
    if (r.topUpMm > 0) {
      g.push('<rect x="' + x0 + '" y="' + y(r.targetMm).toFixed(1) + '" width="' + (x1 - x0) + '" height="' + ((y(Math.max(r.existingMm, r.joistMm)) - y(r.targetMm))).toFixed(1) + '" fill="var(--new)" opacity="0.55"/>');
    }
    // existing wool between joists
    if (r.existingMm > 0) {
      g.push('<rect x="' + x0 + '" y="' + y(r.existingMm).toFixed(1) + '" width="' + (x1 - x0) + '" height="' + (floorY - y(r.existingMm)).toFixed(1) + '" fill="var(--old)" opacity="0.6"/>');
    }
    // joists: upright timbers sitting on the ceiling line
    var jY = y(r.joistMm);
    for (var jx = x0 + 18; jx < x1 - 8; jx += 56) {
      g.push('<rect x="' + jx + '" y="' + jY.toFixed(1) + '" width="12" height="' + (floorY - jY).toFixed(1) + '" fill="var(--joist)"/>');
    }
    // ceiling line
    g.push('<line x1="' + pad + '" y1="' + floorY + '" x2="' + x1 + '" y2="' + floorY + '" stroke="var(--ink)" stroke-width="2"/>');
    g.push('<text x="' + pad + '" y="' + (floorY + 16) + '" font-size="10" fill="var(--muted)">ceiling below</text>');
    g.push('</svg>');
    return g.join("");
  }

  // A bar showing how far the existing depth is toward the target.
  function meter(r) {
    var pct = Math.max(2, Math.min(100, Math.round((r.existingMm / r.targetMm) * 100)));
    return '<div class="meter" role="img" aria-label="' + pct + ' percent of the recommended depth"><span style="width:' + pct + '%" class="' + (r.done ? "full" : "") + '"></span></div>';
  }

  function render(r, eaves, kit) {
    if (!r) {
      out.innerHTML = "";
      window.Woolly && window.Woolly.context("start");
      return;
    }

    var cards = r.done
      ? [
          ["already there", r.existingMm + " mm", "at or over the " + r.targetMm + " mm recommended"],
          ["U-value", r.uAfter, "W/m²K through the ceiling"],
          ["Part L", r.meetsPartL ? "met" : "not yet", "0.16 W/m²K benchmark"],
          ["loft floor", r.areaM2 + " m²", "area to cover"]
        ]
      : [
          ["rolls to buy", r.rolls, r.layers + " layer" + (r.layers > 1 ? "s" : "") + " of " + r.rollMm + " mm, " + r.coverage + " m² each"],
          ["top-up", r.topUpMm + " mm", "from " + r.existingMm + " mm up to " + r.targetMm + " mm"],
          ["heat loss", "-" + r.lossCutPct + "%", "through the roof vs now"],
          ["loft floor", r.areaM2 + " m²", "area to cover"]
        ];
    var cardHtml = cards.map(function (c) {
      return '<div class="card"><div class="n">' + esc(c[1]) + '</div><div class="k">' + esc(c[0]) + '</div><div class="x">' + esc(c[2]) + '</div></div>';
    }).join("");

    var notes = [];
    if (r.done) {
      notes.push('<div class="note good"><b>You\'re there:</b> ' + r.existingMm + ' mm already meets the ' + r.targetMm + ' mm recommended depth, so there\'s nothing to add. The ceiling loses about ' + r.uAfter + ' W/m²K, within the 0.16 Part L benchmark. Just keep it dry and don\'t squash it.</div>' + meter(r));
    } else {
      notes.push('<div class="note"><b>How full now:</b> ' + r.existingMm + ' mm of the ' + r.targetMm + ' mm recommended.</div>' + meter(r));
      notes.push('<div class="note good"><b>How to lay it:</b> ' +
        (r.betweenMm > 0 ? r.betweenMm + ' mm between the joists first, then ' + r.overMm + ' mm over the joists at right angles' : 'the joists are already full, so lay all ' + r.overMm + ' mm over them at right angles') +
        '. Crossing the second layer over the joists covers the timber, which would otherwise be a cold line. Don\'t block the eaves vents or squash the wool, which thins it and loses the point.</div>');
      notes.push('<div class="note"><b>Heat loss:</b> this takes the ceiling from about ' + r.uBefore + ' to ' + r.uAfter + ' W/m²K, roughly a ' + r.lossCutPct + '% cut in the heat lost through the roof' + (r.meetsPartL ? ', meeting the 0.16 Part L benchmark' : '') + '.</div>');
      if (r.boughtDepthMm > r.topUpMm + 5) {
        notes.push('<div class="note"><b>Note:</b> ' + r.layers + ' layers of ' + r.rollMm + ' mm roll comes to ' + r.boughtDepthMm + ' mm, a little over the ' + r.topUpMm + ' mm needed. A thicker roll or a 100 mm plus a 170 mm layer can land closer to 270 mm.</div>');
      }
    }

    if (eaves) {
      var ventTxt = '<div class="note warn"><b>Keep the eaves clear:</b> don\'t push the wool into the gap over the wall plate — ' +
        'that blocks the airflow that keeps a cold loft dry, and warm damp air then condenses on the roof and wets the timbers. ' +
        'Hold it back with eaves (rafter) trays so there\'s a ' + eaves.airGapMm + ' mm air gap above the insulation, and vent the eaves ' +
        'to a continuous ' + eaves.ventGapMm + ' mm gap' + (eaves.shallow ? ' (a shallow roof needs the bigger 25 mm)' : '') + '.';
      if (eaves.haveDims) {
        ventTxt += ' That\'s about <b>' + eaves.eavesRunM + ' m</b> of eaves along both sides, roughly <b>' + eaves.rafterTrays + '</b> trays at ' + eaves.bayMm + ' mm centres.';
      }
      ventTxt += ' (BS 5250 / NHBC.)</div>';
      notes.push(ventTxt);
    }

    if (kit) {
      var kitTxt = '<div class="note warn"><b>Tank and pipes up here:</b> once the loft\'s insulated it runs colder, so the cold water tank and any pipes can freeze. ' +
        'Jacket the tank and lag the pipes' + (kit.laggingLengths > 0 ? ' — about <b>' + kit.laggingLengths + '</b> lengths of ' + kit.laggingLengthM + ' m foam lagging for the ' + kit.pipeRunM + ' m run' : '') + ', ' +
        'and leave the wool <b>out from directly under the tank</b> so a little house heat still rises to keep it above freezing. (Energy Saving Trust.)</div>';
      notes.push(kitTxt);
    }

    if (r.wantBoard) {
      if (r.needsLegs) {
        notes.push('<div class="note warn"><b>Boarding for storage:</b> don\'t lay boards straight onto the ' + r.joistMm + ' mm joists — that squashes the wool down to ' + r.flatInsulMm + ' mm, taking the ceiling from about ' + r.uBoardRaised + ' back up to ' + r.uBoardFlat + ' W/m²K (roughly ' + r.boardExtraLossPct + '% more heat through the boarded part). Stand the boards on raised loft legs about <b>' + r.legHeightMm + ' mm</b> tall so they clear the full ' + r.targetMm + ' mm of insulation, with a small air gap, and the wool keeps working.</div>');
      } else {
        notes.push('<div class="note good"><b>Boarding for storage:</b> the joists already stand over the ' + r.targetMm + ' mm of insulation, so you can board straight onto them without squashing the wool. Keep a small air gap and don\'t pack the eaves.</div>');
      }
    }

    out.innerHTML =
      '<div class="headline"><div class="big">' + (r.done ? '<span>Already insulated</span>' : '<span>' + r.rolls + '</span> roll' + (r.rolls === 1 ? '' : 's')) + '</div>' +
      '<div class="sub">' + r.areaM2 + ' m² loft · ' + r.existingMm + ' → ' + r.targetMm + ' mm · ' + r.uAfter + ' W/m²K</div></div>' +
      '<div class="cards">' + cardHtml + '</div>' +
      drawSection(r) +
      notes.join("");

    if (window.Woolly) {
      window.Woolly.context(r.done ? "done" : "result");
      window.Woolly.react(r.done ? "happy" : "calm");
    }
  }

  function run() {
    var s = readState();
    var eaves = L.eavesVent({ length: s.length, width: s.width, unit: s.unit, shallowRoof: s.shallowRoof === "1" });
    var kit = s.coldLoft === "1" ? L.coldLoftKit({ pipeRunM: s.pipeRun }) : null;
    render(L.plan({
      length: s.length, width: s.width, unit: s.unit,
      existingMm: s.existing, targetMm: s.target, joistMm: s.joist,
      rollMm: s.roll, coverage: s.coverage, board: s.board === "1"
    }), eaves, kit);
    syncUrl(s);
  }

  function syncUrl(s) {
    try {
      var q = Object.keys(s).filter(function (k) { return s[k] !== ""; })
        .map(function (k) { return k + "=" + encodeURIComponent(s[k]); }).join("&");
      history.replaceState(null, "", q ? "#" + q : location.pathname);
    } catch (e) {}
  }

  function loadFromUrl() {
    try {
      var h = (location.hash || "").replace(/^#/, "");
      if (!h) return;
      h.split("&").forEach(function (pair) {
        var kv = pair.split("=");
        var k = decodeURIComponent(kv[0] || ""), v = decodeURIComponent(kv[1] || "");
        if (el[k] == null) return;
        if (el[k].type === "checkbox") el[k].checked = v === "1";
        else if (v !== "") el[k].value = v;
      });
    } catch (e) {}
  }

  ids.forEach(function (id) {
    el[id].addEventListener("input", run);
    el[id].addEventListener("change", run);
  });
  loadFromUrl();
  run();
})();
