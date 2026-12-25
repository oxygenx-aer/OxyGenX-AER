-- ==============================================================================
-- OxyGen Platform — 004 Pre-Deployment Security Hardening
-- ==============================================================================

-- 1. Restrict privileged SECURITY DEFINER RPCs strictly to service_role.
-- Prevents anonymous or authenticated callers from invoking payment finalization,
-- inventory restocking, or order number sequence generation via PostgREST RPC.
REVOKE ALL ON FUNCTION public.finalize_paid_order(UUID, TEXT, TEXT, TEXT, NUMERIC, TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_paid_order(UUID, TEXT, TEXT, TEXT, NUMERIC, TEXT)
  TO service_role;

REVOKE ALL ON FUNCTION public.restock_order_inventory(UUID, TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.restock_order_inventory(UUID, TEXT)
  TO service_role;

REVOKE ALL ON FUNCTION public.generate_order_number()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_order_number()
  TO service_role;

-- Read-only aggregate rating helper remains safe for storefront access
REVOKE ALL ON FUNCTION public.get_product_rating_summary(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_product_rating_summary(UUID)
  TO anon, authenticated, service_role;

-- Pin explicit search_path on functions lacking one
ALTER FUNCTION public.set_updated_at() SET search_path = public;
ALTER FUNCTION public.get_product_rating_summary(UUID) SET search_path = public;

-- 2. Allow authenticated customers to create their own missing profile row safely
-- while strictly enforcing role = 'customer'.
DROP POLICY IF EXISTS "Users can insert own customer profile" ON public.profiles;
CREATE POLICY "Users can insert own customer profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND role = 'customer');

-- 3. Harden auth.users -> profiles sync trigger for Google OAuth (`name`, `picture`)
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
    NULLIF(
      TRIM(
        COALESCE(
          NEW.raw_user_meta_data ->> 'full_name',
          NEW.raw_user_meta_data ->> 'name',
          ''
        )
      ),
      ''
    ),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'phone', '')), ''),
    NULLIF(
      TRIM(
        COALESCE(
          NEW.raw_user_meta_data ->> 'avatar_url',
          NEW.raw_user_meta_data ->> 'picture',
          ''
        )
      ),
      ''
    )
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
