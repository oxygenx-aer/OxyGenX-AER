import type { ProductComponentRow, ProductSpecificationsJson } from "@/types/database";
import type { StorefrontProduct } from "@/types/domain";

export const STORE_CONFIG = {
  brandName: "OxyGenX AER",
  tagline: "Powered by Nature, Engineered by Biotechnology.",
  subTagline: "Clean air today. Healthy tomorrow. Greener future.",
  currency: "INR" as const,
  supportEmail: "oxygenxaer@gmail.com",
  whatsappNumber: "919825901278",
  instagramHandle: "@oxygenxaer.aer",
  instagramUrl: "https://instagram.com/oxygenxaer.aer",
  founderContacts: [
    { name: "Paramrajsinh Dodiya", phone: "+91 98259 01278", email: "paramrajsinhx@gmail.com" },
    { name: "Jaydhvajsinh Chauhan", phone: "+91 90101 71008", email: "oxygenxaer@gmail.com" },
  ],
  gstRate: Number(process.env.OXYGEN_GST_RATE ?? 0.18),
  freeShippingThreshold: Number(process.env.OXYGEN_FREE_SHIPPING_THRESHOLD_INR ?? 15000),
  standardShippingFee: Number(process.env.OXYGEN_STANDARD_SHIPPING_INR ?? 499),
  maxCartQtyPerItem: 10,
} as const;

export const OXYGENX_AER_SPECIFICATIONS: ProductSpecificationsJson = {
  is_placeholder: false,
  verification_note: "Specifications extracted from official OxyGenX AER brochure & prototype datasheet.",
  items: [
    { key: "technology", label: "Technology", value: "HEPA 13 + Microalgae Hybrid", verified: true },
    { key: "coverage_area", label: "Coverage Area", value: "350 – 450 sq.ft.", verified: true },
    { key: "power_consumption", label: "Power Consumption", value: "Low Energy", verified: true },
    { key: "noise_level", label: "Noise Level", value: "< 35 dB (Silent Operation)", verified: true },
    {
      key: "pollutants_addressed",
      label: "Pollutants Addressed",
      value: "PM2.5, PM10, Dust, Allergens, VOCs, SOx, NOx & CO₂",
      verified: true,
    },
    {
      key: "biological_output",
      label: "Biological Output",
      value: "CO₂ assimilation & natural O₂ generation via photosynthesis",
      verified: true,
    },
    {
      key: "applications",
      label: "Ideal Applications",
      value: "Homes • Offices • Schools • Hospitals • Laboratories • Hotels",
      verified: true,
    },
    {
      key: "dimensions_weight",
      label: "Dimensions & Weight",
      value: "Pending final production unit measurement",
      verified: false,
    },
    {
      key: "cadr_wattage",
      label: "Rated CADR & Wattage",
      value: "Pending certified chamber & electrical rating",
      verified: false,
    },
  ],
};

