/**
 * One scene per step: the hole, the fix, and the AI beat (where AI helps with this step, and
 * what to check when it does). A running checklist along the bottom shows how far the talk has
 * come, so the audience always knows where they are in the ten.
 *
 * The fix on each slide is the code Ticketbox's switch runs (server/src/ticketbox), shortened to
 * what fits at 40 pixels. Keep the two in step.
 */
import type { ReactNode } from 'react';
import { ACTS, STEPS, type Act, type Step } from '@ticketbox/shared';
import { CodeCard } from '../art/html.tsx';
import { show } from '../engine/motion.ts';
import type { Scene } from '../engine/types.ts';
import { sectionTitle } from './sectionTitle.tsx';
import './steps.css';

/** The ten steps along the bottom of the slide: ticked once done, outlined while current. */
export function Checklist({ current }: { current: number }) {
  return (
    <ol className="checklist" aria-label={`Step ${current} of 10`}>
      {STEPS.map((step) => (
        <li key={step.number} className={step.number < current ? 'done' : step.number === current ? 'now' : undefined}>
          {step.number < current ? '✓' : step.number}
        </li>
      ))}
    </ol>
  );
}

interface Telling {
  /** The hole, in one line, as it is in Ticketbox. */
  hole: string;
  /** The fix, as a few lines of code. */
  fix: ReactNode;
  /** What to check when AI helped write the fix. For step 8, what to check about the AI feature. */
  check: string;
  /** Speaker notes: the opening, after the fix appears, and after the AI beat appears. */
  notes: [string, string, string];
}

