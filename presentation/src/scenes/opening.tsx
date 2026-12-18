/**
 * The opening: title, the hook, two numbers to take to a manager (what a breach costs, and how
 * they get in), who Ben is, and the plan.
 *
 * The hook is the abstract's own situation: you have inherited an app with no security headers,
 * unvalidated input and CORS set to *, and someone is about to ask whether it is safe. The
 * numbers that follow are the ones to answer them with. Every figure on screen names its source
 * at a size the back row can read; docs/sources.md has the links. The two later numbers each sit
 * at the start of the step they belong to (scenes/steps.tsx).
 */
import { ACTS, STEPS, type Act } from '@ticketbox/shared';
import { Character, Lock } from '../art/index.tsx';
import { Icon, SceneTitle } from '../art/html.tsx';
import { Svg } from '@talk/engine';
import { pop, pulse, show } from '@talk/engine';
import { Stat } from './stat.tsx';
import type { Scene } from '@talk/engine';
import { color } from '../theme.ts';
import './opening.css';

// ---------------------------------------------------------------------------------------------
// Title
// ---------------------------------------------------------------------------------------------

function TitleView() {
  return (
    <>
      <Svg>
        <Character who="eve" x={1360} y={150} scale={1.4} />
        <Lock x={1440} y={640} scale={2.2} open />
      </Svg>
      <div className="opening-title">
        <h1>Ten Key Steps<br />for Enhanced<br /><em>Web App</em><br />Security</h1>
        <p>Ben Dechrai<span>@bendechrai</span></p>
      </div>
    </>
  );
}

const title: Scene = {
  id: 'open-title',
  title: 'Ten Key Steps for Enhanced Web App Security',
  notes: 'Welcome. Do not introduce yourself yet: go straight to the hook.',
  View: TitleView,
  steps: [],
};

// ---------------------------------------------------------------------------------------------
// The hook: it's Monday, and this app is now yours
// ---------------------------------------------------------------------------------------------

const MISSING = ['Content-Security-Policy', 'Strict-Transport-Security', 'X-Content-Type-Options', 'Referrer-Policy'];
const QUESTIONS = ['Are we secure?', 'What happens if we’re not?', 'Where do we start?', 'What will it cost?'];

function HookView() {
  return (
    <>
      <SceneTitle>It&rsquo;s Monday, and this app is now <em>yours</em></SceneTitle>
      <pre className="hook-headers" id="hook-headers">
        <span className="dim">$ curl -I https://ticketbox.example</span>{'\n'}
        HTTP/2 200{'\n'}
        <span className="bad" id="hook-cors">access-control-allow-origin: *</span>{'\n'}
        server: nginx{'\n'}
        set-cookie: session=8f3a…
      </pre>
      <ul className="hook-missing" id="hook-missing" style={{ opacity: 0 }}>
        <li className="hook-missing-head">Not sent:</li>
        {MISSING.map((name) => <li key={name}>{name}</li>)}
      </ul>
      <ol className="hook-questions">
        {QUESTIONS.map((question, index) => (
          <li key={question} id={`hook-q${index}`} style={{ opacity: 0 }}>{question}</li>
        ))}
      </ol>
    </>
  );
}

