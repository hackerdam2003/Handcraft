-- WishCraft v4 Safe Schema Upgrade (Run in Supabase SQL Editor)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT;

ALTER TABLE public.sellers
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS specialty TEXT DEFAULT 'Anime & Gacha Crafts',
  ADD COLUMN IF NOT EXISTS banner_style TEXT DEFAULT 'sakura';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Anime & Gacha',
  ADD COLUMN IF NOT EXISTS listing_mode TEXT DEFAULT 'paid'; -- 'paid' | 'free_gift' | 'showcase'

-- Allow users to update their own profile row
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'users' AND policyname = 'Users can update own profile'
  ) THEN
    CREATE POLICY "Users can update own profile" ON public.users
      FOR UPDATE USING (auth.uid() = id);
  END IF;
END $$;
