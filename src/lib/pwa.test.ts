import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { shouldRegisterServiceWorker } from "@/lib/pwa";

describe("shouldRegisterServiceWorker", () => {
  it("本番かつSW対応ブラウザでのみ登録する", () => {
    expect(shouldRegisterServiceWorker("production", true)).toBe(true);
  });

  it("開発環境では登録しない（キャッシュが開発の邪魔になるため）", () => {
    expect(shouldRegisterServiceWorker("development", true)).toBe(false);
    expect(shouldRegisterServiceWorker("test", true)).toBe(false);
    expect(shouldRegisterServiceWorker(undefined, true)).toBe(false);
  });

  it("SW非対応ブラウザでは登録しない", () => {
    expect(shouldRegisterServiceWorker("production", false)).toBe(false);
  });
});

describe("manifest", () => {
  const result = manifest();

  it("ホーム画面追加に必要な基本項目を持つ", () => {
    expect(result.name).toBe("トレーニング記録");
    expect(result.short_name).toBe("トレーニング記録");
    expect(result.start_url).toBe("/");
    expect(result.scope).toBe("/");
    expect(result.display).toBe("standalone");
    expect(result.theme_color).toBe("#111827");
    expect(result.background_color).toBeTruthy();
  });

  it("192 / 512 / maskable のPNGアイコンを持つ", () => {
    const icons = result.icons ?? [];
    expect(
      icons.some(
        (icon) => icon.sizes === "192x192" && icon.type === "image/png"
      )
    ).toBe(true);
    expect(
      icons.some(
        (icon) =>
          icon.sizes === "512x512" &&
          icon.type === "image/png" &&
          icon.purpose === "any"
      )
    ).toBe(true);
    expect(
      icons.some(
        (icon) => icon.sizes === "512x512" && icon.purpose === "maskable"
      )
    ).toBe(true);
  });
});

describe("public/sw.js の安全条件", () => {
  const swSource = readFileSync(
    path.resolve(process.cwd(), "public/sw.js"),
    "utf-8"
  );

  it("API・ページ遷移・別オリジン・認証ヘッダ付き・GET以外を素通しする", () => {
    // これらのガードが消えると認証レスポンスや古いHTMLを
    // キャッシュする危険があるため、存在をテストで固定する
    expect(swSource).toContain('request.method !== "GET"');
    expect(swSource).toContain("url.origin !== self.location.origin");
    expect(swSource).toContain('request.mode === "navigate"');
    expect(swSource).toContain('url.pathname.startsWith("/api/")');
    expect(swSource).toContain('request.headers.has("authorization")');
  });

  it("キャッシュ対象は静的アセットに限定される", () => {
    expect(swSource).toContain('url.pathname.startsWith("/_next/static/")');
    // Supabase のホスト名をキャッシュ対象として書いていないこと
    expect(swSource).not.toContain("supabase.co");
  });

  it("オフライン時は静的な案内画面だけを返す（記録キューは持たない）", () => {
    // ページ遷移はネットワーク優先で、失敗時だけ /offline.html を返す
    expect(swSource).toContain('const OFFLINE_URL = "/offline.html"');
    expect(swSource).toContain("caches.match(OFFLINE_URL)");
    // オフライン画面を先読みキャッシュに含める
    expect(swSource).toContain("OFFLINE_URL];");
  });
});

describe("public/offline.html", () => {
  const offlineSource = readFileSync(
    path.resolve(process.cwd(), "public/offline.html"),
    "utf-8"
  );

  it("オフライン案内と再試行導線を持つ", () => {
    expect(offlineSource).toContain("オフラインです");
    expect(offlineSource).toContain("電波が戻ったら開き直してください");
    expect(offlineSource).toContain("location.reload()");
  });

  it("外部通信や記録データを含まない静的画面である", () => {
    expect(offlineSource).not.toContain("supabase");
    expect(offlineSource).not.toContain("fetch(");
  });
});