const hook: Scene = {
  id: 'open-hook',
  title: 'It’s Monday, and this app is now yours',
  notes:
    'It is Monday morning. You have just inherited this app: a helpdesk called Ticketbox. The person who wrote it has left. You run curl against it, and this is what comes back.',
  View: HookView,
  steps: [
    {
      notes:
        'CORS set to star. No content security policy, no HSTS, nothing. And you already know from the code review that the search box takes whatever you type and nobody validates it. You know the OWASP Top 10. It does not tell you where to start.',
      build: (tl) => {
        pulse(tl, '#hook-cors');
        show(tl, '#hook-missing', '>0.1');
      },
    },
    {
      notes:
        'And then your manager, or your client, walks over with four questions. Are we secure? What happens if we are not? Where do we start? What will it cost? By the end of this talk you will have an answer to each, and a plan for Monday morning.',
      build: (tl) => {
        QUESTIONS.forEach((_, index) => show(tl, `#hook-q${index}`, index === 0 ? undefined : '>-0.1', 0.35));
      },
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// The numbers, for when someone asks "what happens if we're not?" and "how do they get in?"
// ---------------------------------------------------------------------------------------------

function CostView() {
  return (
    <>
      <SceneTitle>What happens if we&rsquo;re not?</SceneTitle>
      <div className="stats">
        <Stat id="cost-average" figure="$4.99M" says="The average cost of a data breach, worldwide" source="IBM, Cost of a Data Breach Report 2026" />
        <Stat id="cost-ai" figure="1 in 4" says="malicious breaches now use AI, and those cost about $6M each" source="IBM, Cost of a Data Breach Report 2026" hidden />
      </div>
    </>
  );
}

const cost: Scene = {
  id: 'open-cost',
  title: 'What happens if we’re not? The cost',
  notes:
    'First question your manager will ask: what does it cost if we get this wrong? IBM\'s report this year puts the average breach at just under five million US dollars. That is the number to bring to a budget conversation.',
  View: CostView,
  steps: [
    {
      notes:
        'And attackers have AI too. One in four malicious breaches in IBM\'s data now involve AI on the attacker\'s side: better phishing, faster recon. Those cost about six million each.',
      build: (tl) => { pop(tl, '#cost-ai'); },
    },
  ],
};

function DoorView() {
  return (
    <>
      <SceneTitle>How do they get in?</SceneTitle>
      <div className="stats">
        <Stat
          id="door-exploit"
          figure="31%"
          says="of breaches start with an exploited vulnerability: now the most common way in, ahead of stolen passwords"
          source="Verizon, Data Breach Investigations Report 2026"
        />
      </div>
    </>
  );
}

const door: Scene = {
  id: 'open-door',
  title: 'How do they get in?',
  notes:
    'Second: how do they get in? The top answer in Verizon\'s report used to be stolen credentials. This year it is exploiting a vulnerability: about a third of breaches. That is a bug in code someone like us shipped, or a library we depend on.',
  View: DoorView,
  steps: [],
};

// ---------------------------------------------------------------------------------------------
// A bit about me
// ---------------------------------------------------------------------------------------------

const BIO = [
  { age: '12', art: 'bio-coding', did: 'Coding' },
  { age: '15', art: 'bio-breaking', did: 'Breaking software' },
  { age: '18', art: 'bio-advocating', did: 'Advocating for security and privacy' },
  { age: '25', art: 'bio-events', did: 'Running tech events' },
  { age: '40', art: 'bio-fire', did: 'Set my hair on fire at a tech festival' },
];

function BioView() {
  return (
    <>
      <SceneTitle>A bit about me</SceneTitle>
      <div className="opening-bio-head">age</div>
      <ol className="opening-bio">
        {BIO.map((row) => (
          <li key={row.age}>
            <Icon name={row.art} size={96} tint={color.text} />
            <span className="opening-bio-age">{row.age}</span>
            {row.did}
          </li>
        ))}
      </ol>
      <figure className="opening-bio-photo">
        <img src={`${import.meta.env.BASE_URL}images/speaker.jpg`} alt="Ben Dechrai" />
        <figcaption>
          <strong>Ben Dechrai</strong>
          <span className="opening-bio-work">I work at Anthropic</span>
          <span>@bendechrai</span>
        </figcaption>
      </figure>
    </>
  );
}

const bio: Scene = {
  id: 'open-bio',
  title: 'A bit about me',
  notes:
    'So that is why it matters. Who am I to tell you? Hi, I am Ben, and I work at Anthropic. Coding since I was 12, breaking software since I was 15, and I have cared about security and privacy for most of that. I have run tech events, so thank the crew. And I set my hair on fire at a tech festival when I was 40, so do not trust everything I say: check it. I am bendechrai everywhere.',
  View: BioView,
  // The introduction is one breath, not six clicks.
  steps: [],
};

// ---------------------------------------------------------------------------------------------
// The plan: ten steps in three acts, ordered by impact for effort
// ---------------------------------------------------------------------------------------------

/** When to do each act, and roughly how much work it is. */
const BAND: Record<Act, { when: string; effort: string }> = {
  1: { when: 'Monday', effort: 'A morning' },
  2: { when: 'This sprint', effort: 'A few days each' },
  3: { when: 'This quarter', effort: 'A sprint or two' },
};

function PlanView() {
  return (
    <>
      <SceneTitle>Ten steps, ordered by <em>impact for effort</em></SceneTitle>
      <div className="plan">
        {([1, 2, 3] as Act[]).map((act) => (
          <section key={act} className="plan-act" id={`plan-act-${act}`} style={{ opacity: 0 }}>
            <h2>{ACTS[act]}<small>{BAND[act].when}</small><small className="plan-effort">{BAND[act].effort}</small></h2>
            <ol>
              {STEPS.filter((step) => step.act === act).map((step) => (
                <li key={step.number} value={step.number}>{PLAN_NAMES[step.number]}</li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}

/** Short names for the plan, so each fits on one line. The full titles are on each step's slide. */
const PLAN_NAMES: Record<number, string> = {
  1: 'Headers and CORS',
  2: 'Patch dependencies',
  3: 'Validate input',
  4: 'Encode output',
  5: 'Check access',
  6: 'Sign-in and sessions',
  7: 'Secrets and data',
  8: 'Your AI features',
  9: 'Rate limits and bots',
  10: 'Logs and response',
};

const plan: Scene = {
  id: 'open-plan',
  title: 'The plan: ten steps in three acts',
  notes:
    'Here is the plan. Ten steps, in the order I would do them on a codebase like this: the most protection for the least effort first. They fall into three acts.',
  View: PlanView,
  steps: [
    {
      notes: 'Act one: lock the doors. Two things you can do on Monday, before lunch, that close the widest holes. A morning.',
      build: (tl) => { show(tl, '#plan-act-1'); },
    },
    {
      notes: 'Act two: fix the code. The classic web holes, the ones the OWASP Top 10 is mostly about. Start them this sprint, and allow a few days for each.',
      build: (tl) => { show(tl, '#plan-act-2'); },
    },
    {
      notes: 'Act three: watch the new doors. Your AI features, bots, and knowing when something has gone wrong. A sprint or two of work, some time this quarter. A checklist of all ten is at the end, with a QR code, so there is no need to write these down.',
      build: (tl) => { show(tl, '#plan-act-3'); },
    },
  ],
};

export const openingScenes = { title, hook, cost, door, bio, plan };
