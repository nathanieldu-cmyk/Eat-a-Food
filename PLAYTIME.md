# Player-hours tracking

`playtime.js` records focused, visible in-game time after the welcome/loading screen. It includes visible Auto Farm runs, pauses while hidden or unfocused, sends batches about once a minute, and sends remaining time when a page closes. The UI lives in Settings → Player playtime.

The `/api/playtime` Vercel Function issues signed, anonymous browser/session tokens and stores private per-browser JSON records in the project's connected Vercel Blob store. No names, email addresses, save contents, or IP addresses are stored by this feature. Recent active intervals are merged per browser so overlapping tabs, retries, and duplicate close-page messages do not inflate the total. Server timestamps bound accepted time intervals.

The server requires `BLOB_READ_WRITE_TOKEN` (created by the storage connection) and `PLAYTIME_SIGNING_SECRET` (server-only). Keep the signing secret stable between deployments. Functions and `lib/` are not copied into the static `dist/` directory. Preview deployments do not record production data.

The shared total starts when tracking is first used; past playtime cannot be reconstructed. Reports can lag until a client's next batch arrives, and unavailable networks or abrupt browser termination can lose recent unreported time.

Turn off **Include this device in the total** on every device the owner uses. This preference is independent of game save exports. Excluded devices' previously recorded contributions are also omitted from the total. Re-enabling a device includes its stored contribution again.

Run `node --test tests/playtime.test.cjs tests/playtime-client.test.cjs` for endpoint, interval accounting, owner exclusion, retry, and browser lifecycle tests. Run the normal production build and production checks before releasing.
