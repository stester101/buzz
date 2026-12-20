// renders img/og.png (1200x630) and img/icon-180.png from the html here. run: node img/src/render.mjs  (needs playwright-core and a chromium or chrome)
import { createRequire } from "module";
import { pathToFileURL, fileURLToPath } from "url";
import path from "path";
const require = createRequire(process.env.PW_FROM || "C:/Users/stest/Repos/quiz-film/package.json");
const { chromium } = require("playwright-core");
const here = path.dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch({ channel: "chrome" });
for (const [file, w, h, out] of [["og.html", 1200, 630, "../og.png"], ["icon.html", 180, 180, "../icon-180.png"]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(pathToFileURL(path.join(here, file)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(here, out) }); await p.close();
}
await b.close();