const TELLING: Record<number, Telling> = {
  1: {
    hole: 'No security headers, and CORS that lets any site read the API with the user’s cookies',
    fix: (
      <>
        <span className="hl">Content-Security-Policy</span>: default-src 'self'{'\n'}
        <span className="hl">Strict-Transport-Security</span>: max-age=63072000{'\n'}
        X-Content-Type-Options: nosniff{'\n'}
        Access-Control-Allow-Origin: <span className="hl">an allow-list</span>
      </>
    ),
    check: 'Run the new policy report-only for a week before you enforce it',
    notes: [
      'Step 1: headers and CORS. Remember the curl output from the start. Star does not even work once cookies are involved, so the code that "fixed" CORS echoes back whatever origin asked, with credentials. Any site your user visits can read their tickets. Let me show you.',
      'The fix is configuration: an allow-list of origins, and the headers browsers already know how to enforce. HSTS, nosniff, a referrer policy, and a content security policy. Minutes of work.',
      'Where AI helps: have an agent read what the app really loads, scripts, fonts, images, and draft the policy. Then run it report-only first, because a policy that breaks checkout gets turned off and never turned back on. We will switch it to enforcing in step 4.',
    ],
  },
  2: {
    hole: 'Dependencies with known bugs being exploited, and nothing that would notice',
    fix: (
      <>
        <span className="dim"># .github/dependabot.yml</span>{'\n'}
        - package-ecosystem: npm{'\n'}
        {'  '}schedule: {'{'} interval: daily {'}'}{'\n'}
        <span className="dim"># and in CI, on every pull request</span>{'\n'}
        <span className="hl">npm audit --audit-level=high</span>
      </>
    ),
    check: 'The same gates run on every change, whoever or whatever wrote it',
    notes: [
      'Step 2: dependencies. Remember the 31 percent: exploited vulnerabilities are now the top way in, and most of the code you ship is code you did not write.',
      'Turn on automatic update pull requests, and make the pipeline fail on a high-severity advisory. An hour, and it keeps working while you sleep.',
      'AI is good at the triage: which of these forty alerts actually reaches our code? And here is the check: code an assistant wrote goes through the same gates as code a person wrote. Tests, audit, review. Nothing gets a pass because it looks confident.',
    ],
  },
  3: {
    hole: 'The search box builds SQL out of whatever it is given',
    fix: (
      <>
        <span className="hl">const Search = z.object({'{'} q: z.string().max(60) {'}'})</span>;{'\n'}
        const {'{'} q {'}'} = Search.parse(query);{'\n'}
        db.query(<span className="hl">'… WHERE subject LIKE ?'</span>, `%${'{'}q{'}'}%`);
      </>
    ),
    check: 'Turn every attack from the demo into a test that must fail first',
    notes: [
      'Step 3: input. On to act two. The search box in Ticketbox takes what you type and puts it straight into a SQL string. Let me show you.',
      'Two fixes, and you want both. Validate at the edge: a schema that says what a search is. And bind parameters, so input can never become SQL, whatever slips past the schema.',
      'An agent will happily write schemas for every route from the code you already have. The check is the tests: take the payload I just used, and every one like it, and make them tests that fail before the fix and pass after. Then you know the fix is real, not just plausible.',
    ],
  },
  4: {
    hole: 'Comments go into the page as HTML, and staff open every ticket',
    fix: (
      <>
        <span className="hl">escapeHtml</span>(comment.body){'\n'}
        Set-Cookie: tb_session=…; <span className="hl">HttpOnly</span>{'\n'}
        Content-Security-Policy: script-src <span className="hl">'self'</span>
      </>
    ),
    check: 'An AI review on every pull request, and a human who approves it',
    notes: [
      'Step 4: output. Same app, different hole. Comments are rendered as HTML. And the people who read every ticket are the staff, the accounts with the most access.',
      'Three layers. Encode output by default, so a comment is text. Mark the session cookie HttpOnly, so a script cannot read it even if one gets in. And now enforce the content security policy from step 1, so an inline script does not run at all.',
      'This is where an AI reviewer on pull requests earns its keep: it is good at spotting a raw HTML render. But it is a reviewer, not the approver. A person still owns the merge.',
    ],
  },
  5: {
    hole: 'Any signed-in user can open any ticket, and an old export has no check at all',
    fix: (
      <>
        if (ticket.ownerId !== me.id <span className="hl">&amp;&amp; me.role !== 'staff'</span>){'\n'}
        {'  '}return notFound();{'\n'}
        <span className="dim">// and delete /api/v0/export</span>
      </>
    ),
    check: 'Diff the list of routes an agent finds against the ones you meant to have',
    notes: [
      'Step 5: access control. Number one on the OWASP list, and the easiest to miss in review, because the code that is missing is the bug. Eve is a customer. Let us see what Eve can read.',
      'Check on every request, on the server, that this user may see this thing. Return not found rather than forbidden, so you do not confirm it exists. And the export route that nobody remembers: delete it.',
      'Here an agent is great at the boring, thorough part: list every route, what it returns, and who is allowed to call it. You compare that with what you meant. The route you did not know about is the one that gets you.',
    ],
  },
  6: {
    hole: 'Signing in keeps a session id someone else chose',
    fix: (
      <>
        <span className="hl">const sid = randomBytes(32)</span>;  <span className="dim">// new at sign-in</span>{'\n'}
        Set-Cookie: …; HttpOnly; Secure; <span className="hl">SameSite=Lax</span>{'\n'}
        <span className="dim">// then: passkeys, and limits on sign-in</span>
      </>
    ),
    check: 'Have the tests sign in as each role, and try each other role’s pages',
    notes: [
      'Step 6: sign-in and sessions. Ticketbox reuses whatever session id the browser already had when you sign in. If Eve can plant one, she shares your session the moment you log in.',
      'Issue a new session id at sign-in. SameSite Lax on the cookie. And when you have the time: passkeys, which take phishing off the table for sign-in.',
      'Most of this is configuration in whatever auth library you use, and AI writes good migrations and tests for it. Make the tests sign in as every role and poke at every other role’s pages.',
    ],
  },
  7: {
    hole: 'Keys in the repository, and card details where anyone with the database can read them',
    fix: (
      <>
        git push  <span className="dim">→</span>  <span className="hl">secret scanning blocks it</span>{'\n'}
        process.env.PAYMENT_KEY  <span className="dim">// from a secrets manager</span>{'\n'}
        store <span className="hl">only the last four digits</span>
      </>
    ),
    check: 'Never paste a real secret into a prompt; scan prompts and logs too',
    notes: [
      'Step 7: secrets and sensitive data. Every codebase I inherit has a key in its history somewhere. And data you do not need is data you can leak.',
      'Turn on push protection for secrets. Load keys from a secrets manager. Keep the smallest amount of personal data that does the job: the last four digits, not the card.',
      'AI is good at mapping where personal data flows through a codebase. And the new place secrets leak is prompts and logs: treat both as places a secret must never go.',
    ],
  },
  8: {
    hole: 'The helpdesk assistant reads tickets that anyone can write',
    fix: (
      <>
        tools: [<span className="hl">readTicket</span>]  <span className="dim">// not refund()</span>{'\n'}
        output <span className="dim">→</span> <span className="hl">schema</span> <span className="dim">→</span> escape  <span className="dim">// never raw HTML</span>{'\n'}
        <span className="hl">evals</span>: injection cases, in CI
      </>
    ),
    check: 'Treat what the model reads, and what it writes, as untrusted',
    notes: [
      'Step 8, act three: your AI features. Ticketbox has an assistant that drafts replies to tickets. The ticket is written by a customer. So the customer, or Eve, is writing part of the prompt. I will show you in a moment.',
      'Three rules. Give it the fewest tools it needs: it can read a ticket, it cannot issue a refund. Treat its output like user input: validate it against a schema and encode it, never render it raw. And write evals: a set of injection attempts that run in CI, like any other test.',
      'This is the same lesson as steps 3 and 4, one layer up. Prompt injection is injection. Unsafe output handling is XSS. The model is not the security boundary: your code around it is.',
    ],
  },
  9: {
    hole: 'Nothing stops a script trying a million passwords, or a million prompts',
    fix: (
      <>
        <span className="hl">rateLimit</span>({'{'} window: '1m', max: 10, key: ip {'}'}){'\n'}
        maxTokens: 1024; <span className="hl">a daily budget per user</span>
      </>
    ),
    check: 'Limits on AI endpoints protect the bill as well as the service',
    notes: [
      'Step 9: rate limits, bots and DDoS. Sign-in, password reset, search, anything that sends an email. A script will find them.',
      'Limit per IP and per account on the expensive and sensitive routes, and put the whole site behind a CDN or edge service that can absorb a flood. Your provider almost certainly has one.',
      'And now that AI endpoints cost money per request, a limit is also a budget. Cap tokens per request and per user per day, or someone else gets to spend your money.',
    ],
  },
  10: {
    hole: 'When it happens, nobody would know',
    fix: (
      <>
        log.warn(<span className="hl">'access_denied'</span>, {'{'} userId, ticketId {'}'}){'\n'}
        <span className="hl">alert</span> when denials pass 20 a minute{'\n'}
        <span className="dim">// and rehearse who does what</span>
      </>
    ),
    check: 'Use AI to summarise the timeline; keep secrets and prompts out of the logs',
    notes: [
      'Step 10: logs and response. Everything so far makes an attack less likely. This one is for the day it happens anyway.',
      'Log security events, not just errors: denied access, failed sign-ins, the validation failures from step 3. Alert on the patterns. And practise once: who gets woken up, and what do they do first.',
      'AI is very good at turning a pile of logs into a timeline when you are tired and under pressure. Which is one more reason your logs must not hold secrets, or the prompts from step 8.',
    ],
  },
};

