import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import { AuthGuard } from "@/components/AuthGuard";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";
import { BottomNav } from "@/components/BottomNav";
import { PWA_THEME_COLOR } from "@/lib/pwa";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 公開URL（OGP・canonicalの基準）。2026-12-12に公開OKとなった
const siteUrl = "https://training-log-one.vercel.app";

// PWA: ブラウザのツールバー色（manifest.ts の theme_color と揃える）
export const viewport: Viewport = {
  themeColor: PWA_THEME_COLOR,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "トレーニング記録",
  applicationName: "トレーニング記録",
  // PWA: iOSでホーム画面から全画面起動できるようにする
  appleWebApp: {
    capable: true,
    title: "トレーニング記録",
    statusBarStyle: "default",
  },
  description: "自宅ダンベル＋ベンチのみ、1回20分の筋トレと体重の記録アプリ。ゲスト閲覧で実際の記録も見られます。",
  openGraph: {
    title: "トレーニング記録",
    description: "自宅ダンベル＋ベンチのみ、1回20分の筋トレと体重の記録アプリ。ゲスト閲覧で実際の記録も見られます。",
    url: siteUrl,
    siteName: "トレーニング記録",
    locale: "ja_JP",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "トレーニング記録",
    description: "自宅ダンベル＋ベンチのみ、1回20分の筋トレと体重の記録アプリ。ゲスト閲覧で実際の記録も見られます。",
  },
  icons: {
    icon: "/icon.svg",
    // apple-icon.tsx が生成するPNG（iOSはSVGアイコンを使えないため）
    apple: "/apple-icon",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ServiceWorkerRegistration />
        <ToastProvider>
          {/* 下部ナビ（固定表示）と内容が重ならないよう下余白を確保する */}
          <div className="pb-20">
            <AuthGuard>{children}</AuthGuard>
          </div>
          <BottomNav />
        </ToastProvider>
      </body>
    </html>
  );
}
