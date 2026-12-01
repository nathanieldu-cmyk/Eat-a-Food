# Background player analytics

The game records anonymous usage in the background. There is no analytics section, counter, notification, or control in the game's Settings. The server stores the data; the assistant does not need to stay running. Ask for the game's stats later to retrieve a fresh report.

## Recorded metrics

- Cumulative focused, visible in-game playtime, including visible Auto Farm runs. Welcome/loading screens and hidden or unfocused tabs do not add playtime.
- Visits per day and per player, unique daily/weekly/monthly players, new versus returning players, engaged players, average active days, and average playtime per visit.
- Exact day-1, day-7, and day-30 return rates by first-visit cohort. A return day must finish before the player enters its denominator; immature cohorts have a null rate, not a misleading zero.
- Daily history and first-visit cohort sizes. Calendar days use America/Chicago, including daylight-saving changes.

A **player** means an anonymous browser ID, not a verified person. Different devices, private browsing, or cleared cookies may count separately. A **visit** starts when the game becomes focused and visible and the browser has had no observed activity for at least 30 minutes. Refreshing, reopening promptly, or using overlapping tabs does not create another visit. A visible welcome screen can count as a visit while contributing no playtime. Playtime is merged across tabs so it never counts the same browser's overlapping time twice.

The earlier cumulative-hours counter is preserved. Detailed visits, daily breakdowns, and retention begin when this upgrade is first used; earlier detailed activity cannot be reconstructed. Network failures or abrupt termination can lose recent unreported data. Reports can lag the client's roughly one-minute batches.

## Private reports and future requests

Run from this checkout:

```
python3 scripts/player-stats.py --days 30
```

The script retrieves the live report using the read-only report credential in `../.player-analytics-key` (outside the Git repository, owner-readable only). It never prints the key. `PLAYTIME_REPORT_KEY` or `EAF_ANALYTICS_KEY_FILE` can override its source. If this local credential is unavailable, an authorized project administrator can recover the application-specific `PLAYTIME_REPORT_KEY` through the connected Vercel project's encrypted environment settings; never print or commit it.

The endpoint is `/api/playtime?action=stats&days=30`, accepts 1–366 report days, requires `Authorization: Bearer <PLAYTIME_REPORT_KEY>`, and returns aggregate data only. Unauthorized requests get 401. Raw browser IDs, browser/session tokens, and individual activity records are never included in a report. The response includes metric definitions and both tracking start dates so later answers can distinguish unavailable history from actual zero activity.

## Storage and exclusions

`playtime.js` sends signed anonymous session observations and time intervals to `/api/playtime`. The Vercel Function stores private per-browser JSON in the existing connected Blob store, using conditional writes to handle concurrent tabs. No names, email addresses, IP addresses, save contents, or browsing history are stored by this feature. Reports read this same persistent store across deployments. Preview deployments do not record production data.

Required server environment: `BLOB_READ_WRITE_TOKEN`, stable `PLAYTIME_SIGNING_SECRET`, and `PLAYTIME_REPORT_KEY`. No server credentials are included in static assets. `api/` and `lib/` are not copied into `dist/`.

The owner's existing browser exclusion is retained in the signed browser record and `eatAFoodPlaytimeIncluded` device preference. Excluded browsers are omitted from all metrics, including their earlier contributions. Removing the Settings controls does not re-enable them. Exclusions stay independent of game save exports. The browser preference API remains compatible with the previous client release.

## Verification

Run `node --test tests/playtime.test.cjs tests/playtime-client.test.cjs tests/player-analytics.test.cjs` and the production build/checks. Coverage includes private reports, daily boundaries/DST, return-rate maturity, browser exclusions, background tabs, welcome visits, repeated visits, retries, and overlapping intervals.
