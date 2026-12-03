/* tools/lh-run.js — jalankan Lighthouse (mobile) lewat API (bukan CLI) supaya flag
   Chrome low-memory tidak kena masalah quoting. Pakai: node tools/lh-run.js out.json
   (server lokal harus sudah jalan di :8099, mis. python -m http.server 8099). */
const chromeLauncher = require("chrome-launcher");
const fs = require("fs");
(async () => {
  const lighthouse = (await import("lighthouse")).default;
  const chrome = await chromeLauncher.launch({
    chromePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--js-flags=--max-old-space-size=256"]
  });
  try {
    const result = await lighthouse("http://127.0.0.1:8099/", {
      port: chrome.port, output: "json", onlyCategories: ["performance", "accessibility"],
      formFactor: "mobile", screenEmulation: { mobile: true, width: 360, height: 800, deviceScaleFactor: 2, disabled: false }
    });
    fs.writeFileSync(process.argv[2], result.report);
    const c = JSON.parse(result.report).categories;
    console.log("performance", c.performance.score === null ? "null" : Math.round(c.performance.score * 100));
    console.log("accessibility", c.accessibility.score === null ? "null" : Math.round(c.accessibility.score * 100));
  } finally {
    await chrome.kill();
  }
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
