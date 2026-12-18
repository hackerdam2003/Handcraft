-- WishCraft v16: Site Settings (Social Links + Contact Gmail + Google Search Console Tag) & Support Chat / Admin Inbox

-- 1. Dynamic Site Settings table (controlled from Admin Console -> Footer & SEO)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'main',
  contact_email TEXT,
  youtube_url TEXT,
  instagram_url TEXT,
  discord_url TEXT,
  google_site_verification TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

INSERT INTO public.site_settings (id) VALUES ('main') ON CONFLICT (id) DO NOTHING;

GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT ALL ON public.site_settings TO authenticated;

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read site settings" ON public.site_settings;
CREATE POLICY "Public read site settings" ON public.site_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin manage site settings" ON public.site_settings;
CREATE POLICY "Admin manage site settings" ON public.site_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 2. Support Tickets / Direct Creator & Contact Us Chat -> Admin Inbox + Notification
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  seller_id UUID REFERENCES public.sellers(id) ON DELETE SET NULL,
  sender_role TEXT DEFAULT 'fan',
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT DEFAULT 'General Support',
  message TEXT NOT NULL,
  status TEXT DEFAULT 'open',
  admin_reply TEXT,
  replied_at TIMESTAMPTZ,
  user_read BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

GRANT INSERT ON public.support_tickets TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.support_tickets TO authenticated;

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can submit support ticket" ON public.support_tickets;
CREATE POLICY "Anyone can submit support ticket" ON public.support_tickets FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Users read own tickets" ON public.support_tickets;
CREATE POLICY "Users read own tickets" ON public.support_tickets FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users mark own tickets read" ON public.support_tickets;
CREATE POLICY "Users mark own tickets read" ON public.support_tickets FOR UPDATE USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admin delete tickets" ON public.support_tickets;
CREATE POLICY "Admin delete tickets" ON public.support_tickets FOR DELETE USING (public.is_admin());

NOTIFY pgrst, 'reload schema';
