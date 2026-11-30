// Woolly, the roll of loft insulation who helps you top the loft up. Woolly
// offers a tip when tapped, smiles when the loft's up to depth, and keeps calm
// while you work it out. Everything Woolly says goes through the bubble's live
// region so a screen reader hears it too. Moods come from the app, never a timer.
(function () {
  "use strict";
  var btn = document.getElementById("woolly");
  var bubble = document.getElementById("woolly-bubble");
  var dock = document.getElementById("woolly-dock");
  var hide = document.getElementById("woolly-hide");
  if (!btn) { window.Woolly = { react: function () {}, context: function () {}, say: function () {} }; return; }

  var baseMood = "calm", tipKey = "start", bubbleTimer = null, flashTimer = null, taps = [], tipAt = {};

  var TIPS = {
    start: [
      "Hi, I'm Woolly! Measure the loft floor and tell me what's down there already, and I'll work out the rolls.",
      "The recommended depth is about 270 mm. If there's some down already, you top it up rather than start again.",
      "Lay the first layer between the joists, then the rest over them at right angles so the timber's covered too."
    ],
    result: [
      "Don't squash the wool to fit it under something. Pressed-down wool is thinner wool and loses the point.",
      "Keep the eaves clear so the roof can still breathe. A little vent gap at the edges stops damp.",
      "Wear a mask and long sleeves. Mineral wool itches, and you don't want the fibres in your chest."
    ],
    done: [
      "Looking good, you're already at depth. Just keep it dry and don't press it down with boxes.",
      "If you board over part of it for storage, use raised loft legs so you don't crush the wool."
    ]
  };

  function setMood(m) { btn.setAttribute("data-mood", m); }
  function say(text, ms) {
    if (dock.classList.contains("tucked")) return;
    bubble.textContent = text;
    bubble.classList.remove("pop"); void bubble.offsetWidth; bubble.classList.add("pop");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { bubble.textContent = ""; }, ms || 7000);
  }
  function flash(m, ms) {
    setMood(m);
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { setMood(baseMood); }, ms || 1600);
  }
  function tip() {
    var list = TIPS[tipKey] || TIPS.start;
    var i = (tipAt[tipKey] || 0) % list.length;
    tipAt[tipKey] = i + 1;
    say(list[i]);
  }

  btn.addEventListener("click", function () {
    tip();
    var now = Date.now();
    taps = taps.filter(function (t) { return now - t < 1200; });
    taps.push(now);
    if (taps.length >= 5) { taps = []; flash("happy", 1200); say("Cosy! One loft at a time.", 2500); }
  });
  hide.addEventListener("click", function () { dock.classList.add("tucked"); bubble.textContent = ""; });

  window.Woolly = {
    react: function (m) { flash(m); },
    context: function (k) { tipKey = k; },
    say: say
  };
})();
