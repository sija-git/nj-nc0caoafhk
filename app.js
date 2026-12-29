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
    { // 5 Taym's cradle (spelling of the answer is exact)
      clue: "The last treasure is with the best gift we ever got. Check Taym's cradle 👶",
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
  // Baby Taym counts the treasures on each clue card (exact wording from Sijhah). Counts 1-5 only, never box numbers.
  var TAYM_LINES = [
    "Mama! Mama! 1! 🎉",
    "Mama! 2!",
    "Mama! Mama! 3!",
    "4! Mama! 👏",
    "5! Yay Mama! ❤️"
  ];
  // One polaroid per clue (media/ = optimized copies, see NOTES.md "Photos")
  var CLUE_PHOTOS = [
    { src: "media/step1-desert-dunes.webp", w: 540, h: 720, cap: "dune days, Dubai 🐪", alt: "Us on the desert dunes" },
    { src: "media/step2-dubai-frame.webp", w: 540, h: 720, cap: "us at the Dubai Frame ✨", alt: "Selfie at the Dubai Frame" },
    { src: "media/step3-nikah-stage.webp", w: 720, h: 540, cap: "our nikah, under the palms 🤍", alt: "Our nikah stage under the coconut palms" },
    { src: "media/step4-zorb-ball.webp", w: 540, h: 720, cap: "rolling into married life 😄", alt: "Us inside the zorb ball in Madikeri" },
    { src: "media/step5-adam-kiss.webp", w: 540, h: 720, cap: "our best gift ♡", alt: "Sijhah kissing baby Taym" }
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
    // Hidden route (landing, intro, video) or reduced motion: jump. Otherwise glide along the curve.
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
    hideOverlays(); stopIntro();
    renderRoute();
    var s = state.screen;
    if (s === "avatar") { showScreen("avatar"); startLanding(); return; }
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
    $("taym-say").textContent = TAYM_LINES[state.step];
    var ap = $("taym-pop"); ap.classList.remove("pop"); void ap.offsetWidth; ap.classList.add("pop");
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

  // ---------- Landing: Taym's silent dance loop, then his talking message ----------
  // On load the silent dance loop (taym-dance-loop.mp4) autoplays muted + looping, with a bouncing
  // "Tap to hear me, Mama!" button. The tap is the user gesture: the SAME <video> switches to the talking intro
  // (captain-taym-intro.mp4) and plays it from 0 with sound, all inside that tap. If muted autoplay is blocked
  // (e.g. Low Power Mode) the loop's poster stays with the same button. If the loop can't load, the talking
  // poster is shown instead. "Skip to the hunt" is always there; when the talk ends it becomes "Let's go, Mama!".
  // The video is paused whenever the landing is left (skip, start, reset, any render) or the page is hidden.
  var IV = $("intro-video"), film = $("film"), ivFailed = false;
  var LOOP_SRC = "media/intro/taym-dance-loop.mp4?v=3", LOOP_POSTER = "media/intro/taym-dance-poster.jpg";
  var TALK_SRC = "media/intro/captain-taym-intro.mp4?v=3", TALK_POSTER = "media/intro/captain-taym-poster.jpg";
  var ivMode = "loop", loopBroken = false, switching = false;
  function setLabel(t) { $("intro-play-label").textContent = t; }
  function introDone(failed) {
    $("av-skip").hidden = true; $("av-start").hidden = false;
    $("av-start").classList.toggle("ready", !failed);
  }
  function showLoopButton() {
    $("intro-play").hidden = false;
    $("av-skip").hidden = false; $("av-start").hidden = true;
    $("av-start").classList.remove("ready");
  }
  function loadLoop() {
    ivMode = "loop"; switching = false;
    film.classList.remove("playing", "ended", "talk");
    IV.loop = true; IV.muted = true; IV.defaultMuted = true;
    IV.setAttribute("muted", "");
    IV.poster = loopBroken ? TALK_POSTER : LOOP_POSTER;
    try { IV.src = loopBroken ? TALK_SRC : LOOP_SRC; IV.load(); } catch (e) {}
    if (loopBroken) { try { IV.currentTime = 0; } catch (e) {} }
    setLabel("Tap to hear me, Mama!");
    showLoopButton();
  }
  function playLoop() {
    if (loopBroken || ivMode !== "loop" || ivFailed) return;
    // iOS only autoplays inline when the element is muted; set every flag before play().
    IV.muted = true; IV.defaultMuted = true; IV.setAttribute("muted", "");
    IV.playsInline = true; IV.setAttribute("playsinline", ""); IV.setAttribute("webkit-playsinline", "");
    IV.loop = true;
    var p = IV.play();
    if (p && p.catch) p.catch(function () { /* autoplay blocked (e.g. Low Power Mode): poster + tap button stay; retried below */ });
  }
  // Retry the muted loop on the first touch/click anywhere and whenever the page becomes visible again.
  function retryLoop() {
    if (state.screen === "avatar" && ivMode === "loop" && IV.paused && !document.hidden) playLoop();
  }
  ["touchstart", "pointerdown", "click"].forEach(function (ev) { document.addEventListener(ev, retryLoop, {passive: true, capture: true}); });
  window.addEventListener("pageshow", retryLoop);
  IV.addEventListener("loadeddata", function () { if (state.screen === "avatar" && ivMode === "loop" && IV.paused) playLoop(); });
  function startLanding() {
    if (ivFailed) { film.classList.add("failed"); $("intro-play").hidden = true; $("film-fail").hidden = false; introDone(true); return; }
    loadLoop();
    playLoop();
  }
  function stopIntro() { try { if (!IV.paused) IV.pause(); } catch (e) {} }
  function introFail() {
    if (ivMode === "loop" && !loopBroken) {   // dance loop missing: fall back to the talking poster + same button
      loopBroken = true; loadLoop(); return;
    }
    if (ivFailed) return;
    ivFailed = true; film.classList.add("failed"); film.classList.remove("playing");
    $("intro-play").hidden = true; $("film-fail").hidden = false;
    introDone(true);
  }
  // Called straight from her tap (button or video), so iOS allows sound.
  function hearTalk(restart) {
    if (ivFailed) return;
    var fv = $("video"); try { if (!fv.paused) fv.pause(); } catch (e) {}
    var fromLoop = ivMode === "loop";
    ivMode = "talk";
    film.classList.remove("ended"); film.classList.add("talk");
    if (fromLoop) {
      switching = true;
      IV.loop = false; IV.poster = TALK_POSTER;
      try { IV.pause(); } catch (e) {}
      IV.src = TALK_SRC;
      try { IV.load(); } catch (e) {}
    } else if (restart || IV.ended) {
      try { IV.currentTime = 0; } catch (e) {}
    }
    IV.muted = false; IV.defaultMuted = false; IV.removeAttribute("muted"); IV.volume = 1;
    $("intro-play").hidden = true;
    $("av-skip").hidden = false; $("av-start").hidden = true;
    var p = IV.play();
    switching = false;
    if (p && p.catch) p.catch(function (err) {
      if (err && err.name === "NotSupportedError") introFail();
      else if (!ivFailed && IV.paused) { $("intro-play").hidden = false; setLabel("Tap to hear me, Mama!"); }
    });
  }
  function onTap() {
    if (ivMode === "loop") hearTalk(true);
    else hearTalk(IV.ended || film.classList.contains("ended"));
  }
  IV.addEventListener("play", function () {
    // The loop has autoplay, so a reload straight onto a later screen (saved progress) would start it hidden. Never let it run off the landing.
    if (state.screen !== "avatar") { stopIntro(); return; }
    if (ivMode !== "talk") return;
    film.classList.add("playing"); film.classList.remove("ended"); $("intro-play").hidden = true;
  });
  IV.addEventListener("pause", function () {
    if (ivMode !== "talk" || switching || IV.ended || ivFailed) return;
    film.classList.remove("playing"); $("intro-play").hidden = false;
  });
  IV.addEventListener("ended", function () {
    if (ivMode !== "talk") { if (ivMode === "loop" && !loopBroken) playLoop(); return; }   // loop fallback if loop attr ignored
    film.classList.remove("playing"); film.classList.add("ended");
    setLabel("Hear Taym again ↺"); $("intro-play").hidden = false;
    introDone(false);
  });
  IV.addEventListener("error", introFail);
  IV.addEventListener("click", function () {
    if (ivMode === "loop") { hearTalk(true); return; }
    if (IV.paused) hearTalk(IV.ended); else IV.pause();
  });
  $("intro-play").addEventListener("click", onTap);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopIntro();
    else if (state.screen === "avatar" && ivMode === "loop" && !ivFailed) playLoop();
  });
  function leaveLanding() { stopIntro(); state = fresh(); state.screen = "intro"; save(); render(); }

  // Taym's corner art missing: hide him (and his bubble) quietly, the rest of the clue card is unchanged.
  function setupTaym() {
    var im = $("taym-face"), hide = function () { $("taym-pop").classList.add("no-art"); };
    if (im.complete && im.naturalWidth === 0 && im.getAttribute("src")) hide(); else im.addEventListener("error", hide);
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
  $("av-skip").addEventListener("click", leaveLanding);
  $("av-start").addEventListener("click", leaveLanding);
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
    stopIntro(); state = fresh(); render();
  }
  title.addEventListener("pointerdown", pressStart);
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { title.addEventListener(ev, pressEnd); });
  title.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  setupTaym();
  window.__hunt = { state: function () { return state; } }; // test helper (read-only view)
  render();
})();
