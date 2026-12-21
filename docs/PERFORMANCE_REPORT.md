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
