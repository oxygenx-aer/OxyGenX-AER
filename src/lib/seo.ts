import { STORE_CONFIG } from "@/constants/store";

export const SITE_LAST_MODIFIED = "2026-12-24T00:00:00.000Z";

export const SEO_COPY = {
  brandName: "OxyGenX",
  productName: "OxyGenX AER",
  title: "OxyGenX AER — Bio-Hybrid HEPA & Microalgae Air Purifier",
  titleTemplate: "%s | OxyGenX AER",
  description:
    "OxyGenX AER is a bio-hybrid indoor air purification system combining mechanical HEPA filtration with a living microalgae photobioreactor to address particulate pollution, assimilate CO₂, and release oxygen.",
  ogTitle: "OxyGenX AER — Powered by Nature, Engineered by Biotechnology",
  ogDescription:
    "Explore OxyGenX AER's interactive 3D architecture, mechanical + microalgae technology, UN SDG alignment, milestones, and 15 answered FAQs.",
  keywords: [
    "OxyGenX",
    "OxyGenX AER",
    "bio-hybrid air purifier",
    "microalgae air purifier",
    "photobioreactor air purifier",
    "HEPA 13 air purifier",
    "living air purifier",
    "indoor air quality biotechnology",
  ],
} as const;

export const AER_FAQS: ReadonlyArray<readonly [string, string]> = [
  [
    "1. What is OxyGenX AER?",
    "OxyGenX AER is a bio-hybrid air purification system that integrates advanced mechanical filtration with microalgae-based biotechnology to address indoor air pollution and support sustainable air management.",
  ],
  [
    "2. How does OxyGenX AER work?",
    "The system combines two complementary processes: mechanical filtration for airborne particulate removal and a microalgae-integrated photobioreactor that utilizes photosynthesis to absorb CO₂ and release oxygen.",
  ],
  [
    "3. What makes OxyGenX AER different from conventional air purifiers?",
    "Unlike conventional systems that primarily focus on mechanical filtration, OxyGenX AER combines physical air filtration with biological CO₂ absorption through living microalgae.",
  ],
  [
    "4. What role do microalgae play in the system?",
    "Microalgae act as biological components of the system. Through photosynthesis, they utilize CO₂, water and light to produce biomass and release oxygen.",
  ],
  [
    "5. Does OxyGenX AER generate oxygen?",
    "Yes. Its microalgae-based photobioreactor utilizes photosynthesis to release oxygen as a natural by-product of biological activity.",
  ],
  [
    "6. What types of pollutants does OxyGenX AER target?",
    "The mechanical filtration unit is designed to address airborne particulate pollutants, while the biological unit focuses on CO₂ absorption through microalgal activity.",
  ],
  [
    "7. What is a Photobioreactor (PBR)?",
    "A photobioreactor is a controlled system designed to cultivate photosynthetic microorganisms such as microalgae under suitable light and environmental conditions.",
  ],
  [
    "8. Is OxyGenX AER suitable for indoor environments?",
    "The system is being developed with potential applications in homes, offices, educational institutions, healthcare environments and other indoor spaces.",
  ],
  [
    "9. Does the system require electricity?",
    "Yes. Electrical power supports essential components such as the filtration fan and lighting system required for controlled microalgal cultivation.",
  ],
  [
    "10. What maintenance does OxyGenX AER require?",
    "The system requires appropriate maintenance of its filtration components, photobioreactor and microalgal culture to support consistent operation.",
  ],
  [
    "11. Is OxyGenX AER environmentally sustainable?",
    "OxyGenX AER explores a nature-inspired approach to air purification by integrating biological CO₂ utilization with mechanical filtration, supporting the development of more sustainable air management technologies.",
  ],
  [
    "12. Is OxyGenX AER commercially available?",
    "OxyGenX AER is currently progressing through its innovation and prototype development journey. Further development and performance evaluation are important steps towards commercialization.",
  ],
  [
    "13. Where can OxyGenX AER be used?",
    "Potential application areas include residential spaces, offices, schools, colleges, healthcare facilities, research laboratories and commercial indoor environments.",
  ],
  [
    "14. Is the technology scientifically supported?",
    "The underlying principles of microalgal photosynthesis, biological CO₂ utilization and mechanical air filtration are supported by scientific research. OxyGenX AER's integrated system performance is subject to prototype testing and validation.",
  ],
  [
    "15. How can I collaborate with OxyGenX AER?",
    "We welcome opportunities for research collaboration, technical partnerships, institutional support and innovation initiatives. Connect with our team at oxygenxaer@gmail.com or through Instagram @oxygenxaer.aer.",
  ],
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
  if (!trimmed || !question.trim() || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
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
        sameAs: [STORE_CONFIG.instagramUrl],
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/images/oxygenx/oxygenx-aer-logo-light.png`,
          width: 1360,
          height: 506,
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
