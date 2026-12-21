-- WishCraft v23: Atomic Stock Protection, Live Tracking & Creator Orders/Pickup Access

-- 1. Add Live Tracking & Courier Pickup columns to orders
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS courier_name TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS awb_code TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS shiprocket_order_id TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS tracking_url TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS pickup_scheduled_at TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS pickup_agent_info TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS estimated_delivery TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS tracking_events JSONB DEFAULT '[]'::jsonb;

-- 2. Add seller_id & item_status to order_items so Creators can see incoming orders & mark them Packed
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS seller_id UUID;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS item_status TEXT DEFAULT 'confirmed';

UPDATE public.order_items oi
SET seller_id = p.seller_id
FROM public.products p
WHERE oi.product_id = p.id
  AND oi.seller_id IS NULL;

-- 3. ATOMIC STOCK DECREMENT TRIGGER (Prevents ordering a 1-piece artwork multiple times!)
CREATE OR REPLACE FUNCTION public.decrement_product_stock_on_order()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_stock INTEGER;
  prod_seller UUID;
BEGIN
  SELECT stock_qty, seller_id INTO current_stock, prod_seller
  FROM public.products
  WHERE id = NEW.product_id
  FOR UPDATE;

  IF NEW.seller_id IS NULL THEN
    NEW.seller_id := prod_seller;
  END IF;

  IF current_stock IS NOT NULL THEN
    IF current_stock < COALESCE(NEW.quantity, 1) THEN
      RAISE EXCEPTION 'Out of stock! Only % piece(s) left for this artwork.', GREATEST(0, current_stock);
    END IF;

    UPDATE public.products
    SET stock_qty = GREATEST(0, current_stock - COALESCE(NEW.quantity, 1))
    WHERE id = NEW.product_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_decrement_stock_on_order ON public.order_items;
CREATE TRIGGER trg_decrement_stock_on_order
  BEFORE INSERT ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.decrement_product_stock_on_order();

-- 4. RLS Policies so Creators can view & pack their incoming orders
DROP POLICY IF EXISTS "Creators can view own order items" ON public.order_items;
CREATE POLICY "Creators can view own order items"
  ON public.order_items
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = order_items.seller_id AND s.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = order_items.product_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Creators can update own order item status" ON public.order_items;
CREATE POLICY "Creators can update own order item status"
  ON public.order_items
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = order_items.seller_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Creators can view orders containing their items" ON public.orders;
CREATE POLICY "Creators can view orders containing their items"
  ON public.orders
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.order_items oi
      JOIN public.sellers s ON s.id = oi.seller_id
      WHERE oi.order_id = orders.id AND s.user_id = auth.uid()
    )
  );

-- Helper RPC so Creator can safely mark an order Packed (updates order status + appends tracking event)
CREATE OR REPLACE FUNCTION public.creator_mark_order_packed(p_order_id UUID, p_item_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_owner BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.order_items oi
    JOIN public.sellers s ON s.id = oi.seller_id
    WHERE oi.id = p_item_id AND oi.order_id = p_order_id AND s.user_id = auth.uid()
  ) INTO is_owner;

  IF NOT is_owner THEN
    RAISE EXCEPTION 'Not authorized to update this order item.';
  END IF;

  UPDATE public.order_items SET item_status = 'packed' WHERE id = p_item_id;

  UPDATE public.orders
  SET
    status = CASE WHEN status IN ('confirmed', 'paid', 'pending_payment') THEN 'packed' ELSE status END,
    tracking_events = COALESCE(tracking_events, '[]'::jsonb) || jsonb_build_array(
      jsonb_build_object(
        'status', 'packed',
        'title', 'Packed by Artist',
        'note', 'Your handmade creation is packed and ready for courier pickup.',
        'at', now()
      )
    )
  WHERE id = p_order_id;
END;
$$;

NOTIFY pgrst, 'reload schema';
