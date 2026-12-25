/* og-build.js: kartu preview 1200x630 per halaman (assets/og/*.jpg) + assets/og-image.jpg, dari tools/og-manifest.json.
   Butuh Playwright (dev saja). Jalankan SETELAH build-pages.js:  node tools/og-build.js [filter] */
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "assets", "og");
let chromium; try { chromium = require("playwright").chromium; } catch (e) { console.error("Playwright tidak ditemukan, kartu OG dilewati."); process.exit(0); }
const items = JSON.parse(fs.readFileSync(path.join(__dirname, "og-manifest.json"), "utf8")).filter(i => !process.argv[2] || i.key.includes(process.argv[2]));
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const uri = f => "data:image/webp;base64," + fs.readFileSync(path.join(ROOT, f)).toString("base64");
const font = "data:font/woff2;base64," + fs.readFileSync(path.join(ROOT, "assets/fonts/plus-jakarta-sans-latin.woff2")).toString("base64");
const css = `@font-face{font-family:J;font-weight:200 800;src:url(${font})}*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;position:relative;background:#DDEBEF;color:#12262E;font-family:J}
h1{font-weight:700;letter-spacing:-.04em;line-height:1.05}p{font-weight:500;font-size:25px;color:#4A616B}`;
const proj = it => `<style>${css}img{position:absolute;right:0;top:0;width:690px;height:630px;object-fit:cover}div{position:absolute;left:64px;top:64px;bottom:60px;width:410px;display:flex;flex-direction:column}h1{font-size:${it.title.length > 10 ? 54 : 68}px;margin-bottom:20px}.b{margin-top:auto;color:#12262E;font-weight:600}</style><img src="${uri(it.image)}"><div><h1>${esc(it.title)}</h1><p>${esc(it.kicker)}</p><p class="b">Fauzan Al Farikhi<br>frikhii.my.id</p></div>`;
const text = it => `<style>${css}img{position:absolute;right:-110px;bottom:-95px;width:820px}h1{position:absolute;left:64px;top:60px;width:${it.title.length > 40 ? 1040 : 760}px;font-size:${it.title.length > 90 ? 46 : it.title.length > 40 ? 54 : 84}px}.b{position:absolute;left:64px;bottom:56px;color:#12262E;font-weight:600}</style><img src="${uri("assets/model/12.webp")}"><h1>${esc(it.title)}</h1><p class="b">Fauzan Al Farikhi<br>frikhii.my.id</p>`;
const home = `<style>${css}img{position:absolute;left:215px;top:92px;width:1020px}h1{position:absolute;left:64px;top:52px;font-size:88px;line-height:.98}.b{position:absolute;left:64px;bottom:52px;color:#12262E;font-weight:600}</style><img src="${uri("assets/model/12.webp")}"><h1>Muhamad Fauzan<br>Al Farikhi</h1><p class="b">frikhii.my.id</p>`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  const shot = async (h, f) => { await p.setContent("<!doctype html><meta charset=utf-8>" + h, { waitUntil: "load" }); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: f, type: "jpeg", quality: 86 }); };
  for (const it of items) await shot(it.image ? proj(it) : text(it), path.join(OUT, it.key + ".jpg"));
  if (!process.argv[2]) await shot(home, path.join(ROOT, "assets", "og-image.jpg"));
  await b.close(); console.log("kartu OG:", items.length);
})();
