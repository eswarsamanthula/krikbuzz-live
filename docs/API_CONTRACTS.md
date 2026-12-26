# HTTP and raw WebSocket
Send JSON. Public calls need no token; Ask is public. Protected calls need Authorization Bearer with a signed login token: submitting or reading picks, posting chat, loading an insights brief and changing alerts. Admin simulation needs an admin bearer. Use demo for competition checks. All listed match IDs work. GET /api/matches/:id accepts an optional completed cycle query parameter. Match records include updated (last delivery time in Unix milliseconds) and waiting (true while a scheduled fixture is blocked by an earlier shared-team fixture, otherwise false). GET /api/results lists the most recent 100 results. The balls and leaderboard routes accept cycle. Ask accepts an optional completed cycle in its JSON body. The socket matchId and since parameters identify a room and its own exclusive cursor. The first listing remains demo.

|Method and path|Input|Result|
|---|---|---|
|GET /api/health|none|{"status":"ok"}|
|POST /api/auth/signup|email, password, name|token and user|
|POST /api/auth/login|email, password|token and user|
|GET /api/matches|none|matches with state, sequence, updated and waiting|
|GET /api/matches/:id/balls?since=<seq>|exclusive cursor, optional tail|balls ascending|
|GET /ws?matchId=<id>&since=<seq>|raw upgrade|JSON type ball, integer seq plus scoring fields. Separate chat and commentary frames|
|POST /api/matches/:id/predictions|innings, over, bucket, optional cycle|receipt. 0-5, 6-10 or 11+|
|GET /api/matches/:id/predictions|fan token|picks|
|GET /api/matches/:id/leaderboard|none|leaderboard|
|POST /api/matches/:id/chat|text|accepted message|
|GET /api/matches/:id/chat|none|latest 50 messages|
|POST /api/matches/:id/ask|question|answer, innings, seq|
|POST /api/matches/:id/simulate|admin bearer|make next tick due|
|GET /api/status|none|last commit observation, max interval, errors and stall flag|

400 invalid input, 401 missing login, 403 not admin, 404 unknown match, 409 duplicate or locked, 422 blocked content, 429 rate limited, 503 provider unavailable.


POST /api/matches/:id/insights requires a bearer token and JSON with innings (1 or 2) and optional completed cycle. It returns the snapshot sequence, three facts, the model-selected angle, a candidate delivery and cache flag. HTTP 429 signals another uncached brief is still running or the endpoint rate limit was reached. GET /api/matches/:id/alerts exposes a public VAPID key when configured. POST accepts an authenticated action of status, enable or disable and the browser subscription in device.


GET /api/real returns feeds with source, updated (Unix milliseconds or null), optional message and games. IDs use separate cs- and cd- prefixes. Match detail pages use the same normalized records. Empty or unavailable sources never fall back to league data.
