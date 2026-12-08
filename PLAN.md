# Anmol Mobile — Complete Store Plan (Jarir / Extra style)

Maqsad: ek mukammal online mobile store jahan customer phone dhoonde, compare kare, order kare aur order track kare; aur admin sab kuch (stock, orders, banners, categories) ek jagah se chalaye.

## Faisle (2026-12-08)

- **Stack:** Next.js naya build, wahi Supabase + Vercel
- **Payment (launch):** Cash on Delivery + WhatsApp confirm; JazzCash/Easypaisa Phase 4
- **Delivery:** Poora Pakistan, city-wise delivery charge
- **Design:** Safed + gold accent (Jarir/Extra style), dark mode optional

---

## 1. Abhi ki haalat (jo masle mile)

| # | Masla | Asar |
|---|-------|------|
| 1 | Product ratings `Math.random()` se bani hain, har refresh par badalti hain | Customer ko jhooti rating dikh rahi hai (bharosa aur qanooni dono masle) |
| 2 | "4.9 rating" aur stats hardcoded hain | Jhoota data |
| 3 | Admin mein banner edit hota hai, lekin website par banners hardcoded hain | Admin ka kaam site par nazar nahi aata |
| 4 | Order save hota hai magar customer ka naam/phone nahi | Admin ko pata nahi order kis ka hai |
| 5 | Cart mein har product sirf 1 qty, aur refresh par cart khali | Order kam, customer pareshan |
| 6 | Wishlist sirf button ka rang badalti hai, save nahi hoti | Feature dikhawa hai |
| 7 | Product ka apna page/link nahi (sirf popup) | Google par nahi aata, WhatsApp/Facebook par share nahi ho sakta |
| 8 | Admin "Categories" page nakli hai (buttons sirf toast dikhate hain) | Categories manage nahi ho saktin |
| 9 | Customers table kabhi bharti hi nahi | Admin ka Customers page khali |
| 10 | Stock ka koi hisaab nahi | Khatam hua phone bhi bik sakta hai |
| 11 | Sab kuch 2 badi HTML files mein (1400 + 1570 lines) | Har naya feature mushkil aur ghalti ka khatra |

## 2. Faisla: naya foundation

**Recommended:** Next.js (App Router) + Supabase (wahi project) + Vercel.

Kyun: har product aur category ka apna URL (Google + sharing), tez load, filters/search, customer accounts, aur code tukdon mein — Jarir/Extra jaisa store ek HTML file mein nahi ban sakta. Supabase aur Vercel wahi rahenge, data migrate ho jayega, kharcha abhi bhi $0.

## 3. Database (naya structure)

- `categories` (naam, slug, icon, tartib) — admin se CRUD
- `brands` (Apple, Samsung, Infinix, Tecno, Xiaomi …, logo)
- `products` (naam, slug, brand, category, description, condition New/Used/Box-open, warranty, specs JSON, featured, active)
- `product_variants` (storage/RAM/color, price, old_price, stock, SKU) — ek iPhone 15 ke 128/256/512 alag price
- `product_images` (kai photos, tartib, main photo)
- `banners` (image, title, link, mobile/desktop image, active, tartib) — site par asal mein dikhein
- `customers` (naam, phone, city) — order se khud ban jaye
- `addresses`
- `orders` + `order_items` (status history, delivery charge, payment method)
- `reviews` (sirf asal kharidar, admin approve kare)
- `coupons`
- `admins` (ho chuka — security fix)

## 4. Customer website — pages aur flow

**Header (har page):** logo · bara search bar (live suggestions) · account · wishlist · cart (count) · category menu. Mobile par neeche bottom nav: Home / Categories / Search / Cart / Account.

1. **Home:** banner slider (admin se) → category tiles → "Aaj ke Deals" (countdown) → brands strip → New Arrivals → Best Sellers → Used Phones → Accessories → trust strip (Original · Warranty · Cash on Delivery · Abbottabad store) → footer.
2. **Category / Search page:** filters (brand, price range, storage, RAM, condition, in-stock), sort (naye, sasta, mehnga, discount), grid; mobile par filter drawer.
3. **Product page:** photo gallery (zoom), variant chunna (storage/color → price badle), price + purani price + discount %, stock status, warranty, specs table, delivery info, "Add to Cart" / "Buy Now" / "WhatsApp par poochein", related products, reviews.
4. **Compare:** 2–3 phones side by side.
5. **Cart:** qty +/-, hatana, coupon, subtotal, refresh par bhi mehfooz.
6. **Checkout (login zaroori nahi):** naam · phone · city · address → delivery charge → payment (Cash on Delivery; baad mein JazzCash/Easypaisa/card) → order number.
7. **Order confirmation:** order number + WhatsApp par confirm button (message khud tayar).
8. **Order tracking:** order number + phone daal kar status.
9. **Account (baad mein):** apne orders, addresses, wishlist.
10. **Extra:** Sell/Trade-in apna purana phone (form), installment calculator, store location + timing, About, Policies (return, warranty, privacy).

