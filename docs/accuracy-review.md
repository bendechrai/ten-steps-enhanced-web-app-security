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

## Step 1: no live demo yet

- A cross-origin read needs two origins. The stage serves everything from one, so a step 1 demo
  needs a second address (`localhost` and `127.0.0.1` locally, or a second domain when hosted).
  Until then step 1 is told on its slide, and the server test checks the headers.

## Step 1 and step 4: the content security policy

- Step 1 turns the policy on in **report-only** mode; step 4 **enforces** it. That is the order the
  step 1 AI beat recommends (try a generated policy in report-only first), and it keeps the step 4
  attack working until step 4's own fix.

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

## Step 6: session fixation

- Modern frameworks issue a new session at sign-in by default. Ticketbox reuses the old id to show
  why that default matters; the notes say "Ticketbox reuses", not "most apps reuse".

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

## The demos and the notes window

- The notes window shows the same demo, and both windows load the browser frames. A request can
  appear twice in "Behind the scenes", and in step 4 Eve's collector can receive the cookie twice.
  It does not change what the demo shows.
- People following on their own devices see the demo's header and inspector, with each browser
  frame replaced by "On the big screen": a follower's device never loads Ticketbox itself.
