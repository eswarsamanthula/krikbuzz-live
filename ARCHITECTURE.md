# Krikbuzz Live architecture
One Fastify process serves React, REST, a raw ws hub and supervised asynchronous work. One PostgreSQL database holds the authoritative state.

```mermaid
flowchart LR
 Browser -->|HTTPS| Fastify
 Fastify --> DB[(PostgreSQL)]
 Clock --> Reducer --> DB
 DB --> Reader -->|WSS| Browser
 DB --> Worker --> Model[Local llama.cpp or configured Groq]
 Model --> Worker --> DB
 Fastify -->|moderation and intent| Model
```

## Production

Render runs the Node.js service, serves the React build and upgrades WebSockets on the same origin. The server connects directly to Supabase PostgreSQL through its pooler. Migration 012 enables row-level security on the eleven application tables. No browser policies are granted. The backend uses the table owner role, so authorization remains the responsibility of the API. Groq handles hosted inference. Local llama.cpp is an alternative for development.

## Delivery and replay
```mermaid
sequenceDiagram
 participant C as Browser
 participant H as Socket reader
 participant P as PostgreSQL
 C->>H: since=100
 H->>P: ordered rows after 100
 P-->>H: 101 through 105
 Note over P: tick commits 106 during replay
 H-->>C: 101 through 105
 H->>P: ordered rows after 105
 P-->>H: 106
 H-->>C: 106
```

The server serializes polls every 120 ms and shares one 64-row page per distinct match and cursor per poll. Each socket advances its own queued offset. Clients discard duplicates and reconnect with exponential jitter from the last contiguous delivery on gaps. A heartbeat detects dead peers. Bounded send queues can drop a slow connection. No notification race exists because every read uses committed rows. The client displays the selected cycle, reconciles totals from snapshots and never treats a chat or AI patch as a ball.

## Writes
A 500 ms timer checks the due slot. A locked match row serializes concurrent writers. The engine applies one draw, records an immutable scoring event and updates the score projection and next due time in the same transaction. A later line can enrich the event JSON. Delivery numbers never reset. Each new match cycle gets fresh totals.

Predictions take the same lock and verify the next unopened over. The match, fan, cycle, innings and over key prevents duplicate picks. A completed over settles open picks only. End of innings voids remaining incomplete targets. Standings aggregate points on demand and the browser refreshes after balls.

## AI, roles and trade-offs
Scrypt and expiring bearer tokens guard fan actions. Server-side role lookup protects simulation. Only accepted chat persists. The provider selects a typed statistic or a constrained commentary line. The server controls names and numbers. An interrupted worker can reclaim an unsaved delivery after the lease expires. A failed model call or invalid choice instead saves a factual fallback immediately. Validation and constrained language limit creative variation.

The data model and indexes are in [DATABASE.md](docs/DATABASE.md). Polling trades predictable extra reads for simple recovery. The current chat and AI broadcasts are process-local. To scale, add gateways with Redis wakeups, preserve SQL replay, cache common tails and budget at least 50 MB of egress per 100,000 fans at 500 bytes per frame. The first actual limit depends on networking and memory. No scale-out claim is made.

## PostgreSQL persistence

```mermaid
erDiagram
    MATCHES ||--o{ BALLS : records
    MATCHES ||--o{ RESULTS : archives
    MATCHES ||--o{ PICKS : settles
    MATCHES ||--o{ CHAT : scopes
    FANS ||--o{ PICKS : makes
    FANS ||--o{ CHAT : sends
    FANS ||--o{ ATTEMPTS : limits
```

## Multi-match simulation

```mermaid
flowchart TD
    Demo[Demo timer] --> Lock
    Secondary[Secondary timer] --> Due[Up to two due fixtures] --> Lock
    Lock[Lock selected match row] --> Check{Due and playable?}
    Check -->|Yes| Play[Apply one delivery]
    Check -->|No| Skip[Skip tick]
    Play --> Tx[Store ball and state, settle picks, archive result if final]
    Tx --> Commit[Commit before fan-out]
```

## Commentary generation

```mermaid
flowchart LR
    Pending[Eligible ball] --> Lease[Claim with a 30 second lease]
    Lease --> Cache{Choice cached for delivery kind?}
    Cache -->|Yes| AI[Render model selection]
    Cache -->|No| Choice[Groq selects a factual variant]
    Choice --> Valid{Validated?}
    Valid -->|Yes| AI
    AI --> Save[Save line and source together]
    Save --> Patch[Send commentary patch to room]
    Valid -->|No or unavailable| Fallback[Render first factual option]
    Fallback --> Save
```

The ball JSON and WebSocket commentary patch carry `lineSource`. Only `ai` earns the AI badge, including reused model choices. A `fallback` line is a deterministic factual update and never seeds the model cache. Older lines with no source stay unlabelled. Text alone cannot establish provenance.


## Optional work

The authenticated insights route reads the requested cycle and its deliveries through a fixed sequence. It defers new work when recent captions are outstanding, allows one uncached request per process at a time and enforces a four-second gap. It keeps at most 160 entries, keyed by match, cycle, innings, completed over, completion state and result. A brief may trail live play within the same over. There is no preemption of inference already in flight.

After a committed wicket the simulator schedules notification delivery separately. Subscription data is stored in wicket_alerts. A network-first service worker saves the static shell and selected public GET responses. Private endpoints and bearer-authenticated requests bypass it.


## Separate real-data path

The hash route /#/real reads GET /api/real. Providers return a common Feed with its source, last retrieval, messages and normalized games. Cricsheet is imported offline by a separate process. CricketData is fetched on demand only when a key is configured locally. Server files under .local/real are independent of PostgreSQL. No provider runs inside the scoring loop, socket reader, AI worker or migration transaction. The service worker excludes /api/real. See [provider notes](docs/REAL_CRICKET.md).
