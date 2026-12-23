# Missing Product Assets & Unverified Specifications Checklist

Per project engineering standards, OxyGen **never fabricates performance metrics, certifications, product imagery, or customer reviews**. The platform ships with clearly labeled development placeholders and database-driven schemas ready for verified brand assets.

## 1. 3D Product Model (`public/models/oxygen-purifier-concept.glb`)
- **Current State**: Procedurally generated modular GLB (`oxygen-purifier-concept.glb`) containing 6 structured, independently animated meshes (`OuterShell`, `PreFilter`, `MainFilterStage`, `CarbonStage`, `FanAssembly`, `AirOutlet`, plus `BaseChassis`) labeled `CONCEPTUAL 3D ARCHITECTURE`.
- **Needed for Production**:
  - Final industrial CAD export (`.glb` with Draco or Meshopt compression, `< 5 MB` target).
  - Exact mesh node names mapped in Admin -> Components (`mesh_key`) so scroll deconstruction aligns with real physical fasteners and chambers.
  - PBR texture maps (anodized aluminum / matte polycarbonate roughness & normal maps) baked into the GLB.

## 2. Verified Technical Specifications (`products.specifications` JSONB)
The following metrics require lab verification / engineering datasheets before public release (currently marked `"Pending Lab Verification"` in `supabase/seed.sql`):
- Exact physical dimensions (`mm`) and net weight (`kg`)
- CADR (Clean Air Delivery Rate in `m³/h` or `CFM`)
- Verified filter grade classification (e.g., EN 1822 / ISO 29463 classification) & exact media materials
- Acoustic ratings (`dB(A)`) across fan speeds
- Rated power consumption (`W`) & voltage/frequency (`220–240V ~ 50Hz` for India INR market)
- Recommended room coverage area (`sq. ft.` / `m²`)
- Filter replacement interval (`hours` / `months`)
- Smart connectivity & sensor array specifications (if applicable)

## 3. Product Photography & Media (`product-images` bucket)
- **Current State**: Clean architectural SVG/rendered studio product visuals in `public/images/` clearly presented as conceptual hardware renders.
- **Needed for Production**: High-resolution studio product shots (hero 3/4 view, front grille, top outlet, replaceable filter cartridge, in-room architectural lifestyle photography) uploaded via `/admin/products`.

## 4. Pricing, Tax, Shipping & Legal Policies
- **Current State**: Development seed configures base INR pricing (`₹24,999.00`), flat-rate/free shipping threshold, 18% GST tax breakdown calculation on server, and structured policy pages (`/policies/*`) with clear business-policy placeholders where legal review is required.
- **Needed for Production**: Confirmed MRP, GST HSN/SAC rate, warranty duration & terms, return window days, registered company entity details, and support email/phone.
