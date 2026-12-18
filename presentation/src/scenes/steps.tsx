/**
 * One scene per step: the hole, the fix, and how to check the fix holds. AI comes up only where
 * it belongs to the step (step 8 is about it). A running checklist along the bottom shows how far
 * the talk has come, so the audience always knows where they are in the ten.
 *
 * The fix on each slide is the code Ticketbox's switch runs (server/src/ticketbox), shortened to
 * what fits at 40 pixels. Keep the two in step.
 *
 * Two scenes sit just before the step they introduce: the race to patch (before step 2) and the
 * AI breach figure (before step 8). They are not steps, so they are exported on their own and
 * placed by scenes/index.tsx.
 */
import type { ReactNode } from 'react';
import { ACTS, STEPS, type Act, type Step } from '@ticketbox/shared';
import { CodeCard, SceneTitle } from '../art/html.tsx';
import { show } from '@talk/engine';
import { Stat } from './stat.tsx';
import type { Scene } from '@talk/engine';
import { sectionTitle } from '@talk/engine';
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
  /** How to know the fix holds, shown in the panel beside the code. */
  check: string;
  /** Step 8 only: the rules for an AI feature, shown above its check. */
  rules?: string;
  /** Speaker notes: the opening, after the fix appears, and after the check appears. */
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
    check: 'Run the policy report-only for a week, then enforce it',
    notes: [
      'Step 1: headers and CORS. Remember the curl output from the start. Star does not even work once cookies are involved, so the code that "fixed" CORS echoes back whatever origin asked, with credentials. Any site your user visits can read their tickets. Let me show you.',
      'The fix is configuration: an allow-list of origins, and the headers browsers already know how to enforce. HSTS, nosniff, a referrer policy, and a content security policy. Minutes of work.',
      'Before you enforce a content security policy, run it report-only for a week and read the reports, because a policy that breaks checkout gets turned off and never turned back on. We will switch it to enforcing in step 4.',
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
    check: 'The same gates run on every change, whoever wrote it',
    notes: [
      'So, step 2. Remember the 31 percent from the start: exploited vulnerabilities are now the top way in, and most of the code you ship is code you did not write.',
      'Turn on automatic update pull requests, and make the pipeline fail on a high-severity advisory. An hour, and it keeps working while you sleep.',
      'And make the gate apply to everything: every change goes through the same tests, audit and review, whoever wrote it. Nothing gets a pass because it looks finished.',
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
      'Then take the payload I just used, and every one like it, and make them tests that fail before the fix and pass after. Then you know the fix is real, not just plausible.',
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
    check: 'One encoder for all user content, and the policy now enforced',
    notes: [
      'Step 4: output. Same app, different hole. Comments are rendered as HTML. And the people who read every ticket are the staff, the accounts with the most access.',
      'Three layers. Encode output by default, so a comment is text. Mark the session cookie HttpOnly, so a script cannot read it even if one gets in. And now enforce the content security policy from step 1, so an inline script does not run at all.',
      'Make encoding the default, not something each developer has to remember: one place that renders user content, and a review rule that questions any raw HTML render.',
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
    check: 'List every route and who may call it, then compare with what you meant',
    notes: [
      'Step 5: access control. Number one on the OWASP list, and the easiest to miss in review, because the code that is missing is the bug. Eve is a customer. Let us see what Eve can read.',
      'Check on every request, on the server, that this user may see this thing. Return not found rather than forbidden, so you do not confirm it exists. And the export route that nobody remembers: delete it.',
      'This is a good job for a coding agent: the boring, thorough part, listing every route, what it returns and who may call it. You compare that list with what you meant. The route you did not know about is the one that gets you.',
    ],
  },
  6: {
    hole: 'Signing out clears the cookie, but a stolen copy of the session still works',
    fix: (
      <>
        <span className="hl">sessions.delete(sid)</span>  <span className="dim">// at sign-out</span>{'\n'}
        <span className="dim">// and all of them, on a new password</span>{'\n'}
        Set-Cookie: …; <span className="hl">SameSite=Lax</span>{'\n'}
        <span className="dim">// then: passkeys</span>
      </>
    ),
    check: 'In a test: copy the cookie, sign out, use the copy, and expect to be refused',
    notes: [
      'Step 6: sign-in and sessions. Remember the cookie Eve took from Sam in step 4. Sam signs out at the end of the day. Ticketbox clears the cookie in Sam\'s browser and forgets to end the session on the server, so Eve\'s copy still works tomorrow. Ask the same about a password change in your own app.',
      'End the session on the server at sign-out. When someone changes their password, end every session they have, because that is what people do when they think someone is in their account. SameSite Lax on the cookie. And when you have the time: passkeys, which take phishing off the table for sign-in.',
      'Your auth library may do some of this already, so check rather than assume. The test is short: sign in, keep a copy of the cookie, sign out, and use the copy. If you get a page back, you have this hole. Do the same with a password change.',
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
    check: 'No real secret in the repository, a log, or a prompt',
    notes: [
      'Step 7: secrets and sensitive data. Every codebase I inherit has a key in its history somewhere. And data you do not need is data you can leak.',
      'Turn on push protection for secrets. Load keys from a secrets manager. Keep the smallest amount of personal data that does the job: the last four digits, not the card.',
      'And if you are building AI features, prompts are a new place secrets leak. Treat prompts and logs like the repository: places a secret must never go.',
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
    rules: 'Prompt injection, output handling, least-privilege tools, and evals in CI',
    notes: [
      'Step 8: your AI features. Ticketbox has an assistant that drafts replies to tickets. The ticket is written by a customer. So the customer, or Eve, is writing part of the prompt. I will show you in a moment.',
      'Three rules. Give it the fewest tools it needs: it can read a ticket, it cannot issue a refund. Treat its output like user input: validate it against a schema and encode it, never render it raw. And write evals: a set of injection attempts that run in CI, like any other test.',
      'This is the same lesson as steps 3 and 4, one layer up. Prompt injection is injection. Unsafe output handling is XSS. The model is not the security boundary: your code around it is.',
    ],
  },
  9: {
    hole: 'Nothing stops a script trying a million passwords, or a million prompts',
    fix: (
      <>
        <span className="hl">rateLimit</span>({'{'} window: '1m', max: 10,{'\n'}
        {'  '}keys: [ip, account] {'}'}){'\n'}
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
    check: 'No secrets or prompts in the logs, and the response rehearsed once',
    notes: [
      'Step 10: logs and response. Everything so far makes an attack less likely. This one is for the day it happens anyway.',
      'Log security events, not just errors: denied access, failed sign-ins, the validation failures from step 3. Alert on the patterns. And practise once: who gets woken up, and what do they do first.',
      'And watch what you log. Your logs must not hold secrets, or the prompts from step 8, because the logs are what everyone reads during an incident.',
    ],
  },
};

function StepView({ step }: { step: Step }) {
  const telling = TELLING[step.number];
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
      <aside className={telling.rules ? 'step-check step-check-ai' : 'step-check'} id={`step-${step.number}-check`} style={{ opacity: 0 }}>
        <h2>{telling.rules ? 'Where AI needs checks' : 'Check'}</h2>
        {telling.rules && <p>{telling.rules}</p>}
        <p className={telling.rules ? 'step-check-then' : undefined}>{telling.rules && <b>Check: </b>}{telling.check}</p>
      </aside>
      <Checklist current={step.number} />
    </>
  );
}

function stepScene(step: Step): Scene {
  const [opening, afterFix, afterCheck] = TELLING[step.number].notes;
  return {
    id: `step-${step.number}`,
    title: `Step ${step.number}: ${step.title}`,
    notes: opening,
    View: () => <StepView step={step} />,
    steps: [
      { notes: afterFix, build: (tl) => { show(tl, `#step-${step.number}-fix`); } },
      { notes: afterCheck, build: (tl) => { show(tl, `#step-${step.number}-check`); } },
    ],
  };
}

export const stepScenes: Record<number, Scene> = Object.fromEntries(STEPS.map((step) => [step.number, stepScene(step)]));

// ---------------------------------------------------------------------------------------------
// Two figures that open a step
// ---------------------------------------------------------------------------------------------

function RaceView() {
  return (
    <>
      <SceneTitle>Who gets there first?</SceneTitle>
      <div className="race">
        <Stat
          id="race-them"
          className="race-row race-them"
          figure="&minus;7 days"
          says={<>On average, attackers exploit a bug an estimated week <em>before</em> a fix is out</>}
          source="Mandiant, M-Trends 2026"
        />
        <Stat
          id="race-us"
          className="race-row race-us"
          figure="43 days"
          says="is the median time to fix one we know is being exploited. Only 26% were fully fixed in 2025"
          source="Verizon, Data Breach Investigations Report 2026"
          hidden
        />
      </div>
    </>
  );
}

/** Played straight before step 2, so its opening note is what introduces the step. */
export const raceScene: Scene = {
  id: 'race-to-patch',
  title: 'Who gets there first?',
  notes:
    'On to step 2, dependencies, and the question that makes it urgent: how much time do we have? Mandiant measures the time from a fix being published to the first attack. Their estimate has gone negative: on average, attackers are exploiting bugs a week before the vendor has a patch.',
  View: RaceView,
  steps: [
    {
      notes:
        'And us? For the bugs we know are being exploited right now, the median time to fix is 43 days, and only about a quarter were fully fixed last year. That gap is why updating your dependencies is a Monday job, not a quarterly one.',
      build: (tl) => { show(tl, '#race-us'); },
    },
  ],
};

function AiDoorView() {
  return (
    <>
      <SceneTitle>Your AI features are a <em>door in</em></SceneTitle>
      <div className="stats">
        <Stat
          id="ai-breach"
          figure="20%+"
          says="of organisations had a breach of their own AI models or apps"
          source="IBM, Cost of a Data Breach Report 2026"
        />
      </div>
    </>
  );
}

/** Played straight after the act 3 title and before step 8, so its note leads into the step. */
export const aiDoorScene: Scene = {
  id: 'ai-door',
  title: 'Your AI features are a door in',
  notes:
    'Act three starts with where most of us are right now: we are adding AI features. More than one organisation in five has already had a breach of an AI model or an AI app of their own. That is a new door, and step 8 is about it.',
  View: AiDoorView,
  steps: [],
};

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
