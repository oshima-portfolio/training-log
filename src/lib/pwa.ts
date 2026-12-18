// PWA（ホーム画面への追加）まわりの共通定数と判定ロジック。
// Service Worker 本体は public/sw.js（静的ファイルのため import できない）。
// キャッシュ対象の考え方は sw.js 側のコメントと揃えること。

export const PWA_THEME_COLOR = "#111827";
export const PWA_BACKGROUND_COLOR = "#ffffff";
export const SERVICE_WORKER_PATH = "/sw.js";

/**
 * Service Worker を登録してよいか。
 * 開発環境ではキャッシュが邪魔になるため登録せず、本番のみ登録する。
 * ブラウザが Service Worker 非対応の場合も登録しない。
 */
export function shouldRegisterServiceWorker(
  nodeEnv: string | undefined,
  hasServiceWorkerSupport: boolean
): boolean {
  return nodeEnv === "production" && hasServiceWorkerSupport;
}
