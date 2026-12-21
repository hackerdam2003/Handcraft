-- WishCraft v25: Production Complete (Razorpay, Creator Payouts, Edit/Delete, Auto Stock Restore on Cancel)

-- 1. Creator Payout Details (Private)
ALTER TABLE public.sellers ADD COLUMN IF NOT EXISTS payout_upi TEXT;
ALTER TABLE public.sellers ADD COLUMN IF NOT EXISTS payout_holder_name TEXT;
ALTER TABLE public.sellers ADD COLUMN IF NOT EXISTS payout_bank_account TEXT;
ALTER TABLE public.sellers ADD COLUMN IF NOT EXISTS payout_ifsc TEXT;

-- 2. Razorpay Payment Tracking Columns on Orders
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS shiprocket_order_id TEXT;

-- 3. Creator Edit & Delete Own Products RLS
DROP POLICY IF EXISTS "Creators can update own products" ON public.products;
CREATE POLICY "Creators can update own products"
  ON public.products
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = products.seller_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Creators can delete own products" ON public.products;
CREATE POLICY "Creators can delete own products"
  ON public.products
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = products.seller_id AND s.user_id = auth.uid()
    )
  );

-- 4. AUTOMATIC STOCK RESTORE TRIGGER WHEN AN ORDER IS CANCELLED
CREATE OR REPLACE FUNCTION public.restore_product_stock_on_cancel()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND COALESCE(OLD.status, '') <> 'cancelled' THEN
    UPDATE public.products p
    SET stock_qty = COALESCE(p.stock_qty, 0) + oi.quantity
    FROM public.order_items oi
    WHERE oi.order_id = NEW.id
      AND oi.product_id = p.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_restore_stock_on_cancel ON public.orders;
CREATE TRIGGER trg_restore_stock_on_cancel
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.restore_product_stock_on_cancel();

-- 5. SAFE BUYER ORDER CANCEL RPC (only before shipment; automatically triggers stock restore)
CREATE OR REPLACE FUNCTION public.buyer_cancel_order(p_order_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ord_status TEXT;
BEGIN
  SELECT status INTO ord_status
  FROM public.orders
  WHERE id = p_order_id AND buyer_id = auth.uid();

  IF ord_status IS NULL THEN
    RAISE EXCEPTION 'Order not found or not authorized.';
  END IF;

  IF ord_status NOT IN ('pending_payment', 'confirmed', 'paid', 'packed') THEN
    RAISE EXCEPTION 'Order cannot be cancelled after courier pickup or shipment.';
  END IF;

  UPDATE public.orders
  SET
    status = 'cancelled',
    tracking_events = COALESCE(tracking_events, '[]'::jsonb) || jsonb_build_array(
      jsonb_build_object(
        'status', 'cancelled',
        'title', 'Order Cancelled by Fan',
        'note', 'Stock has been automatically restored to the Artist.',
        'at', now()
      )
    )
  WHERE id = p_order_id AND buyer_id = auth.uid();
END;
$$;

NOTIFY pgrst, 'reload schema';
