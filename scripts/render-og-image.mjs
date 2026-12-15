import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const svg = await readFile(path.join(root, "scripts", "og-image.svg"));
const output = path.join(root, "public", "og-image.png");

await sharp(svg).png().toFile(output);
const { width, height } = await sharp(output).metadata();
if (width !== 1200 || height !== 630) {
  throw new Error(`Expected 1200x630, got ${width}x${height}`);
}

console.log(`Rendered ${path.relative(root, output)} (${width}x${height})`);
