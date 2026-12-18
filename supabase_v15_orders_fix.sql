-- WishCraft v15: Permanently fix ALL legacy NOT NULL constraints on orders table
DO $$
DECLARE
  col RECORD;
BEGIN
  FOR col IN
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'orders'
      AND is_nullable = 'NO'
      AND column_name <> 'id'
  LOOP
    EXECUTE format('ALTER TABLE public.orders ALTER COLUMN %I DROP NOT NULL', col.column_name);
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';