## 5. Admin panel

- **Dashboard:** asal numbers — aaj ke orders, revenue, pending orders, low-stock list.
- **Products:** variants + stock, kai photos, duplicate product, active/inactive, bulk price update.
- **Categories & Brands:** asal add/edit/delete.
- **Banners:** desktop + mobile image, link, tartib — site par foran.
- **Orders:** status flow `pending → confirmed → shipped → delivered / cancelled`, har status par customer ko WhatsApp message ka button, print invoice.
- **Customers:** orders se khud bane, total kharidari.
- **Reviews, Coupons, Trade-in requests.**

## 6. Design (UI/UX)

- Jarir/Extra jaisa: saaf safed background, ghana product grid, laal discount badge, bari wazeh prices, gold (Anmol brand) accent. Dark mode optional.
- Mobile-first (zyada customer phone se aayenge): bottom nav, sticky "Add to Cart", tez photos (Next/Image).
- Urdu/English: pehle English, Urdu toggle baad mein.
- Jhoota data zero: ratings sirf asal reviews se.

## 7. Phases

| Phase | Kya | Nateeja |
|-------|-----|---------|
| **0. Foundation** | Next.js project, naya DB schema, purana data migrate, design system (colors, fonts, buttons, cards) | Khali magar mazboot dhancha |
| **1. Store launch (MVP)** | Header/footer, Home, Category+filters, Search, Product page, Cart, Checkout (COD + WhatsApp), Order confirm, Order tracking | Customer asal mein order kar sake |
| **2. Admin rebuild** | Dashboard, Products+variants+stock, Categories/Brands, Banners, Orders status flow, Customers | Dukaan poori online chal sake |
| **3. Growth** | Customer accounts, wishlist, reviews, coupons, compare, trade-in, installment calculator, SEO (sitemap, Google product data) | Jarir/Extra level |
| **4. Payments & scale** | JazzCash/Easypaisa/card, city-wise delivery charges, analytics, push notifications (PWA) | Online payment + marketing |

### Phase 0 status (2026-12-08)

- [x] `store/` — Next.js 16 app, design system (white + gold tokens in `app/globals.css`), header, mobile bottom nav, footer, product card, Home layout (sample data)
- [x] `supabase/migrations/…0001_shop_schema.sql` — new `shop` schema + RLS
- [x] `supabase/migrate-old-data.sql` — copies old `public.products` into `shop` (re-runnable); tested

### Phase 1 status (2026-12-08) — store working locally

- [x] Real catalog from DB: home, category + filters, search, deals, product page, cart, wishlist
- [x] Checkout (COD) → `shop.place_order` (server prices, stock lock, city delivery charge, 5/hour/phone limit) → order page → track order
- [x] Email OTP login + My account (own orders)
- [x] Visit store page: Google Map, directions, call, WhatsApp; About, FAQ, policies (DRAFT — owner/lawyer must confirm), 404
- [x] `supabase/seed.sql` — 6 categories, 10 brands, 40 phones with specs, **no prices** (product shows only after the shop sets a price)
- [ ] Phone photos: official brand images, uploaded per product (admin panel, Phase 2)
- [ ] Opening hours on store page (owner to provide)

### Go-live steps (owner)

1. SQL Editor, in order: `supabase-security-fix.sql` → `supabase/migrations/20261208000001_shop_schema.sql` → `…0002_orders_functions.sql` → `supabase/seed.sql` → (optional) `supabase/migrate-old-data.sql`
2. Project Settings → Data API → Exposed schemas: add `shop`
3. Authentication → Email Templates: "Magic Link" and "Confirm signup" body = `supabase/templates/otp.html` (uses `{{ .Token }}`)
4. Authentication → SMTP: custom SMTP (Resend or Brevo, free). The default sender only emails project team members.
5. Authentication → URL Configuration: Site URL + `https://<domain>/**` redirect
6. Vercel: new project, Root Directory = `store`, env `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (don't touch the old site's project)
7. Set variant prices (+ stock) so phones appear; delivery rates in `shop.delivery_rates` (default '*' = Rs 300 placeholder)

Har phase ke baad Vercel preview link par test → aapki manzoori → live. Purani site tab tak chalti rahegi.
