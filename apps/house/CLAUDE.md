# House app rules

- Next.js App Router, client-rendered. All data goes through `src/lib/store.tsx`, which loads it, listens for realtime changes and does the writes.
- Sign-in is with Google (ID token, no client secret): `src/lib/google.ts`, `src/app/auth/google/route.ts`. Who gets in is the `member_invites` table.
- Google is the only way in. `src/lib/transfer.ts` only brings along data that older versions kept in the browser.
- Supabase row level security is the only access control. A new table needs `household_id`, a policy and a line in the realtime publication; see `supabase/migrations`.
- The product catalog (`store_products`, view `products`) comes from kolkostruva.bg/opendata through the `sync-products` function. Store name cleanup and matching is in its `names.ts`; everyday products without a brand are in `src/lib/catalog.ts`.
- Offers and products missing there come from kaufland.bg and lidl.bg (`offers.ts`, `source: 'web'`). Billa's brochure site forbids robots, so do not read it; its promotions come from the official data.
- Every morning at 8 the `morning-prices` cron job loads the stores, then `update-prices` puts the new prices on the open lists and recipes, writes `price_updates` and sends the notification.
- What a product costs is decided in `src/lib/pricing.ts` (`source.ts` says where a price is from, `typical.ts` has the approximate ones). `update-prices` has these rules bundled in, so deploy it again after changing them; the command is in its `rules.ts`.
- Receipts (`/pazar/belezhka`): the `read-receipt` function sends the photos to Gemini (key `gemini` in `private.secrets`; Google allows only a project with billing for people in the EU) and saves nothing; its answer is `Reading` in `src/lib/receipt.ts`. After the person checks it, it becomes a finished shopping with `receipt` photos, and `paid` on every row.
- Both scheduled functions start from `supabase/functions/_shared/job.ts`: the token check, paging and saving in batches.
- A unit or price set by hand is kept per household in `product_settings` and wins over the store data (`useProductSettings`).
- Pages in `src/app` only put things together. Components are in `src/components` by part of the app (`shopping`, `tasks`, `cars`, `house`, `home`, `app`); what more than one part uses is in `ui.tsx`.
- Before writing a helper look in `src/lib`: `text.ts` (counted words, options from a table of labels), `items.ts` (what is on a list or in a recipe), `units.ts` (amounts, money, rounding), `catalog.ts` (chains, product keys), `cars.ts`.
- Repeated looks are classes in `globals.css`: `card`, `note`, `field`, `main-btn`, `soft-btn`, `delete-btn`.
- `Пазар` has one job per screen: one main button in `foot` at the bottom, the menu (`PazarHeader`) at the top right, the store menu at the bottom right. Adding products is a screen of its own, opened by `?add=` (`addUrl`); the store picked in a shelf counts only for what is added there, so products of one list can have different `store`s (`storeOf`, `isMixed`). A page with `focused` hides the main navigation.
- UI copy is Bulgarian, short and informal. Phone first: 44px touch targets, sheets from the bottom, safe-area insets.
- Colors are tokens in `src/app/globals.css`. Text contrast stays at 4.5:1 or better.
- Dates are `YYYY-MM-DD` strings; use the helpers in `src/lib/dates.ts`, not `new Date(iso)`.
