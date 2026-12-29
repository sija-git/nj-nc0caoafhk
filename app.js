(function () {
  "use strict";

  // ---------- Content (wording verbatim from treasure-hunt-plan-v2.md) ----------
  // Each step: qs[0] = HARD, qs[1] = EASY. a = correct answer, o = the 3 wrong options (shown shuffled).
  // Only step 4 has hints (v2 rule). The code-screen hint is CODE_HINT below.
  var STEPS = [
    { // 1 Desk drawer
      clue: "Where Sijhah pretends to work 😄 Open the drawer of his desk.",
      qs: [
        { q: "Which app did I send you my very first message on?", a: "Botim", o: ["WhatsApp", "Instagram", "Telegram"] },
        { q: "What flowers did you make me water every day?", a: "Roses", o: ["Sunflowers", "Tulips", "Lilies"] }
      ]
    },
    { // 2 Fascino seat storage
      clue: "Your Fascino has a secret under its seat 🛵",
      qs: [
        { q: "Where did you, me and your dad have that amazing meal in Sharjah, right next to your hotel?", a: "Nayaab Haandi", o: ["Bait Al Mandi", "Al Safadi", "Karachi Darbar"] },
        { q: "What is our car number?", a: "KL 59 K 313", o: ["KL 59 K 331", "KL 58 K 313", "KL 13 K 359"] }
      ]
    },
    { // 3 Under the wedding clothes
      clue: "Go back to where our wedding day is kept. Check under our wedding clothes 💍",
      qs: [
        { q: "What colour shirt did I wear the night before our wedding?", a: "White", o: ["Black", "Maroon", "Navy blue"] },
        { q: "Where did we get married?", a: "Cheshire Village, Mattool", o: ["Kannur convention centre", "Payyanur auditorium", "Calicut beach resort"] }
      ]
    },
    { // 4 Car front passenger seat (the only step with hints)
      clue: "Your favourite seat, right next to mine. Check the front seat of the car 🚗",
      qs: [
        { q: "Which floor of Dubai Mall was Leto Cafe on when we first met?", a: "Level 2", o: ["Level 0", "Level 1", "Level 3"],
          hint: "Not the ground floor, not the top 😄" },
        { q: "Where did we go for our honeymoon?", a: "Madikeri", o: ["Munnar", "Ooty", "Goa"],
          hint: "Think misty hills, a zorb ball and a cooking class 😄" }
      ]
    },
    { // 5 Adam's cradle (spelling of the answer is exact)
      clue: "The last treasure is with the best gift we ever got. Check Adam's cradle 👶",
      qs: [
        { q: "Which day did we go on the Dubai dinner cruise?", a: "18 September", o: ["12 September", "15 September", "21 September"] },
        { q: "What is Sijhah's father's full name?", a: "Mohammed Sadique EK", o: ["Muhammad Sadique EK", "Mohammed Siddique EK", "Mohammed Sadique KE"] }
      ]
    }
  ];
  var HARD = 0, EASY = 1;
  var LEVELS = ["The tricky one", "Just for us"];
  var REMINDER = "Got the secret number from the box? Save it somewhere safe 🔐 A surprise is waiting at the end.";
  var CODE_HINT = "💍 Hint: These 8 numbers are the day I first saw you in person, at Leto Cafe in Dubai Mall. The day everything began.";
  // Avatar intro lines (exact wording from Sijhah)
  var LINES = [
    "Hey Safiya! 👋 Happy anniversary, my dear ❤️",
    "I made you a little treasure hunt today.",
    "There are 5 treasures hidden around the house. Answer two little questions about us to find each one.",
    "Every treasure has a gift and a secret number, so keep the numbers safe 🔐",
    "Find all 5, enter your code, and a big surprise is waiting for you at the end.",
    "Ready? Let's go!"
  ];
  // Avatar art: first file that loads wins. See NOTES.md "Avatar".
  // Transparent PNGs are shown as is; a JPG on a plain backdrop is keyed out on a canvas.
  var AV_ART = ["avatar/sijhah.png", "avatar/sijhah-wave.png", "avatar/avatar-wave.png", "avatar/avatar-wave.jpg"];
  var AV_HAND = "avatar/avatar-wave.png"; // hand/forearm geometry in style.css is mapped to this exact image
  var AV_VOICE = "avatar/intro-voice.m4a";
  // One polaroid per clue (media/ = optimized copies, see NOTES.md "Photos")
  var CLUE_PHOTOS = [
    { src: "media/step1-desert-dunes.webp", w: 540, h: 720, cap: "dune days, Dubai 🐪", alt: "Us on the desert dunes" },
    { src: "media/step2-dubai-frame.webp", w: 540, h: 720, cap: "us at the Dubai Frame ✨", alt: "Selfie at the Dubai Frame" },
    { src: "media/step3-nikah-stage.webp", w: 720, h: 540, cap: "our nikah, under the palms 🤍", alt: "Our nikah stage under the coconut palms" },
    { src: "media/step4-zorb-ball.webp", w: 540, h: 720, cap: "rolling into married life 😄", alt: "Us inside the zorb ball in Madikeri" },
    { src: "media/step5-adam-kiss.webp", w: 540, h: 720, cap: "our best gift ♡", alt: "Sijhah kissing baby Adam" }
  ];
  var LOCK_MS = 30000, HINT_DELAY = 25000, KEY = "safiya-hunt-v1"; // key kept so old saves are migrated by load()
  var SECRET = [1, 1, 0, 9, 2, 0, 2, 5].join(""); // compared only, never displayed

  // ---------- State ----------
  var state = load();
  function fresh() { return { v: 2, screen: "avatar", step: 0, level: HARD, lockUntil: 0 }; }
  // Saved progress is untrusted: v1 had 3 levels (2 = easy) and must never break v2.
  // Anything odd is clamped; unknown shapes start over.
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    var screens = ["avatar", "intro", "question", "clue", "reminder", "code", "video"];
    if (!s || typeof s !== "object" || screens.indexOf(s.screen) < 0) return fresh();
    var step = Math.floor(Number(s.step));
    if (!(step >= 0 && step <= 4)) return fresh();
    // v1 levels 1 (medium) and 2 (easy) both mean "already missed HARD", so both map to EASY
    var level = Number(s.level) >= 1 ? EASY : HARD;
    var lock = Number(s.lockUntil) || 0;
    if (lock > Date.now() + LOCK_MS) lock = Date.now() + LOCK_MS; // a clock jump can't lock her out
    return { v: 2, screen: s.screen, step: step, level: level, lockUntil: lock > 0 ? lock : 0 };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hintTimer = null, lockRaf = null, lastOrder = { key: "", list: "" };

  // ---------- Rendering ----------
  function showScreen(name) {
    ["avatar", "intro", "question", "code", "video"].forEach(function (n) {
      $("s-" + n).classList.toggle("on", n === name);
    });
    document.body.classList.toggle("vid", name === "video");
    document.body.classList.toggle("av", name === "avatar");
    document.body.classList.toggle("intro", name === "intro");
    document.body.classList.toggle("code", name === "code");
    fitRoute();
  }
  function hideOverlays() {
    ["o-lock", "o-clue", "o-reminder"].forEach(function (id) { $(id).hidden = true; });
    closeHint();
  }
  // Progress: a winding road with 5 checkpoints (one per treasure) and a heart marker that floats just above the
  // current checkpoint (never on top of it). The geometry is drawn in real pixels from the map's CSS size, so the
  // map can be tall on roomy phones and flat on short ones without stretching circles. Re-laid-out on resize.
  // No digits are drawn: done = teal tick with a sun glow, current = orange gift + ping, upcoming = dashed outline.
  var PIN_F = [0.2, 0.4, 0.6, 0.8, 1], routeReady = false, markerPlaced = false, routeF = 0, routeRaf = null, routeWH = "";
  var NS = "http://www.w3.org/2000/svg";
  function layoutRoute() {
    var svg = $("route-svg"), W = svg.clientWidth, H = svg.clientHeight;
    if (!W || !H || routeWH === W + "x" + H) return !!W;
    routeWH = W + "x" + H;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var r = Math.min(20, Math.max(12, H * 0.11), H * 0.184), s = r / 16;   // last term: heart + glow always fit in H           // checkpoint radius, scale vs the 16px design
    var top = s * 58, bot = H - s * 29;                                   // room for the floating heart / the glow rays
    if (bot < top) bot = top;
    var hx = s * 16 + 2, x1 = Math.max(hx + s * 44, W * 0.22), xN = W - s * 28 - 4;
    var YF = [0.9, 0.12, 1, 0.05, 0.72, 0.3], i, pts = [[hx, top + (bot - top) * YF[0]]];
    for (i = 0; i < 5; i++) pts.push([x1 + (xN - x1) * i / 4, top + (bot - top) * YF[i + 1]]);
    // Cubic segments with flat tangents at every stop: no overshoot, so the heart above a stop never clips.
    var d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1), path = $("route-path"), lens = [];
    for (i = 1; i < pts.length; i++) {
      var p0 = pts[i - 1], p1 = pts[i], k = (p1[0] - p0[0]) * 0.5;
      d += "C" + (p0[0] + k).toFixed(1) + " " + p0[1].toFixed(1) + " " + (p1[0] - k).toFixed(1) + " " + p1[1].toFixed(1) + " " + p1[0].toFixed(1) + " " + p1[1].toFixed(1);
      path.setAttribute("d", d); try { lens.push(path.getTotalLength()); } catch (e) { lens.push(0); }
    }
    var L = lens[lens.length - 1] || 1;
    for (i = 0; i < 5; i++) PIN_F[i] = lens[i] / L;
    ["route-road", "route-trail"].forEach(function (id) { $(id).setAttribute("d", d); });
    $("route-road").style.strokeWidth = (s * 15).toFixed(1);
    $("route-trail").style.strokeWidth = (s * 6).toFixed(1);
    path.style.strokeWidth = (s * 2.6).toFixed(1); path.style.strokeDasharray = "0.1 " + (s * 8).toFixed(1);
    $("route-home").setAttribute("transform", "translate(" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1) + ") scale(" + s.toFixed(3) + ")");
    var pins = document.querySelectorAll("#route .rp");
    for (i = 0; i < 5; i++) pins[i].setAttribute("transform", "translate(" + pts[i + 1][0].toFixed(1) + " " + pts[i + 1][1].toFixed(1) + ") scale(" + s.toFixed(3) + ")");
    $("route-marker").firstChild.setAttribute("transform", "scale(" + s.toFixed(3) + ")");
    // A few sparkles in the empty corners between stops, only when the map is tall enough to breathe.
    var deco = $("route-deco").children, big = H >= 120;
    $("route-deco").style.display = big ? "" : "none";
    var SEG = [1, 3, 4];                                                  // gaps between stops 1-2, 3-4, 4-5
    for (i = 0; i < deco.length && big; i++) {
      var a = pts[SEG[i]], b = pts[SEG[i] + 1], mx = (a[0] + b[0]) / 2, up = a[1] + b[1] > top + bot;
      deco[i].setAttribute("transform", "translate(" + mx.toFixed(1) + " " + (up ? top - s * 30 : bot + s * 10).toFixed(1) + ") scale(" + (s * (i === 1 ? 1.2 : 0.9)).toFixed(2) + ")");
    }
    routeReady = true;
    return true;
  }
  function placeMarker(path, L, f) {
    try { L = path.getTotalLength() || L; } catch (e) {}   // the map may have been re-laid-out mid-glide
    var q = path.getPointAtLength(L * f);
    $("route-marker").setAttribute("transform", "translate(" + q.x.toFixed(1) + " " + q.y.toFixed(1) + ")");
    $("route-trail").style.strokeDashoffset = (100 - f * 100).toFixed(2);
  }
  function routeTarget() {
    var done = state.screen === "code" || state.screen === "video" ? 5 :
      (state.screen === "reminder" ? state.step + 1 : state.step);
    var now = done < 5 && state.screen !== "intro" && state.screen !== "avatar" ? done : -1;
    return { done: done, now: now, f: done >= 5 ? 1 : now >= 0 ? PIN_F[now] : done > 0 ? PIN_F[done - 1] : 0 };
  }
  function renderRoute() {
    var t0r = routeTarget(), done = t0r.done, now = t0r.now;
    var path = $("route-path"), pins = document.querySelectorAll("#route .rp"), L = 0, i;
    layoutRoute();
    for (i = 0; i < 5; i++) pins[i].setAttribute("class", "rp" + (i < done ? " done" : i === now ? " now" : ""));
    $("route").setAttribute("aria-label", "Progress: " + done + " of 5 treasures found");
    var f = routeTarget().f;
    if (!routeReady) return;
    try { L = path.getTotalLength(); } catch (e) {}
    if (!L) return;
    cancelAnimationFrame(routeRaf);
    // Hidden route (avatar/intro/video) or reduced motion: jump. Otherwise glide along the curve.
    var visible = $("route").offsetParent !== null;
    if (!markerPlaced || reduce || !visible || Math.abs(f - routeF) < 0.001) {
      placeMarker(path, L, f); routeF = f; markerPlaced = markerPlaced || visible; return;
    }
    var from = routeF, t0 = null, DUR = 1100;
    $("route").classList.add("moving");
    (function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / DUR), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      routeF = from + (f - from) * e; placeMarker(path, L, routeF);
      if (k < 1) routeRaf = requestAnimationFrame(step);
      else { routeF = f; $("route").classList.remove("moving"); }
    })(performance.now());
  }
  // Map size changes (rotation, hint open/close on short phones, screen switch): redraw and re-seat the marker.
  function relayoutRoute() {
    var was = routeWH;
    if (layoutRoute() && routeWH !== was) {
      var moving = $("route").classList.contains("moving"), path = $("route-path"), L = path.getTotalLength();
      if (!moving) { routeF = routeTarget().f; placeMarker(path, L, routeF); markerPlaced = markerPlaced || $("route").offsetParent !== null; }
    }
  }
  if (window.ResizeObserver) new ResizeObserver(relayoutRoute).observe($("route-svg"));
  else window.addEventListener("resize", relayoutRoute);
  // Fit: the map takes its full CSS height when there is room. If the page would scroll (an open hint on a
  // shorter phone, a long question), it gives back exactly the overflow, down to a floor, and grows back later.
  function fitRoute() {
    var svg = $("route-svg"), root = document.documentElement;
    if ($("route").offsetParent === null) { svg.style.height = ""; return; }
    var h0 = svg.clientHeight;          // layout height (the card is rotated, so not getBoundingClientRect)
    svg.style.transition = "none"; svg.style.height = "";
    var full = svg.clientHeight, over = root.scrollHeight - window.innerHeight;
    var floor = state.screen === "code" ? 40 : 60;
    var target = over > 0 ? Math.max(Math.min(full, floor), full - over - 2) : full;
    if (Math.abs(target - h0) < 1) { svg.style.height = target === full ? "" : target + "px"; svg.style.transition = ""; }
    else { svg.style.height = h0 + "px"; void svg.offsetHeight; svg.style.transition = ""; svg.style.height = target === full ? "" : target + "px"; }
    return over - (full - target);                                      // overflow left once the map has shrunk
  }
  window.addEventListener("resize", function () { fitRoute(); });

  function render() {
    clearTimeout(hintTimer); cancelAnimationFrame(lockRaf);
    hideOverlays(); stopAvatar();
    renderRoute();
    var s = state.screen;
    if (s === "avatar") { showScreen("avatar"); startAvatar(); return; }
    if (s === "intro") { showScreen("intro"); return; }
    if (s === "code") { showScreen("code"); renderCode(); setTimeout(function () { openHint(CODE_HINT); }, 700); return; }
    if (s === "video") { showScreen("video"); renderVideo(false); return; }
    showScreen("question");
    if (s === "question") {
      if (state.lockUntil > Date.now()) { $("qcard").style.visibility = "hidden"; startLock(); }
      else { state.lockUntil = 0; save(); renderQuestion(); }
    } else if (s === "clue") { renderQuestion(true); showClue(); }
    else if (s === "reminder") { renderQuestion(true); showReminder(); }
  }

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function renderQuestion(passive) {
    var st = STEPS[state.step], q = st.qs[state.level];
    $("qcard").style.visibility = "";
    $("q-step").textContent = "Treasure " + (state.step + 1) + " of 5";
    var chip = $("q-level"); chip.textContent = LEVELS[state.level]; chip.className = "chip l" + state.level;
    $("q-text").textContent = q.q;
    var box = $("q-options"); box.innerHTML = ""; box.className = "options";
    var all = [q.a].concat(q.o), order = shuffle(all), key = state.step + ":" + state.level;
    // Retrying the same question (wrong on EASY): make sure the order really changes
    if (lastOrder.key === key) { var n = 0; while (order.join("|") === lastOrder.list && n++ < 20) order = shuffle(all); }
    if (!passive) lastOrder = { key: key, list: order.join("|") };
    order.forEach(function (txt, i) {
      var b = document.createElement("button");
      b.className = "opt"; b.type = "button"; b.setAttribute("role", "listitem");
      b.innerHTML = '<span class="otext"></span>';
      b.lastChild.textContent = txt;
      b.dataset.v = txt;
      b.addEventListener("click", function () { answer(b, txt === q.a); });
      box.appendChild(b);
    });
    if (!passive) { var pre = new Image(); pre.src = CLUE_PHOTOS[state.step].src; }
    // Hint card + "little nudge" reopen chip: only questions that have a hint (step 4)
    var chipBtn = $("nudge-chip"); chipBtn.hidden = true;
    chipBtn.onclick = q.hint ? function () { openHint(q.hint); } : null;
    if (!passive && q.hint) hintTimer = setTimeout(function () { openHint(q.hint); chipBtn.hidden = false; }, HINT_DELAY);
  }

  function answer(btn, ok) {
    clearTimeout(hintTimer); closeHint();
    $("q-options").classList.add("done");
    if (ok) {
      btn.classList.add("right");
      confetti();
      state.screen = "clue"; save();
      setTimeout(showClue, reduce ? 200 : 900);
    } else {
      btn.classList.add("wrong");
      var card = $("qcard"); card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
      if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) {}
      // Wrong on HARD: lock, then EASY. Wrong on EASY: lock, then EASY again, reshuffled.
      state.level = EASY;
      state.lockUntil = Date.now() + LOCK_MS; save();
      setTimeout(function () { $("qcard").style.visibility = "hidden"; startLock(); }, 650);
    }
  }

  function startLock() {
    var o = $("o-lock"); o.hidden = false; o.classList.toggle("breathe", !reduce);
    var C = 2 * Math.PI * 52;
    (function tick() {
      var left = state.lockUntil - Date.now();
      if (left <= 0) { o.hidden = true; state.lockUntil = 0; save(); renderQuestion(); return; }
      $("ring-fg").style.strokeDashoffset = (C * (1 - left / LOCK_MS)).toFixed(2);
      lockRaf = requestAnimationFrame(tick);
    })();
  }

  function showClue() {
    $("clue-kicker").textContent = state.step === 4 ? "You got it! The last one…" : "You got it!";
    $("clue-text").textContent = STEPS[state.step].clue;
    var ph = CLUE_PHOTOS[state.step], img = $("clue-img");
    $("clue-pol").className = "polaroid clue-pol " + (ph.w > ph.h ? "land " : "") + (state.step % 2 ? "tilt-l" : "tilt-r");
    img.width = ph.w; img.height = ph.h; img.alt = ph.alt;
    if (img.getAttribute("src") !== ph.src) img.src = ph.src;
    $("clue-cap").textContent = ph.cap;
    $("o-clue").hidden = false;
  }
  function showReminder() {
    $("rem-kicker").textContent = "Treasure " + (state.step + 1) + " found!";
    $("rem-text").textContent = REMINDER;
    $("o-reminder").hidden = false;
  }

  // ---------- Hint card ----------
  // The card is placed inline (under the question card, or inside the code letter), so it never covers
  // the answers, the digit boxes or the Unlock button.
  function openHint(text) {
    var onCode = state.screen === "code", h = $("hint");
    $(onCode ? "code-hint-slot" : "q-hint-slot").appendChild(h);
    $("hint-text").textContent = text; h.hidden = false;
    document.body.classList.toggle("hint-open", true);
    var left = fitRoute();
    if (!onCode && left > 0 && h.scrollIntoView) {
      var r = h.getBoundingClientRect();
      if (r.bottom > window.innerHeight) h.scrollIntoView({ block: "end", behavior: reduce ? "auto" : "smooth" });
    }
  }
  function closeHint() { $("hint").hidden = true; document.body.classList.remove("hint-open"); fitRoute(); }

  // ---------- Code ----------
  function renderCode() {
    var v = $("code-input").value.replace(/\D/g, "").slice(0, 8);
    $("code-input").value = v;
    var html = "";
    for (var g = 0; g < 4; g++) {
      html += '<span class="grp">';
      for (var k = 0; k < 2; k++) {
        var i = g * 2 + k, ch = v[i] || "";
        html += '<b class="' + (ch ? "fill" : "") + (i === v.length && document.activeElement === $("code-input") ? " cur" : "") + '">' + ch + "</b>";
      }
      html += "</span>";
    }
    $("code-boxes").innerHTML = html;
  }
  function submitCode() {
    var v = $("code-input").value.replace(/\D/g, "");
    var wrap = $("code-wrap");
    if (v.length < 8) { $("code-msg").textContent = "All 8 numbers, my dear. Count again 💕"; nudge(wrap); return; }
    if (v === SECRET) {
      $("code-msg").textContent = "";
      state.screen = "video"; save();
      closeHint(); renderRoute(); showScreen("video");
      confetti();
      renderVideo(true);
    } else {
      $("code-msg").textContent = "Not quite, my dear. Check the order and try again ❤️";
      wrap.classList.add("bad"); nudge(wrap);
      if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) {}
    }
  }
  function nudge(el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }

  // ---------- Video ----------
  function renderVideo(fromGesture) {
    var v = $("video"), tp = $("tap-play");
    tp.hidden = true;
    var tryPlay = function () {
      var p = v.play();
      if (p && p.catch) p.catch(function () { tp.hidden = false; });
    };
    if (fromGesture) { v.currentTime = 0; tryPlay(); }
    else { // after refresh: autoplay with sound is blocked, ask for a tap; paint a real frame behind the button
      tp.hidden = false;
      var paint = function () { try { if (v.paused && v.currentTime < 0.05) v.currentTime = Math.min(0.5, (v.duration || 1) / 4); } catch (e) {} };
      if (v.readyState >= 1) paint(); else v.addEventListener("loadedmetadata", paint, { once: true });
    }
  }

  // ---------- Avatar intro ----------
  var av = { i: 0, pos: 0, chars: [], typing: false, t: null, auto: null, waveT: null, done: false };
  var avArt = null;
  function graphemes(str) {
    if (window.Intl && Intl.Segmenter) {
      var out = []; var it = new Intl.Segmenter("en", { granularity: "grapheme" }).segment(str);
      for (var seg of it) out.push(seg.segment); return out;
    }
    return Array.from(str);
  }
  function renderDots() {
    var html = "";
    for (var k = 0; k < LINES.length; k++) html += '<li class="' + (k < av.i ? "seen" : k === av.i ? "now" : "") + '"></li>';
    $("line-dots").innerHTML = html;
  }
  function wave() {
    var a = $("avatar"); a.classList.remove("waving"); void a.offsetWidth; a.classList.add("waving");
    clearTimeout(av.waveT); av.waveT = setTimeout(function () { a.classList.remove("waving"); }, 2200);
  }
  function startAvatar() {
    av.done = false; av.i = 0; $("bubble").classList.remove("last");
    $("av-start").classList.remove("show"); $("av-skip").hidden = false;
    var a = $("avatar"); a.classList.remove("pop"); void a.offsetWidth; a.classList.add("pop");
    setTimeout(wave, reduce ? 0 : 500);
    typeLine(0, reduce ? 0 : 750);
  }
  function stopAvatar() {
    clearTimeout(av.t); clearTimeout(av.auto); av.typing = false;
    var v = $("intro-voice"); if (v && !v.paused) try { v.pause(); } catch (e) {}
  }
  function typeLine(i, delay) {
    clearTimeout(av.t); clearTimeout(av.auto);
    av.i = i; av.chars = graphemes(LINES[i]); av.pos = 0; renderDots();
    var b = $("bubble"), txt = $("bubble-text");
    b.classList.remove("complete"); txt.textContent = "";
    b.classList.toggle("long", LINES[i].length > 80); // v2 line 3: smaller script so it fits in 3 lines
    if (i === LINES.length - 1) wave();
    if (reduce) { finishLine(); return; }
    av.typing = true; b.classList.add("typing");
    av.t = setTimeout(function step() {
      av.pos++;
      txt.textContent = av.chars.slice(0, av.pos).join("");
      if (av.pos >= av.chars.length) { finishLine(); return; }
      var ch = av.chars[av.pos - 1];
      av.t = setTimeout(step, /[.!?]/.test(ch) ? 260 : /[,]/.test(ch) ? 140 : 34);
    }, delay || 0);
  }
  function finishLine() {
    clearTimeout(av.t); av.typing = false;
    var b = $("bubble"); b.classList.remove("typing"); b.classList.add("complete");
    $("bubble-text").textContent = LINES[av.i];
    if (av.i === LINES.length - 1) { showStart(); return; }
    av.auto = setTimeout(function () { typeLine(av.i + 1); }, (reduce ? 3000 : 1500) + LINES[av.i].length * (reduce ? 45 : 22));
  }
  function showStart() {
    av.done = true; av.i = LINES.length - 1; renderDots();
    $("bubble").classList.add("complete", "last");
    $("av-skip").hidden = true; $("av-start").classList.add("show");
  }
  function bubbleTap() {
    if (av.done) return;
    if (av.typing) finishLine(); else typeLine(av.i + 1);
  }
  function skipAvatar() { clearTimeout(av.t); clearTimeout(av.auto); av.typing = false; typeLine(LINES.length - 1); finishLine(); }

  // Load avatar art if present; otherwise keep the SVG placeholder.
  function probeImg(list, cb) {
    var k = 0;
    (function next() {
      if (k >= list.length) return cb(null);
      var src = list[k++], im = new Image();
      im.onload = function () { cb(src); }; im.onerror = next; im.src = src;
    })();
  }
  // Plain-background art (e.g. a cream backdrop): flood-fill the background from the edges to transparency
  // so he stands on the paper. Only used for non-PNG art. Falls back to a soft mask.
  function keyOut(src, img) {
    var im = new Image();
    im.onload = function () {
      try {
        var sc = Math.min(1, 760 / im.naturalHeight), W = Math.round(im.naturalWidth * sc), H = Math.round(im.naturalHeight * sc);
        var c = document.createElement("canvas"); c.width = W; c.height = H;
        var g = c.getContext("2d"); g.drawImage(im, 0, 0, W, H);
        var d = g.getImageData(0, 0, W, H), px = d.data, n = W * H;
        var corners = [0, W - 1, (H - 1) * W, n - 1], bg = [0, 0, 0], k;
        if (px[3] < 250 && px[(n - 1) * 4 + 3] < 250) { img.src = src; img.classList.add("keyed"); return; } // already transparent
        for (k = 0; k < 4; k++) { bg[0] += px[corners[k] * 4] / 4; bg[1] += px[corners[k] * 4 + 1] / 4; bg[2] += px[corners[k] * 4 + 2] / 4; }
        var dist = function (i) { var o = i * 4; return Math.abs(px[o] - bg[0]) + Math.abs(px[o + 1] - bg[1]) + Math.abs(px[o + 2] - bg[2]); };
        var TOL = 48, mark = new Uint8Array(n), stack = [];
        for (k = 0; k < W; k++) { stack.push(k, n - W + k); }
        for (k = 0; k < H; k++) { stack.push(k * W, k * W + W - 1); }
        while (stack.length) {
          var i = stack.pop();
          if (mark[i] || dist(i) > TOL) continue;
          mark[i] = 1;
          var x = i % W;
          if (x > 0) stack.push(i - 1); if (x < W - 1) stack.push(i + 1);
          if (i >= W) stack.push(i - W); if (i < n - W) stack.push(i + W);
        }
        for (k = 0; k < n; k++) {
          if (mark[k]) { px[k * 4 + 3] = 0; continue; }
          var x2 = k % W, edge = (x2 > 0 && mark[k - 1]) || (x2 < W - 1 && mark[k + 1]) || (k >= W && mark[k - W]) || (k < n - W && mark[k + W]);
          if (edge) px[k * 4 + 3] = Math.max(60, Math.min(255, (dist(k) - 20) * 4));
        }
        g.putImageData(d, 0, 0);
        img.src = c.toDataURL("image/png"); img.classList.add("keyed");
      } catch (e) { img.src = src; } // e.g. file:// canvas taint: keep the soft-mask look
    };
    im.onerror = function () { img.src = src; };
    im.src = src;
  }
  function setupAvatarArt() {
    probeImg(AV_ART, function (src) {
      var a = $("avatar"), base = $("av-idle");
      avArt = src;
      if (!src) { a.classList.add("placeholder"); return; }
      if (/\.png$/i.test(src)) {
        // Already a transparent cut-out: no canvas, no soft mask, clean edges.
        base.src = src; a.classList.add("cutout");
        if (src === AV_HAND) { var h = $("av-hand"); h.src = src; h.hidden = false; a.classList.add("hand-layer"); }
      } else keyOut(src, base);
      base.hidden = false;
      $("av-svg").style.display = "none"; a.classList.add("art");
    });
  }
  // Voice note: show the button only if the file exists. HEAD request (works for any codec);
  // falls back to an <audio> probe where fetch is unavailable (file://).
  function setupVoice() {
    var btn = $("voice-btn");
    function show() {
      var a = document.createElement("audio"); a.id = "intro-voice"; a.preload = "none"; a.src = AV_VOICE;
      document.body.appendChild(a);
      a.addEventListener("play", function () { btn.classList.add("playing"); $("voice-label").textContent = "Playing… tap to pause"; $("avatar").classList.add("talking"); });
      ["pause", "ended"].forEach(function (ev) { a.addEventListener(ev, function () { btn.classList.remove("playing"); $("voice-label").textContent = "Tap to hear my voice"; $("avatar").classList.remove("talking"); }); });
      btn.addEventListener("click", function () { if (a.paused) { var p = a.play(); if (p && p.catch) p.catch(function () {}); } else a.pause(); });
      btn.hidden = false;
    }
    function audioProbe() {
      var a = new Audio(); a.preload = "metadata";
      a.addEventListener("loadedmetadata", show, { once: true });
      a.src = AV_VOICE;
    }
    if (window.fetch && location.protocol.indexOf("http") === 0) {
      fetch(AV_VOICE, { method: "HEAD", cache: "no-store" }).then(function (r) { if (r.ok && /^audio\//i.test(r.headers.get("content-type") || "")) show(); }, function () {});
    } else audioProbe();
  }

  // ---------- Confetti ----------
  function confetti() {
    if (reduce) return;
    var box = $("confetti"), bits = ["★", "✦", "♥", "•", "✶"], cols = ["#ff6a2b", "#11998a", "#2d4fd8", "#1d1b33", "#ffb000", "#e8431f"];
    for (var i = 0; i < 46; i++) {
      var e = document.createElement("i");
      e.textContent = bits[i % bits.length];
      e.style.left = Math.random() * 100 + "vw";
      e.style.color = cols[i % cols.length];
      e.style.fontSize = 10 + Math.random() * 16 + "px";
      e.style.setProperty("--dx", (Math.random() * 120 - 60) + "px");
      e.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
      e.style.animationDuration = 1.8 + Math.random() * 1.6 + "s";
      e.style.animationDelay = Math.random() * 0.35 + "s";
      box.appendChild(e);
    }
    setTimeout(function () { box.innerHTML = ""; }, 4200);
  }

  // ---------- Events ----------
  $("bubble").addEventListener("click", bubbleTap);
  $("bubble").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bubbleTap(); } });
  $("av-skip").addEventListener("click", skipAvatar);
  $("av-start").addEventListener("click", function () { stopAvatar(); state = fresh(); state.screen = "intro"; save(); render(); });
  $("start").addEventListener("click", function () { state = fresh(); state.screen = "question"; save(); render(); });
  $("found").addEventListener("click", function () {
    if (state.step < 4) { state.screen = "reminder"; save(); $("o-clue").hidden = true; renderRoute(); showReminder(); }
    else { state.screen = "code"; save(); render(); }
  });
  $("next-step").addEventListener("click", function () {
    state.step += 1; state.level = HARD; state.lockUntil = 0; state.screen = "question"; save(); render();
  });
  $("hint-close").addEventListener("click", closeHint);
  $("code-hint-chip").addEventListener("click", function () { openHint(CODE_HINT); });
  var ci = $("code-input");
  ["input", "focus", "blur"].forEach(function (ev) { ci.addEventListener(ev, function () { $("code-wrap").classList.remove("bad"); if (ev === "input") $("code-msg").textContent = ""; renderCode(); }); });
  ci.addEventListener("input", function () { if (ci.value.length === 8) ci.blur(); }); // keyboard closes, Unlock is in view
  ci.addEventListener("keydown", function (e) { if (e.key === "Enter") submitCode(); });
  $("code-submit").addEventListener("click", submitCode);
  $("play-again").addEventListener("click", function () { var v = $("video"); v.currentTime = 0; $("tap-play").hidden = true; var p = v.play(); if (p && p.catch) p.catch(function () { $("tap-play").hidden = false; }); });
  $("tap-play").addEventListener("click", function () { $("tap-play").hidden = true; var v = $("video"); if (!v.played.length) try { v.currentTime = 0; } catch (e) {} var p = v.play(); if (p && p.catch) p.catch(function () { $("tap-play").hidden = false; }); });
  $("video").addEventListener("play", function () { $("tap-play").hidden = true; });

  // Hidden reset: long-press the title for 3 seconds
  var title = $("title"), pressT = null;
  function pressStart(e) { if (e.cancelable) e.preventDefault(); title.classList.add("pressing"); pressT = setTimeout(doReset, 3000); }
  function pressEnd() { clearTimeout(pressT); title.classList.remove("pressing"); }
  function doReset() {
    title.classList.remove("pressing");
    try { localStorage.removeItem(KEY); } catch (e) {}
    $("code-input").value = ""; $("code-msg").textContent = "";
    var v = $("video"); try { v.pause(); } catch (e) {}
    state = fresh(); render();
  }
  title.addEventListener("pointerdown", pressStart);
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { title.addEventListener(ev, pressEnd); });
  title.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  setupAvatarArt(); setupVoice();
  window.__hunt = { state: function () { return state; } }; // test helper (read-only view)
  render();
})();
