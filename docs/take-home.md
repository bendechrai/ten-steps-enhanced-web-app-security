# Ten Key Steps for Enhanced Web App Security: the checklist

From Ben Dechrai's talk. Ordered by impact for effort: start at the top on Monday morning.
For each step: what to do, and how to check it holds.

## Monday

1. **Send security headers, and stop CORS \*.** Content-Security-Policy (report-only first),
   Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy, and an allow-list of
   origins instead of echoing whoever asks.
   *Check:* run the policy report-only for a week before enforcing it.
2. **Patch dependencies automatically, and gate the pipeline.** Automatic update pull requests,
   and a CI step that fails on a high-severity advisory.
   Lock down the pipeline as well: read-only permissions by default, and each action pinned to a
   commit, not a tag.
   *Check:* the same gates run on every change, whoever wrote it. When an `npm audit` advisory
   does not apply to you, record why and when to look again, and keep the gate on.

## This sprint

3. **Validate input at the edge, and parameterise queries.** A schema for every input, and bound
   parameters for every query. *Check:* every attack payload becomes a test that fails before
   the fix.
4. **Encode output, and lock down the browser.** Encode by default, `HttpOnly` session cookies,
   and enforce the content security policy. *Check:* one encoder for all user content, and
   review questions any raw HTML render.
5. **Check access on every request, shadow APIs included.** Owner or role, on the server, every
   time; delete routes nobody uses. *Check:* list every route and who may call it (a coding
   agent is good at this), and compare it with the routes you meant to have.
6. **Harden sign-in and sessions.** End the session on the server at sign-out, and every session
   when a password changes. `SameSite=Lax`, then passkeys. *Check:* a test copies the cookie,
   signs out, uses the copy, and is refused. The same after a password change.
7. **Keep secrets and sensitive data out of reach.** Push protection for secrets, a secrets
   manager, and the least personal data that does the job. *Check:* no real secret in the
   repository, a log, or a prompt.

## This quarter

8. **Treat your AI features as untrusted input and output.** The fewest tools the model needs,
   its output validated and encoded like user input, and evals for prompt injection in CI.
   (OWASP LLM01, LLM05, LLM06.) *Check:* the injection evals run in CI on every change to the
   prompt, the model or the tools, and fail the build if one gets through.
9. **Rate-limit, and defend against bots and DDoS.** Limits per IP and per account on sensitive
   routes, an edge service in front, and token budgets on AI endpoints. *Check:* run a script
   against sign-in and against an AI endpoint, and see it refused with a 429.
10. **Log, alert, and practise the response.** Log security events, alert on patterns, and
    rehearse who does what. *Check:* logs hold no secrets or prompts, and the response has been
    rehearsed once.

## For your manager

- **Are we secure?** Not yet, but these are the ten things to check.
- **What happens if we're not?** The average data breach costs **$4.99M** (IBM, Cost of a Data
  Breach Report 2026).
- **Where do we start?** Steps 1 and 2. **31%** of breaches start with an exploited vulnerability
  (Verizon, 2026 Data Breach Investigations Report).
- **What will it cost?** A morning for steps 1 and 2, then a few days for each step this sprint.

Every source, with links: [sources.md](sources.md). The demo app and the slides:
[the repository](https://github.com/bendechrai/ten-steps-enhanced-web-app-security).
