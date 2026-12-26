# Delivery verification on 26 December 2026

Production server timestamps covered 602.534 seconds. Of 211 consecutive gaps, 100 reached 3 seconds. Median 2.999 s, p95 3.034 s, maximum 3.838 s. A second overlapping window had 113 violations in 205 gaps.

Over 71.288 seconds including setup and replay, 50 live clients received all 1,150 messages in order without duplicates. Median 654 ms, p95 986 ms, p99 1,214 ms, max 1,225 ms measured from event time to receipt without clock correction. Reconnect caught up in 1,059 ms. A separate cursor check returned offsets 1 through 5 in order.

Patched local server with AI disabled, 66.828 seconds including setup and replay, 50 clients, 1,900 messages, zero losses, duplicates or ordering errors. Median 9 ms, p95 26 ms, p99 41 ms, max 73 ms. Longest ball gap 1,812 ms. Replay 67 ms. Repeat both thresholds on Render before claiming a pass.

# Local measurement • 21 Dec 2026
Run node scripts/load.mjs with service running. Windows, Node 24.18, PostgreSQL 17, i5-1334U, 16 GB, local loopback, no active LLM. Precommit event timestamp to receipt in the same machine clock domain. 20 consecutive live events per cohort on the stage 6 backend. Each duration includes connection setup and a tail wait. Recovery requests the five most recent events on a new connection.

|Clients|Duration ms|Receipts|P50 ms|P95|P99|Max|Recovery ms|Largest observed event interval ms|
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|1|55299|20|63|109|109|109|20|2648|
|10|55450|200|17|141|142|142|21|2658|
|50|55538|1000|66|114|116|117|45|2654|
|100|55705|2000|131|139|143|145|79|2650|

Zero missing, repeated or out-of-order receipts in each cohort. Server process at end 14.88 CPU seconds and 94,261,248 bytes working set. These are cumulative CPU and endpoint memory, not peaks. No host-level network simulation or soak. /api/status tracks actual maximum post-commit gap for the current process. Event timestamps above are taken before commit. Do not extrapolate to public infrastructure. Repeat against release deployment with synchronized clocks.

The initial headless Chromium run observed score visibility 786 ms after navigation started. This includes test overhead and is a single local sample.


## Local inference enabled, December 21

Windows, i5-1334U, 16 GB, two inference threads. COHORTS=50 LOAD_MS=180000 node scripts/load.mjs. Across sequences 1003 through 1070, all 3400 WebSocket receipts arrived once in order. Median 98 ms, p95 130 ms, p99 132 ms, maximum 134 ms. Replay of five through the high cursor took 30 ms. Maximum sampled delivery interval 2705 ms. All 68 lines later verified in PostgreSQL. This measures fan-out separately from inference.

Over 182 seconds including historical backfill and a concurrent probe, llama-server used 294.72 CPU seconds (1.62 logical CPUs) and Node used 7.81 (0.043 CPUs). Process lifetime peak working sets were 563 MiB and 132 MiB respectively. PostgreSQL and OS excluded. Prefer a sustained 4 vCPU, 8 GiB host for validation. Benchmark before accepting a burstable or 2 vCPU VM. No public latency or long-term CPU conclusion.

Real isolated probe means/maxima in ms were 1942/2267 commentary, 1570/2241 intent and 1227/1421 moderation. The 20 calls reported 2391 tokens. Small samples on a shared CPU. See LOCAL_AI.md.


Multi-match run on the local review copy with two live rooms and the previous app sharing the same machine. Demo sequences 1414 to 1459, 50 clients, 121462 ms, 2300 receipts, no omissions, duplicates or reordering. Median 74 ms, p95 126 ms, p99 156 ms, maximum 164 ms. Replay 38 ms. Maximum sampled interval 2712 ms. One timed-out caption was recovered with the revised lease ordering. All 46 lines were verified later. The earlier single-room maximum was 134 ms under a different workload. No causal or production inference.

## December 22 local release

Windows on an i5-1334U with 16 GB RAM, Node 24, PostgreSQL 17 and Qwen Q5_K_M with two CPU threads. Two rooms were active, with 50 clients on demo. The test batches included browser and AI probes. These samples are not public measurements or a long-duration capacity forecast.

| Sample | Before compact caption output | Final release after restart |
| --- | ---: | ---: |
| Measured client span | 181744 ms | 121251 ms |
| Receipts | 3350 / 3350 | 2250 / 2250 |
| Median / p95 / p99 / max in ms | 82 / 153 / 242 / 248 | 68 / 129 / 133 / 147 |
| Replay through high cursor | 105 ms | 36 ms |
| Maximum sampled ball gap | 2765 ms | 2701 ms |
| Eligible queue at endpoints | 218 to 196 | 206 to 119 |

No gaps, duplicate receipts or reordering within either window. Demo sequences 1763 through 1807 all had saved captions at the follow-up read. The queue includes imported older deliveries and excludes intentionally uncaptioned historical seed games. There was a planned process restart between runs. The two windows have different overlapping workloads.

Over the final 121.82-second resource interval, llama-server used 149.12 CPU seconds (1.22 logical cores) and Node used 10.55 (0.087 cores). Lifetime peak working sets were 503.7 MiB and 143.6 MiB respectively. PostgreSQL and OS are excluded from those process measurements. PostgreSQL database size rose from 10677395 to 10767507 bytes (+88 KiB) while 69 deliveries were added across rooms and old captions were filled. Allocated pages, indexes, chat and test users also affect this delta.

Real local provider probe means / maxima in ms were 222 / 389 for six captions, 644 / 1017 for nine intents and 666 / 838 for five moderation decisions. During the load window, browser timings for successful requests including UI overhead were 3958 ms for a brief, 3353 ms for an archived report, 82 ms for its cache hit and 2554 ms for a first innings summary. These exclude any delay waiting for an idle window. Prefer 4 sustained vCPUs and 8 GiB for Linux validation. Cost and student eligibility remain separate deployment checks.
