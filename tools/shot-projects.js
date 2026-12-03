const { chromium } = require("playwright");
const OUT = "C:\\Users\\ASUS\\AppData\\Local\\Temp\\claude\\9244627e56b649d1\\dc9a6420-7f43-4c10-873f-cb03209cb003\\scratchpad\\shots";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1440, height: 1200 } });
  await p.goto("http://127.0.0.1:8099/");
  await p.waitForSelector(".prj--research");
  await p.locator("#projects").scrollIntoViewIfNeeded();
  await p.waitForTimeout(500);
  await p.screenshot({ path: OUT + "\\projects-desktop-dark.png" });
  const p2 = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p2.goto("http://127.0.0.1:8099/");
  await p2.waitForSelector(".prj--research");
  await p2.locator("#projects").scrollIntoViewIfNeeded();
  await p2.waitForTimeout(500);
  await p2.screenshot({ path: OUT + "\\projects-mobile-dark.png" });
  await b.close();
  console.log("ok");
})();
