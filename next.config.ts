import type { NextConfig } from "next";

/**
 * Content-Security-Policy（Report-Only で段階導入）。
 *
 * なぜ Report-Only か: いきなり強制すると、想定外の通信先
 * （Supabase・フォント等）を遮断して画面を壊す恐れがある。
 * まず違反をブラウザコンソールで観測し、問題が無いことを
 * 確認してから Content-Security-Policy へ切り替える。
 * 何をしているか: 自オリジン中心に許可し、接続先は
 * Supabase（https / wss）だけを追加で許可する。
 * AIチャットは自オリジンの /api/chat 経由で、Groq への
 * 接続はサーバー側のためブラウザ側の許可は要らない。
 * フォントは next/font が自オリジン配信するため 'self' で足りる。
 */
const contentSecurityPolicyReportOnly = [
  "default-src 'self'",
  // Next.js のハイドレーション用インラインスクリプトを許可する
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  // インターバルタイマーの音声（/sound/ 配下）用
  "media-src 'self'",
  // Service Worker（PWA）用
  "worker-src 'self'",
  "manifest-src 'self'",
  // 他サイトへの埋め込みを禁止する（X-Frame-Options と同じ意図）
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

/**
 * 全パス共通のセキュリティヘッダ。
 * 公開サイトとして、クリックジャッキング・MIMEスニッフィング・
 * 不要なブラウザ機能の利用を基本的に塞ぐ。
 */
const securityHeaders = [
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    // このアプリはカメラ・マイク・位置情報・決済を使わない
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Content-Security-Policy-Report-Only",
    value: contentSecurityPolicyReportOnly,
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // 全パスにセキュリティヘッダを付ける
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // Service Worker 本体は常に最新を取得させる（更新が届かなくなるのを防ぐ）
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
