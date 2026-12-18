-- WishCraft v13 Standalone Admin Full Control (Edit / Update / Delete across ALL tables)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
  );
$$;

GRANT ALL ON public.users, public.sellers, public.products, public.orders, public.order_items, public.product_reviews, public.product_likes, public.seller_follows TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'users' AND policyname = 'Admin full access users') THEN
    CREATE POLICY "Admin full access users" ON public.users FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sellers' AND policyname = 'Admin full access sellers') THEN
    CREATE POLICY "Admin full access sellers" ON public.sellers FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'products' AND policyname = 'Admin full access products') THEN
    CREATE POLICY "Admin full access products" ON public.products FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Admin full access orders') THEN
    CREATE POLICY "Admin full access orders" ON public.orders FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'order_items' AND policyname = 'Admin full access order_items') THEN
    CREATE POLICY "Admin full access order_items" ON public.order_items FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'product_reviews' AND policyname = 'Admin full access reviews') THEN
    CREATE POLICY "Admin full access reviews" ON public.product_reviews FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
