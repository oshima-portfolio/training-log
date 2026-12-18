import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

// セキュリティヘッダ（候補8）の回帰テスト。
// 公開サイトの基本防御が消えたり、CSPが観測段階（Report-Only）を
// 飛ばして強制化されたりしないよう、設定内容を固定する。
describe("next.config のセキュリティヘッダ", () => {
  it("全パスに基本ヘッダとCSP Report-Onlyを付ける", async () => {
    const rules = await nextConfig.headers!();
    const allPaths = rules.find((rule) => rule.source === "/:path*");
    expect(allPaths).toBeDefined();

    const headers = Object.fromEntries(
      allPaths!.headers.map((header) => [header.key, header.value])
    );
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(headers["Permissions-Policy"]).toContain("camera=()");
    expect(headers["Permissions-Policy"]).toContain("microphone=()");
    expect(headers["Permissions-Policy"]).toContain("geolocation=()");
  });

  it("CSPはReport-Onlyで、Supabaseへの接続だけを追加許可する", async () => {
    const rules = await nextConfig.headers!();
    const allPaths = rules.find((rule) => rule.source === "/:path*")!;
    const headers = Object.fromEntries(
      allPaths.headers.map((header) => [header.key, header.value])
    );

    // 強制化（Content-Security-Policy）は観測後に別途判断する
    expect(headers["Content-Security-Policy"]).toBeUndefined();
    const csp = headers["Content-Security-Policy-Report-Only"];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain(
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co"
    );
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("worker-src 'self'");
  });

  it("Service Worker用の既存ヘッダを維持する", async () => {
    const rules = await nextConfig.headers!();
    const sw = rules.find((rule) => rule.source === "/sw.js");
    expect(sw).toBeDefined();
    const headers = Object.fromEntries(
      sw!.headers.map((header) => [header.key, header.value])
    );
    expect(headers["Cache-Control"]).toBe(
      "no-cache, no-store, must-revalidate"
    );
    expect(headers["Service-Worker-Allowed"]).toBe("/");
  });
});
