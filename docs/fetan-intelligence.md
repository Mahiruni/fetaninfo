# FETAN Intelligence Engine

The new API is additive: `/api/fetan/intelligence/status` and `/api/fetan/intelligence/matches?date=YYYY-MM-DD&competition=PL`. Dates are UTC, within seven days of today. Filter by competition locally to share cached upstream responses. Source: football-data.org. Competition and live coverage depend on the subscribed entitlement. Free data may be delayed and incomplete.

Configure `FOOTBALL_DATA_TOKEN` server-side, then set `FETAN_AUTHORIZED_FEED=true` only after checking permitted distribution and attribution. Set `FETAN_LIVE_ENTITLEMENT=true` only for a verified live plan. Never expose the token. Display attribution and stale/delayed flags in clients. No invented scores, no scraping, and no automatic switching to unofficial endpoints.

Development can use process-local caching. Production now requires shared PostgreSQL caching: apply migrations/020_fetan_intelligence_cache.sql, set DATABASE_URL and FETAN_SHARED_CACHE=true, and use the trusted server database role. Shared refreshes use a transaction-scoped advisory lock, rolling eight-request/minute budget and 60-second cooldown after 429. A concurrent cold-cache refresh can return 503; it must never bypass the quota. Database errors fail closed. The CDN receives a 15-second cache directive on fresh public responses; stale responses are no-store. Cloudflare deployment/cache rules are not configured by this change. Validate migration and provider entitlements, test under concurrent instances, and smoke-test the live feed before enabling. Run `npm test` and `npm run build` before merge. Next: frontend integration, authorized standings/details, distributed cache, and Android/PWA performance verification.

## Tactical Vision
Set `FETAN_LINEUP_ENTITLEMENT=true` only when provider rights cover lineup data. The daily match request then includes documented X-Unfold-Lineups. Display provider formation schematically; never infer exact positions or ratings. The scoreboard strips detailed squad payloads. Cached records may lack lineups until the next refresh.

## Match Intelligence
Enable `FETAN_EVENTS_ENTITLEMENT=true` only after confirming permitted goals, bookings and substitutions data. Uses documented list unfolding headers. Statistics are read only when actually present in the daily payload; the match-detail documentation does not guarantee those fields in lists. No extra upstream calls, invented events, estimated ratings or assumed zero values. Detailed event/statistics payloads are removed from scoreboard responses. Missing data is explicitly indicated.

## Player Intelligence
The match detail response now contains player profiles derived from provider identifiers in reported squads and events. Contribution counts are observed events for this match, not official totals or ratings. No extra provider requests. Duplicate events are suppressed and ambiguous own-goal attribution is skipped. Career statistics and season appearances are not supplied by this implementation.
