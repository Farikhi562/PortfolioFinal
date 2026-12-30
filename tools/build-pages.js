/* build-pages.js — membangun halaman statis (EN + ID) dari content.js + pages-data.js.
   Output: /projects, /achievements, /writing, /id/**, sitemap.xml, tools/og-manifest.json
   Jalankan (dari folder site/):  node tools/build-pages.js
   Mode verifikasi (tanpa menulis, dipakai `npm run seo:check`):
                                 node tools/build-pages.js --verify  */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const VERIFY = process.argv.includes("--verify");
const DRAFTS = process.argv.includes("--drafts");   // pratinjau makalah draft (noindex) — jangan di-commit hasilnya
global.window = {}; require(path.join(ROOT, "content.js"));
const C = window.CONTENT, P = C.person;
const D = require("./pages-data.js");
const caseSegmentation = require("./case-segmentation.js");
const { BASE, BUILD_DATE, UI } = D;
const RESEARCH = (D.RESEARCH || []).filter(r => !r.draft || DRAFTS);
const HAS_RESEARCH = RESEARCH.length > 0;

/* ---------- util ---------- */
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const jsonld = o => JSON.stringify(o).replace(/</g, "\\u003c");
function md(s, subs) {              // **tebal** dan [teks](url), setelah escape
  s = String(s); Object.keys(subs || {}).forEach(k => { s = s.split(k).join(subs[k]); });
  return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\[(.+?)\]\((.+?)\)/g, (m, t, u) =>
    /^https?:/.test(u) ? '<a href="' + u + '" target="_blank" rel="noopener">' + t + "</a>" : '<a href="' + u + '">' + t + "</a>");
}
function webpSize(file) {
  try {
    const b = fs.readFileSync(path.join(ROOT, file));
    if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") return null;
    const t = b.toString("ascii", 12, 16);
    if (t === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (t === "VP8L") { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
    if (t === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  } catch (e) { }
  return null;
}
function img(src, alt, cls) {
  const sz = webpSize(src);
  return '<img' + (cls ? ' class="' + cls + '"' : "") + ' src="/' + esc(src) + '" alt="' + esc(alt) + '"' + (sz ? ' width="' + sz.w + '" height="' + sz.h + '"' : "") + ' loading="lazy" decoding="async">';
}
const rmrf = p => { if (!VERIFY) fs.rmSync(path.join(ROOT, p), { recursive: true, force: true }); };
const written = [];     // {url, alt:{en,id}} untuk sitemap
const ogList = [];      // kartu OG yang dibutuhkan
const drift = [];       // isi berbeda dengan file di repo (mode --verify)
function report(relPath, fresh) {
  const f = path.join(ROOT, relPath);
  let cur = null;
  try { cur = fs.readFileSync(f, "utf8"); } catch (e) { }
  const norm = s => s.replace(/\r\n/g, "\n");
  if (cur === null) drift.push({ relPath, kind: "HILANG (belum pernah dibuat)" });
  else if (norm(cur) !== norm(fresh)) drift.push({ relPath, kind: "BERBEDA dengan hasil build" });
}
function write(relPath, html) {
  if (VERIFY) { report(relPath, html); return; }
  const f = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
}

/* ---------- URL helper ---------- */
const pre = lang => (lang === "id" ? "/id" : "");
const url = (lang, p) => pre(lang) + p;                  // p diawali "/", diakhiri "/"
const abs = (lang, p) => BASE + (p === "/" && lang === "id" ? "/id/" : url(lang, p));
const other = lang => (lang === "en" ? "id" : "en");

/* ---------- Data per bahasa ---------- */
function projectView(p, lang) {
  if (lang === "en") return p;
  const t = D.ID_PROJECTS[p.id] || {};
  return Object.assign({}, p, t);
}
function skillLine(s, lang) { return lang === "id" ? (D.ID_PERSON.skillLines[s.id] || s.line) : s.line; }

/* ---------- Kerangka halaman ---------- */
// Cloudflare Web Analytics — disisipkan ke semua halaman hasil build (index.html root punya salinan sendiri).
const CF_BEACON = "<!-- Cloudflare Web Analytics -->\n<script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{\"token\": \"bf16e1e51c5b46dea311ddee54bcda96\"}'></script>\n<!-- End Cloudflare Web Analytics -->\n";
function layout(o) {
  const lang = o.lang, T = UI[lang], alt = other(lang);
  const canonical = o.canon || abs(lang, o.path), altUrl = abs(alt, o.path);
  const enUrl = abs("en", o.path), idUrl = abs("id", o.path);
  const ogKey = o.og;       // nama file di assets/og/ (tanpa ekstensi), atau null = og-image.jpg
  const ogImg = BASE + (ogKey ? "/assets/og/" + ogKey + ".jpg" : "/assets/og-image.jpg");
  const crumbs = o.crumbs || [];
  const ld = [{ "@context": "https://schema.org", "@graph": [].concat(o.ld || [], crumbs.length ? [{
    "@type": "BreadcrumbList", "itemListElement": crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c[0], item: BASE + c[1] }))
  }] : []) }];
  const nav = [[T.projects, url(lang, "/projects/")], [T.achievements, url(lang, "/achievements/")], [T.writing, url(lang, "/writing/")]]
    .concat(HAS_RESEARCH ? [[T.research, url(lang, "/research/")]] : [])
    .map(n => '<a href="' + n[1] + '"' + (o.section && n[1] === o.section ? ' aria-current="page"' : "") + ">" + esc(n[0]) + "</a>").join("");
  const homeHref = lang === "id" ? "/id/" : "/";
  const crumbHtml = crumbs.length > 1 ? '<nav class="crumbs" aria-label="' + esc(T.breadcrumb) + '"><ol>' + crumbs.map((c, i) =>
    "<li>" + (i < crumbs.length - 1 ? '<a href="' + c[1] + '">' + esc(c[0]) + "</a>" : '<span aria-current="page">' + esc(c[0]) + "</span>") + "</li>").join("") + "</ol></nav>" : "";
  return '<!doctype html>\n<html lang="' + T.htmlLang + '">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
    "<title>" + esc(o.title) + "</title>\n" +
    '<meta name="description" content="' + esc(o.desc) + '">\n<meta name="author" content="Muhamad Fauzan Al Farikhi">\n' +
    '<meta name="robots" content="' + (o.robots || "index,follow,max-image-preview:large") + '">\n<meta name="theme-color" content="#0E0E12">\n' +
    '<link rel="canonical" href="' + canonical + '">\n' +
    (o.robots && o.robots.indexOf("noindex") >= 0 ? "" :
      '<link rel="alternate" hreflang="en" href="' + enUrl + '">\n<link rel="alternate" hreflang="id" href="' + idUrl + '">\n<link rel="alternate" hreflang="x-default" href="' + enUrl + '">\n') +
    '<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any">\n<link rel="icon" href="/assets/icons/favicon-48.png" type="image/png" sizes="48x48">\n<link rel="icon" href="/assets/icons/icon-192.png" type="image/png" sizes="192x192">\n<link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">\n' +
    '<meta property="og:type" content="' + (o.ogType || "website") + '">\n<meta property="og:site_name" content="Muhamad Fauzan Al Farikhi">\n<meta property="og:title" content="' + esc(o.title) + '">\n<meta property="og:description" content="' + esc(o.desc) + '">\n' +
    '<meta property="og:url" content="' + canonical + '">\n<meta property="og:image" content="' + ogImg + '">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:type" content="image/jpeg">\n<meta property="og:image:alt" content="' + esc(o.h1 || o.title) + '">\n' +
    '<meta property="og:locale" content="' + T.ogLocale + '">\n<meta property="og:locale:alternate" content="' + UI[alt].ogLocale + '">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="' + esc(o.title) + '">\n<meta name="twitter:description" content="' + esc(o.desc) + '">\n<meta name="twitter:image" content="' + ogImg + '">\n' +
    (o.extraHead || "") +
    '<script type="application/ld+json">' + jsonld(ld[0]) + "</script>\n" +
    '<script>document.documentElement.className+=" js";try{if(localStorage.getItem("theme")==="light")document.documentElement.setAttribute("data-theme","light")}catch(e){}</script>\n' +
    '<link rel="preload" href="/assets/fonts/space-grotesk-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="stylesheet" href="/pages.css">\n' + (o.css ? '<link rel="stylesheet" href="' + o.css + '">\n' : "") + '</head>\n<body>\n' +
    '<a class="skip" href="#main">' + esc(T.skip) + "</a>\n" +
    '<header class="pnav"><a class="pnav__mark" href="' + homeHref + '" aria-label="' + esc(T.portfolio) + ' — Muhamad Fauzan Al Farikhi">FA<span>.</span></a>' +
    '<nav class="pnav__links" aria-label="Primary">' + nav + '<a class="pnav__lang" href="' + url(alt, o.path === "/" ? "/" : o.path).replace(/^\/id\/\/$/, "/id/") + '" hreflang="' + alt + '" lang="' + alt + '" title="' + esc(T.langName) + '">' + esc(T.langShort) + '</a><button class="theme-btn" type="button" data-theme-toggle aria-pressed="false" aria-label="Light mode"><svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>' + "</nav></header>\n" +
    '<main id="main">\n' + crumbHtml + o.body + "\n</main>\n" +
    '<footer class="pfoot"><div class="pfoot__in"><p class="pfoot__t">' + esc(T.contact) + '</p><p class="pfoot__l">' + esc(T.contactLead) + '</p>' +
    '<ul class="pfoot__links"><li><a href="mailto:' + esc(P.email) + '">' + esc(T.email) + '</a></li><li><a href="' + esc(P.linkedin) + '" target="_blank" rel="noopener me">LinkedIn</a></li><li><a href="' + esc(P.github) + '" target="_blank" rel="noopener me">GitHub</a></li><li><a href="' + esc(P.instagram.url) + '" target="_blank" rel="noopener me">Instagram</a></li><li><a href="/' + esc(P.cv.file) + '">' + esc(T.cv) + '</a></li></ul>' +
    '<p class="pfoot__c">© 2026 Muhamad Fauzan Al Farikhi · <a href="' + homeHref + '">' + esc(T.fullPortfolio) + "</a></p></div></footer>\n" + CF_BEACON + '<script src="/theme.js"></script></body>\n</html>\n';
}

