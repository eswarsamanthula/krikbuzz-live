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
