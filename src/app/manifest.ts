import type { MetadataRoute } from "next";
import { SEO_COPY } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SEO_COPY.productName,
    short_name: SEO_COPY.brandName,
    description: SEO_COPY.description,
    start_url: "/",
    display: "standalone",
    background_color: "#f6f6f0",
    theme_color: "#0b211b",
    icons: [
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
