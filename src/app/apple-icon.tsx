import { ImageResponse } from "next/og";

// iOSのホーム画面アイコン（180x180 PNG）。デザインは icon.svg と同じダンベル図形。
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  const unit = size.width / 100;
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
    { ...size }
  );
}
