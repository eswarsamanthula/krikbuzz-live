# Twenty-minute practice
Use [62 technical questions](INTERVIEW_QUESTIONS.md) for random follow-ups. Speak from the running code. Do not use the official attempt for practice.

|Minutes|Open|Demonstrate and explain|
|---|---|---|
|0–2|web/main.tsx|Fictional match, latest score, next prediction. Identify pending AI honestly|
|2–5|shared/engine.ts, engine.test|Apply play to the wide, no-ball and six legal deliveries. Reconcile 14 runs, six legal balls and eight events|
|5–7|server/db.ts, feed.ts|Trace migrate, tx and tick. One row lock protects both append and projection. Rollback loses neither order nor points|
|7–10|server/hub.ts, web/connect.ts|Start from 100, deliver through 105 while 106 arrives. Point to last cursor and explain queue limits, disconnection and retry|
|10–12|server/picks.ts|Trace primary key, first-wide lock and update only open picks. Show the one settlement and ranking query|
|12–14|server/auth.ts and chat.ts|Explain hashing, sign-in, role check, per-fan lock and rejected content. Show fixture-only cases as tests|
|14–16|server/ai.ts and llm.ts|Compare one provider-selected intent with server-calculated facts. Explain lease expiry, validation failure and what is still pending|
|16–18|scripts/load.mjs|Explain the expected grid, missing rows, maximum and loopback limits. Describe the 50 MB burst at 100,000 fans|
|18–20|SECURITY_REPORT and AI_USAGE_LOG|Show actual test failure, correction, personal contribution, unsupported features and next release checks|

## Revision card
Sequence is a delivery identity. Legal count is cricket time. Committed state is durable. A socket is replaceable. Predictions and ticks share one lock. Repeated settlement cannot add points. The model picks a supported operation. Code controls numbers. Every scale claim needs a measurement.

Before signing the declaration, reproduce setup in a clean checkout. For each module change one fixture, predict the failure and explain the correction unaided. Review every generated line and disclose the assistance. No walkthrough was attempted.
