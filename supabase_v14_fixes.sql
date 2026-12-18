-- WishCraft v14: Fix Likes, Followers (Incognito + Profile Sync) & Checkout Orders

-- 1. Orders table columns & constraints for smooth COD + Online checkout
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivery_pincode TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'cod';
ALTER TABLE public.orders ALTER COLUMN delivery_pincode DROP NOT NULL;

-- 2. Public READ + Authenticated WRITE for product_likes & seller_follows (so Incognito sees live counts!)
GRANT SELECT ON public.product_likes, public.seller_follows TO anon, authenticated;
GRANT INSERT, DELETE ON public.product_likes, public.seller_follows TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.orders, public.order_items TO authenticated;

ALTER TABLE public.product_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_follows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view likes" ON public.product_likes;
CREATE POLICY "Anyone can view likes" ON public.product_likes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can like products" ON public.product_likes;
CREATE POLICY "Users can like products" ON public.product_likes FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can unlike products" ON public.product_likes;
CREATE POLICY "Users can unlike products" ON public.product_likes FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can view follows" ON public.seller_follows;
CREATE POLICY "Anyone can view follows" ON public.seller_follows FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can follow artists" ON public.seller_follows;
CREATE POLICY "Users can follow artists" ON public.seller_follows FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can unfollow artists" ON public.seller_follows;
CREATE POLICY "Users can unfollow artists" ON public.seller_follows FOR DELETE USING (auth.uid() = user_id);

-- 3. Auto-sync products.likes_count whenever anyone likes or unlikes (SECURITY DEFINER bypasses buyer RLS)
CREATE OR REPLACE FUNCTION public.sync_product_likes_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_id UUID;
BEGIN
  target_id := COALESCE(NEW.product_id, OLD.product_id);
  UPDATE public.products
  SET likes_count = (SELECT COUNT(*) FROM public.product_likes WHERE product_id = target_id)
  WHERE id = target_id;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_product_likes ON public.product_likes;
CREATE TRIGGER trg_sync_product_likes
AFTER INSERT OR DELETE ON public.product_likes
FOR EACH ROW EXECUTE FUNCTION public.sync_product_likes_count();

-- 4. Backfill all existing likes_count right now
UPDATE public.products p
SET likes_count = (SELECT COUNT(*) FROM public.product_likes l WHERE l.product_id = p.id);

-- 5. Ensure buyers can insert their own orders & order_items
DROP POLICY IF EXISTS "Buyers can create orders" ON public.orders;
CREATE POLICY "Buyers can create orders" ON public.orders FOR INSERT WITH CHECK (auth.uid() = buyer_id);

DROP POLICY IF EXISTS "Buyers can view own orders" ON public.orders;
CREATE POLICY "Buyers can view own orders" ON public.orders FOR SELECT USING (auth.uid() = buyer_id OR public.is_admin());

DROP POLICY IF EXISTS "Buyers can update own orders" ON public.orders;
CREATE POLICY "Buyers can update own orders" ON public.orders FOR UPDATE USING (auth.uid() = buyer_id OR public.is_admin());

DROP POLICY IF EXISTS "Buyers can insert order items" ON public.order_items;
CREATE POLICY "Buyers can insert order items" ON public.order_items FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.buyer_id = auth.uid())
);

DROP POLICY IF EXISTS "Buyers can view own order items" ON public.order_items;
CREATE POLICY "Buyers can view own order items" ON public.order_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.buyer_id = auth.uid() OR public.is_admin()))
);

NOTIFY pgrst, 'reload schema';
