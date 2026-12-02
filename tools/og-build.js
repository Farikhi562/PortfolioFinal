/* og-build.js — membuat kartu OG 1200×630 per halaman (assets/og/*.jpg) dari tools/og-manifest.json.
   Butuh Playwright (hanya untuk dev, bukan untuk situs):  npm i -D playwright  &&  npx playwright install chromium
   Jalankan SETELAH build-pages.js:  node tools/og-build.js */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "assets", "og");
let chromium; try { chromium = require("playwright").chromium; } catch (e) { console.error("Playwright tidak ditemukan — lewati pembuatan kartu OG."); process.exit(0); }
const items = JSON.parse(fs.readFileSync(path.join(__dirname, "og-manifest.json"), "utf8"));
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const F = "file://" + path.join(ROOT, "assets", "fonts") + "/";
const html = it => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:A;font-weight:700;src:url(${F}space-grotesk-latin-700-normal.woff2)}
@font-face{font-family:A;font-weight:500;src:url(${F}space-grotesk-latin-500-normal.woff2)}
@font-face{font-family:D;font-weight:500;src:url(${F}inter-latin-500-normal.woff2)}
@font-face{font-family:D;font-weight:400;src:url(${F}inter-latin-400-normal.woff2)}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#0E0E12;color:#F5F5F7;font-family:D;position:relative;overflow:hidden}
.c{position:absolute;right:-170px;top:-170px;width:560px;height:560px;border-radius:50%;background:radial-gradient(circle,#C6FF3D,#9B85FF 70%);opacity:.9}
.k{position:absolute;left:72px;top:72px;font:700 24px A;letter-spacing:.06em;color:#C6FF3D}
.t{position:absolute;left:72px;right:72px;top:150px;font:700 ${it.title.length > 70 ? 54 : it.title.length > 38 ? 66 : 84}px/1.08 A;letter-spacing:-.02em}
.m{position:absolute;left:72px;bottom:64px;font:700 44px A}.m i{color:#C6FF3D;font-style:normal}
.n{position:absolute;left:150px;bottom:72px;font:500 24px D;color:#A1A1AA}
.s{position:absolute;right:72px;bottom:68px;font:500 32px A;color:#F5F5F7}
</style><div class="c"></div><p class="k">${esc(it.kicker)}</p><h1 class="t">${esc(it.title)}</h1><p class="m">FA<i>.</i></p><p class="n">frikhii.my.id</p><p class="s">Muhamad Fauzan Al Farikhi</p>`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const it of items) {
    const f = path.join(ROOT, "tools", ".og.html"); fs.writeFileSync(f, html(it));
    await p.goto("file://" + f); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, it.key + ".jpg"), type: "jpeg", quality: 84 });
  }
  fs.rmSync(path.join(ROOT, "tools", ".og.html"), { force: true });
  await b.close(); console.log("kartu OG:", items.length, "→ assets/og/");
})();
