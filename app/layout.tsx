import type { Metadata, Viewport } from "next";
import "./globals.css";
import InstallPrompt from "@/components/InstallPrompt";
import Footer from "@/components/Footer";
import ChannelTalk from "@/components/ChannelTalk";
import Analytics from "@/components/Analytics";
import { BASE_PATH } from "@/lib/basePath";
import {
  CALCULATOR_DESCRIPTION,
  CALCULATOR_TITLE,
  OPEN_GRAPH_SHARED,
  TWITTER_SHARED,
} from "@/lib/aeo/metadata";

// [10/5] 정식 주소(retools.kr/tool/realty)로 서빙되는 배포에만 NEXT_PUBLIC_SITE_URL 을 둔다 → canonical·사이트맵이 그 주소를 가리킨다.
// 앱(TWA)이 무는 루트 배포(calc-realty.vercel.app)에는 값이 없어 지금과 똑같다.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");

// 서브패스 배포(retools.kr/tool/realty)에서는 메타데이터의 아이콘·매니페스트 주소가 basePath 를 자동으로 못 받는다 — 직접 붙인다.
// 루트 배포(calc-realty.vercel.app, TWA)는 BASE_PATH 가 빈 문자열이라 출력이 전과 같다.
export const metadata: Metadata = {
  ...(SITE_URL ? { metadataBase: new URL(`${SITE_URL}/`), alternates: { canonical: SITE_URL } } : {}),
  title: CALCULATOR_TITLE,
  description: CALCULATOR_DESCRIPTION,
  openGraph: { title: CALCULATOR_TITLE, ...OPEN_GRAPH_SHARED },
  twitter: TWITTER_SHARED,
  manifest: `${BASE_PATH}/manifest.json`,
  icons: {
    icon: [
      { url: `${BASE_PATH}/icons/favicon-32.png`, sizes: "32x32", type: "image/png" },
      { url: `${BASE_PATH}/icons/favicon-16.png`, sizes: "16x16", type: "image/png" },
    ],
    apple: `${BASE_PATH}/icons/apple-touch-icon.png`,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "부동산계산기",
  },
};

export const viewport: Viewport = {
  themeColor: "#0d3b52",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <head>
        {/* [지시 035 5-1-4] 글꼴을 불러오는 자리는 여기 한 곳입니다. 장부와 같은 판을 씁니다.
            next/font 를 쓰지 않는 이유: 장부는 CDN 링크로 같은 글꼴을 불러오고 있고,
            두 제품이 서로 다른 방식으로 같은 글꼴을 받으면 판올림 때 한쪽만 남습니다. */}
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen bg-bg font-sans text-ink">
        {children}
        <Footer />
        <InstallPrompt />
        <ChannelTalk />
        <Analytics />
      </body>
    </html>
  );
}
