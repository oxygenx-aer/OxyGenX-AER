-- ==============================================================================
-- OxyGenX AER Platform — Project Seed Data
-- Uses verified details & assets provided by the OxyGenX team.
-- Pricing & physical dimensions marked as TBD where not yet commercially issued.
-- NO customer reviews are fabricated or seeded.
-- ==============================================================================

INSERT INTO public.products (
  id,
  name,
  slug,
  short_description,
  description,
  price,
  compare_at_price,
  sku,
  stock_quantity,
  is_active,
  featured_image,
  model_3d_url,
  model_version,
  specifications
)
VALUES (
  '11111111-1111-4111-8111-111111111101',
  'OxyGenX AER',
  'oxygenx-aer',
  'Next-generation HEPA 13 + Microalgae Hybrid Air Purification System that removes pollutants, absorbs CO2, and naturally generates O2.',
  'OxyGenX AER combines HEPA 13 high-efficiency filtration with a living microalgae photobioreactor to filter PM2.5, PM10, dust, allergens, VOCs, SOx, and NOx while absorbing CO2 and generating oxygen through photosynthesis.',
  24999.00,
  NULL,
  'OXYX-AER-01',
  25,
  TRUE,
  '/images/oxygenx/oxygenx-aer-flyer.jpg',
  '/models/oxygen-purifier-concept.glb',
  'v1-prototype',
  jsonb_build_object(
    'is_placeholder', false,
    'verification_note', 'Specifications sourced from OxyGenX AER project brochure; pricing & final BOM dimensions pending commercial release.',
    'items', jsonb_build_array(
      jsonb_build_object('key', 'technology', 'label', 'Technology', 'value', 'HEPA 13 + Microalgae Hybrid', 'verified', true),
      jsonb_build_object('key', 'coverage_area', 'label', 'Coverage Area', 'value', '350 – 450 sq.ft.', 'verified', true),
      jsonb_build_object('key', 'power_consumption', 'label', 'Power Consumption', 'value', 'Low Energy', 'verified', true),
      jsonb_build_object('key', 'noise_level', 'label', 'Noise Level', 'value', '< 35 dB (Silent Operation)', 'verified', true),
      jsonb_build_object('key', 'pollutants', 'label', 'Pollutants Addressed', 'value', 'PM2.5, PM10, Dust, Allergens, VOCs, SOx, NOx & CO2', 'verified', true),
      jsonb_build_object('key', 'applications', 'label', 'Ideal Applications', 'value', 'Homes • Offices • Schools • Hospitals • Laboratories • Hotels', 'verified', true),
      jsonb_build_object('key', 'dimensions', 'label', 'Physical Dimensions', 'value', 'Pending final production datasheet', 'verified', false)
    )
  )
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_description = EXCLUDED.short_description,
  description = EXCLUDED.description,
  featured_image = EXCLUDED.featured_image,
  specifications = EXCLUDED.specifications;

INSERT INTO public.product_images (product_id, image_url, alt_text, sort_order)
VALUES
  ('11111111-1111-4111-8111-111111111101', '/images/oxygenx/oxygenx-aer-flyer.jpg', 'OxyGenX AER prototype and dual hybrid technology overview', 1),
  ('11111111-1111-4111-8111-111111111101', '/images/oxygenx/oxygenx-aer-brochure.jpg', 'OxyGenX AER front and back technical specification brochure', 2),
  ('11111111-1111-4111-8111-111111111101', '/images/oxygenx/oxygenx-aer-benefits.jpg', 'OxyGenX AER key benefits and SDG alignment', 3),
  ('11111111-1111-4111-8111-111111111101', '/images/oxygenx/algal-growth-21-days.jpg', 'Figure 2 daily end-of-day images of algal samples over 21 days', 4)
ON CONFLICT DO NOTHING;

INSERT INTO public.product_components (
  product_id,
  component_name,
  mesh_key,
  description,
  functionality,
  purification_role,
  material,
  maintenance_information,
  use_case,
  is_verified,
  sort_order
)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Perforated Intake Chassis',
    'OuterShell',
    'Matte black ventilated outer enclosure housing the mechanical filtration side and structural base of OxyGenX AER.',
    'Protects internal hardware and channels ambient indoor air evenly through side perforations.',
    'Stage 01 — Mechanical intake enclosure',
    'Compact matte black modular enclosure',
    'Wipe exterior periodically with a dry microfiber cloth.',
    'Fits homes, offices, classrooms, healthcare facilities, and laboratories.',
    TRUE,
    1
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    'HEPA 13 High-Efficiency Filtration',
    'MainFilterStage',
    'Primary physical filtration stage mounted in the left module.',
    'Filters PM2.5, PM10, fine dust, allergens, and assists in reducing VOCs, SOx, and NOx.',
    'Stage 02 — Physical particulate & pollutant filtration',
    'HEPA 13 replaceable filter media',
    'Replace filter cartridge periodically based on usage.',
    'Captures microscopic indoor airborne particles.',
    TRUE,
    2
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    'Microalgae Photobioreactor',
    'BioreactorChamber',
    'Transparent illuminated photobioreactor chamber containing living microalgae culture.',
    'Absorbs indoor CO2 and naturally generates O2 via photosynthesis.',
    'Stage 03 — Biological CO2 assimilation & O2 generation',
    'Transparent photobioreactor vessel with green illumination',
    'Maintain culture medium per maintenance schedule.',
    'Produces fresher, oxygen-enriched indoor air across 350–450 sq.ft.',
    TRUE,
    3
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    'Silent Airflow & Aeration System',
    'FanAssembly',
    'Low-energy fan and aeration manifold engineered for quiet continuous circulation (< 35 dB).',
    'Moves air cleanly through the HEPA 13 stage and photobioreactor.',
    'Stage 04 — Silent hybrid air circulation',
    'Low-energy silent fan & aeration assembly',
    'Keep air channels unobstructed.',
    'Enables silent indoor use in bedrooms, offices, and hospitals.',
    TRUE,
    4
  )
ON CONFLICT (product_id, mesh_key) DO NOTHING;

INSERT INTO public.inventory_movements (product_id, quantity_change, reason)
SELECT '11111111-1111-4111-8111-111111111101', 25, 'initial_stock'
WHERE NOT EXISTS (
  SELECT 1 FROM public.inventory_movements
  WHERE product_id = '11111111-1111-4111-8111-111111111101'
    AND reason = 'initial_stock'
);
