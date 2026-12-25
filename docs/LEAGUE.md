# Krikbuzz T20 League

All clubs, players and fixtures are fictional. Six clubs compete: the four original sides plus Surat Swifts and Indore Arrows for the scheduled fixtures. Runs, dismissals and partnerships come from the reducer. The first listed side takes the simulated toss and bats first. There is no external feed.

## Browsing

The root and /#/home show the fixture directory. Search by room ID, team or player. Dates use the browser clock. A repeating room appears under today, scheduled fixtures use their start time and archived rounds use completion time. The featured card opens the live game. Results link to an immutable cycle. The match centre syncs live cards through one socket per fixture and shows the last confirmed update time. Each new round keeps the previous result one tap away with a scorecard link. The Analysis tab charts runs by over and cumulative scoring rate. Expand an over to inspect deliveries. The Info tab lists the elevens and head-to-head record. Phones use a bottom dock with Home, Matches, Schedule, Results and a More sheet.

Team rankings use the latest 100 recorded results with two points for a win and one for a tie. Player totals use the same window. A match leaderboard instead scores fan predictions. My Predictions reads the latest 40 tickets per room. Fan chat belongs to the room across rounds.

## Storage and timing

Migrations 007 and 008 keep existing users and deliveries, assign legacy chat and tickets to demo and scope new tickets by match. Migration 010 aligns unstarted scheduled fixtures with Surat Swifts and Indore Arrows while preserving played deliveries and lineups. Startup takes an advisory transaction lock. Three simulated historical games run through the same engine once. They have factual delivery logs without invented model output. Earlier demo cycles from before migration remain in balls, without retroactively created result snapshots.

Two repeaters run at different cadences. Demo targets 2.1 seconds, harbour 5.2 seconds plus polling. Three initial scheduled fixtures (summit, return, finale) begin 3, 24 and 48 hours after first fixture creation. After that the schedule keeps three future fixtures queued, starting three hours after an empty window and then daily, with Surat Swifts and Indore Arrows alternating home side. A transaction lock and shared-team check make a scheduled fixture wait while an earlier shared-team fixture is unfinished; the API reports this as waiting. Each scheduled fixture finishes once and is then replaced in the window. The secondary scheduler processes at most two due fixtures per pass. There is no public fixture creation endpoint. Results are saved with the last delivery. Each room has its own socket offset, prediction locks, standings and persisted line writes. A single AI worker leases one caption at a time and favors the newest eligible delivery across rooms. Local commentary takes the single inference slot ahead of waiting interactive work, and a bounded queue rejects excess non-urgent requests. During high load an older backlog may wait.

## Reproducing checks

Use a private, disposable PostgreSQL test database named kriktest for npm run check. With the built local server and model running, run npx playwright test, node scripts/browser-local.mjs and node scripts/league-probe.mjs. The latter two create disposable users and require live local inference. Set LOCAL_PORT=4281 for the alternate local review server. To repeat the two-minute cohort set BASE_URL to the local origin, COHORTS to 50 and LOAD_MS to 120000 before running node scripts/load.mjs.


## Statistics and favorites

Net run rate is six times total runs scored divided by legal balls faced minus six times runs conceded divided by legal balls bowled. All-out innings use 120 balls. Teams sort on points, then NRR. Form shows up to five recent results, newest first. Player cards show batting totals, highest score, recent scores and bowling figures within the same 100-result window.

During a chase the browser runs 1,000 simulated finishes from the current runs, wickets, legal ball count and free-hit flag. A fixed xorshift32 seed of 71797 feeds the engine draw distribution. Each trial ends at the target, ten wickets or 120 legal balls. The estimate is the fraction reaching the target. Ties are excluded from wins. This is a simulation estimate with no historical team-strength calibration.

Stars persist in localStorage on the current origin. Team stars also surface matching games under Favorites. A repeating room link follows the live game. Share an archived result to pin a completed round.
