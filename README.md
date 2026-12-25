# OxyGenX AER

**Official Platform & E-Commerce Repository** · [`oxygenx-aer/OxyGenX-AER`](https://github.com/oxygenx-aer/OxyGenX-AER)

> **Powered by Nature, Engineered by Biotechnology.**
> *Clean air today. Healthy tomorrow. Greener future.*

Official flagship storytelling experience and full-stack e-commerce platform for **OxyGenX AER** — a bio-hybrid indoor air purification system uniting mechanical HEPA 13 filtration with living microalgae photobioreactor technology. Built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **GSAP + Lenis**, **Supabase**, and **Razorpay**.

---

## Features & Architecture

- **Scroll-Driven Flagship Experience (`src/components/OxygenAerSite.tsx`)**
  - 240-frame progressive canvas sequence (`public/aer/frames/f_000.webp` – `f_239.webp`) synchronized with **GSAP** and **Lenis** smooth scroll, component pointer callouts, and `prefers-reduced-motion` support.
  - Dedicated atmospheric hero visual (`src/components/BioHeroVisual.tsx`), interactive air-purification technology showcase (`src/components/TechnologySection.tsx`), airflow architecture diagram with drifting microalgae particle canvas, UN SDG alignment, technical specification table, prototype journey section, FAQ drawer, interactive shopping cart drawer (`src/components/CartDrawer.tsx`), and structured WhatsApp enquiry forwarding (`src/lib/whatsapp.ts`, `src/components/EnquirySelect.tsx`, `src/components/HoverFieldHint.tsx`) alongside `/api/support` persistence.
- **Typography & Editorial Design System**
  - Pairs **Cormorant** display headings with **Merriweather Sans** body copy and **Source Code Pro** technical readouts over the OxyGenX dark forest & luminous biological palette (`#050a07`, `#a7d94b`), featuring dual dark/light official OxyGenX AER logos.
- **Google OAuth, Split-Screen Auth & Customer Account (`src/app/auth/**`, `src/app/account/page.tsx`)**
  - Full-bleed 50/50 split authentication portal powered by Supabase Auth SSR cookies (`@supabase/ssr`), supporting **Google OAuth** and email/password authentication (`src/features/auth/actions.ts`, `src/app/auth/callback/route.ts`, `src/components/AuthForms.tsx`), Zod server validation (`src/lib/validations/auth.ts`), and custom button/field hover motion (`src/components/AuthPageFrame.tsx`).
  - Protected customer account dashboard (`/account`) for managing profile details, saved shipping addresses, and order history.
- **Headless Commerce API & Database (`src/app/api/**`, `src/features/**`, `supabase/**`)**
  - Endpoints: `/api/health`, `/api/products`, `/api/cart`, `/api/orders`, `/api/orders/[id]`, `/api/auth/session`, `/api/razorpay/order`, `/api/razorpay/verify`, `/api/razorpay/webhook`, `/api/reviews`, and `/api/support`.
  - PostgreSQL migrations (`supabase/migrations/`) with Row Level Security (RLS), atomic inventory locking (`finalize_paid_order`, `restock_cancelled_order`), and HMAC-SHA256 Razorpay payment/webhook verification. See [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) for the entity diagram and RLS model.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework** | Next.js 16.5 (App Router, Cache Components, Partial Prefetching, Turbopack), React 19, TypeScript 5 |
| **Styling & Motion** | Tailwind CSS v4, custom CSS design tokens (`src/styles/globals.css`), GSAP, Lenis, Lucide Icons |
| **Backend & Auth** | Supabase (`@supabase/ssr`, `@supabase/supabase-js`), PostgreSQL + RLS, Zod |
| **Payments** | Razorpay server SDK + HMAC-SHA256 checkout & webhook verification |
| **Quality & Testing** | Vitest, ESLint (`eslint-config-next`), TypeScript strict mode (`tsc --noEmit`) |

---

## Project Structure

```text
OxyGenX-AER/
├── docs/                  # Database schema & asset specification notes
├── public/                # 240 WebP sequence frames, product stills & brand images
├── src/
│   ├── app/               # App Router pages, auth routes, account & REST API routes
│   ├── components/        # Showcase, CartDrawer, AuthShell, AuthForms, AuthPortal
│   ├── constants/         # Store configuration, specifications & component data
│   ├── features/          # Auth, cart, orders, products, reviews, support & admin logic
│   ├── lib/               # Supabase clients, Razorpay verification, SEO & Zod schemas
│   ├── styles/            # Global theme tokens and layout styles
│   └── types/             # Database and domain TypeScript types
├── supabase/              # SQL schema, RLS, functions & seed data
├── tests/                 # Vitest core pricing, cart, validation, SEO & signature tests
└── .env.example           # Environment variable template (safe to commit)
```

---

## Getting Started

### 1. Clone & Install

```powershell
git clone https://github.com/oxygenx-aer/OxyGenX-AER.git
cd OxyGenX-AER
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and supply your Supabase and Razorpay credentials (the storefront and auth UI run locally even before keys are configured):

```powershell
Copy-Item .env.example .env.local
```

> Never commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, or `RAZORPAY_WEBHOOK_SECRET` to client code.

### 3. Database Setup (Optional for Backend Features)

Apply the SQL migrations in `supabase/migrations/` in numeric order (`202612210001` → `202612210003`) followed by `supabase/seed.sql` on your Supabase project.

### 4. Run Locally

```powershell
npm run dev
```

Open `http://localhost:3000` in your browser (auth portal: `http://localhost:3000/auth`, health check: `http://localhost:3000/api/health`).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server on port `3000` |
| `npm run build` | Build the production application |
| `npm run start` | Start the production server |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint checks |
| `npm run test` | Execute the Vitest unit test suite |

---

## Deployment & Collaboration

- **Official Repository**: [`https://github.com/oxygenx-aer/OxyGenX-AER`](https://github.com/oxygenx-aer/OxyGenX-AER)
- **Production Hosting**: Deploy directly from `main` via **Vercel** with Supabase URL, publishable key, secret key, and Razorpay environment variables configured in Project Settings (also update Supabase **Site URL** and **Redirect URLs** for the live domain).

## Team & Contributors

Maintained under **[@oxygenx-aer](https://github.com/oxygenx-aer)** by:

- **Garv Patel** — [@Garv00889](https://github.com/Garv00889)
- **Dax Patel** — [@DaxPatel-07](https://github.com/DaxPatel-07)

See [CONTRIBUTING.md](CONTRIBUTING.md) for local development and pull request guidelines.
