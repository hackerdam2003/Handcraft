-- WishCraft v24: Direct UPI Online Payment (Zero-KYC) + Craft Specifications Columns

-- 1. Admin-editable UPI ID & Payee Name in site_settings
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS upi_id TEXT;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS upi_name TEXT;

-- 2. Store buyer's UPI UTR / Transaction Reference on orders
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_utr TEXT;

-- 3. Ensure Craft Specifications columns exist on products
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS materials TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS dimensions TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS dispatch_days INTEGER DEFAULT 3;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS weight_grams INTEGER DEFAULT 250;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS care_instructions TEXT;

NOTIFY pgrst, 'reload schema';
