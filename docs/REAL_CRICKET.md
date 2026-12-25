# Real Cricket provider review

## Local setup

Run `npm ci`, then `npm run real:refresh` in the repository root. Restart the built server after code changes. Open `/#/real`. A refresh replaces the rolling archive. Older links can expire. The archive remains usable without any account. No match records are committed as application fixtures.

For personal, noncommercial development only, set CRICKETDATA_API_KEY in the ignored .env using a dedicated Lifetime Free account and restart the server. Do not use a paid token. Do not paste a key in chat. Leave blank if asked for billing information. Production ignores the token. Keep .local/real writable and private. Never serve it as static files.

## Cricsheet · active historical source

The [official recent downloads](https://cricsheet.org/downloads/) provide [JSON records](https://cricsheet.org/format/json/) in a ZIP archive, not a live API. No key, payment, subscription or cancellation is involved in downloading this file. No numeric download allowance or publication SLA was identified. The importer reserves one attempt per UTC half-day, outside the app. It retains the original archive including notices at .local/real.zip. The UI records the file retrieval time. Scores are derived by summing delivery and penalty runs, counting dismissals excluding retired hurt, and counting legal balls using the supplied over length. Miscounted overs can differ from an official scoreboard.

This product contains information from [Cricsheet](https://cricsheet.org/) made available under the [Open Data Commons Attribution License 1.0](https://opendatacommons.org/licenses/by/1-0/). Keep original notices, attribution and license with redistribution. See [licensing](https://cricsheet.org/licensing/). The repository software license does not cover third-party data.

## CricketData.org · optional delayed feed

[Pricing](https://cricketdata.org/pricing/) advertises Lifetime Free at $0 and 100 API hits daily, with data several minutes behind play. Free signup is offered separately from purchases. The provider lists instant cancellation of paid billing from the member area and no refunds. The verified free account showed a $0 active plan with 100 hits per day and a displayed validity date of 18 September 2029. Check the dashboard before relying on continued access.

The [cricScore endpoint](https://cricketdata.org/cricket-score-cricscore-ecricscore-api/) takes a server-side apikey and advertises fixtures, live games and results around a seven-day window on either side. Coverage depends on the response. No specific competition or detailed scorecard entitlement is guaranteed. The endpoint guide discusses website display, but the [general terms](https://cricketdata.org/terms-of-use/) limit use and redistribution and require purchased credits for commercial use. Obtain explicit permission before public use. No logos, raw feeds or provider keys are forwarded.

The server coalesces requests, caches successful responses for 30 minutes and writes exclusive UTC half-hour reservation files before network access. Maximum 48 attempts per UTC day per persistent directory, including failures. Use one server and a dedicated key. Deleting the cache, resetting the clock or using multiple independent directories defeats the shared budget. There is no automatic upgrade or retry loop. Errors hide stale live rows and preserve dated results. On 23 December 2026, cricScore returned 208 records (82 fixtures, 126 results, zero live). A separate one-time currentMatches check found no started, unfinished match among 25 records. The app only polls cricScore. Upcoming dates appear nearest first. No in-progress score was available for end-to-end verification. On 25 December 2026, the configured-key cache served 60 upcoming and 118 completed records while the provider response was unavailable or rate-limited, so live listings stayed paused and no live refresh was observed.

## Sportmonks · evaluated, not enabled

[Cricket documentation](https://docs.sportmonks.com/v2/cricket-api/our-api/introduction-to-our-api) describes an API token and a free subset including T20 internationals, CSA T20 Challenge and Big Bash. [Current cricket pricing](https://www.sportmonks.com/cricket-api/plans-pricing/) advertises 2,000 calls per hour per endpoint for paid packages, a 14-day trial and monthly cancellation. This is not a verified free cricket quota. Free access, precise delay and trial billing terms for those leagues were not established. [Redistribution guidance](https://www.sportmonks.com/integrity-support/) requires written approval for raw feed redistribution. No trial or subscription was started.
