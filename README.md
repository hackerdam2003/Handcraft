# Handcraft Marketplace (Phase 1 + Backend Ready)

Multi-Vendor Handmade & Anime Craft Marketplace built for **Cloudflare Pages** (Frontend) + **Google Cloud Run** (Backend) + **Supabase** (PostgreSQL, Auth, Storage) + **Razorpay Route** + **Shiprocket**.

## Features Included
- **3 Roles:** Customer (`/`), Seller (`/seller`), Admin (`/admin`)
- **Live Camera Only Upload:** Sellers can only click live photos (WebP) or record live videos (max 20s) via `getUserMedia` — no gallery/file picker.
- **Anti-Social-Media & Anti-Contact Filter:** Blocks `@handles`, links, phone numbers, WhatsApp/Instagram/Telegram keywords in seller bio, store name, and product listings.
- **Google Images SEO:** SSR Product page (`/product/[slug]`) with `schema.org/Product` JSON-LD, Open Graph WhatsApp preview tags, and clean `alt` text.
- **Social Features:** Product Likes, WhatsApp/Web Share, Seller Public Storefront (`/store/[slug]`), and Follow/Unfollow Seller.
- **Admin Verification:** Approve/Reject Seller KYC, set per-seller Commission %, Approve/Reject Products as `Direct Buy` or `Live Auction`.
- **Backend Ready (`/backend`):** Razorpay Route split settlement (on-hold), Same-UPI Lock with auto-refund, Shiprocket live delivery charge + pickup + tracking webhook, and Auction anti-shill bidding API.

## Quick Setup Guide

### 1. Frontend on Cloudflare Pages
1. Upload this project to your GitHub repo (`Handcraft`).
2. Open **Cloudflare Dashboard -> Compute -> Workers & Pages -> Connect GitHub**.
3. Select your `Handcraft` repo:
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Build output directory:** `.next` (or use `@cloudflare/next-on-pages` / OpenNext adapter)
4. Add Environment Variables from `frontend/.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_API_URL` (your Google Cloud Run URL)

### 2. Backend on Google Cloud Run
1. Open terminal in `backend/` folder.
2. Deploy with:
   ```bash
   gcloud run deploy handcraft-api --source . --region asia-south1 --allow-unauthenticated
   ```
3. In Google Cloud Run Console -> **Edit & Deploy New Revision -> Variables & Secrets**, add all variables listed in `backend/.env.example`.

### 3. Make Yourself Admin
1. Sign up normally on `/login` on your website.
2. Open **Supabase -> SQL Editor** and run:
   ```sql
   UPDATE public.users SET role = 'admin' WHERE email = 'YOUR_EMAIL@gmail.com';
   ```
