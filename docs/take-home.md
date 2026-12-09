# Ten Key Steps for Enhanced Web App Security: the checklist

From Ben Dechrai's talk. Ordered by impact for effort: start at the top on Monday morning.
For each step: how AI can help, and what to check when it does.

## Monday

1. **Send security headers, and stop CORS \*.** Content-Security-Policy (report-only first),
   Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy, and an allow-list of
   origins instead of echoing whoever asks.
   *AI:* have an agent draft the policy from what the app really loads. *Check:* run it
   report-only for a week before enforcing it.
2. **Patch dependencies automatically, and gate the pipeline.** Automatic update pull requests,
   and a CI step that fails on a high-severity advisory.
   *AI:* triage which alerts reach your code. *Check:* the same gates run on every change,
   whoever or whatever wrote it.

## This sprint

3. **Validate input at the edge, and parameterise queries.** A schema for every input, and bound
   parameters for every query. *AI:* write schemas from your routes. *Check:* every attack
   payload becomes a test that fails before the fix.
4. **Encode output, and lock down the browser.** Encode by default, `HttpOnly` session cookies,
   and enforce the content security policy. *AI:* a security review on every pull request.
   *Check:* a person still approves the merge.
5. **Check access on every request, shadow APIs included.** Owner or role, on the server, every
   time; delete routes nobody uses. *AI:* list every route and who may call it. *Check:* diff
   that list against the routes you meant to have.
6. **Harden sign-in and sessions.** A new session id at sign-in, `SameSite=Lax`, then passkeys.
   *AI:* write the migration and its tests. *Check:* the tests sign in as each role and try every
   other role's pages.
7. **Keep secrets and sensitive data out of reach.** Push protection for secrets, a secrets
   manager, and the least personal data that does the job. *AI:* map where personal data flows.
   *Check:* no real secret in a prompt or a log.

## This quarter

8. **Treat your AI features as untrusted input and output.** The fewest tools the model needs,
   its output validated and encoded like user input, and evals for prompt injection in CI.
   (OWASP LLM01, LLM05, LLM06.)
9. **Rate-limit, and defend against bots and DDoS.** Limits per IP and per account on sensitive
   routes, an edge service in front, and token budgets on AI endpoints.
10. **Log, alert, and practise the response.** Log security events, alert on patterns, and
    rehearse who does what. *AI:* summarise the incident timeline. *Check:* logs hold no secrets
    or prompts.

## For your manager

- The average data breach costs **$4.99M** (IBM, Cost of a Data Breach Report 2026).
- **31%** of breaches now start with an exploited vulnerability, ahead of stolen credentials
  (Verizon, 2026 Data Breach Investigations Report).
- Steps 1 and 2 take a morning.

Every source, with links: [sources.md](sources.md). The demo app and the slides:
[the repository](https://github.com/bendechrai/ten-steps-enhanced-web-app-security).
