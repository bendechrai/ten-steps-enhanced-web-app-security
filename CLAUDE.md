# Ten Key Steps for Enhanced Web App Security

Ben Dechrai's conference talk and its live demos, as one browser-based asset. See `README.md` for
how to run it and how the code is laid out. Built on the engine of
`bendechrai/talk-rock-solid-encryption`; keep the two engines in step (see `docs/outline-mode.md`).

## Definition of done

The same five tests as the encryption talk, adapted to this one.

1. **Readable from the back of the room.** Everything on every slide, and in the demos (Ticketbox's
   own pages included), is at least 40 stage pixels. Checked by
   `npm run audit:legibility -w presentation` with the presentation running. Nothing runs off a slide
   or overlaps: `npm run audit:layout -w presentation`.
2. **Diagrams follow the narration.** Each step's `notes` records what Ben says at that click.
   `npm run audit:notes -w presentation` prints them in click order and fails if one is missing.
   There is no reference recording of this version yet.
3. **Technically accurate.** What the slides show is correct. Where the demo simplifies, or the
   narration could mislead, it is written down in `docs/accuracy-review.md`, in talk order. Every
   number on a slide names its source on the slide and is listed in `docs/sources.md`.
4. **The demos do what the notes say.** `npm test` runs every attack against the server with its
   fix off and on; `npm run audit:demos -w presentation` plays the demos on the stage.
5. **The audience can see behind the scenes.** Each demo's "Behind the scenes" shows the requests,
   the SQL as it ran, and what reached Eve's collector.

## Rules for scenes

- The stage is 1920x1080. Use the sizes in `type` (`presentation/src/theme.ts`).
- The cast: Alice (a customer), Sam (helpdesk staff), Eve (the attacker). Each owns one colour and
  one shape. No gendered pronouns in on-screen text.
- Red (`--open`) is a hole that is open; green (`--fixed`) is a fix that is on.
- Show the attack before the fix: a step with a demo is the hole (`step-N`), the demo (`demo-N`),
  then the fix (`fix-N`). Introduce the people in a demo on the slide before it.
- A step is one click. Advance one idea per step, in the order Ben says it.
- Every figure on screen names its source on screen, at 40 pixels or more.
- AI in this talk: only where it belongs to a step, woven into that step (step 8 is about it).
  No "how AI helps" panel on every step: Ben says that reads as AI marketing, which conference
  audiences dislike. Frame the risks as things
  developers must check and guard (prompt injection, output handling, evals), not as claims that
  AI tools fail.
- Do not mention vulnerabilities or issues that AI models have found in encryption or
  cryptographic code, anywhere: slides, notes, stats, docs or examples of how AI helps.
- The step 8 demo's model is a stand-in, and the slides and notes say so. Never present it as
  Claude or any named model.
- UK spelling, and no em-dashes, in slides, notes and docs.

## Rules for Ticketbox

- Each hole is behind one switch in `server/src/ticketbox/fixes.ts`, named after its step.
- Keep each fix short and next to the code it replaces: the step slides show it as the fix.
- Every attack used on stage has a test in `server/src/steps.test.ts` that runs it with the fix
  off and on. Change the attack, change the test.
