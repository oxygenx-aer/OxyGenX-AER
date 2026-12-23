import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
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
          backgroundColor: "#0b211b",
          borderRadius: 36,
        }}
      >
        <div
          style={{
            width: 78,
            height: 78,
            borderRadius: 999,
            border: "10px solid #a7d94b",
            display: "flex",
            marginBottom: 12,
          }}
        />
        <div
          style={{
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: "0.08em",
            color: "#f6f6f0",
            display: "flex",
          }}
        >
          OXYGENX
        </div>
      </div>
    ),
    { ...size }
  );
}
