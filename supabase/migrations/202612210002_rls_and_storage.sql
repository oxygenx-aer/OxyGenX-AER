-- ==============================================================================
-- OxyGen Platform — 002 Row Level Security, Auth Triggers & Storage Policies
-- ==============================================================================

-- Helper to verify admin role strictly from profiles
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Automatically create profile on new auth.users registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, avatar_url)
  VALUES (
    NEW.id,
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), ''),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'phone', '')), ''),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', '')), '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent customers from escalating their own role via direct profile updates
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized modification of account role';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- PRODUCTS (Public read active; Admin full control)
CREATE POLICY "Public can read active products"
  ON public.products FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admins can manage products"
  ON public.products FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- PRODUCT IMAGES
CREATE POLICY "Public can read active product images"
  ON public.product_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND (p.is_active = TRUE OR public.is_admin())
    )
  );

CREATE POLICY "Admins can manage product images"
  ON public.product_images FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- PRODUCT COMPONENTS
CREATE POLICY "Public can read active product components"
  ON public.product_components FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND (p.is_active = TRUE OR public.is_admin())
    )
  );

CREATE POLICY "Admins can manage product components"
  ON public.product_components FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- CARTS & CART ITEMS
CREATE POLICY "Users manage own cart"
  ON public.carts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own cart items"
  ON public.cart_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_id AND c.user_id = auth.uid()
    )
  );

-- ADDRESSES
CREATE POLICY "Users manage own addresses"
  ON public.addresses FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ORDERS & ORDER ITEMS (Read own; writes strictly server-side via service role / RPC)
CREATE POLICY "Users can view own orders"
  ON public.orders FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can view own order items"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );

-- PAYMENTS & WEBHOOKS (Never public; admin read only via RLS, server writes via service role)
CREATE POLICY "Admins can read payment records"
  ON public.payments FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can read webhook events"
  ON public.payment_webhook_events FOR SELECT
  USING (public.is_admin());

-- REVIEWS (Public approved; authors own; eligible verified purchase required on insert)
CREATE POLICY "Public reads approved reviews and authors read own"
  ON public.reviews FOR SELECT
  USING (
    moderation_status = 'approved'
    OR auth.uid() = user_id
    OR public.is_admin()
  );

CREATE POLICY "Eligible users insert verified reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND order_item_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE oi.id = order_item_id
        AND oi.product_id = product_id
        AND o.user_id = auth.uid()
        AND o.payment_status = 'paid'
    )
  );

CREATE POLICY "Users update own reviews or admin moderates"
  ON public.reviews FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users delete own reviews or admin deletes"
  ON public.reviews FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- REVIEW IMAGES
CREATE POLICY "Read review images for visible reviews"
  ON public.review_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.reviews r
      WHERE r.id = review_id
        AND (r.moderation_status = 'approved' OR r.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "Authors manage own review images"
  ON public.review_images FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.reviews r
      WHERE r.id = review_id AND (r.user_id = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.reviews r
      WHERE r.id = review_id AND (r.user_id = auth.uid() OR public.is_admin())
    )
  );

-- SUPPORT MESSAGES
CREATE POLICY "Users can read own support messages"
  ON public.support_messages FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Anyone can create support messages"
  ON public.support_messages FOR INSERT
  WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

CREATE POLICY "Admins can update support messages"
  ON public.support_messages FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- INVENTORY MOVEMENTS
CREATE POLICY "Admins read inventory movements"
  ON public.inventory_movements FOR SELECT
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- STORAGE BUCKETS & POLICIES
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('product-models', 'product-models', TRUE, 52428800, ARRAY['model/gltf-binary', 'model/gltf+json', 'application/octet-stream']),
  ('review-images', 'review-images', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('user-avatars', 'user-avatars', TRUE, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access for public storefront/asset buckets
CREATE POLICY "Public read product images"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-images', 'product-models', 'review-images', 'user-avatars'));

-- Admin write access for product assets
CREATE POLICY "Admins upload product images and models"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('product-images', 'product-models')
    AND public.is_admin()
  );

CREATE POLICY "Admins update/delete product assets"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('product-images', 'product-models')
    AND public.is_admin()
  );

-- Authenticated user uploads scoped to own userId prefix (<uid>/...)
CREATE POLICY "Users upload own review images and avatars"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('review-images', 'user-avatars')
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users delete own review images and avatars"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('review-images', 'user-avatars')
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );
