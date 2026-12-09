# FETAN Intelligence Engine

The new API is additive: `/api/fetan/intelligence/status` and `/api/fetan/intelligence/matches?date=YYYY-MM-DD&competition=PL`. Dates are UTC, within seven days of today. Filter by competition locally to share cached upstream responses. Source: football-data.org. Competition and live coverage depend on the subscribed entitlement. Free data may be delayed and incomplete.

Configure `FOOTBALL_DATA_TOKEN` server-side, then set `FETAN_AUTHORIZED_FEED=true` only after checking permitted distribution and attribution. Set `FETAN_LIVE_ENTITLEMENT=true` only for a verified live plan. Never expose the token. Display attribution and stale/delayed flags in clients. No invented scores, no scraping, and no automatic switching to unofficial endpoints.

The cache, rate budget (8/minute), and request coalescing are process-local. Before multi-instance production enablement, implement distributed caching/throttling across instances, validate actual provider entitlements and perform live smoke tests. Run `npm test` and `npm run build` before merge. Next: frontend integration, authorized standings/details, distributed cache, and Android/PWA performance verification.
