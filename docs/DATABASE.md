# Database map
Apply server/sql in filename order. The migrations table and advisory lock serialize boot. Each deployment must retain all previous migration files.

|Table|Key and responsibilities|
|---|---|
|matches|room ID primary key, last sequence, due time, JSON state for active cycle and completed first innings|
|balls|match and seq primary key, delivery JSON, line, lease and tries. Pending index powers worker|
|fans|UUID, unique email, scrypt salt and digest, role|
|picks|match FK, fan FK, cycle, innings, ordinal primary key. Open, settled or void with points|
|attempts|indexed fan and timestamp for sliding limits|
|results|match and cycle, final snapshot and completion time|
|wicket_alerts|match and push endpoint, fan ID and subscription keys|
|chat|identity, room and fan FK, accepted text only|
|usage|date, provider attempts, reported tokens and reserved token estimates|
|commentary_choices|ball kind and the reusable caption style choice|

Every minute the simulator deletes balls and results older than the current and previous cycle for `demo` and `harbour`. Users, picks, leaderboard points, chat and non-repeating archives are retained. Monitor storage before a million events. The app stores batting and bowling aggregates in match JSON. Completed cycles within the retention window remain queryable.


See LEAGUE.md. Picks now include match in the primary key. Chat has a room index. Results use (match,cycle). The pending caption index uses event time. Migration defaults retain demo associations.
