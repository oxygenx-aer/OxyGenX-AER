import type { Metadata } from "next";
import { OxygenAerSite } from "@/components/OxygenAerSite";
import { SEO_COPY, buildOxygenJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: SEO_COPY.title,
  description: SEO_COPY.description,
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  const structuredData = JSON.stringify(buildOxygenJsonLd()).replace(/</g, "\\u003c");

  return (
    <>
      <script
        id="oxygenx-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: structuredData }}
      />
      <OxygenAerSite />
    </>
  );
}
