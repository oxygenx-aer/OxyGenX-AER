# OxyGen Database Schema & Entity Relationship Architecture

All tables reside in the PostgreSQL `public` schema managed via Supabase SQL migrations in [`supabase/migrations/`](../supabase/migrations/). Row Level Security (RLS) is enabled on every table.

## Entity Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "has profile"
    AUTH_USERS ||--o| CARTS : "owns cart"
    AUTH_USERS ||--o{ ORDERS : "places"
    AUTH_USERS ||--o{ ADDRESSES : "saves"
    AUTH_USERS ||--o{ REVIEWS : "writes"
    AUTH_USERS ||--o{ SUPPORT_MESSAGES : "submits"

    PRODUCTS ||--o{ PRODUCT_IMAGES : "has gallery"
    PRODUCTS ||--o{ PRODUCT_COMPONENTS : "deconstructs into"
    PRODUCTS ||--o{ CART_ITEMS : "referenced in"
    PRODUCTS ||--o{ ORDER_ITEMS : "snapshotted in"
    PRODUCTS ||--o{ REVIEWS : "receives"
    PRODUCTS ||--o{ INVENTORY_MOVEMENTS : "tracks stock"

    CARTS ||--o{ CART_ITEMS : "contains"

    ORDERS ||--o{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ PAYMENTS : "settled via"
    ORDERS ||--o{ INVENTORY_MOVEMENTS : "adjusts stock"

    ORDER_ITEMS ||--o| REVIEWS : "verified review per item"
    REVIEWS ||--o{ REVIEW_IMAGES : "attaches media"
```

## Table Relationships & Security Model

| Table | Primary Relationship | RLS / Access Policy |
|---|---|---|
| `profiles` | 1:1 with `auth.users(id)` (auto-created on signup trigger) | Users read/update own profile (`role` locked via column check/trigger); Admins read all. |
| `products` | Root catalog item (`specifications` JSONB, `model_3d_url`) | Public read for active products; Admin full write. |
| `product_images` | N:1 `products(id)` | Public read; Admin write. |
| `product_components` | N:1 `products(id)` (3D breakdown layers & metadata) | Public read; Admin write. |
| `carts` & `cart_items` | 1:1 `auth.users(id)` and N:1 `products(id)` | Authenticated owner only (`auth.uid() = user_id`). Guest carts live in HTTP cookie & merge on sign-in. |
| `orders` & `order_items` | N:1 `auth.users(id)` with immutable price/name snapshots | Owner reads own orders; mutations exclusively via server-side Service Role / RPC. |
| `payments` & `payment_webhook_events` | N:1 `orders(id)` with unique provider IDs & webhook `raw_event_id` | Never publicly readable; owner sees safe status summary; Admin reads all; writes strictly server-side. |
| `reviews` & `review_images` | N:1 `products(id)` & unique `order_item_id` for paid purchases | Public reads `moderation_status = 'approved'`; authors read/edit/delete own reviews; insert requires eligible paid `order_item_id`. |
| `addresses` | N:1 `auth.users(id)` | Owner full CRUD on own addresses. |
| `support_messages` | Optional N:1 `auth.users(id)` | Public insert (validated server-side); owner & Admin read; Admin status updates. |
| `inventory_movements` | N:1 `products(id)`, optional `orders(id)` | Admin read; written atomically by `finalize_paid_order` & admin stock adjustments. |

## Concurrency & Idempotency Functions
1. `finalize_paid_order(...)`: Executes under row-level locks (`SELECT ... FOR UPDATE`) on `orders` and `products`, preventing double stock deduction across concurrent verification + webhook callbacks.
2. `restock_cancelled_order(...)`: Safely restores inventory when an already-paid order is cancelled/refunded.
3. `get_product_rating_summary(p_product_id)`: Database-side aggregate returning `average_rating`, `total_reviews`, and 1–5 star distribution counts.