function StepView({ step }: { step: Step }) {
  const telling = TELLING[step.number];
  const isAi = step.fix === 'ai';
  return (
    <>
      <header className="step-head">
        <span className="step-number">{step.number}</span>
        <div>
          <h1>{step.title}</h1>
          <p className="step-tags">
            <span>{step.owasp}</span>
            <span>Takes: {step.takes}</span>
          </p>
        </div>
      </header>
      <p className="step-hole"><b>The hole:</b> {telling.hole}</p>
      <CodeCard id={`step-${step.number}-fix`} left={80} top={540} hidden>{telling.fix}</CodeCard>
      <aside className={isAi ? 'step-ai step-ai-check' : 'step-ai'} id={`step-${step.number}-ai`} style={{ opacity: 0 }}>
        <h2>{isAi ? 'Where AI needs checks' : 'How AI helps'}</h2>
        <p>{step.ai}</p>
        <p className="step-ai-then"><b>Check:</b> {telling.check}</p>
      </aside>
      <Checklist current={step.number} />
    </>
  );
}

function stepScene(step: Step): Scene {
  const [opening, afterFix, afterAi] = TELLING[step.number].notes;
  return {
    id: `step-${step.number}`,
    title: `Step ${step.number}: ${step.title}`,
    notes: opening,
    View: () => <StepView step={step} />,
    steps: [
      { notes: afterFix, build: (tl) => { show(tl, `#step-${step.number}-fix`); } },
      { notes: afterAi, build: (tl) => { show(tl, `#step-${step.number}-ai`); } },
    ],
  };
}

export const stepScenes: Record<number, Scene> = Object.fromEntries(STEPS.map((step) => [step.number, stepScene(step)]));

const ACT_NOTES: Record<Act, string> = {
  1: 'Act one: lock the doors. Two steps that are mostly configuration, for Monday morning.',
  2: 'Act two: fix the code. This is where the demos are: the same app, attacked, then fixed, then attacked again.',
  3: 'Act three: watch the new doors. The AI features you are adding, the bots that will find them, and knowing when something goes wrong.',
};

export const actTitles: Record<Act, Scene> = Object.fromEntries(
  ([1, 2, 3] as Act[]).map((act) => [
    act,
    sectionTitle(`act-${act}`, `Act ${act}: ${ACTS[act]}`, <>Act {act}: <em>{ACTS[act]}</em></>, ACT_NOTES[act]),
  ]),
) as Record<Act, Scene>;
