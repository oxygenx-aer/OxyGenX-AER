import { ImageResponse } from "next/og";
import { SEO_COPY } from "@/lib/seo";

export const alt = `${SEO_COPY.productName} — Living microalgae and mechanical air purification system`;

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          backgroundColor: "#0b211b",
          color: "#f6f6f0",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: 28,
              fontWeight: 600,
              letterSpacing: "-0.02em",
            }}
          >
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: 999,
                backgroundColor: "#a7d94b",
                marginRight: 16,
                display: "flex",
              }}
            />
            <span>OxyGenX AER</span>
          </div>
          <div
            style={{
              fontSize: 20,
              color: "#dce8d9",
              letterSpacing: "0.04em",
              display: "flex",
            }}
          >
            BIOTECH AIR PURIFICATION
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              maxWidth: 740,
            }}
          >
            <div
              style={{
                fontSize: 72,
                fontWeight: 600,
                lineHeight: 1.06,
                letterSpacing: "-0.03em",
                color: "#f6f6f0",
                marginBottom: 24,
                display: "flex",
              }}
            >
              The future of air is alive.
            </div>
            <div
              style={{
                fontSize: 26,
                lineHeight: 1.45,
                color: "#dce8d9",
                display: "flex",
              }}
            >
              Living microalgae photobioreactor paired with layered mechanical filtration.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "flex-end",
              width: 190,
              height: 290,
              borderRadius: 24,
              border: "3px solid #dce8d955",
              padding: 18,
              backgroundColor: "#17231e",
            }}
          >
            <div
              style={{
                width: "100%",
                height: 145,
                borderRadius: 14,
                backgroundColor: "#a7d94b",
                opacity: 0.92,
                marginBottom: 14,
                display: "flex",
              }}
            />
            <div
              style={{
                width: "100%",
                height: 82,
                borderRadius: 12,
                backgroundColor: "#0b211b",
                border: "2px solid #dce8d944",
                display: "flex",
              }}
            />
          </div>
        </div>

        <div
          style={{
            width: "100%",
            height: 4,
            backgroundColor: "#a7d94b",
            display: "flex",
          }}
        />
      </div>
    ),
    { ...size }
  );
}
