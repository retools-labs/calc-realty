import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
const checks = [
  ["absolute OG image URL", "https://retools.kr/tool/realty/og-image.png"],
  ["canonical OG URL", "url: \"https://retools.kr/tool/realty\""],
  ["OG type", 'type: "website"'],
  ["OG site name", 'siteName: "retools.kr"'],
  ["OG locale", 'locale: "ko_KR"'],
  ["OG image dimensions", "width: 1200, height: 630"],
  ["OG image alt", "부동산 계산기 — 중개수수료(복비)·취득세·잔금 일할 계산"],
  ["Twitter card", 'card: "summary_large_image"'],
];

const failures = checks.filter(([, value]) => !source.includes(value));
if (failures.length) {
  for (const [name, value] of failures) console.error(`FAIL ${name}: ${value}`);
  process.exit(1);
}

console.log(`PASS OG metadata (${checks.length} checks)`);
