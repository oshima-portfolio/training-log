"use client";

import { useEffect } from "react";
import { SERVICE_WORKER_PATH, shouldRegisterServiceWorker } from "@/lib/pwa";

// Service Worker（public/sw.js）の登録だけを行うコンポーネント。画面には何も出さない。
// 登録は本番のみ。SW自体は静的アセットしかキャッシュせず、
// 認証・ゲスト閲覧・API通信には触らない（詳細は public/sw.js のコメント）。
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (
      !shouldRegisterServiceWorker(
        process.env.NODE_ENV,
        "serviceWorker" in navigator
      )
    ) {
      return;
    }
    navigator.serviceWorker
      .register(SERVICE_WORKER_PATH, { scope: "/", updateViaCache: "none" })
      .catch((error) => {
        // 登録に失敗してもアプリ自体は通常どおり使えるため、ログのみ残す
        console.error("Service Workerの登録に失敗しました", error);
      });
  }, []);

  return null;
}
