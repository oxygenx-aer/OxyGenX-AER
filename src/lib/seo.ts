import { STORE_CONFIG } from "@/constants/store";

export const SITE_LAST_MODIFIED = "2026-12-23T00:00:00.000Z";

export const SEO_COPY = {
  brandName: "OxyGenX",
  productName: "OxyGenX AER",
  title: "OxyGenX AER — Living Microalgae Air Purifier",
  titleTemplate: "%s | OxyGenX AER",
  description:
    "OxyGenX AER pairs a living microalgae photobioreactor with mechanical filtration. Scroll to explore its components, airflow technology, and FAQ.",
  ogTitle: "OxyGenX AER — The Future of Air Is Alive",
  ogDescription:
    "Where living biology meets intelligent air purification. Explore the interactive component breakdown, airflow path, and frequently asked questions.",
  keywords: [
    "OxyGenX",
    "OxyGenX AER",
    "microalgae air purifier",
    "photobioreactor air purifier",
    "HEPA air purifier",
    "living air purifier",
    "indoor air quality biotechnology",
  ],
} as const;

export const AER_FAQS: ReadonlyArray<readonly [string, string]> = [
  [
    "What is OxyGenX AER?",
    "An air purifier concept that pairs a microalgae chamber with mechanical filtration.",
  ],
  [
    "What is microalgae technology?",
    "Using microscopic photosynthetic organisms for a practical job, here taking up CO₂ under light.",
  ],
  [
    "How does the photobioreactor work?",
    "A clear vessel holds the culture in liquid where it receives light. Exact conditions are to be confirmed.",
  ],
  [
    "Why HEPA filtration?",
    "HEPA filters capture fine airborne particles. The grade fitted in AER is still to be confirmed.",
  ],
  [
    "How does the product work?",
    "Air passes through filtration and the biological stage, then returns to the room.",
  ],
  ["What maintenance does it need?", "[Culture care and filter replacement schedule]"],
  [
    "Where can it be used?",
    "It is intended for indoor spaces. Coverage area is to be confirmed.",
  ],
  ["How do I enquire?", "Use the contact form above."],
];

/**
 * Resolves the canonical public origin without trailing slash.
 * Defaults safely to http://localhost:3000 when NEXT_PUBLIC_SITE_URL is unset or invalid.
 */
export function getSiteUrl(rawUrl: string | undefined = process.env.NEXT_PUBLIC_SITE_URL): string {
  const candidate = rawUrl?.trim();
  if (candidate) {
    try {
      return new URL(candidate).origin;
    } catch {
      // Fall through to safe local default when env string is malformed
    }
  }
  return "http://localhost:3000";
}

function isSubstantiveFaq(question: string, answer: string): boolean {
  const trimmed = answer.trim();
  if (!trimmed || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
    return false;
  }
  if (question === "How do I enquire?") {
    return false;
  }
  return true;
}

/**
 * Builds valid Schema.org JSON-LD graph grounded strictly in verified page content.
 */
export function buildOxygenJsonLd(siteUrl: string = getSiteUrl()) {
  const faqEntities = AER_FAQS.filter(([q, a]) => isSubstantiveFaq(q, a)).map(([q, a]) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: {
      "@type": "Answer",
      text: a,
    },
  }));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: SEO_COPY.brandName,
        url: siteUrl,
        email: STORE_CONFIG.supportEmail,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/images/oxygenx/oxygenx-logo.jpg`,
        },
        contactPoint: STORE_CONFIG.founderContacts.map((person) => ({
          "@type": "ContactPoint",
          contactType: "sales and inquiries",
          name: person.name,
          telephone: person.phone,
          email: person.email,
        })),
        description:
          "Biotechnology company exploring hybrid indoor air purification that combines living microalgae photobioreactors with mechanical filtration.",
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: SEO_COPY.productName,
        description: SEO_COPY.description,
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
        inLanguage: "en",
      },
      {
        "@type": "WebPage",
        "@id": `${siteUrl}/#webpage`,
        url: siteUrl,
        name: SEO_COPY.title,
        description: SEO_COPY.description,
        isPartOf: {
          "@id": `${siteUrl}/#website`,
        },
        about: {
          "@type": "Thing",
          "@id": `${siteUrl}/#aer`,
          name: SEO_COPY.productName,
          description:
            "Hybrid microalgae photobioreactor and mechanical filtration air purifier featuring a transparent living chamber, connector plate, mesh filter ring, pleated filter, fan assembly, perforated housing, and control board.",
          image: [
            `${siteUrl}/aer/stills/img_0.webp`,
            `${siteUrl}/aer/stills/img_1.webp`,
            `${siteUrl}/aer/stills/img_2.webp`,
          ],
        },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${siteUrl}/aer/stills/img_0.webp`,
          width: 1376,
          height: 768,
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${siteUrl}/#faq`,
        isPartOf: {
          "@id": `${siteUrl}/#webpage`,
        },
        mainEntity: faqEntities,
      },
    ],
  };
}
