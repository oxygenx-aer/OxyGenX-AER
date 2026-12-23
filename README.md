# OxyGenX AER

> **Powered by Nature, Engineered by Biotechnology.**
> *Clean air today. Healthy tomorrow. Greener future.*

Full-stack flagship experience and commerce platform for **OxyGenX AER** — a hybrid microalgae photobioreactor and HEPA 13 indoor air purification system built with **Next.js 16**, **TypeScript**, **Tailwind CSS v4**, **GSAP + Lenis**, **Supabase**, and **Razorpay**.

---

## Features & Architecture

- **Scroll-Driven Flagship Experience (`src/components/OxygenAerSite.tsx`)**
  - 240-frame progressive canvas sequence (`public/aer/frames/f_000.webp` – `f_239.webp`) synchronized with **GSAP** and **Lenis** smooth scroll, component pointer callouts, and `prefers-reduced-motion` support.
  - Airflow architecture section with SVG path motion and drifting microalgae particle canvas (`#fx`), technical specification table, prototype gallery, interactive shopping cart drawer (`src/components/CartDrawer.tsx`), and contact/enquiry submission (`/api/support` with clipboard fallback).
- **Split-Screen Auth & Customer Account (`src/app/auth/**`, `src/app/account/page.tsx`)**
  - Full-bleed 50/50 split authentication portal (`/auth`, `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/callback`) powered by Supabase Auth SSR cookies (`@supabase/ssr`), password visibility toggles, Zod server-action validation (`src/lib/validations/auth.ts`), and magnetic `.btn` hover interactions (`src/components/AuthPageFrame.tsx`).
  - Customer account dashboard (`/account`) for managing profile details, saved shipping addresses, and order history.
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
git clone https://github.com/Garv00889/OxyGenX-AER.git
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

## Team & Contributors

Built collaboratively by:

- **Garv Patel** — [@Garv00889](https://github.com/Garv00889)
- **Dax Patel** — [@DaxPatel-07](https://github.com/DaxPatel-07)

See [CONTRIBUTING.md](CONTRIBUTING.md) for local development and pull request guidelines.
