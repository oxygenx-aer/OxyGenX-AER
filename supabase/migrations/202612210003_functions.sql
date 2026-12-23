-- ==============================================================================
-- OxyGen Platform — 003 Transactional Functions & Aggregates
-- ==============================================================================

-- Order Number Generator
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  seq_val BIGINT;
BEGIN
  seq_val := nextval('public.order_number_seq');
  RETURN 'OXY-' || TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYYMMDD') || '-' || LPAD(seq_val::TEXT, 5, '0');
END;
$$;

-- Atomic & Idempotent Payment Finalization + Stock Deduction
CREATE OR REPLACE FUNCTION public.finalize_paid_order(
  p_order_id UUID,
  p_provider_order_id TEXT,
  p_provider_payment_id TEXT,
  p_payment_method TEXT,
  p_amount NUMERIC,
  p_raw_event_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_item RECORD;
  v_product RECORD;
  v_user_cart_id UUID;
BEGIN
  -- 1. Webhook event deduplication if event_id is provided
  IF p_raw_event_id IS NOT NULL THEN
    INSERT INTO public.payment_webhook_events (
      provider, event_id, event_type, provider_order_id, provider_payment_id
    )
    VALUES ('razorpay', p_raw_event_id, 'payment.captured', p_provider_order_id, p_provider_payment_id)
    ON CONFLICT (event_id) DO NOTHING;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('status', 'duplicate_event', 'already_processed', TRUE);
    END IF;
  END IF;

  -- 2. Lock the order row
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- 3. Idempotent return if already paid
  IF v_order.payment_status = 'paid' THEN
    RETURN jsonb_build_object(
      'status', 'already_paid',
      'already_processed', TRUE,
      'order_id', v_order.id,
      'order_number', v_order.order_number
    );
  END IF;

  -- 4. Verify Razorpay order linkage & payable amount
  IF v_order.razorpay_order_id IS DISTINCT FROM p_provider_order_id THEN
    RAISE EXCEPTION 'Provider order mismatch for order %', p_order_id;
  END IF;

  IF ABS(v_order.total_amount - p_amount) > 0.01 THEN
    RAISE EXCEPTION 'Payment amount mismatch. Expected %, got %', v_order.total_amount, p_amount;
  END IF;

  -- 5. Lock products in consistent order & validate + deduct stock
  FOR v_item IN
    SELECT oi.product_id, oi.quantity
    FROM public.order_items oi
    WHERE oi.order_id = p_order_id
    ORDER BY oi.product_id
  LOOP
    SELECT id, stock_quantity, name
    INTO v_product
    FROM public.products
    WHERE id = v_item.product_id
    FOR UPDATE;

    IF NOT FOUND OR v_product.stock_quantity < v_item.quantity THEN
      RAISE EXCEPTION 'Insufficient stock for product %', COALESCE(v_product.name, v_item.product_id::TEXT);
    END IF;

    UPDATE public.products
    SET stock_quantity = stock_quantity - v_item.quantity
    WHERE id = v_item.product_id;

    INSERT INTO public.inventory_movements (product_id, quantity_change, reason, order_id)
    VALUES (v_item.product_id, -v_item.quantity, 'order_paid', p_order_id);
  END LOOP;

  -- 6. Update order to paid + confirmed
  UPDATE public.orders
  SET
    payment_status = 'paid',
    order_status = CASE WHEN order_status = 'pending' THEN 'confirmed' ELSE order_status END,
    razorpay_payment_id = p_provider_payment_id
  WHERE id = p_order_id;

  -- 7. Record/update payment entry
  INSERT INTO public.payments (
    order_id, provider, provider_order_id, provider_payment_id, amount, currency, status, payment_method, verified_at
  )
  VALUES (
    p_order_id, 'razorpay', p_provider_order_id, p_provider_payment_id, p_amount, v_order.currency, 'captured', p_payment_method, NOW()
  )
  ON CONFLICT (provider, provider_order_id) DO UPDATE SET
    provider_payment_id = EXCLUDED.provider_payment_id,
    status = 'captured',
    payment_method = COALESCE(EXCLUDED.payment_method, public.payments.payment_method),
    verified_at = NOW();

  -- 8. Clear user's persisted cart after payment succeeds
  SELECT id INTO v_user_cart_id FROM public.carts WHERE user_id = v_order.user_id;
  IF v_user_cart_id IS NOT NULL THEN
    DELETE FROM public.cart_items WHERE cart_id = v_user_cart_id;
  END IF;

  RETURN jsonb_build_object(
    'status', 'paid',
    'already_processed', FALSE,
    'order_id', v_order.id,
    'order_number', v_order.order_number
  );
END;
$$;

-- Safe stock restoration when a paid order transitions to cancelled or refunded
CREATE OR REPLACE FUNCTION public.restock_order_inventory(
  p_order_id UUID,
  p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item RECORD;
BEGIN
  IF p_reason NOT IN ('order_cancelled', 'order_refunded') THEN
    RAISE EXCEPTION 'Invalid restock reason';
  END IF;

  FOR v_item IN
    SELECT product_id, quantity
    FROM public.order_items
    WHERE order_id = p_order_id
    ORDER BY product_id
  LOOP
    UPDATE public.products
    SET stock_quantity = stock_quantity + v_item.quantity
    WHERE id = v_item.product_id;

    INSERT INTO public.inventory_movements (product_id, quantity_change, reason, order_id)
    VALUES (v_item.product_id, v_item.quantity, p_reason, p_order_id);
  END LOOP;
END;
$$;

-- Database-side aggregate rating summary for approved reviews
CREATE OR REPLACE FUNCTION public.get_product_rating_summary(p_product_id UUID)
RETURNS TABLE (
  average_rating NUMERIC,
  total_reviews BIGINT,
  star_5 BIGINT,
  star_4 BIGINT,
  star_3 BIGINT,
  star_2 BIGINT,
  star_1 BIGINT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    COALESCE(ROUND(AVG(rating)::NUMERIC, 1), 0.0) AS average_rating,
    COUNT(*)::BIGINT AS total_reviews,
    COUNT(*) FILTER (WHERE rating = 5)::BIGINT AS star_5,
    COUNT(*) FILTER (WHERE rating = 4)::BIGINT AS star_4,
    COUNT(*) FILTER (WHERE rating = 3)::BIGINT AS star_3,
    COUNT(*) FILTER (WHERE rating = 2)::BIGINT AS star_2,
    COUNT(*) FILTER (WHERE rating = 1)::BIGINT AS star_1
  FROM public.reviews
  WHERE product_id = p_product_id
    AND moderation_status = 'approved';
$$;
