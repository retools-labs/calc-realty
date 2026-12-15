import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fontDir = path.join(root, "scripts", "og", "fonts");
const [regularFont, boldFont] = await Promise.all([
  readFile(path.join(fontDir, "Pretendard-Regular.woff2")),
  readFile(path.join(fontDir, "Pretendard-Bold.woff2")),
]);
const fontStyle = `<style>
@font-face { font-family: Pretendard; font-style: normal; font-weight: 400; src: url(data:font/woff2;base64,${regularFont.toString("base64")}) format("woff2"); }
@font-face { font-family: Pretendard; font-style: normal; font-weight: 700; src: url(data:font/woff2;base64,${boldFont.toString("base64")}) format("woff2"); }
</style>`;
const svgSource = await readFile(path.join(root, "scripts", "og-image.svg"), "utf8");
const svg = Buffer.from(svgSource.replace(/(<svg\b[^>]*>)/, `$1${fontStyle}`));
const output = path.join(root, "public", "og-image.png");

await sharp(svg).png().toFile(output);
const { width, height } = await sharp(output).metadata();
if (width !== 1200 || height !== 630) {
  throw new Error(`Expected 1200x630, got ${width}x${height}`);
}

console.log(`Rendered ${path.relative(root, output)} (${width}x${height})`);
