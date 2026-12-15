# WishCraft Multi-Vendor Marketplace (v2 — Cloudflare Ready + Separate Portals)

## Separate Login Portals (No Shared Login Page)
- **Customer Login:** `/login`
- **Seller Login & Studio:** `/seller/login` and `/seller`
- **Hidden Secret Admin Portal (No link anywhere on website):** `/control-x9k7m2/login` and `/control-x9k7m2`
  *(You can rename folder `frontend/app/control-x9k7m2` to any secret random name you want!)*

## Cloudflare Deploy Settings
- **Root directory:** `/`
- **Build command:** `cd frontend && npm install && npx @opennextjs/cloudflare build`
- **Deploy command:** `cd frontend && npx wrangler deploy`
- **Variables (Build + Runtime):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
