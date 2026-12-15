// 수동 실행 스크립트입니다. 실행 전 playwright-core 가 필요하며, 브라우저 경로는 환경변수 CHROMIUM_PATH 로 지정합니다.
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fontDir = path.join(root, "scripts", "og", "fonts");
const [regularFont, boldFont] = await Promise.all([
  readFile(path.join(fontDir, "Pretendard-Regular.woff2")),
  readFile(path.join(fontDir, "Pretendard-Bold.woff2")),
]);
const output = path.join(root, "public", "og-image.png");
const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<style>
@font-face { font-family: Pretendard; font-style: normal; font-weight: 400; src: url(data:font/woff2;base64,${regularFont.toString("base64")}) format("woff2"); }
@font-face { font-family: Pretendard; font-style: normal; font-weight: 700; src: url(data:font/woff2;base64,${boldFont.toString("base64")}) format("woff2"); }
* { box-sizing: border-box; }
html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
body { position: relative; background: #ffffff; color: #16252e; font-family: Pretendard, Arial, sans-serif; }
.accent { position: absolute; left: 100px; top: 160px; width: 8px; height: 210px; background: #d56828; }
.title { position: absolute; left: 140px; top: 200px; font-size: 76px; font-weight: 700; line-height: 1; letter-spacing: -0.03em; white-space: nowrap; }
.description { position: absolute; left: 140px; top: 336px; color: #5b6785; font-size: 31px; font-weight: 400; line-height: 1; letter-spacing: -0.5px; white-space: nowrap; }
.brand { position: absolute; right: 100px; top: 532px; font-size: 22px; font-weight: 700; line-height: 1; white-space: nowrap; }
</style>
</head>
<body>
<div class="accent" aria-hidden="true"></div>
<div class="title">부동산 계산기</div>
<div class="description">중개수수료(복비)·취득세·잔금 일할 계산</div>
<div class="brand">retools.kr</div>
</body>
</html>`;

const browserPath = process.env.CHROMIUM_PATH;
if (!browserPath) throw new Error("CHROMIUM_PATH is required");

const browser = await chromium.launch({ executablePath: browserPath, headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const fontsCheck = await page.evaluate(() => document.fonts.check("700 76px Pretendard"));
  console.log(`fonts.check(700 76px Pretendard): ${fontsCheck}`);
  if (!fontsCheck) throw new Error("Pretendard bold font was not loaded");
  await page.screenshot({ path: output, type: "png" });
  const imageSize = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }));
  if (imageSize.width !== 1200 || imageSize.height !== 630) {
    throw new Error(`Expected 1200x630, got ${imageSize.width}x${imageSize.height}`);
  }
  console.log(`Rendered ${path.relative(root, output)} (${imageSize.width}x${imageSize.height})`);
} finally {
  await browser.close();
}
