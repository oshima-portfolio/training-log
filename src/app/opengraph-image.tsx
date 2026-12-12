import { ImageResponse } from "next/og";

// OGP画像（1200x630）。XなどにURLを貼ったときのプレビューカード用。
// 日本語フォントの取得に依存しないよう、文字は英字のみにしている。
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Training Log";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#111827",
          color: "#f9fafb",
          fontFamily: "sans-serif",
        }}
      >
        {/* ダンベルの図形 */}
        <div style={{ display: "flex", alignItems: "center", marginBottom: 48 }}>
          <div style={{ width: 36, height: 120, backgroundColor: "#f9fafb", borderRadius: 10 }} />
          <div style={{ width: 36, height: 180, backgroundColor: "#f9fafb", borderRadius: 10, marginLeft: 14 }} />
          <div style={{ width: 180, height: 36, backgroundColor: "#f9fafb", borderRadius: 10 }} />
          <div style={{ width: 36, height: 180, backgroundColor: "#f9fafb", borderRadius: 10, marginRight: 14 }} />
          <div style={{ width: 36, height: 120, backgroundColor: "#f9fafb", borderRadius: 10 }} />
        </div>
        <div style={{ fontSize: 96, fontWeight: 700 }}>Training Log</div>
        <div style={{ fontSize: 40, marginTop: 24, color: "#d1d5db" }}>
          Home dumbbell training, 20 minutes
        </div>
      </div>
    ),
    { ...size }
  );
}
