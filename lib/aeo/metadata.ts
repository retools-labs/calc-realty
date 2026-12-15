import { CALC_PRODUCT_NAME } from "@/lib/productName";

export const CALCULATOR_TITLE = `${CALC_PRODUCT_NAME} | 중개수수료(복비)·취득세·잔금 일할 계산`;
export const CALCULATOR_DESCRIPTION =
  "매매·전세·월세 부동산 중개보수(복비)를 법정 상한요율 기준으로 바로 계산해보세요. 일반과세/간이과세 부가세까지 한번에.";
export const OG_IMAGE_URL = "https://retools.kr/tool/realty/og-image.png";
export const OG_IMAGE_ALT = "부동산 계산기 — 중개수수료(복비)·취득세·잔금 일할 계산";
export const OPEN_GRAPH_SHARED = {
  description: CALCULATOR_DESCRIPTION,
  url: "https://retools.kr/tool/realty",
  type: "website" as const,
  siteName: "retools.kr",
  locale: "ko_KR",
  images: [{ url: OG_IMAGE_URL, width: 1200, height: 630, alt: OG_IMAGE_ALT }],
};
export const TWITTER_SHARED = {
  card: "summary_large_image" as const,
  images: [OG_IMAGE_URL],
};