function register(lang, p, title, kicker, ogOverride) {
  const key = ogOverride || (lang + "-" + (p === "/" ? "home" : p.replace(/^\/|\/$/g, "").replace(/\//g, "-")));
  ogList.push({ key, kicker, title });
  return key;
}
function track(p) { if (!written.find(w => w.p === p)) written.push({ p }); }

const personRef = { "@type": "Person", name: "Muhamad Fauzan Al Farikhi", url: BASE + "/" };
const pill = (p, lang) => '<span class="pill pill--' + p.status.toLowerCase() + '"><i></i>' + esc(p.status) + "</span>";

/* ---------- Blok isi dipakai ulang ---------- */
// Video baru diunduh saat tombol ditekan. Tanpa JavaScript, kontrol bawaan browser tetap tampil.
function richVideo(v) {
  return '<figure class="pfig pvid"><div class="pvid__box"><video controls playsinline preload="none" width="1280" height="720" poster="/' + v.src + '.webp" aria-label="' + esc(v.label) + '"><source src="/' + v.src + '.mp4" type="video/mp4"></video>' +
    '<button type="button" class="pvid__play" hidden><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>' + esc(v.play) + "</button></div>" +
    "<script>(function(){var b=document.currentScript.previousElementSibling,v=b.querySelector('video'),p=b.querySelector('button');v.controls=false;p.hidden=false;p.onclick=function(){p.hidden=true;v.controls=true;v.focus();var r=v.play();if(r&&r.catch)r.catch(function(){})}})()</script>" +
    "<figcaption>" + esc(v.cap) + "</figcaption></figure>";
}
function blocks(list, subs) {
  return list.map(b => b.h ? "<h2>" + esc(b.h) + "</h2>" : b.p ? "<p>" + md(b.p, subs) + "</p>" : b.ul ? "<ul>" + b.ul.map(x => "<li>" + md(x, subs) + "</li>").join("") + "</ul>"
    : b.stats ? richStats(b.stats, subs) : b.q ? richQuote(b.q, subs) : b.lag ? richLag(b.lag) : b.src ? richSrc(b.src, subs) : b.steps ? richSteps(b.steps)
    : b.video ? richVideo(b.video) : b.nums ? richNums(b.nums) : b.reach ? richReach(b.reach)
    : b.prog ? richProg(b.prog) : b.note ? '<p class="note">' + md(b.note, subs) + "</p>" : "").join("\n");
}
/* Blok kaya untuk artikel: angka kunci, kutipan, diagram jeda (data asli), kartu sumber data, linimasa, progres. */
function richStats(s, subs) {
  return '<dl class="stats">' + s.map(x => "<div><dt>" + esc(x[1]) + "</dt><dd>" + esc(x[0]) + (x[2] ? "<small>" + md(x[2], subs) + "</small>" : "") + "</dd></div>").join("") + "</dl>";
}
function richNums(s) {   // [[angka, label]] — angka besar, label kecil
  return '<dl class="nums">' + s.map(x => "<div><dt>" + esc(x[1]) + "</dt><dd>" + esc(x[0]) + "</dd></div>").join("") + "</dl>";
}
function richReach(r) {  // skema dua titik pantau dan ruas sungai di antaranya
  const pt = (x, w) => '<li class="reach__pt"><small>' + esc(w) + "</small><b>" + esc(x.n) + "</b><strong>" + esc(x.v) + "</strong><span>" + esc(x.d) + "</span><em>" + esc(r.score) + " " + esc(x.s) + "</em></li>";
  return '<figure class="reach"><figcaption>' + esc(r.k) + '</figcaption><ol class="reach__row">' + pt(r.from, r.up) +
    '<li class="reach__mid"><b>' + esc(r.mid) + '</b><i aria-hidden="true"></i><span>' + esc(r.act) + "</span></li>" + pt(r.to, r.down) + '</ol><p class="note">' + esc(r.note) + "</p></figure>";
}
function eventStrip(e) {
  return '<div class="evt"><span class="evt__logos">' + e.logos.map(l => img(l[0], l[1])).join("") + '</span><p><b>' + esc(e.name) + "</b><span>" + esc(e.org) + "</span></p></div>";
}
function richQuote(q, subs) {
  return '<figure class="rq"><figcaption>' + esc(q.k) + "</figcaption><blockquote><p>" + md(q.t, subs) + "</p></blockquote></figure>";
}
/* l = { k, note, yMin, yMax, unit, from, to, series:[{label,cls}], bars:[{d,t,v:[v_series0,v_series1,...],hot,tag}] }
   Tinggi batang = (nilai - yMin) / (yMax - yMin) * 100, jadi rentang sumbu Y bisa dibuat lebar (lihat yMin/yMax)
   agar selisih kecil antar jeda tidak terlihat dramatis. Tabel di bawah grafik = versi teks, data persis sama. */
function richLag(l) {
  const span = l.yMax - l.yMin;
  const pct = v => Math.max(2, Math.round((v - l.yMin) / span * 100));
  const bars = l.bars.map(x => {
    const vals = x.v.map((v, i) => '<i style="--h:' + pct(v) + '" data-s="' + i + '"></i>').join("");
    return '<li' + (x.hot ? ' class="is-hot"' : "") + '><span class="lag__grp" aria-hidden="true">' + vals + "</span><b>" + esc(x.d)
      + (x.tag ? ' <small class="lag__tag">' + esc(x.tag) + "</small>" : "") + "</b><small>" + esc(x.t) + "</small></li>";
  }).join("");
  const legend = l.series.map((s, i) => '<li data-k="' + i + '">' + esc(s.label) + "</li>").join("");
  const thead = "<tr><th>" + esc(l.rowLabel || "") + "</th>" + l.bars.map(x => "<th>" + esc(x.d) + "</th>").join("") + "</tr>";
  const rows = l.series.map((s, i) => "<tr><th>" + esc(s.label) + "</th>" + l.bars.map(x => "<td>" + esc(x.v[i].toFixed(3)) + "</td>").join("") + "</tr>").join("");
  return '<figure class="lag"><figcaption><span>' + esc(l.k) + "</span><small>" + esc(l.note) + '</small></figcaption>' +
    '<p class="lag__axis"><span>' + esc(l.yMax.toFixed(2)) + "</span><i aria-hidden=\"true\"></i><span>" + esc(l.yMin.toFixed(2)) + "</span></p>" +
    '<ol class="lag__bars">' + bars + "</ol>" +
    '<ul class="lag__legend">' + legend + "</ul>" +
    '<p class="lag__axis"><span>' + esc(l.from) + '</span><i aria-hidden="true"></i><span>' + esc(l.to) + "</span></p>" +
    '<div class="tbl lag__table"><table><caption class="sr">' + esc(l.k) + ", data lengkap</caption>" + thead + rows + "</table></div></figure>";
}
function richSrc(s, subs) {
  return '<ul class="src">' + s.map(x => '<li><p class="src__k">' + esc(x.k) + "</p><h3>" + esc(x.t) + "</h3><p>" + md(x.d, subs) + "</p></li>").join("") + "</ul>";
}
function richSteps(s) {
  return '<ol class="steps">' + s.items.map((x, i) => '<li class="' + (i < s.at ? "is-done" : i === s.at ? "is-now" : "") + '"' + (i === s.at ? ' aria-current="step"' : "") + "><b>" + esc(x[0]) + "</b><small>" + esc(x[1]) + "</small></li>").join("") + "</ol>";
}
function richProg(items) {   // [{t, done}] — linimasa ringkas: Data ✓ · Analisis ✓ · Draf Bab 1–5 ✓ · Abstrak ⏳ · Preprint ⏳
  return '<ul class="progress-line">' + items.map(x => "<li " + (x.done ? "data-done" : "data-pending") + ">" + (x.done ? "✓" : "⏳") + " " + esc(x.t) + "</li>").join("") + "</ul>";
}
function field(T, title, v) {
  if (v == null) return '<section class="fld"><h2>' + esc(title) + '</h2><p class="tbd">' + esc(T.tbd) + "</p></section>";
  return '<section class="fld"><h2>' + esc(title) + "</h2>" + (Array.isArray(v) ? "<ul>" + v.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "<p>" + esc(v) + "</p>") + "</section>";
}

/* ---------- Halaman case study (layout khusus) ---------- */
function caseStudyPage(lang, p0) {
  const T = UI[lang], p = projectView(p0, lang), pth = "/projects/" + p0.id + "/";
  const ogKey = register(lang, pth, lang === "id" ? "Segmentasi Pelanggan" : p0.name, T.projects.toUpperCase() + " · " + (lang === "id" ? "STUDI KASUS" : "CASE STUDY"));
  const desc = lang === "id" ? "Studi kasus segmentasi 4.338 pelanggan dengan CRISP-DM, RFM, dan K-Means: dua segmen, metrik evaluasi, grafik, dan strategi promo per kelompok."
    : "Case study: segmenting 4,338 customers with CRISP-DM, RFM, and K-Means, with two segments, evaluation metrics, charts, and actions for each group.";
  const ldo = [{ "@type": "CreativeWork", "@id": abs(lang, pth) + "#project", name: p0.name, description: desc, url: abs(lang, pth), inLanguage: lang, creator: personRef, image: BASE + "/" + p0.thumb, dateModified: "2026-12-30" }];
  write((lang === "id" ? "id/" : "") + "projects/" + p0.id + "/index.html", layout({
    lang, path: pth, title: (lang === "id" ? "Segmentasi Pelanggan | Project Fauzan Al Farikhi" : "Customer Segmentation | Project by Fauzan Al Farikhi"), desc, h1: p0.name, body: caseSegmentation(lang, esc), og: ogKey, ld: ldo, section: url(lang, "/projects/"),
    css: "/case.css",
    crumbs: [[T.home, lang === "id" ? "/id/" : "/"], [T.projects, url(lang, "/projects/")], [p.name, url(lang, pth)]]
  })); track(pth);
}

/* ---------- Halaman project ---------- */
function projectPage(lang, p0) {
  if (p0.caseStudy) return caseStudyPage(lang, p0);
  const T = UI[lang], p = projectView(p0, lang), pth = "/projects/" + p0.id + "/";
  const X = (D.PROJECT_PAGES || {})[p0.id], xt = X ? X[lang] : {};
  const ogKey = register(lang, pth, p.name, T.projects.toUpperCase() + " · " + p0.status.toUpperCase());
  const art = D.ARTICLES.find(a => a.project === p0.id), ach = Object.keys(D.ACH_PAGES).find(k => D.ACH_PAGES[k].project === p0.id);
  let body = '<article class="pg"><header class="ph"><p class="ph__k">' + esc(p.category) + '</p><h1>' + esc(p.name) + '</h1><p class="ph__m">' + pill(p0, lang) + (p0.program && !(X && X.event) ? "<span>" + esc(p0.program) + "</span>" : "") + '</p><p class="ph__lede">' + esc(p.desc) + "</p>" + (X && X.event ? eventStrip(X.event) : "") + "</header>\n<div class=\"pc\">";
  if (p0.thumb) body += '<figure class="pfig">' + img(p0.thumb, p0.thumbAlt || ("Sampul " + p0.name)) + "</figure>";
  if (xt.intro) body += blocks(xt.intro);
  body += field(T, T.problem, p.problem) + field(T, T.solution, p.solution) + (xt.solution ? blocks(xt.solution) : "") + field(T, T.role, p.role || null);
  if (p.contribution) body += field(T, T.contribution, p.contribution);
  body += field(T, T.stack, p.stack) + field(T, T.status, p.statusNote);
  if (p0.supports && p0.supports.length) body += '<section class="fld"><h2>' + esc(T.supports) + '</h2><ul class="chips">' + p0.supports.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul></section>";
  (p.extra || []).forEach(e => { body += '<section class="fld"><h2>' + esc(e.title) + (e.label ? ' <small class="lab">' + esc(e.label) + "</small>" : "") + "</h2>" + (e.items ? "<ul>" + e.items.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>" : '<p class="tbd">' + esc(T.tbd) + "</p>") + "</section>"; });
  if (p0.cert) body += '<figure class="pfig">' + img(p0.cert, lang === "id" ? "Sertifikat semifinalis STACK 2026" : "STACK 2026 semifinalist certificate") + "<figcaption>" + esc(lang === "id" ? "Sertifikat semifinalis STACK 2026, 23 Desember 2026" : "STACK 2026 semifinalist certificate, December 23, 2026") + "</figcaption></figure>";
  if (xt.outro) body += '<section class="xtra">' + blocks(xt.outro) + "</section>";
  if (p0.url) body += '<p class="cta"><a class="btn" href="' + esc(p0.url) + '" target="_blank" rel="noopener">' + esc(p.cta || T.visit) + ' <b aria-hidden="true">↗</b></a></p>';
  const rel = [];
  if (art) rel.push([D.ARTICLES.find(a => a.slug === art.slug)[lang].title, url(lang, "/writing/" + art.slug + "/")]);
  if (ach) rel.push([D.ACH_PAGES[ach][lang].h1, url(lang, "/achievements/" + ach + "/")]);
  rel.push([T.allProjects, url(lang, "/projects/")]);
  body += '<aside class="rel"><h2>' + esc(T.related) + "</h2><ul>" + rel.map(r => '<li><a href="' + r[1] + '">' + esc(r[0]) + "</a></li>").join("") + "</ul></aside></div></article>";
  const ldo = [{ "@type": "CreativeWork", "@id": abs(lang, pth) + "#project", name: p0.name, description: p.desc, url: abs(lang, pth), inLanguage: lang, creator: personRef, image: p0.thumb ? BASE + "/" + p0.thumb : undefined, sameAs: p0.url || undefined, dateModified: BUILD_DATE }];
  write((lang === "id" ? "id/" : "") + "projects/" + p0.id + "/index.html", layout({
    lang, path: pth, title: p0.name + (lang === "id" ? " | Project Fauzan Al Farikhi" : " | Project by Fauzan Al Farikhi"), desc: p.desc.length > 160 ? p.desc.slice(0, 157) + "…" : p.desc, h1: p0.name, body, og: ogKey, ld: ldo, section: url(lang, "/projects/"),
    crumbs: [[T.home, lang === "id" ? "/id/" : "/"], [T.projects, url(lang, "/projects/")], [p0.name, url(lang, pth)]]
  })); track(pth);
}
function projectsHub(lang) {
  const T = UI[lang], pth = "/projects/";
  const ogKey = register(lang, pth, T.projects, "PORTFOLIO");
  const title = lang === "id" ? "Project | Muhamad Fauzan Al Farikhi" : "Projects | Muhamad Fauzan Al Farikhi";
  const desc = lang === "id" ? "Project Muhamad Fauzan Al Farikhi: segmentasi pelanggan, platform web, forecasting, NEXA Campus, konsep NEXA-Sphere, dan monitor PM2.5 BreathSafe." : "Projects by Muhamad Fauzan Al Farikhi: customer segmentation, web platforms, forecasting, NEXA Campus, NEXA-Sphere, and BreathSafe.";
  const items = C.projects.map(p0 => { const p = projectView(p0, lang); return '<li class="card"><p class="card__k">' + esc(p.category) + '</p><h2><a href="' + url(lang, "/projects/" + p0.id + "/") + '">' + esc(p0.name) + "</a></h2><p>" + esc(p.desc) + "</p><p class=\"card__f\">" + pill(p0, lang) + '<a href="' + url(lang, "/projects/" + p0.id + "/") + '">' + esc(T.details) + " →</a></p></li>"; }).join("");
  const body = '<section class="pg"><header class="ph"><p class="ph__k">' + esc(T.portfolio) + "</p><h1>" + esc(T.projects) + '</h1><p class="ph__lede">' + esc(lang === "id" ? "Project yang sudah live, konsep yang sedang dikembangkan, dan prototipe — dengan status yang ditulis apa adanya." : "Live projects, concepts in development, and prototypes, with status stated as it is.") + '</p></header><div class="pc"><ul class="cards">' + items + "</ul></div></section>";
  write((lang === "id" ? "id/" : "") + "projects/index.html", layout({ lang, path: pth, title, desc, h1: T.projects, body, og: ogKey, section: url(lang, pth),
    ld: [{ "@type": "CollectionPage", name: T.projects, url: abs(lang, pth), inLanguage: lang, isPartOf: { "@type": "WebSite", url: BASE + "/" }, hasPart: C.projects.map(p => ({ "@type": "CreativeWork", name: p.name, url: abs(lang, "/projects/" + p.id + "/") })) }],
    crumbs: [[T.home, lang === "id" ? "/id/" : "/"], [T.projects, url(lang, pth)]] })); track(pth);
}

/* ---------- Halaman prestasi ---------- */
function achievementPage(lang, key) {
  const T = UI[lang], A = D.ACH_PAGES[key], t = A[lang], pth = "/achievements/" + key + "/";
  const ogKey = register(lang, pth, t.h1, T.achievements.toUpperCase() + " · 2026");
  const subs = { "URL": A.url };
  let body = '<article class="pg"><header class="ph"><p class="ph__k">' + esc(T.achievements) + " · 2026</p><h1>" + esc(t.h1) + '</h1><p class="ph__lede">' + esc(t.lede) + '</p></header><div class="pc">';
  body += '<dl class="facts">' + t.facts.map(f => "<div><dt>" + esc(T[f[0]]) + "</dt><dd>" + esc(f[1]) + "</dd></div>").join("") + "</dl>";
  body += blocks(t.body, subs);
  if (A.cert) body += '<figure class="pfig">' + img(A.cert, lang === "id" ? "Sertifikat finalis ICBC 2026" : "ICBC 2026 finalist certificate") + "<figcaption>" + esc(lang === "id" ? "Sertifikat finalis ICBC, 25 April 2026" : "ICBC finalist certificate, April 25, 2026") + "</figcaption></figure>";
  (A.img || []).forEach((s, i) => { const it = C.gallery.find(g => g.src === s); if (it) body += '<figure class="pfig">' + img(s, it.alt) + "<figcaption>" + esc(it.caption) + "</figcaption></figure>"; });
  body += '<p class="cta"><a class="btn" href="' + esc(A.url) + '" target="_blank" rel="noopener">' + esc(T.source) + ' — Kemahasiswaan Universitas Gunadarma <b aria-hidden="true">↗</b></a></p>';
  const rel = [];
  if (A.project) { const pr = C.projects.find(p => p.id === A.project); rel.push([pr.name, url(lang, "/projects/" + A.project + "/")]); }
  if (A.article) rel.push([D.ARTICLES.find(a => a.slug === A.article)[lang].title, url(lang, "/writing/" + A.article + "/")]);
  rel.push([T.allAchievements, url(lang, "/achievements/")]);
  body += '<aside class="rel"><h2>' + esc(T.related) + "</h2><ul>" + rel.map(r => '<li><a href="' + r[1] + '">' + esc(r[0]) + "</a></li>").join("") + "</ul></aside></div></article>";
  const ldo = [{ "@type": "WebPage", "@id": abs(lang, pth) + "#page", name: t.h1, description: t.desc, url: abs(lang, pth), inLanguage: lang, about: personRef, citation: { "@type": "WebPage", url: A.url, publisher: { "@type": "CollegeOrUniversity", name: "Universitas Gunadarma" } }, dateModified: BUILD_DATE }];
  write((lang === "id" ? "id/" : "") + "achievements/" + key + "/index.html", layout({ lang, path: pth, title: t.title, desc: t.desc, h1: t.h1, body, og: ogKey, ld: ldo, section: url(lang, "/achievements/"),
    crumbs: [[T.home, lang === "id" ? "/id/" : "/"], [T.achievements, url(lang, "/achievements/")], [t.h1, url(lang, pth)]] })); track(pth);
}
function achievementsHub(lang) {
  const T = UI[lang], pth = "/achievements/";
  const ogKey = register(lang, pth, T.achievements, "PORTFOLIO");
  const rank = r => lang === "en" ? (D.RANK_EN[r] || r) : r, lvl = l => (lang === "en" ? D.LEVEL_EN : D.LEVEL_ID)[l] || l;
  const pageFor = a => a.url ? Object.keys(D.ACH_PAGES).find(k => D.ACH_PAGES[k].url === a.url) : null;
  const rows = C.achievements.map(a => { const k = pageFor(a); return "<tr><td>" + a.year + "</td><td>" + esc(a.name) + (k ? ' <a class="more" href="' + url(lang, "/achievements/" + k + "/") + '">' + esc(T.details) + " →</a>" : a.page ? ' <a class="more" href="' + url(lang, a.page) + '">' + esc(T.details) + " →</a>" : "") + "</td><td>" + esc(rank(a.rank)) + "</td><td>" + esc(lvl(a.level)) + "</td></tr>"; }).join("");
  const cg = lang === "en" ? D.GROUP_EN : {};
  const certs = C.certificates.map(c => "<tr><td>" + esc(c.date) + "</td><td>" + esc(c.title) + "</td><td>" + esc(c.issuer) + "</td><td>" + (c.url ? '<a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(T.verify) + " ↗</a>" : "—") + "</td></tr>").join("");
  const press = C.publications.map(w => '<li><a href="' + esc(w.url) + '" target="_blank" rel="noopener">' + esc(w.title) + "</a> — " + esc(w.publisher) + ", " + w.year + "</li>").join("");
  const title = lang === "id" ? "Prestasi dan Sertifikat | Fauzan Al Farikhi" : "Achievements and Certificates | Fauzan Al Farikhi";
  const desc = lang === "id" ? "Prestasi Muhamad Fauzan Al Farikhi: Top 4 (Juara Harapan 1) ICBC 2026, Delegasi Utama GEMASTIK 2026, medali olimpiade fisika dan bahasa, serta sertifikat." : "Achievements of Muhamad Fauzan Al Farikhi: Top 4 (Juara Harapan 1) at ICBC 2026, Main Delegate at GEMASTIK 2026, olympiad medals, and course certificates.";
  const body = '<section class="pg"><header class="ph"><p class="ph__k">' + esc(T.portfolio) + "</p><h1>" + esc(T.achievements) + '</h1><p class="ph__lede">' + esc(lang === "id" ? "Kompetisi, delegasi, olimpiade, dan sertifikat, 2021–2026, dengan sumber resmi bila ada." : "Competitions, delegations, olympiads, and certificates, 2021–2026, with official sources where available.") + '</p></header><div class="pc">' +
    '<h2>' + esc(T.achievementsH) + '</h2><div class="tbl"><table><thead><tr><th>' + esc(T.year) + "</th><th>" + esc(lang === "id" ? "Kompetisi" : "Competition") + "</th><th>" + esc(T.result) + "</th><th>" + esc(T.level) + "</th></tr></thead><tbody>" + rows + "</tbody></table></div>" +
    "<h2>" + esc(T.certificates) + '</h2><div class="tbl"><table><thead><tr><th>' + esc(T.date) + "</th><th>" + esc(lang === "id" ? "Sertifikat" : "Certificate") + "</th><th>" + esc(T.issuer) + "</th><th>" + esc(T.verify) + "</th></tr></thead><tbody>" + certs + "</tbody></table></div>" +
    "<h2>" + esc(T.press) + '</h2><ul class="plain">' + press + "</ul></div></section>";
  write((lang === "id" ? "id/" : "") + "achievements/index.html", layout({ lang, path: pth, title, desc, h1: T.achievements, body, og: ogKey, section: url(lang, pth),
    ld: [{ "@type": "CollectionPage", name: T.achievements, url: abs(lang, pth), inLanguage: lang, about: personRef }],
    crumbs: [[T.home, lang === "id" ? "/id/" : "/"], [T.achievements, url(lang, pth)]] })); track(pth);
}

/* ---------- Writing ---------- */
function articlePage(lang, a) {
  const T = UI[lang], t = a[lang], pth = "/writing/" + a.slug + "/";
  const ogKey = register(lang, pth, t.title, T.writing.toUpperCase() + " · " + a.read + " " + T.minRead.toUpperCase());
  const subs = { "URL_ICBC": D.ACH_PAGES["icbc-2026"].url };
  const dateStr = new Date(a.date + "T00:00:00Z").toLocaleDateString(lang === "id" ? "id-ID" : "en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  let body = '<article class="pg pg--art"><header class="ph"><p class="ph__k">' + esc(T.writing) + '</p><h1>' + esc(t.title) + '</h1><p class="ph__m"><span>' + esc(T.by) + " Muhamad Fauzan Al Farikhi</span><span><time datetime=\"" + a.date + '">' + esc(dateStr) + "</time></span><span>" + a.read + " " + esc(T.minRead) + "</span>" + (t.badge ? '<span class="pill pill--ongoing"><i></i>' + esc(t.badge) + "</span>" : "") + '</p><p class="ph__lede">' + esc(t.desc) + "</p></header><div class=\"pc\">";
  body += blocks(t.body, subs);
  const pr = a.project ? C.projects.find(p => p.id === a.project) : null, rel = pr ? [[pr.name, url(lang, "/projects/" + pr.id + "/")]] : [];
  if (a.relProject) { const rp = C.projects.find(p => p.id === a.relProject); if (rp) rel.push([rp.name, url(lang, "/projects/" + rp.id + "/")]); }
  if (a.ach) rel.push([D.ACH_PAGES[a.ach][lang].h1, url(lang, "/achievements/" + a.ach + "/")]);
  rel.push([T.allWriting, url(lang, "/writing/")]);
  body += '<aside class="rel"><h2>' + esc(T.related) + "</h2><ul>" + rel.map(r => '<li><a href="' + r[1] + '">' + esc(r[0]) + "</a></li>").join("") + "</ul></aside></div></article>";
  const ldo = [{ "@type": "BlogPosting", "@id": abs(lang, pth) + "#article", headline: t.title.length > 110 ? t.title.slice(0, 107) + "…" : t.title, description: t.desc, inLanguage: lang, url: abs(lang, pth), mainEntityOfPage: abs(lang, pth),
    datePublished: a.date, dateModified: BUILD_DATE, author: Object.assign({}, personRef, { sameAs: [P.linkedin, P.github] }), publisher: personRef, image: [BASE + "/assets/og/" + ogKey + ".jpg"],
    about: pr ? { "@type": "CreativeWork", name: pr.name, url: abs(lang, "/projects/" + pr.id + "/") } : undefined }];
  write((lang === "id" ? "id/" : "") + "writing/" + a.slug + "/index.html", layout({ lang, path: pth, title: t.seo || t.title, desc: t.desc, h1: t.title, body, og: ogKey, ogType: "article", ld: ldo, section: url(lang, "/writing/"),
    extraHead: '<meta property="article:published_time" content="' + a.date + '">\n<meta property="article:author" content="Muhamad Fauzan Al Farikhi">\n',
    crumbs: [[T.home, lang === "id" ? "/id/" : "/"], [T.writing, url(lang, "/writing/")], [t.title, url(lang, pth)]] })); track(pth);
}
function writingHub(lang) {
  const T = UI[lang], pth = "/writing/";
  const ogKey = register(lang, pth, T.writing, "PORTFOLIO");
  const items = D.ARTICLES.map(a => '<li class="card"><p class="card__k">' + a.date + " · " + a.read + " " + esc(T.minRead) + '</p><h2><a href="' + url(lang, "/writing/" + a.slug + "/") + '">' + esc(a[lang].title) + "</a></h2><p>" + esc(a[lang].desc) + '</p><p class="card__f"><a href="' + url(lang, "/writing/" + a.slug + "/") + '">' + esc(T.readArticle) + " →</a></p></li>").join("");
  const press = C.publications.map(w => '<li><a href="' + esc(w.url) + '" target="_blank" rel="noopener">' + esc(w.title) + "</a> — " + esc(w.publisher) + ", " + w.year + "</li>").join("");
  const title = lang === "id" ? "Tulisan | Muhamad Fauzan Al Farikhi" : "Writing | Muhamad Fauzan Al Farikhi";
  const desc = lang === "id" ? "Tulisan Muhamad Fauzan Al Farikhi tentang AI engineering, product management, dan project di NEXA Tech Labs, plus liputan resmi Universitas Gunadarma." : "Writing by Muhamad Fauzan Al Farikhi on AI engineering, product management, and projects at NEXA Tech Labs, plus official Universitas Gunadarma coverage.";
  const body = '<section class="pg"><header class="ph"><p class="ph__k">' + esc(T.portfolio) + "</p><h1>" + esc(T.writing) + '</h1><p class="ph__lede">' + esc(lang === "id" ? "Catatan tentang apa yang saya bangun, bagaimana, dan apa yang belum terbukti." : "Notes on what I build, how, and what is still unproven.") + '</p></header><div class="pc"><ul class="cards">' + items + "</ul><h2>" + esc(T.press) + '</h2><ul class="plain">' + press + "</ul></div></section>";
  write((lang === "id" ? "id/" : "") + "writing/index.html", layout({ lang, path: pth, title, desc, h1: T.writing, body, og: ogKey, section: url(lang, pth),
    ld: [{ "@type": "Blog", name: T.writing, url: abs(lang, pth), inLanguage: lang, author: personRef, blogPost: D.ARTICLES.map(a => ({ "@type": "BlogPosting", headline: a[lang].title, url: abs(lang, "/writing/" + a.slug + "/"), datePublished: a.date })) }],
    crumbs: [[T.home, lang === "id" ? "/id/" : "/"], [T.writing, url(lang, pth)]] })); track(pth);
}


/* ---------- Riset / preprint ---------- */
const authorName = a => a.given + " " + a.family;
const apaAuthor = a => a.family + ", " + a.given.split(/\s+/).map(w => w[0] + ".").join(" ");
const lastVer = r => r.versions[r.versions.length - 1];
function citeAPA(r, lang) {
  const names = r.authors.map(apaAuthor), au = names.length === 1 ? names[0] : names.slice(0, -1).join(", ") + ", & " + names[names.length - 1];
  const t = r[r.lang].title, y = r.date.slice(0, 4);
  const where = r.doi ? "Zenodo. https://doi.org/" + r.doi : abs(lang, "/research/" + r.slug + "/");
  return au + " (" + y + "). " + t + " [Preprint]. " + where;
}
function citeBib(r, lang) {
  const key = r.authors[0].family.toLowerCase().replace(/[^a-z]/g, "") + r.date.slice(0, 4) + r.slug.split("-")[0];
  const lines = ["@misc{" + key, "  author       = {" + r.authors.map(a => a.family + ", " + a.given).join(" and ") + "}",
    "  title        = {" + r[r.lang].title + "}", "  year         = {" + r.date.slice(0, 4) + "}",
    "  howpublished = {" + (r.doi ? "Zenodo" : "Personal website") + "}", "  note         = {Preprint, " + lastVer(r).v + "}"];
  if (r.doi) lines.push("  doi          = {" + r.doi + "}");
  lines.push("  url          = {" + (r.doi ? "https://doi.org/" + r.doi : abs(lang, "/research/" + r.slug + "/")) + "}");
  return lines.join(",\n") + "\n}";
}
function researchPage(lang, r) {
  const T = UI[lang], t = r[lang], pth = "/research/" + r.slug + "/", v = lastVer(r);
  const dateFmt = d => new Date(d + "T00:00:00Z").toLocaleDateString(lang === "id" ? "id-ID" : "en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  const pdfAbs = r.pdf ? BASE + "/" + r.pdf : null;
  // Meta tag Google Scholar (Highwire Press). Judul & penulis = naskah PDF.
  let head = '<meta name="citation_title" content="' + esc(r[r.lang].title) + '">\n' +
    r.authors.map(a => '<meta name="citation_author" content="' + esc(a.family + ", " + a.given) + '">\n' + (a.affiliation ? '<meta name="citation_author_institution" content="' + esc(a.affiliation) + '">\n' : "")).join("") +
    '<meta name="citation_publication_date" content="' + r.date.replace(/-/g, "/") + '">\n<meta name="citation_online_date" content="' + v.date.replace(/-/g, "/") + '">\n' +
    '<meta name="citation_language" content="' + r.lang + '">\n<meta name="citation_abstract_html_url" content="' + abs(lang, pth) + '">\n' +
    '<meta name="citation_keywords" content="' + esc(r[r.lang].keywords.join("; ")) + '">\n' +
    (pdfAbs ? '<meta name="citation_pdf_url" content="' + pdfAbs + '">\n' : "") +
    (r.doi ? '<meta name="citation_doi" content="' + esc(r.doi) + '">\n' : "") +
    '<meta property="article:published_time" content="' + r.date + '">\n<meta property="article:author" content="' + esc(r.authors.map(authorName).join(", ")) + '">\n';
  let body = '<article class="pg pg--art"><header class="ph"><p class="ph__k">' + esc(T.research) + " · " + esc(T.preprint) + "</p><h1>" + esc(t.title) + '</h1><p class="ph__m"><span>' + esc(r.authors.map(authorName).join(", ")) + '</span><span><time datetime="' + r.date + '">' + esc(dateFmt(r.date)) + "</time></span><span>" + esc(T.version) + " " + esc(v.v) + "</span></p>";
  const btns = [];
  if (r.pdf) btns.push('<a class="btn" href="/' + esc(r.pdf) + '">' + esc(T.pdf) + ' <b aria-hidden="true">↓</b></a>');
  if (r.doi) btns.push('<a class="btn" href="https://doi.org/' + esc(r.doi) + '" target="_blank" rel="noopener">' + esc(T.doi) + ' <b aria-hidden="true">↗</b></a>');
  if (r.code) btns.push('<a class="btn" href="' + esc(r.code) + '" target="_blank" rel="noopener">' + esc(T.code) + ' <b aria-hidden="true">↗</b></a>');
  if (btns.length) body += '<p class="cta">' + btns.join(" ") + "</p>";
  body += '</header><div class="pc"><p class="tbd">' + esc(T.notReviewed) + "</p>";
  body += "<h2>" + esc(T.abstract) + "</h2><p>" + esc(t.abstract) + "</p>";
  body += "<h2>" + esc(T.keywords) + '</h2><ul class="chips">' + t.keywords.map(k => "<li>" + esc(k) + "</li>").join("") + "</ul>";
  if (r.doi) body += '<dl class="facts"><div><dt>' + esc(T.doi) + '</dt><dd><a href="https://doi.org/' + esc(r.doi) + '" target="_blank" rel="noopener">' + esc(r.doi) + "</a></dd></div></dl>";
  if (r.data && r.data.length) body += "<h2>" + esc(T.data) + '</h2><ul class="plain">' + r.data.map(d => '<li><a href="' + esc(d.url) + '" target="_blank" rel="noopener">' + esc(d.label) + " ↗</a></li>").join("") + "</ul>";
  body += "<h2>" + esc(T.cite) + '</h2><p class="cite">' + esc(citeAPA(r, lang)) + '</p><pre class="bib"><code>' + esc(citeBib(r, lang)) + "</code></pre>";
  body += "<h2>" + esc(T.versions) + '</h2><ul class="plain">' + r.versions.slice().reverse().map(x => "<li><strong>" + esc(x.v) + '</strong> — <time datetime="' + x.date + '">' + esc(dateFmt(x.date)) + "</time> — " + esc(x.note[lang]) + "</li>").join("") + "</ul>";
  const rel = [];
  if (r.project) { const pr = C.projects.find(p => p.id === r.project); if (pr) rel.push([pr.name, url(lang, "/projects/" + pr.id + "/")]); }
  rel.push([T.allResearch, url(lang, "/research/")]);
  body += '<aside class="rel"><h2>' + esc(T.related) + "</h2><ul>" + rel.map(x => '<li><a href="' + x[1] + '">' + esc(x[0]) + "</a></li>").join("") + "</ul></aside></div></article>";
  const ldo = [{ "@type": "ScholarlyArticle", "@id": abs(lang, pth) + "#article", headline: t.title.length > 110 ? t.title.slice(0, 107) + "…" : t.title, name: r[r.lang].title, abstract: t.abstract,
    keywords: t.keywords.join(", "), inLanguage: r.lang, url: abs(lang, pth), mainEntityOfPage: abs(lang, pth), datePublished: r.date, dateModified: v.date,
    creativeWorkStatus: "Preprint", isAccessibleForFree: true, version: v.v,
    author: r.authors.map((a, i) => Object.assign({ "@type": "Person", name: authorName(a), affiliation: a.affiliation ? { "@type": "CollegeOrUniversity", name: a.affiliation } : undefined }, i === 0 ? { url: BASE + "/" } : {})),
    identifier: r.doi ? { "@type": "PropertyValue", propertyID: "DOI", value: r.doi } : undefined, sameAs: r.doi ? "https://doi.org/" + r.doi : undefined,
    encoding: pdfAbs ? { "@type": "MediaObject", contentUrl: pdfAbs, encodingFormat: "application/pdf" } : undefined }];
  write((lang === "id" ? "id/" : "") + "research/" + r.slug + "/index.html", layout({ lang, path: pth, title: (t.short || (t.title.length > 62 ? t.title.slice(0, 61).replace(/\s+\S*$/, "") + "…" : t.title)), desc: t.abstract.length > 160 ? t.abstract.slice(0, 157) + "…" : t.abstract,
    h1: t.title, body, og: null, ogType: "article", ld: ldo, section: url(lang, "/research/"), extraHead: head, robots: r.draft ? "noindex,nofollow" : undefined,
    crumbs: [[T.home, lang === "id" ? "/id/" : "/"], [T.research, url(lang, "/research/")], [t.title, url(lang, pth)]] }));
  if (!r.draft) track(pth);
}
function researchHub(lang) {
  const T = UI[lang], pth = "/research/";
  const items = RESEARCH.map(r => '<li class="card"><p class="card__k">' + r.date + " · " + esc(T.preprint) + " " + esc(lastVer(r).v) + '</p><h2><a href="' + url(lang, "/research/" + r.slug + "/") + '">' + esc(r[lang].title) + "</a></h2><p>" + esc(r.authors.map(authorName).join(", ")) + '</p><p class="card__f"><a href="' + url(lang, "/research/" + r.slug + "/") + '">' + esc(T.readPaper) + " →</a></p></li>").join("");
  const title = lang === "id" ? "Riset | Muhamad Fauzan Al Farikhi" : "Research | Muhamad Fauzan Al Farikhi";
  const body = '<section class="pg"><header class="ph"><p class="ph__k">' + esc(T.portfolio) + "</p><h1>" + esc(T.research) + '</h1><p class="ph__lede">' + esc(T.researchLede) + '</p></header><div class="pc"><ul class="cards">' + items + "</ul></div></section>";
  const allDraft = RESEARCH.every(r => r.draft);
  write((lang === "id" ? "id/" : "") + "research/index.html", layout({ lang, path: pth, title, desc: T.researchLede, h1: T.research, body, og: null, section: url(lang, pth), robots: allDraft ? "noindex,follow" : undefined,
    ld: [{ "@type": "CollectionPage", name: T.research, url: abs(lang, pth), inLanguage: lang, about: personRef, hasPart: RESEARCH.filter(r => !r.draft).map(r => ({ "@type": "ScholarlyArticle", name: r[lang].title, url: abs(lang, "/research/" + r.slug + "/") })) }],
    crumbs: [[T.home, lang === "id" ? "/id/" : "/"], [T.research, url(lang, pth)]] }));
  if (!allDraft) track(pth);
}

/* ---------- Beranda Indonesia (/id/) ---------- */
function idHome() {
  const lang = "id", T = UI.id, I = D.ID_PERSON;
  const ogKey = null;
  const title = "Muhamad Fauzan Al Farikhi | Portofolio AI Engineering & Produk";
  const skills = C.skills.map(s => '<li class="card"><h3>' + esc(s.title) + "</h3><p>" + esc(skillLine(s, lang)) + '</p><ul class="chips">' + s.keywords.map(k => "<li>" + esc(k) + "</li>").join("") + "</ul></li>").join("");
  const projects = C.projects.map(p0 => { const p = projectView(p0, lang); return '<li class="card"><p class="card__k">' + esc(p.category) + '</p><h3><a href="/id/projects/' + p0.id + '/">' + esc(p0.name) + "</a></h3><p>" + esc(p.desc) + "</p></li>"; }).join("");
  const pageFor = a => a.url ? Object.keys(D.ACH_PAGES).find(k => D.ACH_PAGES[k].url === a.url) : null;
  const ach = C.achievements.slice(0, 6).map(a => { const k = pageFor(a); return "<li>" + a.year + " — " + (k ? '<a href="/id/achievements/' + k + '/">' + esc(a.name) + "</a>" : esc(a.name)) + " — <strong>" + esc(a.rank) + "</strong></li>"; }).join("");
  const path = C.path.map(r => "<li><strong>" + esc(r.years) + "</strong> — " + esc(r.role) + ", " + esc(r.place) + "</li>").join("");
  const arts = D.ARTICLES.map(a => '<li><a href="/id/writing/' + a.slug + '/">' + esc(a.id.title) + "</a></li>").join("");
  const body = '<section class="pg"><header class="ph ph--home"><p class="ph__k">Portofolio · 2026</p><h1>' + esc(P.first) + ' <span class="serif">' + esc(P.last) + '.</span></h1><p class="ph__edu">' + esc(I.edu) + '</p><p class="ph__m">' + I.roles.map(r => "<span>" + esc(r) + "</span>").join("") + '</p><p class="ph__lede">' + esc(I.tagline) + '</p><p class="cta"><a class="btn" href="/">' + esc(T.fullPortfolio) + ' <b aria-hidden="true">↗</b></a></p></header><div class="pc">' +
    "<h2>" + esc(T.aboutH) + "</h2>" + I.bio.map(b => "<p>" + esc(b) + "</p>").join("") +
    "<h2>" + esc(T.skillsH) + '</h2><ul class="cards">' + skills + "</ul>" +
    "<h2>" + esc(T.projectsH) + '</h2><ul class="cards">' + projects + '</ul><p><a href="/id/projects/">' + esc(T.allProjects) + " →</a></p>" +
    "<h2>" + esc(T.achievementsH) + '</h2><ul class="plain">' + ach + '</ul><p><a href="/id/achievements/">' + esc(T.allAchievements) + " →</a></p>" +
    "<h2>" + esc(T.pathH) + '</h2><ul class="plain">' + path + "</ul>" +
    "<h2>" + esc(T.writing) + '</h2><ul class="plain">' + arts + '</ul><p><a href="/id/writing/">' + esc(T.allWriting) + " →</a></p></div></section>";
  const ldo = [{ "@type": "ProfilePage", "@id": BASE + "/id/#profile", url: BASE + "/id/", name: title, inLanguage: "id", dateModified: BUILD_DATE, mainEntity: { "@id": BASE + "/#person" },
    isPartOf: { "@id": BASE + "/#website" } }];
  write("id/index.html", layout({ lang, path: "/", title, desc: I.descShort, h1: P.first + " " + P.last, body, og: ogKey, ld: ldo, crumbs: [] })); track("/");
}

/* ---------- 404 (noindex, dwibahasa) ---------- */
function notFound() {
  const T = UI.en, I = UI.id;
  const body = '<section class="pg"><header class="ph"><p class="ph__k">404</p><h1>' + esc(T.notFoundT) + ' <span class="serif">· ' + esc(I.notFoundT) + '</span></h1><p class="ph__lede">' + esc(T.notFoundP) + '</p><p class="ph__lede">' + esc(I.notFoundP) + '</p><p class="cta"><a class="btn" href="/">' + esc(T.home) + ' <b aria-hidden="true">→</b></a> <a class="btn" href="/id/">' + esc(I.home) + ' <b aria-hidden="true">→</b></a></p></header></section>';
  write("404.html", layout({ lang: "en", path: "/", canon: BASE + "/404.html", title: "404 — Muhamad Fauzan Al Farikhi", desc: T.notFoundP, h1: "404", body, og: null, robots: "noindex,follow", crumbs: [] }));
}

/* ---------- Jalankan ---------- */
["projects", "achievements", "writing", "research", "id"].forEach(rmrf);
["en", "id"].forEach(lang => {
  projectsHub(lang); C.projects.forEach(p => projectPage(lang, p));
  achievementsHub(lang); Object.keys(D.ACH_PAGES).forEach(k => achievementPage(lang, k));
  writingHub(lang); D.ARTICLES.forEach(a => articlePage(lang, a));
  if (HAS_RESEARCH) { researchHub(lang); RESEARCH.forEach(r => researchPage(lang, r)); }
});
idHome(); notFound();

/* ---------- Sitemap ---------- */
/* lastmod diambil dari riwayat Git tiap halaman (bukan tanggal build yang dikarang).
   Kalau Git tidak tersedia, jatuh kembali ke tanggal build. */
const { execSync } = require("child_process");
const lastmodCache = new Map();
function gitLastmod(relFile) {
  if (lastmodCache.has(relFile)) return lastmodCache.get(relFile);
  let d = null;
  try {
    d = execSync('git log -1 --format=%cs -- "' + relFile + '"', { cwd: ROOT, encoding: "utf8" }).trim() || null;
  } catch (e) { d = null; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) d = BUILD_DATE;
  lastmodCache.set(relFile, d);
  return d;
}
/* lastmod sebuah URL = tanggal commit terakhir halaman EN atau ID-nya (yang paling baru) */
function lastmodFor(pth) {
  const en = gitLastmod(pth === "/" ? "index.html" : pth.replace(/^\//, "") + "index.html");
  const idp = gitLastmod(pth === "/" ? "id/index.html" : "id" + pth.replace(/^\//, "/") + "index.html");
  return en > idp ? en : idp;
}

const alt = (p) => '    <xhtml:link rel="alternate" hreflang="en" href="' + abs("en", p) + '"/>\n    <xhtml:link rel="alternate" hreflang="id" href="' + abs("id", p) + '"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="' + abs("en", p) + '"/>\n';
let sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n';
sm += "  <url>\n    <loc>" + BASE + "/</loc>\n    <lastmod>" + lastmodFor("/") + "</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n" + alt("/") + "    <image:image><image:loc>" + BASE + "/assets/og-image.jpg</image:loc></image:image>\n  </url>\n";
sm += "  <url>\n    <loc>" + BASE + "/id/</loc>\n    <lastmod>" + lastmodFor("/") + "</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.9</priority>\n" + alt("/") + "  </url>\n";
written.filter(w => w.p !== "/").forEach(w => {
  const hub = /^\/(projects|achievements|writing|research)\/$/.test(w.p), pr = hub ? "0.8" : "0.7";
  const lm = lastmodFor(w.p);
  ["en", "id"].forEach(l => { sm += "  <url>\n    <loc>" + abs(l, w.p) + "</loc>\n    <lastmod>" + lm + "</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>" + pr + "</priority>\n" + alt(w.p) + "  </url>\n"; });
});
sm += "</urlset>\n";
write("sitemap.xml", sm);
const uniq = []; ogList.forEach(o => { if (!uniq.find(u => u.key === o.key)) uniq.push(o); });
write(path.join("tools", "og-manifest.json"), JSON.stringify(uniq, null, 1));
if (VERIFY) {
  if (drift.length) {
    console.log("SINKRONISASI: " + drift.length + " file tidak sinkron dengan content.js + tools/pages-data.js:");
    drift.forEach(d => console.log("  " + d.kind + "  " + d.relPath));
    process.exitCode = 1;
  } else {
    console.log("OK sinkron: " + (written.length * 2) + " halaman + sitemap.xml + og-manifest.json identik dengan hasil build.");
  }
} else {
  console.log("halaman:", written.length * 2 - 1 + 1, "| kartu OG:", uniq.length, "| sitemap URL:", (sm.match(/<loc>/g) || []).length);
}