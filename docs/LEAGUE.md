# Four Cities T20

All clubs, players and fixtures are fictional. Runs, dismissals and partnerships come from the reducer. The first listed side takes the simulated toss and bats first. There is no external feed.

## Browsing

The root and /#/home show the fixture directory. Search by room ID, team or player. Dates use the browser clock. A repeating room appears under today, scheduled fixtures use their start time and archived rounds use completion time. The featured card opens the live game. Results link to an immutable cycle. The Analysis tab charts runs by over and cumulative scoring rate. Expand an over to inspect deliveries. The Info tab lists the elevens and head-to-head record.

Team rankings use the latest 100 recorded results with two points for a win and one for a tie. Player totals use the same window. A match leaderboard instead scores fan predictions. My Predictions reads the latest 40 tickets per room. Fan chat belongs to the room across rounds.

## Storage and timing

Migrations 007 and 008 keep existing users and deliveries, assign legacy chat and tickets to demo and scope new tickets by match. Startup takes an advisory transaction lock. Three simulated historical games run through the same engine once. They have factual delivery logs without invented model output. Earlier demo cycles from before migration remain in balls, without retroactively created result snapshots.

Two repeaters run at different cadences. Demo targets 2.6 seconds, harbour 5.2 seconds plus polling. Three scheduled games begin 3, 24 and 48 hours after first fixture creation. Each finishes once. The secondary scheduler processes at most two due fixtures per pass. There is no public fixture creation endpoint. Results are saved with the last delivery. Each room has its own socket offset, prediction locks, standings and persisted line writes. A single AI worker leases one caption at a time and favors the newest eligible delivery across rooms. During high load an older backlog may wait.

## Reproducing checks

Use a private, disposable PostgreSQL test database named kriktest for npm run check. With the built local server and model running, run npx playwright test, node scripts/browser-local.mjs and node scripts/league-probe.mjs. The latter two create disposable users and require live local inference. Set LOCAL_PORT=4281 for the alternate local review server. To repeat the two-minute cohort set BASE_URL to the local origin, COHORTS to 50 and LOAD_MS to 120000 before running node scripts/load.mjs.
