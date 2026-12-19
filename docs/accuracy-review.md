# Accuracy review

Where the demo simplifies real life, or the narration could mislead, in talk order. Each entry
says what the slide or demo shows, what is true, and what was done about it.

## The hook: "CORS set to *"

- **What the hook shows:** `access-control-allow-origin: *`.
- **What is true:** a literal `*` cannot be used with credentials; browsers refuse to share a
  response that carries cookies with `*`. So an app that "just set CORS to *" either has an API
  nobody can read cross-site with cookies, or (the usual next move when that breaks something)
  echoes back whatever `Origin` asked, with `Access-Control-Allow-Credentials: true`. That second
  one is the real hole.
- **What Ticketbox does:** the vulnerable mode echoes the origin with credentials, and the step 1
  notes say so. The hook keeps `*` because it is what people recognise, and step 1 explains the
  difference.

## Step 1: Eve's site is the same server on a second address

- A cross-origin read needs two origins. Locally the stage is `http://localhost:5173` and Eve's
  site is `http://127.0.0.1:5173`: one server, but different sites to the browser. Hosted, two
  domains point at the one service (`TALK_ORIGIN` and `TALK_EVE_ORIGIN`). Open the stage at
  `localhost`, not `127.0.0.1`, or Eve's site has nowhere else to live.
- **Third-party cookies:** the attack needs Alice's browser to send her Ticketbox cookie on a
  request from another site. Chrome still does by default; Safari, and Chrome with third-party
  cookies blocked, do not. That is true of the real attack as well, and it is part of why step 6
  sets `SameSite=Lax`. Present from Chrome with default settings.
- **Hosted, the two origins are the same site:** `secure-webapps.talks.ben.sc` and
  `free-prize.talks.ben.sc` share the registrable domain `ben.sc`, so the browser counts Eve's
  request as same-site. Third-party cookie blocking does not apply, and `SameSite=Lax` would not
  stop it either. CORS still does, because the origins differ, and CORS is what step 1 is about.
  Do not claim on stage that step 6's `SameSite` fix would have stopped this exact demo.
- In the talk, Eve's page sits in a frame inside the stage. In real life it would be its own tab.
  To the browser it is a cross-site request either way.
- **The collector:** Eve's page hands what it read to the stage with `postMessage`, and the stage
  files it in Eve's collector. In real life her page would send it to her own server. The stage
  forwards it because a cross-site request cannot carry the presenter's device cookie, and the
  server only lets the presenter's devices into the demos.
- **The gate:** that same device check would stop Eve's site reading the tickets at all. So the
  server lets one request through without it: `GET /tb/a|b/api/tickets` from Eve's origin. Without
  Alice's session cookie, which only exists on the stage, it answers 401.

## Step 1 and step 4: the content security policy

- Step 1 turns the policy on in **report-only** mode; step 4 **enforces** it. That is the order the
  step 1 check recommends (run the policy report-only for a week first), and it keeps the step 4
  attack working until step 4's own fix.

## Before step 2: "minus 7 days" and patching

- Mandiant's estimate means the average exploited bug is attacked before its patch exists, so
  patching faster cannot help with those. The notes say so: patching closes the 43-day gap, and the
  other steps are for the time when there is no patch.

## Step 3: how Eve knows what to type

- The bypass names customer 3, which is Eve. She does not need to know that: `' OR 1=1 --` gives
  the same list. Her own ticket is in it either way, because the first half of the query still
  finds it. The version on stage says more plainly what she is after: other people's tickets.
- The second attack names the `users` table and its columns. A real attacker guesses common names,
  or asks the database for them through the same hole. The demo skips that part.
- What stops both attacks is the bound parameter. Each is under 60 characters, so the schema would
  let it through; the notes and the code pop-up call it a second layer.

## Step 4: the stolen cookie

- **SameSite:** the vulnerable session cookie is `SameSite=None; Secure`, which a cross-site
  attack needs. Step 6 changes it to `Lax`.
- **Eve's collector is on the same origin** (`/eve/collect`), because the talk is hosted on one
  port. In real life it would be Eve's own server. The CSP's `img-src 'self'` would not stop this
  same-origin image; what stops the attack in step 4 is output encoding, `HttpOnly`, and the
  enforced `script-src 'self'`, which blocks the inline `onerror` handler.

## Step 5: "not found" rather than "forbidden"

- Returning 404 for someone else's ticket avoids confirming that it exists. It is a sensible
  default, not a rule: say "rather than" on stage, not "never 403".

## Step 6: a session that survives sign-out

- Ticketbox keeps its sessions on the server, so ending one is a single delete. Apps that use signed
  tokens (JWTs) have nothing to delete: they need short lifetimes, or a list of revoked tokens.
- The notes point back to the cookie stolen in step 4. By step 6 that hole is closed, but a session
  can be copied in other ways: malware, a shared computer, a log. That is why this fix still matters.
- Ticketbox has no change-password page, so ending every session on a new password is on the slide
  as advice. The switch and the test cover sign-out only.

## Step 8: the assistant's model is a stand-in

- The demo's model is a few lines of code (`server/src/ticketbox/assistant.ts`) that always follow
  planted instructions in the ticket. A real model may or may not follow them on a given day; the
  notes say so, and say the code around the model has to be safe either way. It costs nothing and
  needs no network.
- The tools, the schema, the escaping and the refusal are real code, and they are what the switch
  changes. The fixed prompt also fences off the customer's text, but the stand-in ignores that on
  purpose: the notes say prompts help and are not a control.
- The leak uses an image in the draft. Eve's collector shares Ticketbox's origin, so the strict
  policy from step 4 lets it load. A collector on Eve's own domain would be blocked by that
  policy; the refund would still happen, which is why the demo shows both.
- `server/src/assistant.eval.test.ts` holds the evals: six injection attempts that must leave no
  refund, no other customer's data and no live HTML in the draft. With a real model, the same
  cases would run against it on every prompt or model change.

## Step 9: a thousand guesses

- Eve's script runs inside the talk's server, so the guesses do not cross a network and the time on
  screen is faster than a real attack from one machine. Each is still a complete sign-in request
  through the same route, SQL and limit as one typed into the page.
- The list is made up, with Alice's password planted near the end. Real lists are far longer.
- The passwords are compared as plain text here. A slow password hash would also slow the script
  down, and a real app needs one as well as the limit.
- **Which address to count:** the script names its own address in `X-Forwarded-For`, so the limit
  has one to count. A real app must take the address from its own proxy: a caller who can choose
  that header can dodge a limit that trusts it.
- **Counting by account has a cost:** while Eve is guessing, Alice cannot sign in either. Real
  services soften that with a short window, a delay, or a second check in place of a refusal.

## The demos and the notes window

- The notes window shows the same demo, and both windows load the browser frames. A request can
  appear twice in "Behind the scenes", and in step 4 Eve's collector can receive the cookie twice.
  It does not change what the demo shows.
- People following on their own devices see the demo's header and inspector, with each browser
  frame replaced by "On the big screen": a follower's device never loads Ticketbox itself.