export const OXYGENX_AER_COMPONENTS: ProductComponentRow[] = [
  {
    id: "oxygenx-comp-1",
    product_id: "11111111-1111-4111-8111-111111111101",
    component_name: "Perforated Intake Chassis",
    mesh_key: "OuterShell",
    description:
      "Matte black ventilated outer enclosure housing the mechanical filtration side and structural base of the OxyGenX AER unit.",
    functionality:
      "Protects internal hardware and draws ambient indoor pollutants evenly through side intake perforations.",
    purification_role: "Stage 01 — Mechanical intake enclosure",
    material: "Compact matte black architectural housing (Final BOM pending)",
    maintenance_information: "Wipe perforated intake surface periodically with a dry microfiber cloth.",
    use_case: "Suitable for homes, offices, educational institutions, hospitals, laboratories, and hotels.",
    is_verified: true,
    model_asset_url: null,
    sort_order: 1,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "oxygenx-comp-2",
    product_id: "11111111-1111-4111-8111-111111111101",
    component_name: "HEPA 13 High-Efficiency Filtration",
    mesh_key: "MainFilterStage",
    description:
      "Primary physical filtration stage integrated in the left chamber of the hybrid purification system.",
    functionality:
      "Removes fine particulate matter (PM2.5, PM10), airborne dust, allergens, and supports reduction of VOCs, SOx, and NOx.",
    purification_role: "Stage 02 — Physical particulate & pollutant filtration",
    material: "HEPA 13 filtration media (Replaceable filter system)",
    maintenance_information: "Replaceable filter cartridge; inspect at regular intervals based on indoor dust load.",
    use_case: "Removes microscopic indoor particulates before air enters biological enrichment.",
    is_verified: true,
    model_asset_url: null,
    sort_order: 2,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "oxygenx-comp-3",
    product_id: "11111111-1111-4111-8111-111111111101",
    component_name: "Microalgae Photobioreactor",
    mesh_key: "BioreactorChamber",
    description:
      "Transparent illuminated photobioreactor chamber containing living microalgae culture (validated across 21-day algal growth observations).",
    functionality:
      "Microalgae naturally assimilate indoor CO₂ and generate fresh O₂ through photosynthesis, addressing gaseous pollutants sustainably without chemical additives.",
    purification_role: "Stage 03 — Biological CO₂ assimilation & O₂ generation",
    material: "Transparent photobioreactor vessel with green photosynthetic illumination",
    maintenance_information: "Maintain living microalgae culture medium and periodic replacement cycle.",
    use_case: "Enriches enclosed rooms (350 – 450 sq.ft.) with cleaner, oxygen-enriched indoor air.",
    is_verified: true,
    model_asset_url: null,
    sort_order: 3,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "oxygenx-comp-4",
    product_id: "11111111-1111-4111-8111-111111111101",
    component_name: "Low-Noise Circulation & Aeration Assembly",
    mesh_key: "FanAssembly",
    description:
      "Low-energy airflow and bioreactor aeration system engineered for silent operation (< 35 dB).",
    functionality:
      "Drives air sequentially across the HEPA 13 stage and bubbles air through the microalgae photobioreactor for continuous indoor circulation.",
    purification_role: "Stage 04 — Silent hybrid air circulation",
    material: "Low-energy silent fan & aeration manifold",
    maintenance_information: "Keep intake and top outlet channels unobstructed.",
    use_case: "Supports quiet, continuous use in bedrooms, classrooms, clinics, and labs (< 35 dB).",
    is_verified: true,
    model_asset_url: null,
    sort_order: 4,
    created_at: "2026-01-01T00:00:00.000Z",
  },
];

export const UNCONFIGURED_PRODUCT_FALLBACK: StorefrontProduct = {
  id: "11111111-1111-4111-8111-111111111101",
  name: "OxyGenX AER",
  slug: "oxygenx-aer",
  short_description:
    "Next-generation HEPA 13 + Microalgae Hybrid Air Purification System that removes pollutants, absorbs CO₂, and naturally generates O₂.",
  description:
    "OxyGenX AER combines physical HEPA 13 filtration with a living microalgae photobioreactor. Unlike conventional air purifiers that only trap particulates, OxyGenX AER filters PM2.5, PM10, dust, allergens, VOCs, SOx, and NOx while assimilating CO₂ and releasing fresh O₂ through photosynthesis.",
  price: 0,
  compare_at_price: null,
  sku: "OXYX-AER-01",
  stock_quantity: 0,
  is_active: false,
  featured_image: "/images/oxygenx/oxygenx-aer-flyer.jpg",
  model_3d_url: "/models/oxygen-purifier-concept.glb",
  model_version: "v1-prototype",
  specifications: OXYGENX_AER_SPECIFICATIONS,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
  images: [
    {
      id: "oxygenx-img-1",
      product_id: "11111111-1111-4111-8111-111111111101",
      image_url: "/images/oxygenx/oxygenx-aer-flyer.jpg",
      alt_text: "OxyGenX AER prototype and dual hybrid technology overview",
      sort_order: 1,
      created_at: "2026-01-01T00:00:00.000Z",
    },
    {
      id: "oxygenx-img-2",
      product_id: "11111111-1111-4111-8111-111111111101",
      image_url: "/images/oxygenx/oxygenx-aer-brochure.jpg",
      alt_text: "OxyGenX AER front and back technical specification brochure",
      sort_order: 2,
      created_at: "2026-01-01T00:00:00.000Z",
    },
    {
      id: "oxygenx-img-3",
      product_id: "11111111-1111-4111-8111-111111111101",
      image_url: "/images/oxygenx/oxygenx-aer-benefits.jpg",
      alt_text: "OxyGenX AER key benefits, prototype, and SDG alignment",
      sort_order: 3,
      created_at: "2026-01-01T00:00:00.000Z",
    },
    {
      id: "oxygenx-img-4",
      product_id: "11111111-1111-4111-8111-111111111101",
      image_url: "/images/oxygenx/algal-growth-21-days.jpg",
      alt_text: "Figure 2 daily end-of-day images of algal samples over 21 days",
      sort_order: 4,
      created_at: "2026-01-01T00:00:00.000Z",
    },
  ],
  components: OXYGENX_AER_COMPONENTS,
  dataSource: "fallback_unconfigured",
};
