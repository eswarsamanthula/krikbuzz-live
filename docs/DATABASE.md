# Database map
Apply server/sql in filename order. The migrations table and advisory lock serialize boot. Each deployment must retain all previous migration files.

|Table|Key and responsibilities|
|---|---|
|matches|demo primary key, last sequence, due time, JSON state for active cycle and completed first innings|
|balls|match and seq primary key, delivery JSON, line, lease and tries. Pending index powers worker|
|fans|UUID, unique email, scrypt salt and digest, role|
|picks|fan FK, cycle, innings, ordinal primary key. Open, settled or void with points|
|attempts|indexed fan and timestamp for sliding limits|
|chat|identity and fan FK, accepted text only|
|usage|date, provider attempts and reported tokens|

Single demo scope is intentional. New matches would need match keys in chat and picks. No automatic ball retention cutoff. Monitor storage before a million events. The app stores batting and bowling aggregates in match JSON. Completed cycle delivery records remain queryable.


See LEAGUE.md. Picks now include match in the primary key. Chat has a room index. Results use (match,cycle). The pending caption index uses event time. Migration defaults retain demo associations.
