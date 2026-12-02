const { chromium } = require("playwright");
const path = require("path");
const OUT = "C:\\Users\\ASUS\\AppData\\Local\\Temp\\claude\\9244627e56b649d1\\dc9a6420-7f43-4c10-873f-cb03209cb003\\scratchpad\\shots";
const fs = require("fs"); fs.mkdirSync(OUT, { recursive: true });
const SIZES = [[360, 800, "mobile"], [1440, 900, "desktop"]];
const THEMES = ["dark", "light"];
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  for (const [w, h, tag] of SIZES) {
    for (const theme of THEMES) {
      const ctx = await b.newContext({ viewport: { width: w, height: h } });
      const p = await ctx.newPage();
      await p.goto("http://127.0.0.1:8099/");
      if (theme === "light") await p.evaluate(() => { document.documentElement.setAttribute("data-theme", "light"); try { localStorage.setItem("theme", "light"); } catch (e) {} });
      await p.waitForTimeout(600);
      await p.screenshot({ path: path.join(OUT, "home-" + tag + "-" + theme + ".png") });
      await ctx.close();
    }
  }
  await b.close();
  console.log("done ->", OUT);
})();
