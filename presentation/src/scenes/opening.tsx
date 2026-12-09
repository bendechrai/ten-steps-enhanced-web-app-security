/**
 * The opening: title, the hook, the numbers to take to a manager, who Ben is, and the plan.
 *
 * The hook is the abstract's own situation: you have inherited an app with no security headers,
 * unvalidated input and CORS set to *, and someone is about to ask whether it is safe. The
 * numbers that follow are the ones to answer them with. Every figure on screen names its source
 * at a size the back row can read; docs/sources.md has the links.
 */
import { ACTS, STEPS, type Act } from '@ticketbox/shared';
import { Character, Lock } from '../art/index.tsx';
import { Icon, SceneTitle } from '../art/html.tsx';
import { Svg } from '../engine/Stage.tsx';
import { pop, pulse, show } from '../engine/motion.ts';
import type { Scene } from '../engine/types.ts';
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
// The numbers, for when someone asks "what happens if we're not?"
// ---------------------------------------------------------------------------------------------

/** One figure, what it means, and where it comes from. */
function Stat({ id, figure, says, source, hidden = false }: { id: string; figure: string; says: string; source: string; hidden?: boolean }) {
  return (
    <section className="stat" id={id} style={hidden ? { opacity: 0 } : undefined}>
      <b className="stat-figure">{figure}</b>
      <p className="stat-says">{says}</p>
      <p className="stat-source">{source}</p>
    </section>
  );
}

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
          says="of breaches now start with an exploited vulnerability: ahead of stolen passwords, for the first time in 19 years"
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
    'Second: how do they get in? For nineteen years of Verizon\'s report the answer was stolen credentials. This year, for the first time, the top way in is exploiting a vulnerability: about a third of breaches. That is a bug in code someone like us shipped, or a library we depend on.',
  View: DoorView,
  steps: [],
};

function RaceView() {
  return (
    <>
      <SceneTitle>Who gets there first?</SceneTitle>
      <div className="race">
        <section className="race-row race-them" id="race-them">
          <b className="stat-figure">&minus;7 days</b>
          <p className="stat-says">On average, attackers exploit a bug a week <em>before</em> a fix is out</p>
          <p className="stat-source">Mandiant, M-Trends 2026</p>
        </section>
        <section className="race-row race-us" id="race-us" style={{ opacity: 0 }}>
          <b className="stat-figure">43 days</b>
          <p className="stat-says">is how long it takes to fix one we know is being exploited, and only 26% are ever fully fixed</p>
          <p className="stat-source">Verizon, Data Breach Investigations Report 2026</p>
        </section>
      </div>
    </>
  );
}

const race: Scene = {
  id: 'open-race',
  title: 'Who gets there first?',
  notes:
    'Third: how much time do we have? Mandiant measures the time from a fix being published to the first attack. It has gone negative: on average, attackers are exploiting bugs a week before the vendor has a patch.',
  View: RaceView,
  steps: [
    {
      notes:
        'And us? For the bugs we know are being exploited right now, the median time to fix is 43 days, and only about a quarter get fully fixed. That gap is why the first two steps in this talk take a Monday morning and not a quarter.',
      build: (tl) => { show(tl, '#race-us'); },
    },
  ],
};

function AiView() {
  return (
    <>
      <SceneTitle>AI cuts <em>both ways</em></SceneTitle>
      <div className="stats">
        <Stat id="ai-breach" figure="20%+" says="of organisations had a breach of their own AI models or apps" source="IBM, Cost of a Data Breach Report 2026" />
        <Stat id="ai-saves" figure="~$2M" says="less per breach where security teams use AI and automation" source="IBM, Cost of a Data Breach Report 2026" hidden />
      </div>
    </>
  );
}

const ai: Scene = {
  id: 'open-ai',
  title: 'AI cuts both ways',
  notes:
    'Fourth, and this is where most of us are right now: we are adding AI features. More than one organisation in five has already had a breach of an AI model or an AI app of their own. That is a new door, and step 8 is about it.',
  View: AiView,
  steps: [
    {
      notes:
        'But the same report: organisations that use AI and automation in their security work save almost two million dollars per breach. So the question is not whether to use AI. It is where it helps, and where its work needs checking. Each step tonight has both.',
      build: (tl) => { pop(tl, '#ai-saves'); },
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Who is this clown?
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
      <SceneTitle>Who is this clown?</SceneTitle>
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
          <span>@bendechrai</span>
        </figcaption>
      </figure>
    </>
  );
}

const bio: Scene = {
  id: 'open-bio',
  title: 'Who is this clown?',
  notes:
    'So that is why it matters. Who am I to tell you? Hi, I am Ben. Coding since I was 12, breaking software since I was 15, and I have cared about security and privacy for most of that. I have run tech events, so thank the crew. And I set my hair on fire at a tech festival when I was 40, so do not trust everything I say: check it. I am bendechrai everywhere.',
  View: BioView,
  // The introduction is one breath, not six clicks.
  steps: [],
};

// ---------------------------------------------------------------------------------------------
// The plan: ten steps in three acts, ordered by impact for effort
// ---------------------------------------------------------------------------------------------

const BAND: Record<Act, string> = { 1: 'Monday morning', 2: 'This sprint', 3: 'This quarter' };

function PlanView() {
  return (
    <>
      <SceneTitle>Ten steps, ordered by <em>impact for effort</em></SceneTitle>
      <div className="plan">
        {([1, 2, 3] as Act[]).map((act) => (
          <section key={act} className="plan-act" id={`plan-act-${act}`} style={{ opacity: 0 }}>
            <h2>{ACTS[act]}<small>{BAND[act]}</small></h2>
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
      notes: 'Act one: lock the doors. Two things you can do on Monday morning, before lunch, that close the widest holes.',
      build: (tl) => { show(tl, '#plan-act-1'); },
    },
    {
      notes: 'Act two: fix the code. The classic web holes, the ones the OWASP Top 10 is mostly about. Each one is a day or a few days: this sprint.',
      build: (tl) => { show(tl, '#plan-act-2'); },
    },
    {
      notes: 'Act three: watch the new doors. Your AI features, bots, and knowing when something has gone wrong. This quarter. A checklist of all ten is at the end, with a QR code, so there is no need to write these down.',
      build: (tl) => { show(tl, '#plan-act-3'); },
    },
  ],
};

export const openingScenes = { title, hook, cost, door, race, ai, bio, plan };
