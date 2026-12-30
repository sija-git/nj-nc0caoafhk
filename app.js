(function () {
  "use strict";

  // ---------- Content (wording verbatim from treasure-hunt-plan-v2.md, incl. its v5 "code pieces" section) ----------
  // Each step: qs[0] = HARD, qs[1..] = rotating easy backup pool. a = correct answer, o = the 3 wrong options (shown shuffled).
  // Only step 4 has hints (v2 rule). The code-screen hint is CODE_HINT below.
  var STEPS = [
    { // 1 Desk drawer
      clue: "Where Sijhah pretends to work 😄 Open the drawer of his desk.",
      qs: [
        { q: "Which app did I send you my very first message on?", a: "Botim", o: ["WhatsApp", "Instagram", "Telegram"] },
        { q: "What date did we first meet?", a: "11 September 2025", o: ["9 November 2025", "11 October 2025", "1 September 2025"] },
        { q: "Which cafe did we first meet at?", a: "Leto Cafe", o: ["Cafe Bateel", "Paul", "% Arabica"] }
      ]
    },
    { // 2 Fascino seat storage
      clue: "Your Fascino is hiding a gift under its seat 🛵",
      qs: [
        { q: "Where did you, me and your dad have that amazing meal in Sharjah, right next to your hotel?", a: "Nayaab Haandi", o: ["Bait Al Mandi", "Al Safadi", "Karachi Darbar"] },
        { q: "What is our car number?", a: "KL 59 K 313", o: ["KL 59 K 331", "KL 58 K 313", "KL 13 K 359"] },
        { q: "What was our wedding song?", a: "Arz Kiya Hai", o: ["Tum Hi Ho", "Raabta", "Kesariya"] }
      ]
    },
    { // 3 Under the wedding clothes
      clue: "Go back to where our wedding day is kept. Check under our wedding clothes 💍",
      qs: [
        { q: "What colour shirt did I wear the night before our wedding?", a: "White", o: ["Black", "Maroon", "Navy blue"] },
        { q: "Where did we get married?", a: "Cheshire Village, Mattool", o: ["Kannur convention centre", "Payyanur auditorium", "Calicut beach resort"] },
        { q: "What date did we get married?", a: "1 January 2026", o: ["1 February 2026", "11 January 2026", "31 December 2025"] }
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
        { q: "What is Sijhah's father's full name?", a: "Mohammed Sadique EK", o: ["Muhammad Sadique EK", "Mohammed Siddique EK", "Mohammed Sadique KE"] },
        { q: "When was Taym born?", a: "11 November 2026", o: ["11 October 2026", "1 November 2026", "21 November 2026"] }
      ]
    }
  ];
  var HARD = 0, EASY = 1;
  // ---------- Rotating backup questions ----------
  function questionPool(step) {
    var own = [], passed = [], later = [];
    function safe(q, owner) {
      for (var k = step + 1; k < STEPS.length; k++) {
        var m = STEPS[k].qs[0];
        var text = q.q.toLowerCase(), answer = q.a.toLowerCase();
        if (text === m.q.toLowerCase()) return false;
        var target = m.a.toLowerCase();
        if (answer === target || answer.indexOf(target) >= 0 || text.indexOf(target) >= 0) return false;
      }
      return true;
    }
    STEPS.forEach(function (st, i) {
      st.qs.slice(1).forEach(function (q) {
        var item = { id: q.q, owner: i, q: q };
        if (i === step) own.push(item);
        else if (i < step) passed.push(item);
        else if (safe(q, i)) later.push(item);
      });
    });
    return [own, passed, later];
  }
  function findQuestion(id) {
    for (var i = 0; i < STEPS.length; i++)
      for (var j = 0; j < STEPS[i].qs.length; j++)
        if (STEPS[i].qs[j].q === id) return STEPS[i].qs[j];
    return null;
  }
  function newQuiz(step, previous) {
    var main = STEPS[step].qs[0].q;
    var history = previous ? previous.history.slice() : [];
    if (history.indexOf(main) < 0) history.push(main);
    return { current: main, seen: [], history: history, orders: previous ? previous.orders : {} };
  }
  function restoreQuiz(saved, step, level) {
    var valid = saved && typeof saved === "object" && !Array.isArray(saved);
    var z = newQuiz(step, null);
    if (valid) {
      if (Array.isArray(saved.history)) saved.history.forEach(function (id) {
        if (findQuestion(id) && z.history.indexOf(id) < 0) z.history.push(id);
      });
      if (saved.orders && typeof saved.orders === "object" && !Array.isArray(saved.orders)) {
        STEPS.forEach(function (st) { st.qs.forEach(function (q) {
          if (!Object.prototype.hasOwnProperty.call(saved.orders, q.q)) return;
          var o = saved.orders[q.q], all = [q.a].concat(q.o);
          if (Array.isArray(o) && o.length === all.length && all.every(function (x) { return o.indexOf(x) >= 0; })) z.orders[q.q] = o.slice();
        }); });
      }
    }
    var allowed = [].concat.apply([], questionPool(step));
    var ids = allowed.map(function (x) { return x.id; });
    if (level !== HARD) {
      z.current = valid && ids.indexOf(saved.current) >= 0 ? saved.current : ids[0];
      if (z.history.indexOf(z.current) < 0) z.history.push(z.current);
    }
    if (valid && Array.isArray(saved.seen)) saved.seen.forEach(function (id) {
      if (ids.indexOf(id) >= 0 && z.seen.indexOf(id) < 0) z.seen.push(id);
    });
    if (level !== HARD && z.seen.indexOf(z.current) < 0) z.seen.push(z.current);
    return z;
  }
  function nextBackup() {
    var z = state.quiz, groups = questionPool(state.step);
    function pick(excludePrevious) {
      for (var g = 0; g < groups.length; g++) {
        var list = groups[g].filter(function (x) {
          return z.seen.indexOf(x.id) < 0 && (!excludePrevious || x.id !== z.current);
        });
        if (list.length) {
          // Prefer questions she has not encountered anywhere else in this hunt.
          var unseen = list.filter(function (x) { return z.history.indexOf(x.id) < 0; });
          if (unseen.length) list = unseen;
          return list[Math.floor(Math.random() * list.length)];
        }
      }
      return null;
    }
    var next = pick(false);
    if (next && next.id === z.current) {
      z.seen.push(next.id);
      next = pick(true);
    }
    if (!next) {
      z.seen = [];
      next = pick(true);
    }
    if (next) {
      z.current = next.id;
      if (z.seen.indexOf(next.id) < 0) z.seen.push(next.id);
      if (z.history.indexOf(next.id) < 0) z.history.push(next.id);
    }
  }


  var LEVELS = ["The tricky one", "Just for us"];
  // v5 (Dec 30 2026): the digits are no longer in the boxes. After "Found it" on treasures 1-4 the app reveals one code
  // piece. Treasure 5 (Taym's cradle: letter + big gift) reveals none. Pieces are only rendered once collected.
  var PIECES = ["11", "09", "20", "25"];
  var REVEAL_SUB = ["I've pinned it to your map, my dear 📌", "I've pinned it to your map, my dear 📌", "I've pinned it to your map, my dear 📌",
    "That's all 4! One last treasure to go 💛"];
  var CODE_HINT = "💍 Hint: These 8 numbers are the day I first saw you in person, at Leto Cafe in Dubai Mall. The day everything began.";
  // Baby Taym counts the treasures on each clue card (exact wording from Sijhah). Counts 1-5 only, never the code pieces.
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
  var LOCK_MS = 30000, HINT_DELAY = 25000, KEY = "safiya-hunt-v1"; // v4: progress lives in sessionStorage (same key)
  var SECRET = PIECES.join(""); // compared only; the pieces are shown one by one as she collects them

  // ---------- State ----------
  // v4 fresh start: progress is kept per tab (sessionStorage). A refresh keeps her place; a new tab, a new device or
  // a new browser starts at the landing. Old localStorage progress from v1-v3 is deleted and never resumed.
  try { localStorage.removeItem(KEY); } catch (e) {}
  var state = load();
  function fresh() { return { v: 2, screen: "avatar", step: 0, level: HARD, lockUntil: 0, quiz: newQuiz(0, null) }; }
  // Saved progress is untrusted: v1 had 3 levels (2 = easy) and must never break v2.
  // Anything odd is clamped; unknown shapes start over.
  function load() {
    var s = null;
    try { s = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
    var screens = ["avatar", "intro", "question", "clue", "reminder", "code", "video"];
    if (!s || typeof s !== "object" || screens.indexOf(s.screen) < 0) return fresh();
    var step = Math.floor(Number(s.step));
    if (!(step >= 0 && step <= 4)) return fresh();
    if (s.screen === "reminder" && step === 4) s.screen = "code";
    // v1 levels 1 (medium) and 2 (easy) both mean "already missed HARD", so both map to EASY
    var level = Number(s.level) >= 1 ? EASY : HARD;
    var lock = Number(s.lockUntil) || 0;
    if (lock > Date.now() + LOCK_MS) lock = Date.now() + LOCK_MS; // a clock jump can't lock her out
    return { v: 2, screen: s.screen, step: step, level: level, lockUntil: lock > 0 ? lock : 0, quiz: restoreQuiz(s.quiz, step, level) };
  }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  try { if (sessionStorage.getItem(KEY) !== null) save(); } catch (e) {}

  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hintTimer = null, lockRaf = null, lastOrder = { key: "", list: "" };

  // ---------- Sound (v4) ----------
  // Original music + SFX made for this app (make_audio.py -> media/audio/). Web Audio only: the AudioContext is created /
  // resumed inside her first gesture (iPhone needs that), the music is one looping AudioBufferSourceNode behind a GainNode
  // (smooth ducking), SFX and baby voice lines are one-shot sources. No Web Audio, file:// or a failed fetch/decode:
  // everything stays silent and the hunt works the same. window.__sfxLog records every trigger (tests).
  // Voice lines (media/intro/voice/*.mp3) are only requested when media/intro/voice/voices.json lists them, so a missing
  // file is never fetched (no 404 noise). sync_intro.sh writes that list.
  var SND = (function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    var log = window.__sfxLog = [], t0 = Date.now();
    var V = "?v=13", DIR = "media/audio/", VDIR = "media/intro/voice/", MUTE_KEY = "safiya-hunt-sound";
    var NAMES = ["music-loop", "pop", "correct", "wrong", "tick", "fanfare", "celebrate"];
    var VOICES = ["right", "wrong", "count-1", "count-2", "count-3", "count-4", "count-5", "code-win"];
    var MUSIC = 0.2, DUCK = 0.22, SFX_VOL = { pop: 0.55, tick: 0.35, correct: 0.8, wrong: 0.7, fanfare: 0.75, celebrate: 0.85 };
    var LOOP_S = 14.4;                                   // exact loop length of the WAV master
    var muted = false; try { muted = sessionStorage.getItem(MUTE_KEY) === "off"; } catch (e) {}
    var ok = !!AC && location.protocol !== "file:" && !!window.fetch;
    var ctx = null, master = null, mGain = null, vGain = null;
    var raw = {}, bufs = {}, vraw = {}, vbufs = {}, music = null, onVideo = false, wantMusic = false;
    var voiceEvents = [], ducks = {}, vq = [], vCur = null, musicTarget = 0, loopInfo = null;

    function rec(name, played) { log.push({ name: name, t: Date.now() - t0, played: !!played }); }
    function fetchBuf(url) {
      return fetch(url, { cache: url.indexOf(".json") > 0 ? "no-cache" : "default" })
        .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return url.indexOf(".json") > 0 ? r.json() : r.arrayBuffer(); });
    }
    function decode(ab) {
      return new Promise(function (res, rej) {
        try { var p = ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); }
      });
    }
    function decodeInto(src, dst, name) {
      if (!ctx || !src[name] || dst[name]) return;
      var ab = src[name]; src[name] = null;               // decodeAudioData detaches the buffer
      decode(ab).then(function (b) { dst[name] = b; if (name === "music-loop") startMusic(); }, function () {});
    }
    function decodeAll() {
      NAMES.forEach(function (n) { decodeInto(raw, bufs, n); });
      VOICES.forEach(function (n) { decodeInto(vraw, vbufs, n); });
    }
    // Prefetch the bytes on load (small files, ~180 KB). Decoding waits for the AudioContext (first gesture).
    if (ok) {
      NAMES.forEach(function (n) { fetchBuf(DIR + n + ".mp3" + V).then(function (ab) { raw[n] = ab; decodeAll(); }, function () {}); });
      fetchBuf(VDIR + "voices.json" + V).then(function (j) {
        (j && j.files || []).forEach(function (n) {
          if (VOICES.indexOf(n) < 0) return;
          fetchBuf(VDIR + n + ".mp3" + V).then(function (ab) { vraw[n] = ab; decodeAll(); }, function () {});
        });
      }, function () {});
    }

    function now() { return ctx.currentTime; }
    function ramp(param, to, secs) {
      if (!ctx) return;
      var t = now();
      try { param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); param.linearRampToValueAtTime(to, t + secs); }
      catch (e) { param.value = to; }
    }
    function ducked() { for (var k in ducks) if (ducks[k]) return true; return false; }
    function applyMusic(secs) {
      musicTarget = music ? (ducked() ? MUSIC * DUCK : MUSIC) : 0;
      if (mGain) ramp(mGain.gain, musicTarget, secs || 0.3);
    }
    // Create / resume the context. Called from every gesture until it is running (iPhone: must be inside the tap).
    function unlock() {
      if (!ok) return;
      try {
        if (!ctx) {
          ctx = new AC();
          master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
          mGain = ctx.createGain(); mGain.gain.value = 0; mGain.connect(master);
          vGain = ctx.createGain(); vGain.gain.value = 1; vGain.connect(master);
          // iPhone: let Web Audio play with the ring/silent switch on silent (Safari 16.4+; ignored elsewhere)
          try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
          decodeAll();
        }
        if (ctx.state !== "running") {
          var b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();   // old iOS unlock: a silent sample
          s.buffer = b; s.connect(ctx.destination); s.start(0);
          var p = ctx.resume && ctx.resume(); if (p && p.catch) p.catch(function () {});
        }
      } catch (e) { ok = false; ctx = null; return; }
      wantMusic = true; startMusic();
    }
    // Seamless loop: MP3 adds encoder priming/padding, so loop exactly LOOP_S seconds starting after the priming.
    function loopPoints(b) {
      var len = Math.round(LOOP_S * b.sampleRate), extra = b.length - len, off = 0;
      if (extra > 0) {
        var d = b.getChannelData(0);
        while (off < extra && Math.abs(d[off]) < 0.03) off++;
        if (off >= extra) off = 0;
      }
      return extra >= 0 ? { start: off / b.sampleRate, end: (off + len) / b.sampleRate } : { start: 0, end: b.duration };
    }
    function startMusic() {
      if (!ctx || !wantMusic || onVideo || music || !bufs["music-loop"]) return;
      try {
        var b = bufs["music-loop"], s = ctx.createBufferSource(), lp = loopInfo = loopPoints(b);
        s.buffer = b; s.loop = true; s.loopStart = lp.start; s.loopEnd = lp.end;
        s.connect(mGain); mGain.gain.cancelScheduledValues(now()); mGain.gain.setValueAtTime(0, now());
        s.start(0, lp.start); music = s;
        rec("music-start", !muted); applyMusic(1.2);       // gentle fade-in
      } catch (e) {}
    }
    function stopMusic() {
      var s = music; music = null; applyMusic(0.6);       // fade out, then stop the source
      if (s) { try { s.stop(now() + 0.65); } catch (e) {} }
      rec("music-stop", !!s && !muted);
    }
    function sfx(name) {
      var b = bufs[name], played = !!(ctx && b && !muted && ctx.state === "running");
      rec(name, played);
      if (!played) return;
      try {
        var s = ctx.createBufferSource(), g = ctx.createGain();
        g.gain.value = SFX_VOL[name] || 0.7; s.buffer = b; s.connect(g); g.connect(master); s.start(0);
      } catch (e) {}
    }
    function duck(why, on) {
      var was = ducked(); ducks[why] = !!on; var is = ducked();
      if (was !== is) { rec(is ? "music-duck" : "music-unduck", !!music && !muted); applyMusic(0.3); }
    }
    // Baby voice lines: queued so they never overlap, music ducked underneath. Returns the line's length (0 = not played).
    function voice(name) {
      var b = vbufs[name], played = !!(ctx && b && !muted && ctx.state === "running");
      rec("voice:" + name, played);
      if (!played) return 0;
      vq.push(name); if (!vCur) nextVoice();
      return b.duration;
    }
    function nextVoice() {
      var n = vq.shift();
      if (!n) { vCur = null; duck("voice", false); return; }
      try {
        var s = ctx.createBufferSource(); s.buffer = vbufs[n]; s.connect(vGain);
        s.onended = function () { if (vCur === s) nextVoice(); };
        s.__voiceName = n;
        vCur = s; duck("voice", true); s.start(0);
        voiceEvents.push({name:n, event:"start", time:ctx.currentTime});
        var st = ctx.currentTime;
        s.addEventListener("ended", function () { voiceEvents.push({name:n, event:"end", time:ctx.currentTime, elapsed:ctx.currentTime-st}); });
      } catch (e) { vCur = null; duck("voice", false); }
    }
    function stopVoices() {
      vq = []; var s = vCur; vCur = null;
      if (s) { try { s.stop(); } catch (e) {} }
      duck("voice", false);
    }
    // Music follows the screen: stopped (faded out) on the final video screen, back on any other screen.
    function screen(name) {
      var v = name === "video";
      if (v === onVideo) return;
      onVideo = v;
      if (v) { stopVoices(); stopMusic(); } else startMusic();
    }
    function setMuted(m) {
      muted = !!m;
      try { sessionStorage.setItem(MUTE_KEY, muted ? "off" : "on"); } catch (e) {}
      if (master) ramp(master.gain, muted ? 0 : 1, 0.15);
      if (muted) stopVoices();
    }
    // First gesture anywhere (Tap to hear me, any button, the title...) unlocks audio and starts the music.
    ["pointerdown", "touchend", "click", "keydown"].forEach(function (ev) {
      document.addEventListener(ev, function () { if (!ctx || ctx.state !== "running") unlock(); }, { capture: true, passive: true });
    });
    document.addEventListener("visibilitychange", function () {
      if (!ctx) return;
      try {
        var p = document.hidden ? ctx.suspend() : ctx.resume();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    });
    window.__audio = {
      info: function () {
        return { ok: ok, ctx: ctx ? ctx.state : null, muted: muted, music: !!music, onVideo: onVideo, ducked: ducked(),
          musicTarget: musicTarget, musicGain: mGain ? mGain.gain.value : null, master: master ? master.gain.value : null,
          voiceEvents: voiceEvents.slice(), currentVoice: vCur ? vCur.__voiceName : null,
          time: ctx ? ctx.currentTime : 0, loaded: Object.keys(bufs), voices: Object.keys(vbufs), loop: loopInfo };
      }
    };
    return { sfx: sfx, voice: voice, duck: duck, stopVoices: stopVoices, screen: screen,
      muted: function () { return muted; }, setMuted: setMuted };
  })();

  // Pop on every button tap (answers, Start, Found it, Unlock, hint chips...). The sound toggle pops itself.
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest("button");
    if (b && b.id !== "snd-toggle") SND.sfx("pop");
  }, true);
  // 🔊/🔇 toggle (remembered for this tab). Muted = no music, no SFX, no voice lines.
  function paintToggle() {
    var m = SND.muted(), t = $("snd-toggle");
    t.textContent = m ? "🔇" : "🔊";
    t.setAttribute("aria-label", m ? "Sound off. Tap to turn sound on" : "Sound on. Tap to mute");
    t.setAttribute("aria-pressed", m ? "true" : "false");
  }
  $("snd-toggle").addEventListener("click", function () {
    SND.setMuted(!SND.muted()); paintToggle(); SND.sfx("pop");
    // v6: the toggle also silences Taym's talking intro and the final video (the dance loop is always silent).
    try { if (ivMode === "talk") IV.muted = SND.muted(); } catch (e) {}
    try { $("video").muted = SND.muted(); } catch (e) {}
  });
  paintToggle();

  // ---------- Rendering ----------
  function showScreen(name) {
    ["avatar", "intro", "question", "code", "video"].forEach(function (n) {
      $("s-" + n).classList.toggle("on", n === name);
    });
    document.body.classList.toggle("vid", name === "video");
    document.body.classList.toggle("av", name === "avatar");
    document.body.classList.toggle("intro", name === "intro");
    document.body.classList.toggle("code", name === "code");
    SND.screen(name);
    fitRoute();
  }
  function hideOverlays() {
    ["o-lock", "o-clue", "o-reminder"].forEach(function (id) { $(id).hidden = true; });
    $("rem-piece").textContent = ""; $("rem-text").textContent = "";   // the reveal card holds a piece only while it is open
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
      var tf = routeTarget().f;   // re-read: the map may re-fit mid-glide (e.g. the pieces strip grows), moving the stops
      routeF = from + (tf - from) * e; placeMarker(path, L, routeF);
      if (k < 1) routeRaf = requestAnimationFrame(step);
      else { routeF = tf; $("route").classList.remove("moving"); }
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

  // ---------- Code pieces (v5) ----------
  // How many pieces she has: derived from the saved state, so a same-tab refresh restores them and a fresh start
  // (new tab, hidden reset) has none. Piece N is collected only once she taps "Found it" on treasure N.
  function collected() {
    var s = state.screen;
    if (s === "code" || s === "video") return 4;
    if (s === "reminder") return Math.min(4, state.step + 1);
    if (s === "question" || s === "clue") return Math.min(4, state.step);
    return 0;
  }
  function slotsHTML(n, fresh) {
    var h = "";
    for (var i = 0; i < 4; i++) h += i < n ? '<b class="pc got' + (i === fresh ? " new" : "") + '">' + PIECES[i] + "</b>" : '<b class="pc empty" aria-hidden="true">?</b>';
    return h;
  }
  function renderPieces(fresh) {
    var n = collected(), show = state.screen === "question" || state.screen === "clue" || state.screen === "reminder";
    $("pc-slots").innerHTML = show ? slotsHTML(n, fresh) : "";
    $("pieces").setAttribute("aria-label", "Secret code pieces: " + (show ? n : 0) + " of 4 collected");
    $("pieces").classList.toggle("on", show);
    $("code-pc-slots").innerHTML = state.screen === "code" ? slotsHTML(4, -1) : "";
  }

  function render() {
    clearTimeout(hintTimer); cancelAnimationFrame(lockRaf);
    hideOverlays(); stopIntro();
    renderPieces(-1);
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
    var q = state.level === HARD ? STEPS[state.step].qs[0] : findQuestion(state.quiz.current);
    $("qcard").style.visibility = "";
    $("q-step").textContent = "Treasure " + (state.step + 1) + " of 5";
    var chip = $("q-level"); chip.textContent = LEVELS[state.level]; chip.className = "chip l" + state.level;
    $("q-text").textContent = q.q;
    var box = $("q-options"); box.innerHTML = ""; box.className = "options";
    var all = [q.a].concat(q.o), order = shuffle(all), previous = state.quiz.orders[q.q];
    // A returning question gets a different answer order, including after a refresh.
    if (previous) {
      var n = 0;
      while (order.join("|") === previous.join("|") && n++ < 20) order = shuffle(all);
      if (order.join("|") === previous.join("|")) order = order.slice(1).concat(order.slice(0, 1));
    }
    if (!passive) { state.quiz.orders[q.q] = order.slice(); save(); }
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
    var hint = state.step === 3 ? q.hint : null;
    var chipBtn = $("nudge-chip"); chipBtn.hidden = true;
    chipBtn.onclick = hint ? function () { openHint(hint); } : null;
    if (!passive && hint) hintTimer = setTimeout(function () { openHint(hint); chipBtn.hidden = false; }, HINT_DELAY);
  }

  function answer(btn, ok) {
    clearTimeout(hintTimer); closeHint();
    $("q-options").classList.add("done");
    if (ok) {
      btn.classList.add("right");
      SND.sfx("correct"); confetti();
      setTimeout(function () { SND.voice("right"); }, 350);
      state.screen = "clue"; save();
      setTimeout(showClue, reduce ? 200 : 900);
    } else {
      btn.classList.add("wrong");
      SND.sfx("wrong"); SND.voice("wrong");
      var card = $("qcard"); card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
      if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) {}
      // Wrong answer: choose the next backup now, save it, and show it after the existing lock.
      state.level = EASY;
      nextBackup();
      state.lockUntil = Date.now() + LOCK_MS; save();
      setTimeout(function () { $("qcard").style.visibility = "hidden"; startLock(); }, 650);
    }
  }

  function startLock() {
    var o = $("o-lock"); o.hidden = false; o.classList.toggle("breathe", !reduce);
    var C = 2 * Math.PI * 52, sec = Math.ceil((state.lockUntil - Date.now()) / 1000);
    (function tick() {
      var left = state.lockUntil - Date.now();
      // soft tick about once a second (on each whole-second boundary), none once the lock is over
      if (left > 0 && Math.ceil(left / 1000) < sec) { sec = Math.ceil(left / 1000); SND.sfx("tick"); }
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
    SND.sfx("fanfare");
    if (!ap.classList.contains("no-art")) SND.voice("count-" + (state.step + 1));
  }
  // The reveal card: "Here's your secret code piece N of 4:" + the piece. Sparkle + chime only when she just tapped
  // "Found it" (not when a refresh restores the card).
  function showReminder(celebrate) {
    var i = Math.min(3, state.step);
    $("rem-kicker").textContent = "Treasure " + (state.step + 1) + " found!";
    $("rem-text").textContent = "Here's your secret code piece " + (i + 1) + " of 4:";
    $("rem-piece").textContent = PIECES[i];
    $("rem-sub").textContent = REVEAL_SUB[i];
    $("o-reminder").hidden = false;
    if (celebrate) { SND.sfx("correct"); confetti(); }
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
  var blessingFinal = false;
  function submitCode() {
    var v = $("code-input").value.replace(/\D/g, "");
    var wrap = $("code-wrap");
    if (v.length < 8) { $("code-msg").textContent = "All 8 numbers, my dear. Count again 💕"; nudge(wrap); SND.sfx("wrong"); return; }
    if (v === SECRET) {
      $("code-msg").textContent = "";
      state.screen = "video"; save();
      closeHint(); renderPieces(-1); renderRoute(); showScreen("video");   // showScreen("video") fades the music out and keeps it stopped
      confetti(); SND.sfx("celebrate");
      // Baby Taym's "code-win" line, only if that voice file exists: the final video waits for it (3.2 s max; his line is ~3.1 s).
      // The video is blessed for later play() inside this tap (play + pause), so iPhone still allows its sound.
      var wait = SND.voice("code-win");
      if (wait > 0) {
        var fv = $("video"); $("tap-play").hidden = true; blessingFinal = true;
        try { var pp = fv.play(); if (pp && pp.catch) pp.catch(function () {}); fv.pause(); } catch (e) {}
        setTimeout(function () {
          blessingFinal = false;
          if (state.screen === "video" && fv.paused && fv.currentTime < 0.1) renderVideo(true);
        }, Math.round(Math.min(wait, 3.2) * 1000) + 150);
      } else renderVideo(true);
    } else {
      $("code-msg").textContent = "Not quite, my dear. Check the order and try again ❤️"; SND.sfx("wrong");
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
  // poster is shown instead. When the talk ends, "Let's go, Mama!" appears.
  // The video is paused whenever the landing is left (start, reset, any render) or the page is hidden.
  var IV = $("intro-video"), film = $("film"), ivFailed = false;
  var LOOP_SRC = "media/intro/taym-dance-loop.mp4?v=13", LOOP_POSTER = "media/intro/taym-dance-poster.jpg?v=13";
  var TALK_SRC = "media/intro/captain-taym-intro.mp4?v=13", TALK_POSTER = "media/intro/captain-taym-poster.jpg?v=13";
  var ivMode = "loop", loopBroken = false, switching = false;
  // v6: smooth loop -> talk. Changing the <video> src blanks the frame (cream background, then the talking video's
  // own fade-in from dark, ~0.35 s). So the last loop frame is copied to #film-hold and kept on top until the talk
  // has faded in (currentTime >= 0.38), then the hold fades out over 260 ms. Replay from the end keeps the end still
  // (.warming) the same way.
  var HOLD = $("film-hold"), holdTimer = null, warmTimer = null;
  function holdLoopFrame() {
    try {
      if (!HOLD || !HOLD.getContext || IV.readyState < 2 || !IV.videoWidth) return false;
      HOLD.width = IV.videoWidth; HOLD.height = IV.videoHeight;
      HOLD.getContext("2d").drawImage(IV, 0, 0, HOLD.width, HOLD.height);
      HOLD.classList.remove("fade"); HOLD.classList.add("on");
      return true;
    } catch (e) { return false; }
  }
  function releaseHold() {
    clearTimeout(holdTimer); holdTimer = null;
    if (!HOLD || !HOLD.classList.contains("on")) return;
    // HS-3: drop the held dance frame in one step. A 260 ms fade blended the dance pose over the talking pose
    // (a see-through double Taym for a few frames); by now the talk is fully bright, so a straight cut is clean.
    HOLD.classList.remove("on", "fade");
  }
  function watchBright(done) {
    var t0 = Date.now();
    (function tick() {
      if (ivMode !== "talk") { done(false); return; }
      if ((IV.currentTime >= 0.38 && IV.readyState >= 2) || IV.ended || Date.now() - t0 > 1600) { done(true); return; }
      setTimeout(tick, 40);
    })();
  }
  function endWarm() { clearTimeout(warmTimer); warmTimer = null; film.classList.remove("warming"); }
  function setLabel(t) { $("intro-play-label").textContent = t; }
  function introDone(failed) {
    $("av-start").hidden = false;
    $("av-start").classList.toggle("ready", !failed);
  }
  function showLoopButton() {
    $("intro-play").hidden = false;
    $("av-start").hidden = true;
    $("av-start").classList.remove("ready");
  }
  function loadLoop() {
    resetIntroWatch(); introBlocked = false;
    ivMode = "loop"; switching = false; SND.duck("talk", false);
    film.classList.remove("playing", "ended", "talk"); endWarm(); releaseHold(); endHoldClear();
    IV.muted = true;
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
  function stopIntro() { try { if (!IV.paused) IV.pause(); } catch (e) {} talkDuck(); }
  // Music ducks while Taym's talking intro plays (his own sound) and comes back when it ends, pauses or is left.
  function talkDuck() { SND.duck("talk", ivMode === "talk" && !IV.paused && !IV.ended && state.screen === "avatar"); }
  ["play", "playing", "pause", "ended", "emptied", "error"].forEach(function (ev) { IV.addEventListener(ev, talkDuck); });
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
    var held = false;
    if (fromLoop && !loopBroken) held = holdLoopFrame();
    ivMode = "talk";
    if (!fromLoop && (restart || IV.ended || film.classList.contains("ended"))) {
      endWarm(); film.classList.add("warming");   // keep the end still up while the talk fades in from dark
    }
    film.classList.remove("ended"); film.classList.add("talk"); endHoldClear();
    if (fromLoop) {
      switching = true;
      IV.loop = false; IV.poster = TALK_POSTER;
      try { IV.pause(); } catch (e) {}
      IV.src = TALK_SRC;
      try { IV.load(); } catch (e) {}
    } else if (restart || IV.ended) {
      try { IV.currentTime = 0; } catch (e) {}
    }
    IV.muted = SND.muted(); IV.defaultMuted = false;
    if (SND.muted()) IV.setAttribute("muted", ""); else IV.removeAttribute("muted");
    IV.volume = 1;
    if (held) { clearTimeout(holdTimer); watchBright(function () { releaseHold(); }); }
    if (film.classList.contains("warming")) { clearTimeout(warmTimer); watchBright(function () { endWarm(); }); }
    $("intro-play").hidden = true;
    $("av-start").hidden = true;
    resetIntroWatch(); introBlocked = false;
    var p;
    try { p = IV.play(); }
    catch (e) { switching = false; introFail(); return; }
    switching = false;
    if (p && p.catch) p.catch(function (err) {
      if (err && err.name === "NotSupportedError") introFail();
      else if (!ivFailed && IV.paused) {
        if (!err || err.name !== "AbortError") introBlocked = true;
        $("intro-play").hidden = false; setLabel("Tap to hear me, Mama!");
      }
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
  // HS-3: the talking intro fades to near-black over its last ~0.45 s (15.53-16.0 s). Just before that fade, lay the
  // bright end still (taym-end.jpg, frame at 15.30 s) over the video and fade it in, so the end never goes dark.
  // Sound keeps playing to the natural end; the "ended" handler then shows the same still with the replay button.
  var END_FADE_AT = 15.45;
  function endHoldCheck() {
    if (ivMode !== "talk" || film.classList.contains("ended") || film.classList.contains("endhold")) return;
    var d = IV.duration;
    if (!d || !isFinite(d)) return;
    if (IV.currentTime >= d * (END_FADE_AT / 16)) film.classList.add("endhold");
  }
  function endHoldClear() { film.classList.remove("endhold"); }
  IV.addEventListener("timeupdate", endHoldCheck);
  (function endHoldLoop() {
    if (ivMode === "talk" && !IV.paused) endHoldCheck();
    (window.requestAnimationFrame || function (f) { setTimeout(f, 80); })(endHoldLoop);
  })();
  IV.addEventListener("ended", finishTalk);
  function finishTalk() {
    if (ivMode !== "talk") { if (ivMode === "loop" && !loopBroken) playLoop(); return; }   // loop fallback if loop attr ignored
    endHoldClear();
    film.classList.remove("playing"); film.classList.add("ended");
    setLabel("Hear Taym again ↺"); $("intro-play").hidden = false;
    introDone(false);
  }
  IV.addEventListener("error", introFail);

  // Without a way to bypass the intro, offer the normal ending if the video cannot load or stops progressing.
  var introWatchTime = -1, introProgressAt = Date.now(), introBlocked = false;
  function resetIntroWatch() {
    introWatchTime = IV.currentTime;
    introProgressAt = Date.now();
  }
  setInterval(function () {
    if (state.screen !== "avatar" || ivFailed || document.hidden) { resetIntroWatch(); return; }
    if (ivMode === "loop") {
      if (IV.readyState >= 1 || IV.currentTime !== introWatchTime) { resetIntroWatch(); return; }
      if (Date.now() - introProgressAt >= 15000 && $("av-start").hidden) introDone(true);
      return;
    }
    if (film.classList.contains("ended")) { resetIntroWatch(); return; }
    if (IV.ended) { finishTalk(); return; }
    if (!IV.paused && IV.currentTime !== introWatchTime) {
      introBlocked = false; resetIntroWatch(); return;
    }
    if (IV.paused && !introBlocked) { resetIntroWatch(); return; }
    if (Date.now() - introProgressAt >= 12000 && $("av-start").hidden) {
      var d = IV.duration;
      if (d && isFinite(d) && IV.currentTime >= d - 0.25) finishTalk();
      else { releaseHold(); endWarm(); introDone(true); }
    }
  }, 500);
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
    var box = $("confetti"), bits = ["★", "✦", "♥", "•", "✶"], cols = ["#ff6a2b", "#11998a", "#2d4fd8", "#1d1b33", "#ffb000", "#e8431f"], mine = [];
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
      box.appendChild(e); mine.push(e);
    }
    // each burst clears only its own bits (the answer burst must not wipe the reveal-card burst that follows it)
    setTimeout(function () { mine.forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); }); }, 4200);
  }

  // ---------- Events ----------
  $("av-start").addEventListener("click", leaveLanding);
  $("start").addEventListener("click", function () { state = fresh(); state.screen = "question"; save(); render(); });
  $("found").addEventListener("click", function () {
    if (state.step < 4) { state.screen = "reminder"; save(); $("o-clue").hidden = true; renderPieces(state.step); renderRoute(); showReminder(true); }
    else { state.screen = "code"; save(); render(); }
  });
  $("next-step").addEventListener("click", function () {
    state.step += 1; state.level = HARD; state.lockUntil = 0; state.screen = "question"; state.quiz = newQuiz(state.step, state.quiz); save(); render();
    renderPieces(state.step - 1);   // the piece she just got lands on the strip with a little pop
  });
  $("hint-close").addEventListener("click", closeHint);
  $("code-hint-chip").addEventListener("click", function () { openHint(CODE_HINT); });
  var ci = $("code-input");
  ["input", "focus", "blur"].forEach(function (ev) { ci.addEventListener(ev, function () { $("code-wrap").classList.remove("bad"); if (ev === "input") $("code-msg").textContent = ""; renderCode(); }); });
  ci.addEventListener("input", function () { if (ci.value.length === 8) ci.blur(); }); // keyboard closes, Unlock is in view
  ci.addEventListener("keydown", function (e) { if (e.key === "Enter") submitCode(); });
  $("code-submit").addEventListener("click", submitCode);
  $("play-again").addEventListener("click", function () { blessingFinal = false; var v = $("video"); v.currentTime = 0; $("tap-play").hidden = true; var p = v.play(); if (p && p.catch) p.catch(function () { $("tap-play").hidden = false; }); });
  $("tap-play").addEventListener("click", function () { blessingFinal = false; $("tap-play").hidden = true; var v = $("video"); if (!v.played.length) try { v.currentTime = 0; } catch (e) {} var p = v.play(); if (p && p.catch) p.catch(function () { $("tap-play").hidden = false; }); });
  $("video").addEventListener("play", function () { $("tap-play").hidden = true; if (!blessingFinal) SND.stopVoices(); });

  // Hidden reset: long-press the title for 3 seconds
  var title = $("title"), pressT = null;
  function pressStart(e) { if (e.cancelable) e.preventDefault(); title.classList.add("pressing"); pressT = setTimeout(doReset, 3000); }
  function pressEnd() { clearTimeout(pressT); title.classList.remove("pressing"); }
  function doReset() {
    title.classList.remove("pressing");
    blessingFinal = false; SND.stopVoices();
    try { sessionStorage.removeItem(KEY); } catch (e) {}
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
