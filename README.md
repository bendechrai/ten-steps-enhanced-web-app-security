# Ten Key Steps for Enhanced Web App Security

Ben Dechrai's talk and its live demos in one repository. The slides are animated scenes that run
in the browser, and the demos are a real, deliberately vulnerable helpdesk ("Ticketbox") running
against a real server, on the same stage.

> Knowing the OWASP Top 10 does not tell you where to start on a codebase with no security
> headers, unvalidated input and CORS set to *. This is the prioritised checklist I wish I had:
> ten steps from preventing common vulnerabilities and hardening authentication to CI/CD security,
> DDoS defence and securing your AI features, with live demos of the attacks and the fixes in real
> code, ordered by impact for effort, so you leave with a plan for Monday morning.

The checklist and every source are in [docs/take-home.md](docs/take-home.md).

## Running it

### With Docker (recommended)

```bash
docker compose up -d --build
```

Then open http://localhost:5173. That is the whole talk: one container, one port, serving the
built presentation, Ticketbox (under `/tb`) and Eve's collector (under `/eve`).

The port is published on this machine only, because Ticketbox is vulnerable on purpose until
each step's fix is switched on. `TALK_PORT=8080 docker compose up -d` moves it to another port.

For hot reload while working on the talk:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

### Without Docker

Node 22.5 or later (Ticketbox uses the built-in `node:sqlite`).

```bash
npm install
npm run dev      # server on 4000, presentation on 5173
npm test         # every attack in the talk, with its fix off and on
npm run typecheck
```

## Presenting

The engine is the one from
[talk-rock-solid-encryption](https://github.com/bendechrai/talk-rock-solid-encryption): the
first browser to open the stage owns it, and only its devices (and those it lets in) can reach
the demos.

| Key | Does |
| --- | --- |
| Right, Space, clicker | Next step |
| Left | Previous step |
| O or Esc | Outline: every scene, grouped by act, with notes; pick one to go there |
| S | Notes window, with a pairing code for a phone |
| A | Show the audience a code to follow along |
| B | Blank the screen |
| F | Full screen |

The talk has two cuts, named after the slot: 45 minutes (the default) and 60 (`/?talk=60`, or "Talk
length" in the notes window). Each leaves five minutes for questions, so they run 40 and 55.
Both have live demos for steps 1, 3, 4 and 8; the 60-minute cut adds steps 5 and 9.
Step 1's demo needs a second address for the same server: open the stage at http://localhost:5173
and Eve's site uses http://127.0.0.1:5173. Hosted, set `TALK_ORIGIN` and `TALK_EVE_ORIGIN` to two
domains pointing at the service, and add both to `VITE_ALLOWED_HOSTS` if Vite serves it.
The step 8 demo's model is a stand-in written in code, so it needs no API key and costs nothing. Both are in
`presentation/src/scenes/index.tsx`, with the minutes planned for each act.

## Hosting it

The public copy runs on Railway, like the encryption talk: project `talk-secure-webapps`,
service `web`, built from this branch with the Dockerfile's `talk` stage. It deploys on every push.

| Setting | Value |
| --- | --- |
| Domains | `secure-webapps.talks.ben.sc` (the stage) and `free-prize.talks.ben.sc` (Eve's site), both on port 5173 |
| `TALK_ORIGIN` / `TALK_EVE_ORIGIN` | those two addresses, with `https://` |
| `TALK_STAGE_KEY` | the key the presenter types to take the stage (see Railway's variables) |
| `RAILWAY_DOCKERFILE_TARGET` | `talk` |
| `RAILWAY_RUN_UID` | `0`, so the app can write to the volume |
| Volume | mounted at `/data`, which keeps the presenter's devices across deploys |

## How it is laid out

| Folder | What is in it |
| --- | --- |
| `shared/src` | The ten steps (title, OWASP category, effort), shared by the slides and the server |
| `server/src/ticketbox` | Ticketbox: each hole sits behind one fix switch, so a demo can flip it live |
| `server/src/steps.test.ts` | Every attack in the talk: it must work with its fix off and fail with it on |
| `presentation/src/scenes` | The scenes: opening, the ten steps, the take-home, and the cuts |
| `presentation/src/demo/Ticketbox.tsx` | The demo scene: two browsers side by side, and what the server saw |
| `presentation/src/engine` | Deck, timeline, outline; copied from the encryption talk (see `docs/outline-mode.md`) |
| `presentation/audit` | Browser audits: legibility, layout, notes, screenshots, and the demos played through |

## Docs

- [docs/take-home.md](docs/take-home.md): the checklist the QR code on the last slide opens.
- [docs/sources.md](docs/sources.md): every number on a slide, and where it comes from.
- [docs/accuracy-review.md](docs/accuracy-review.md): where the demo simplifies, and why.
- [docs/outline-mode.md](docs/outline-mode.md): the outline view, and which commit it came from.
