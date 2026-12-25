# Security review
Production dependency audit returned zero known vulnerabilities on Dec 21. scripts/scan.mjs checks changed text and Git history against key patterns and rejects private env and key filenames before manual pushes. Pattern matching has blind spots. Review staged content and enable host secret scanning before public release.

- Scrypt uses 32 MiB, three passes, independent salts and timing-safe comparison. JWT lifetime is 12 hours. Protected calls re-read roles. Tokens remain in component memory. Refresh signs out. No immediate token revocation except deleting the account or rotating the key.
- Public scores, socket and standings. No cross-origin API grant. Browser socket origin checked against ORIGIN. Nonbrowser clients may omit Origin. Fastify rate limits login attempts. Chat attempts use a fan row lock. Keep proxy IP handling restricted to a trusted reverse proxy.
- Parameterized SQL and typed Ask with no model-supplied SQL. Chat passes as plain React text. No raw request logs. Model requests contain message text or public fixture facts. Do not enter private information.
- Operator provisions admins only by promoting a verified account with `npm run admin -- verified@example.org` or updating its UUID in a private DB console. No public admin login. Use least-privilege runtime roles with separate migration ownership in production. Local development owner is not a suitable production identity.
- Residual risks include full-history REST memory demand, socket churn, malicious registrations, upstream model errors, log and backup retention and single-host failure. Add edge limits and rehearse restoration before release.


December 22 review · npm audit reported zero known vulnerabilities. Push endpoints and subscription keys are private. The app limits destinations to configured browser vendor hosts and uses a separate protected VAPID key. Cache tests check that auth, chat, picks, Ask, brief and alert paths are absent. These checks do not constitute a penetration test.
