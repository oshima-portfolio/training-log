/* トレーニング記録 最小Service Worker
 *
 * 方針（認証・ゲスト閲覧を壊さないための安全な最小構成）:
 * - キャッシュするのは静的アセットだけ（/_next/static/ のハッシュ付き
 *   JS/CSS/フォントと、アイコン類）。
 * - ページ遷移（HTML）はキャッシュせず常にネットワークへ。古いHTMLや
 *   認証状態に依存する画面をキャッシュから返さないため。
 * - /api/（AIチャット等）と、Supabase API などの別オリジン通信、
 *   GET以外、Authorizationヘッダ付きリクエストは一切触らない。
 *   認証レスポンスや記録データをキャッシュに残さないため。
 * - オフライン時は静的アセットだけキャッシュから返り、画面自体は
 *   ブラウザ標準のオフライン表示になる（最小構成として許容）。
 */

const CACHE_NAME = "training-log-static-v1";

// インストール時に先読みするアイコン類（認証不要の静的ファイルのみ）
const PRECACHE_URLS = ["/icon.svg", "/pwa-icon/192", "/pwa-icon/512"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {
        // 先読みに失敗してもSW自体は有効にする（次回アクセス時に取得される）
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isCacheableStaticAsset(url) {
  if (url.pathname.startsWith("/_next/static/")) return true;
  if (url.pathname === "/icon.svg") return true;
  if (url.pathname.startsWith("/pwa-icon/")) return true;
  if (url.pathname === "/apple-icon") return true;
  if (url.pathname === "/favicon.ico") return true;
  return false;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // GET以外（記録の作成・更新・削除など）は触らない
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // 別オリジン（Supabase API等）は触らない
  if (url.origin !== self.location.origin) return;

  // ページ遷移は常にネットワーク（認証・ゲスト表示を古いHTMLで壊さない）
  if (request.mode === "navigate") return;

  // APIは触らない（AIチャット等の認証付きレスポンスを残さない）
  if (url.pathname.startsWith("/api/")) return;

  // 認証ヘッダ付きリクエストは触らない
  if (request.headers.has("authorization")) return;

  // 静的アセット以外は触らない（通常のネットワーク取得に任せる）
  if (!isCacheableStaticAsset(url)) return;

  // 静的アセット: キャッシュ優先、なければ取得してキャッシュへ
  // （/_next/static/ はハッシュ付きで不変、アイコンもほぼ不変のため）
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, copy))
            .catch(() => {});
        }
        return response;
      });
    })
  );
});
