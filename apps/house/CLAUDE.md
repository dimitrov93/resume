# House app rules

- Next.js App Router, client-rendered. All data goes through `src/lib/store.tsx`, which loads it, listens for realtime changes and does the writes.
- Sign-in is with Google (ID token, no client secret): `src/lib/google.ts`, `src/app/auth/google/route.ts`. Who gets in is the `member_invites` table.
- Google is the only way in. `src/lib/transfer.ts` only brings along data that older versions kept in the browser.
- Supabase row level security is the only access control. A new table needs `household_id`, a policy and a line in the realtime publication; see `supabase/migrations`.
- The product catalog (`store_products`, view `products`) comes from kolkostruva.bg/opendata through the `sync-products` function, every night. Store name cleanup and matching is in its `names.ts`; everyday products without a brand are in `src/lib/catalog.ts`.
- Offers and products missing there come from kaufland.bg and lidl.bg (`offers.ts`, `source: 'web'`), once a night. Billa's brochure site forbids robots, so do not read it; its promotions come from the official data.
- A unit or price set by hand is kept per household in `product_settings` and wins over the store data (`useProductSettings`).
- UI copy is Bulgarian, short and informal. Phone first: 44px touch targets, sheets from the bottom, safe-area insets.
- Colors are tokens in `src/app/globals.css`. Text contrast stays at 4.5:1 or better.
- Dates are `YYYY-MM-DD` strings; use the helpers in `src/lib/dates.ts`, not `new Date(iso)`.
