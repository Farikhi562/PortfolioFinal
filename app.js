/* app.js: merender beranda dari content.js, maket 3D di hero, potret 360, dan lightbox. */
(function () {
  "use strict";
  var seo = document.getElementById("seo-static"); if (seo) seo.remove();
  var C = window.CONTENT, P = C.person, H = C.hero;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function pic(src, alt, w, h) { var im = new Image(); im.loading = "lazy"; im.decoding = "async"; if (w) { im.width = w; im.height = h; } im.alt = alt || ""; im.src = "/" + src; return im; }
  function link(text, href, cls) { var a = el("a", cls || "link", text); a.href = href; if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; } return a; }
  function sec(id) { return $("#" + id + " .wrap"); }

  /* ---------- Navigasi ---------- */
  var nav = $("#nav"), burger = $("#burger"), links = $("#navLinks"), map = {};
  C.nav.forEach(function (n) { var a = el("a", null, n.label); a.href = "#" + n.id; links.appendChild(a); map[n.id] = a; });
  function menu(open) { nav.classList.toggle("is-open", open); burger.setAttribute("aria-expanded", open); burger.textContent = open ? "Close" : "Menu"; document.documentElement.classList.toggle("lock", open); }
  burger.addEventListener("click", function () { menu(!nav.classList.contains("is-open")); });
  links.addEventListener("click", function (e) { if (e.target.closest("a")) menu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("is-open")) { menu(false); burger.focus(); } });
  window.matchMedia("(min-width:60.01rem)").addEventListener("change", function (e) { if (e.matches) menu(false); });
  var cv = $("#cv"); if (P.cv) { cv.href = "/" + P.cv.file; cv.setAttribute("download", P.cv.filename); }

  /* ---------- Pemutar frame: dipakai maket (busur terbatas) dan potret (360 penuh) ---------- */
  function Turntable(o) {
    var ctx = o.canvas.getContext("2d"), frames = [], pos = o.start || 0, vel = 0, raf = 0, drag = null, tween = null, visible = false, self = {};
    function clampPos(p) { return o.wrap ? ((p % o.n) + o.n) % o.n : Math.max(0, Math.min(o.n - 1, p)); }
    function near(i) { for (var k = 0; k < o.n; k++) { var a = frames[o.wrap ? (i + k) % o.n : Math.min(o.n - 1, i + k)] || frames[o.wrap ? (i - k + o.n) % o.n : Math.max(0, i - k)]; if (a) return a; } return null; }
    function draw() {
      var i = Math.floor(pos), t = pos - i, a = near(i), b = frames[o.wrap ? (i + 1) % o.n : Math.min(o.n - 1, i + 1)], W = o.canvas.width, Hh = o.canvas.height;
      if (!a) return;
      ctx.globalCompositeOperation = "copy"; ctx.globalAlpha = b && t > .02 ? 1 - t : 1; ctx.drawImage(a, 0, 0, W, Hh);
      if (b && t > .02) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = t; ctx.drawImage(b, 0, 0, W, Hh); }
      if (o.onDraw) o.onDraw(pos);
    }
    function step(ts) {
      raf = 0;
      if (tween) { if (!tween.t0) tween.t0 = ts; var p = Math.min(1, (ts - tween.t0) / tween.d), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; pos = clampPos(tween.a + (tween.b - tween.a) * e); if (p >= 1) tween = null; }
      else if (!drag && Math.abs(vel) > .004) { pos = clampPos(pos + vel); vel *= .92; }
      draw();
      if (visible && (tween || drag || Math.abs(vel) > .004)) kick();
    }
    function kick() { if (!raf) raf = requestAnimationFrame(step); }
    self.set = function (p) { tween = null; vel = 0; pos = clampPos(p); kick(); };
    self.sweep = function (a, b, d) { tween = { a: a, b: b, d: d, t0: 0 }; kick(); };
    self.nudge = function (d) { tween = null; vel = 0; pos = clampPos(pos + d); kick(); };
    self.load = function (done) {
      var order = [o.start || 0]; for (var k = 1; k < o.n; k++) { order.push((order[0] + k) % o.n); }
      if (!o.wrap) order.sort(function (x, y) { return Math.abs(x - o.start) - Math.abs(y - o.start); });
      var q = order.slice(), left = o.n;
      function next() { if (!q.length) return; var i = q.shift(), im = new Image(); im.decoding = "async"; im.onload = im.onerror = function (e) { if (e.type === "load") frames[i] = im; if (--left === o.n - 1) { draw(); if (o.onReady) o.onReady(); } if (!left && done) done(); next(); }; im.src = o.src(i); }
      for (var j = 0; j < 4; j++) next();
    };
    o.area.addEventListener("pointerdown", function (e) { if (e.target.closest("a,button,input")) return; drag = { x: e.clientX }; tween = null; vel = 0; try { o.area.setPointerCapture(e.pointerId); } catch (x) {} });
    o.area.addEventListener("pointermove", function (e) { if (!drag) return; var d = (e.clientX - drag.x) * o.speed; drag.x = e.clientX; vel = d * .6; pos = clampPos(pos + d); kick(); });
    function end() { drag = null; if (reduced) vel = 0; kick(); }
    o.area.addEventListener("pointerup", end); o.area.addEventListener("pointercancel", end);
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) { kick(); if (o.onVisible) { o.onVisible(); o.onVisible = null; } } }, { threshold: .05 }).observe(o.area);
    return self;
  }

  /* ---------- Maket 3D di hero ---------- */
  (function () {
    var box = $("#model"), still = $("img", box), canvas = $("canvas", box), pins = $("#pins"), range = $("#modelAngle"), M = H.model, small = window.innerWidth * (window.devicePixelRatio || 1) < 900;
    canvas.width = small ? 760 : 1280; canvas.height = small ? 475 : 800;
    var pts = null, tags = M.labels.map(function (l) { var p = C.projects.filter(function (x) { return x.id === l[0]; })[0], a = el("a", null, p.name); a.href = "/projects/" + p.id + "/"; a.hidden = true; pins.appendChild(a); return { a: a, k: l[1] }; });
    function place(pos) {
      if (!pts) return; var i = Math.floor(pos), t = pos - i, A = pts[i], B = pts[Math.min(i + 1, pts.length - 1)], w = pins.parentElement.clientWidth, h = pins.parentElement.clientHeight, off = (w - box.clientWidth) / 2;
      tags.forEach(function (g) { g.a.hidden = false; var x = A[g.k][0] + (B[g.k][0] - A[g.k][0]) * t, y = A[g.k][1] + (B[g.k][1] - A[g.k][1]) * t; var px = x / 100 * w, half = g.a.offsetWidth / 2 + 8, cx = Math.max(off + half, Math.min(off + box.clientWidth - half, px)); g.a.style.setProperty("--dx", (Math.max(-half + 16, Math.min(half - 16, px - cx))).toFixed(1) + "px"); g.a.style.transform = "translate(" + cx.toFixed(1) + "px," + (y / 100 * h - 18).toFixed(1) + "px)"; });
    }
    var cur = M.start, tt = Turntable({ canvas: canvas, area: box, n: M.frames, start: M.start, speed: -.045, src: function (i) { return "/assets/model/" + (small ? "s/" : "") + String(i).padStart(2, "0") + ".webp"; },
      onReady: function () { still.style.visibility = "hidden"; }, onDraw: function (p) { cur = p; place(p); if (document.activeElement !== range) range.value = p; } });
    fetch("/assets/model/points.json").then(function (r) { return r.json(); }).then(function (j) { pts = j; place(cur); });
    window.addEventListener("resize", function () { place(cur); });
    range.addEventListener("input", function () { tt.set(+range.value); });
    /* Satu ayunan pembuka supaya kelihatan bisa diputar; dilewati bila gerak dikurangi */
    var go = function () { tt.load(function () { if (!reduced && !saveData && Math.abs(cur - M.start) < .01) tt.sweep(M.start, M.start + 6, 2600); }); };
    if (document.readyState === "complete") go(); else window.addEventListener("load", go);
  })();

  /* ---------- Project ---------- */
  (function () {
    var root = sec("projects");
    function card(p, cls) {
      var c = el("article", "pj" + (cls ? " " + cls : "")), href = "/projects/" + p.id + "/";
      var shot = el("a", "shot"); shot.href = href; shot.tabIndex = -1; shot.setAttribute("aria-hidden", "true"); add(shot, pic(p.thumb, "", 1600, 1000));
      var b = el("div", "pj__b");
      if (cls === "pj--lead") { var o = el("div", "orgs"); add(o, pic("assets/logos/gunadarma.webp", "Universitas Gunadarma", 228, 240), pic("assets/logos/gdgoc.webp", "Google Developer Group on Campus", 424, 243)); b.appendChild(o); }
      var h = el("h3"), a = el("a", null, p.name); a.href = href; h.appendChild(a); b.appendChild(h);
      if (p.program) b.appendChild(el("p", "pj__m", p.program));
      b.appendChild(el("p", "pj__d", p.desc));
      var l = el("p", "pj__l"); var d = link(p.url ? "Details" : "Read the project", href); d.setAttribute("aria-label", d.textContent + ": " + p.name);
      if (p.url) { var v = link("Open site", p.url); v.setAttribute("aria-label", "Open " + p.name + " in a new tab"); l.appendChild(v); }
      l.appendChild(d); b.appendChild(l);
      return add(c, shot, b);
    }
    var live = C.projects.filter(function (p) { return p.status === "Live"; }), idea = C.projects.filter(function (p) { return p.status !== "Live"; });
    root.appendChild(card(idea[0], "pj--lead"));
    var g2 = el("div", "pj2"); idea.slice(1).forEach(function (p) { g2.appendChild(card(p)); }); root.appendChild(g2);
    root.appendChild(el("h3", "sub", "Live now"));
    var g4 = el("div", "pj4"); live.forEach(function (p) { g4.appendChild(card(p)); }); root.appendChild(g4);
  })();

  /* ---------- Lightbox ---------- */
  var lb;
  function open(o) {   // {images:[...], video, title, meta, desc}
    var i = 0;
    if (!lb) { lb = el("dialog", "lb"); document.body.appendChild(lb); lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); }); lb.addEventListener("close", function () { document.documentElement.classList.remove("lock"); lb.textContent = ""; }); }
    lb.textContent = ""; lb.setAttribute("aria-label", o.title);
    var m = el("div", "lb__m"), b = el("div", "lb__b"), t = el("div"), n = el("div", "lb__n"), im;
    if (o.video) { var v = el("video"); v.src = "/" + o.video; v.controls = true; v.playsInline = true; v.poster = "/" + o.images[0]; m.appendChild(v); }
    else { im = el("img"); im.src = "/" + o.images[0]; im.alt = o.alt || o.title; m.appendChild(im); }
    add(t, el("h3", null, o.title), o.meta ? el("p", null, o.meta) : null, o.desc ? el("p", null, o.desc) : null);
    if (o.images.length > 1) { var nx = el("button", "btn btn--line", "Next page"); nx.type = "button"; nx.addEventListener("click", function () { i = (i + 1) % o.images.length; im.src = "/" + o.images[i]; }); n.appendChild(nx); }
    var x = el("button", "btn", "Close"); x.type = "button"; x.addEventListener("click", function () { lb.close(); }); n.appendChild(x);
    add(b, t, n); add(lb, m, b); document.documentElement.classList.add("lock"); lb.showModal(); lb.scrollTop = 0;
  }

  /* ---------- Prestasi ---------- */
  var RANK = { "Peserta": "Participant", "Delegasi Utama": "Main delegate", "Medali Perak": "Silver medal", "Medali Perunggu": "Bronze medal", "Medali Emas": "Gold medal", "Semifinalis, top 81 dari 689 tim": "Semifinalist, top 81 of 689 teams" };
  (function () {
    var root = sec("record"), hi = el("div", "hi");
    C.highlights.forEach(function (h) {
      var a = el("article"), b = el("button", "hi__i" + (h.cert ? " hi__i--cert" : "")); b.type = "button"; b.setAttribute("aria-label", "Enlarge: " + h.title);
      var im = pic(h.image, h.alt, 1080, 763); b.appendChild(im);
      b.addEventListener("click", function () { open({ images: [h.image], alt: h.alt, title: h.title, desc: h.text }); });
      if (!reduced && window.matchMedia("(hover:hover)").matches) {
        b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; im.style.transform = "rotateY(" + (x * 9).toFixed(2) + "deg) rotateX(" + (-y * 9).toFixed(2) + "deg)"; });
        b.addEventListener("pointerleave", function () { im.style.transform = ""; });
      }
      add(a, b, el("h3", null, h.title), el("p", null, h.text), link(h.link[0], h.link[1])); hi.appendChild(a);
    });
    root.appendChild(hi);
    var ul = el("ul", "rows");
    C.achievements.forEach(function (x) {
      var li = el("li"), box = el("div", "rows__n", x.name), n = el("span", "rows__l");
      if (x.cert) { var cb = el("button", "link", "Certificate"); cb.type = "button"; cb.addEventListener("click", function () { open({ images: [x.cert], title: x.name, desc: RANK[x.rank] || x.rank }); }); n.appendChild(cb); }
      if (x.page) n.appendChild(link("Details", x.page));
      if (x.url) n.appendChild(link("Official source", x.url));
      if (n.firstChild) box.appendChild(n);
      add(li, el("span", "rows__y", String(x.year)), box, el("span", "rows__r", RANK[x.rank] || x.rank)); ul.appendChild(li);
    });
    root.appendChild(ul);
    root.appendChild(el("h3", "sub", "Certificates"));
    var g = el("ul", "certs"), LIM = 6;
    C.certificates.forEach(function (c, i) {
      var li = el("li"), k; li.hidden = i >= LIM;
      if (c.url) { k = el("a", "cert"); k.href = c.url; k.target = "_blank"; k.rel = "noopener"; }
      else { k = el("button", "cert"); k.type = "button"; k.addEventListener("click", function () { open({ images: c.full || [c.image], alt: "Sertifikat " + c.title, title: c.title, meta: c.issuer + ", " + c.date }); }); }
      add(k, pic(c.image, "", 1080, 763), el("b", null, c.title), el("span", null, c.issuer + ", " + c.date)); g.appendChild(add(li, k));
    });
    root.appendChild(g);
    var more = el("button", "btn btn--line more", "Show all " + C.certificates.length + " certificates"); more.type = "button";
    more.addEventListener("click", function () { var first = g.children[LIM]; Array.prototype.forEach.call(g.children, function (l) { l.hidden = false; }); more.remove(); $(".cert", first).focus(); });
    root.appendChild(more);
  })();

  /* ---------- Tentang ---------- */
  (function () {
    var root = sec("about"), box = el("div", "about"), fig = el("figure", "turn"), canvas = el("canvas");
    canvas.width = 640; canvas.height = 576; canvas.tabIndex = 0; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "360 degree portrait of Muhamad Fauzan Al Farikhi. Use the left and right arrow keys to turn it.");
    add(fig, canvas, el("figcaption", null, "Drag to turn, all the way around"));
    var bio = el("div", "about__bio"); C.bio.forEach(function (t) { bio.appendChild(el("p", null, t)); });
    bio.appendChild(link("Connect on LinkedIn", P.linkedin, "btn btn--line"));
    root.appendChild(add(box, fig, bio));
    var tt = Turntable({ canvas: canvas, area: canvas, n: H.portraitFrames, wrap: true, start: 0, speed: -.09, src: function (i) { return "/assets/turn/" + String(i).padStart(2, "0") + ".webp"; } });
    canvas.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); tt.nudge(e.key === "ArrowLeft" ? -1 : 1); } });
    new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { io.disconnect(); tt.load(); } }, { rootMargin: "500px 0px" }).observe(canvas);

    root.appendChild(el("h3", "sub", "What I do"));
    var sk = el("div", "skills");
    C.skills.forEach(function (s) {
      var d = el("details"), sm = el("summary"), inn = el("div", "skills__in"), ul = el("ul");
      add(sm, el("b", null, s.title), el("span", null, s.keywords.slice(0, 4).join(", ")), el("i"));
      s.proof.forEach(function (x) { ul.appendChild(el("li", null, x)); });
      sk.appendChild(add(d, sm, add(inn, ul)));
    });
    root.appendChild(sk);
    root.appendChild(el("h3", "sub", "Where I study, work, and volunteer"));
    var lg = el("ul", "logos");
    C.affiliations.forEach(function (a) {
      var li = el("li"), i = el("span", "logos__i"), t = el("div"), b = el("b"); i.appendChild(pic(a.logo, ""));
      if (a.url) b.appendChild(link(a.name, a.url, " ")); else b.textContent = a.name;
      add(t, b, el("span", null, a.note)); lg.appendChild(add(li, i, t));
    });
    root.appendChild(lg);
    root.appendChild(el("h3", "sub", "Experience and education"));
    var ul = el("ul", "rows");
    C.path.forEach(function (r) { ul.appendChild(add(el("li"), el("span", "rows__y", r.yearsEn || r.years), el("div", "rows__n", r.roleEn || r.role), el("span", "rows__r", r.place))); });
    root.appendChild(ul);
  })();

  /* ---------- Kegiatan ---------- */
  (function () {
    var g = el("ul", "acts");
    C.gallery.forEach(function (x) {
      var b = el("button", "act" + (x.size ? " act--" + x.size : "")), c = el("span", "act__c", x.caption); b.type = "button";
      if (x.size === "big") c.appendChild(el("small", null, x.meta));
      b.appendChild(pic(x.src, x.alt)); if (x.video) b.appendChild(el("span", "act__play")); b.appendChild(c);
      b.addEventListener("click", function () { open({ images: [x.src], video: x.video, alt: x.alt, title: x.title, meta: x.meta, desc: x.desc }); });
      g.appendChild(add(el("li"), b));
    });
    sec("life").appendChild(g);
  })();

  /* ---------- Rekomendasi ---------- */
  (function () {
    var g = el("div", "recs");
    C.recommendations.forEach(function (r) {
      var f = el("figure", "rec"), q = el("blockquote", null, "“" + r.quote + "”"), c = el("figcaption"), t = el("div"); q.lang = "id";
      add(t, el("b", null, r.name), el("span", null, r.role + ", " + r.org)); add(c, r.photo ? pic(r.photo, "") : el("i"), t); g.appendChild(add(f, q, c));
    });
    sec("recs").appendChild(g);
  })();

  /* ---------- Tulisan & kontak ---------- */
  (function () {
    var ul = el("ul", "wr");
    C.publications.forEach(function (w) { var a = link("", w.url, " "); add(a, el("b", null, w.title), el("span", null, w.publisher + ", " + w.year)); ul.appendChild(add(el("li"), a)); });
    sec("writing").appendChild(ul);
    $("#mail").textContent = P.email; $("#mail").href = "mailto:" + P.email;
    [["LinkedIn", P.linkedin], ["GitHub", P.github], ["Instagram", P.instagram.url], ["Download CV", "/" + P.cv.file]].forEach(function (l) { $("#links").appendChild(add(el("li"), link(l[0], l[1], " "))); });
  })();

  /* ---------- Penanda bagian aktif + lompat ke #bagian setelah konten dirender ---------- */
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; Object.keys(map).forEach(function (k) { map[k].removeAttribute("aria-current"); }); if (map[e.target.id]) map[e.target.id].setAttribute("aria-current", "true"); }); }, { rootMargin: "-40% 0px -55% 0px" });
  document.querySelectorAll("main > section, .contact").forEach(function (s) { io.observe(s); });
  if (location.hash.length > 1) { var tgt = document.getElementById(location.hash.slice(1)); if (tgt) tgt.scrollIntoView(); }
})();
