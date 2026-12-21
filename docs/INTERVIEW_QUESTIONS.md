# Technical practice questions

### 1. How does replay work?

The client sends its last contiguous sequence. The hub reads later rows in order, in pages of 64.

### 2. What if a ball arrives during replay?

The same reader continues past its last queued row. A later query picks up the new commit.

### 3. Why persist before sending?

A reconnect can always reread a visible ball.

### 4. How are duplicate frames handled?

The browser drops sequence numbers at or below its applied cursor.

### 5. What happens on a gap?

The browser closes and reconnects from the prior contiguous sequence.

### 6. Why raw ws?

The grader expects a standard upgrade and plain JSON frames. Socket.IO adds framing.

### 7. How are silent peers found?

A ping every 15 seconds requires a pong before the next check.

### 8. What protects slow readers?

Buffered byte thresholds pause or terminate a congested connection.

### 9. Why polling?

It avoids depending on transient notifications. It costs recurring database reads.

### 10. How are reads shared?

A poll maps equal client cursors to one query promise.

### 11. What is the first likely scaling limit?

Egress and socket memory. A 500-byte event times 100,000 is 50 MB in one burst.

### 12. How would you scale out?

Separate gateways, encode once per gateway, share cached tails and use Redis hints with database reconciliation.

### 13. Why PostgreSQL?

Locks, unique keys and transactions enforce ordering and single awards.

### 14. What does a tick lock?

The demo match row. Competing timers check due time again after acquiring it.

### 15. What if the transaction aborts?

The sequence, ball, state and any settlement all roll back.

### 16. What survives restart?

Committed history and state survive. Socket and in-memory metrics reset.

### 17. Why no standalone database sequence?

Transactional counters avoid gaps from rolled-back inserts.

### 18. How are migrations ordered?

Sorted filenames under an advisory transaction lock, with applied names tracked.

### 19. What is the score projection?

The current JSON state on the match row used for quick snapshots.

### 20. Why retain balls separately?

History and recovery require individual ordered deliveries.

### 21. How do overs work?

Divide legal balls by six and append the remainder after the dot.

### 22. Do wides advance the over?

No. They still increment the delivery sequence and add an extra.

### 23. What about no-balls?

One penalty plus supported runs off the bat and a free hit.

### 24. How do free hits work?

A wide preserves the flag. The next legal delivery consumes it and suppresses the simulated wicket.

### 25. How is strike rotated?

Swap ends for odd completed runs and again at the end of six legal balls.

### 26. Why can two swaps cancel?

A single on the final ball moves the striker and the change of ends moves them again.

### 27. What ends an innings?

Ten wickets, 120 legal balls or reaching the target.

### 28. How is a tie recognized?

Completed chase exactly one below target.

### 29. How is current rate calculated?

Six times team runs divided by legal balls, with undefined displayed separately.

### 30. What is deterministic here?

For a given state and shot, play returns the same result. Random draws are outside the reducer.

### 31. Why fictional teams?

The data is simulated and carries no claim of live professional coverage.

### 32. How is a pick unique?

The primary key includes fan, cycle, innings and over in the single demo match.

### 33. Can a wide lock predictions?

Yes, every delivery creates the over entry.

### 34. What closes the pick race?

The pick and simulator serialize under the same match lock.

### 35. How are points computed?

Bucket distance 0, 1 or 2 maps to 10, 3 or 0.

### 36. Why no duplicate award?

Settlement updates open rows only and standings sum stored points.

### 37. What happens to incomplete overs?

They are void, including unopened targets at innings end.

### 38. How is a tie in rank broken?

Exact hits then stable fan UUID after total points.

### 39. How are passwords stored?

Salted scrypt digests. Login compares fixed-length buffers in constant time.

### 40. How do tokens expire?

Signed bearer tokens expire after 12 hours.

### 41. Why check roles again?

A database role change must affect existing sessions.

### 42. Can signup request admin?

No. The insert omits role and the database defaults to fan.

### 43. Where is the browser token?

React memory. Reloading the page signs out.

### 44. How is chat limited?

Lock the fan, remove expired attempts, reject the sixth within ten seconds.

### 45. Why count rejected chat?

Abusive attempts consume resources too.

### 46. How is moderation enforced?

Only an allow verdict reaches the insert and broadcast.

### 47. What if AI is unreachable?

Chat and Ask return retryable failure. Commentary remains pending.

### 48. How do you prevent fabricated statistics?

The model selects a fixed intent. Code renders facts from a saved snapshot.

### 49. Can a model run SQL?

No. It receives text and a constrained output schema only.

### 50. How is question freshness represented?

The answer includes the innings and snapshot sequence.

### 51. How is commentary bounded?

The model selects among server-generated factual lines for one ball. This limits its expressiveness.

### 52. Why does commentary not stall scoring?

An independent worker leases pending rows after commit.

### 53. What happens after a worker crash?

The lease expires and another attempt can claim the row.

### 54. Can the provider be called twice?

Yes after ambiguous failures. A conditional write allows one saved line.

### 55. How is usage limited?

A database counter reserves daily calls before sending requests.

### 56. How did you test 50 clients?

Connected raw sockets, tracked each sequence and compared all receipts to the expected range.

### 57. What did you measure?

The local 50-client run delivered 1,000 receipts with 117 ms maximum and zero ordering errors.

### 58. Why does local success not prove public latency?

WAN, TLS, proxy buffering, contention and clock differences change results.

### 59. What did AI tools contribute?

Codex generated code, tests, documentation and reviews. The participant must verify and understand the result.

### 60. What failed during development?

Vitest initially searched the frontend root. A security test also exposed plugin ordering.

### 61. How would you release safely?

Run tests, scan history, back up data, deploy a verified SHA and smoke-test the public URL.

### 62. What is still unverified?

Live model behavior, public hosting, operating costs, restoration and optional scale features.
