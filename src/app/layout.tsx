import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import { AuthGuard } from "@/components/AuthGuard";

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

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "トレーニング記録",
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
    apple: "/icon.svg",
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
        <ToastProvider>
          <AuthGuard>{children}</AuthGuard>
        </ToastProvider>
      </body>
    </html>
  );
}
