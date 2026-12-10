# Anmol Mobile

Online store and shop admin for **Anmol Mobile**, a mobile phone shop at Shop No 48, Cantt Plaza, Abbottabad.

Live site: **https://www.anmolmobile.store**

Customers can browse phones and accessories, order with Cash on Delivery anywhere in Pakistan, and track their orders. The shop runs everything else from the admin panel at `/admin`: products, prices, stock, banners, orders and counter sales.

## What's inside

| Folder | What it is |
|---|---|
| `store/` | The website and admin panel (Next.js 16, App Router) |
| `supabase/migrations/` | Database schema, security rules and functions (`shop` schema) |
| `brand/` | Logo and brand files |
| `index.html`, `admin.html`, `supabase.js`, `sw.js` | The old single-file version of the site, kept for reference |

## Features

**Store**
- Home page with banner slides, categories, Shop by brand (brands appear when they have phones in stock) and product rows
- Category, search, deals, and product pages with filters (brand, price, RAM, storage, PTA, warranty)
- New, used and open-box phones; PTA status and battery health shown on used phones
- Products without a price yet show **Price on call** with a WhatsApp button
- Cart, wishlist, recently viewed, checkout with Cash on Delivery
- Order tracking, customer account with order history
- Sign in with an email code or a password; password reset by email code

**Admin (`/admin`, admins only)**
- Dashboard, orders, customers
- Products with photos, variants (storage, RAM, colour), prices and sale end dates
- Stock-in, inventory by IMEI, counter sales (POS), cash book, khata, reports
- Banners, categories and brands, delivery rates
- Users: add or remove admins, see website accounts

## Tech

- **Next.js 16** (App Router, Cache Components, `proxy.ts`), React, Tailwind CSS
- **Supabase**: Postgres with row-level security, Auth (email OTP and password), Storage for product photos
- **Vercel** hosting; every push to `main` deploys to production

## Run it locally

You need Node.js 20.9+, Docker and the Supabase CLI.

```bash
# 1. Start a local Supabase (applies the migrations and seed)
supabase start

# 2. Configure the store
cd store
cp .env.example .env.local   # fill in the local URL and publishable key printed by `supabase start`

# 3. Install and run
npm install
npm run dev
```

Open http://localhost:3000 (local Supabase runs on port 55431). To use `/admin`, sign in once, then add your user to `public.admins` in the local database.

## Database changes

Add a new file to `supabase/migrations/` (named `YYYYMMDDHHMMSS_what_it_does.sql`), test it locally with `supabase db reset`, then apply it to the production project.

## Environment variables

Only two, both public by design (row-level security protects the data):

| Name | Where to get it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API |

Never put a service-role or secret key in the store. Set production values in Vercel → Project → Settings → Environment Variables.

## Credits

Brand logos in `store/public/brands/` come from [Simple Icons](https://simpleicons.org) (CC0). The logos are trademarks of their owners.
