import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0b211b",
          borderRadius: 6,
          position: "relative",
        }}
      >
        <div
          style={{
            width: 16,
            height: 16,
            borderRadius: 999,
            border: "3px solid #a7d94b",
            display: "flex",
          }}
        />
      </div>
    ),
    { ...size }
  );
}
