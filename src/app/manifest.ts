import type { MetadataRoute } from "next";
import { PWA_BACKGROUND_COLOR, PWA_THEME_COLOR } from "@/lib/pwa";

// PWAマニフェスト（Next.js方式。/manifest.webmanifest として配信される）。
// アイコンは src/app/pwa-icon/[size]/route.tsx が PNG を生成する
// （192 / 512 / maskable-512）。SVGアイコンも併記する。
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "トレーニング記録",
    short_name: "トレーニング記録",
    description:
      "自宅ダンベル＋ベンチのみ、1回20分の筋トレと体重の記録アプリ。",
    lang: "ja",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: PWA_BACKGROUND_COLOR,
    theme_color: PWA_THEME_COLOR,
    categories: ["fitness", "health"],
    icons: [
      {
        src: "/pwa-icon/192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/pwa-icon/maskable-512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
