import { ImageResponse } from "next/og";

// PWA用アイコン（PNG）を生成するルート。
// manifest.ts から /pwa-icon/192・/pwa-icon/512・/pwa-icon/maskable-512 を参照する。
// デザインは src/app/icon.svg と同じダンベル図形（濃紺地に白）。
// maskable は切り抜きで欠けないよう、図形を中央の安全圏に小さく収める。

const ICON_VARIANTS: Record<string, { size: number; scale: number }> = {
  "192": { size: 192, scale: 1 },
  "512": { size: 512, scale: 1 },
  "maskable-512": { size: 512, scale: 0.72 },
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ size: string }> }
) {
  const { size: variantName } = await params;
  const variant = ICON_VARIANTS[variantName];
  if (!variant) {
    return new Response("Not Found", { status: 404 });
  }

  const { size, scale } = variant;
  // icon.svg（viewBox 100x100）の図形を size に合わせて拡大する
  const unit = (size / 100) * scale;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#111827",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              width: 10 * unit,
              height: 32 * unit,
              backgroundColor: "#f9fafb",
              borderRadius: 3 * unit,
            }}
          />
          <div
            style={{
              width: 10 * unit,
              height: 48 * unit,
              backgroundColor: "#f9fafb",
              borderRadius: 3 * unit,
              marginLeft: 3 * unit,
            }}
          />
          <div
            style={{
              width: 26 * unit,
              height: 10 * unit,
              backgroundColor: "#f9fafb",
              borderRadius: 3 * unit,
            }}
          />
          <div
            style={{
              width: 10 * unit,
              height: 48 * unit,
              backgroundColor: "#f9fafb",
              borderRadius: 3 * unit,
              marginRight: 3 * unit,
            }}
          />
          <div
            style={{
              width: 10 * unit,
              height: 32 * unit,
              backgroundColor: "#f9fafb",
              borderRadius: 3 * unit,
            }}
          />
        </div>
      </div>
    ),
    {
      width: size,
      height: size,
      headers: {
        "Cache-Control": "public, max-age=86400, immutable",
      },
    }
  );
}
