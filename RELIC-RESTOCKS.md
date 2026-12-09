# Five-minute relic pack shop

The live game uses `/api/relic-shop` for shared, fixed five-minute restock windows and a private allowance for each signed-in Food Arcade account. Windows align with :00, :05, :10, and so on. The backend verifies existing Clerk session JWTs against the instance's public JWKS, checks issuer, signature, expiration and authorized party, and derives the storage key from the verified account subject. A username or browser-supplied account ID cannot select another player's stock.

## Pack rules

- Common: 100% appearance chance, 3–10 packs, 250 diamonds each.
- Uncommon: 80%, 2–8 packs, 1,000 diamonds.
- Rare: 60%, 1–5 packs, 4,000 diamonds.
- Epic: 40%, 1–3 packs, 12,000 diamonds.
- Legendary: 15%, 1–2 packs, 30,000 diamonds.
- Mythic: 5%, one pack, 100,000 diamonds. Each of its three independent relic rolls is 97% Mythic and 3% Secret.

Presence rolls are independent. Conditional on appearing, each extra pack has half the quantity weight of the previous amount. For example, Epic quantities 1, 2, 3 have relative weights 4, 2, 1. Common quantities 3 through 10 have weights 128 through 1. Other relic drop odds, family weights and combine rules are unchanged. Godly remains combine-only. The free tutorial gift does not consume shop stock.

Stock rolls use a server-only HMAC of the fixed slot and pack ID. Every account sees the same starting quantities. The existing stable `PLAYTIME_SIGNING_SECRET` supplies the seed; do not rotate it casually, since a rotation changes the draw. Purchases are stored in the existing free Neon database, in the `eat_a_food_relic_shop_v1` table keyed by `relic-shop/v1/<hashed-account-id>.json`. Parameterized queries and conditional revision updates prevent concurrent overselling and preserve idempotent receipts. The table is separate from Food Arcade statistics. The database connection is provisioned by the existing Vercel Neon integration; credentials never enter the browser. Clearing local storage, restoring a game backup, refreshing, opening another tab, or signing into the same account on a different device cannot reset the allowance. On the next window, leftover quantities are discarded rather than added to new stock.

## Purchases and recovery

The backend checks the slot and remaining count, rolls the rewards, stores a unique purchase receipt and reduces personal stock in a single conditional write. Repeating the same request returns the original receipt and never rolls or deducts stock again. A stale slot, insufficient stock, invalid quantity or unauthorized request fails without consuming stock.

Mythic purchases created before the price reduction can still recover their original 120,000- or 150,000-diamond receipt; all new purchases cost 100,000 diamonds.

The browser validates the receipt, deducts diamonds and awards its relics once, then persists the receipt ID inside the existing encrypted save. It waits for the existing account cloud-save synchronization before acknowledging delivery. Lost responses can be recovered from unacknowledged server receipts on the next shop load, including on another device. Up to 256 applied IDs are retained in saves; the server retains all unacknowledged receipts and its last 128 acknowledged receipts. More than the maximum possible purchases in a restock are retained for retry safety. This is a quota and delivery system for the existing client-owned game economy; it does not move the game's entire currency/equipment simulation to the server.

The shop fails closed if authentication or storage is unavailable. The game continues, but paid pack buttons require a current server allowance. The UI shows a server-based countdown and the remaining quantity on every pack. Buy 3 requires three remaining; it is disabled for the single-stock Mythic pack. Clock changes on the player's device do not change the server's restock window.

The connected Neon integration provisions `DATABASE_URL`. Keep the existing `PLAYTIME_SIGNING_SECRET` unchanged so stock rolls remain consistent. Blob remains a legacy fallback when no database is configured. `jose` is pinned to 5.10.0 for verification. API code is not shipped as static assets. Preview deployments do not write production stock.

## Verification

`node --test tests/relic-shop.test.cjs tests/relic-shop-client.test.cjs tests/arcade-auth.test.cjs` covers shared draws, weighted quantities, requested odds, same-account device continuity, account isolation, concurrent depletion, idempotent purchases, recovery, acknowledgements, stale windows, auth failures, and countdown rollover. Run the existing full tests and production checks before the normal Food Arcade connection build step.

## Suspended Blob archive recovery (December 2026)

The previous Blob store is suspended until January 3, 2027. Its three historical shop records are preserved; they are not deleted or treated as new rewards. The Neon adapter imports each account’s old receipts once Blob access returns, merging by receipt ID and retaining the latest stock window. A suspended archive never blocks current Neon purchases. A persistent import marker and revision checks prevent duplicate imports, lost concurrent updates or repeat receipt delivery. Old unacknowledged receipts become recoverable when the archive is readable again. Existing food/relic inventories remain in the existing encrypted game save and are not reset by this migration.

`tests/relic-shop-postgres.test.cjs` covers concurrent stock depletion, account isolation, cross-instance continuity, idempotent receipts, acknowledgements, suspended archive handling and deferred recovery.
