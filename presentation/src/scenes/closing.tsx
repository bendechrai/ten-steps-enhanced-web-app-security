/**
 * The take-home: the ten steps as a checklist grouped by when to do them, the case to make to a
 * manager, and thanks with a QR code to the same checklist and its sources.
 */
import { STEPS, type Effort } from '@ticketbox/shared';
import { SceneTitle } from '../art/html.tsx';
import { show } from '@talk/engine';
import type { Scene } from '@talk/engine';
import { QrCode } from '@talk/engine';
import './closing.css';

/**
 * Where the QR code on the last slide goes: the checklist and every source, in the repository.
 * The branch in the URL must follow docs/take-home.md: if the talk moves to another branch (main
 * after a merge, say), change it here too, or the QR code will 404.
 */
export const TAKE_HOME_URL = 'https://github.com/bendechrai/ten-steps-enhanced-web-app-security/blob/talk-rebuild/docs/take-home.md';

const BANDS: Effort[] = ['Monday', 'This sprint', 'This quarter'];

function TakeHomeView() {
  return (
    <>
      <SceneTitle>Your plan for <em>Monday morning</em></SceneTitle>
      <div className="takehome">
        {BANDS.map((band) => (
          <section key={band} className="takehome-band">
            <h2>{band}</h2>
            <ol>
              {STEPS.filter((step) => step.effort === band).map((step) => (
                <li key={step.number} value={step.number}>{step.title}</li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}

const takeHome: Scene = {
  id: 'close-checklist',
  title: 'Your plan for Monday morning',
  notes:
    'So here is the whole plan. Monday: headers and CORS, and dependency updates with a gate in CI. This sprint: input, output, access, sessions, secrets. This quarter: your AI features, rate limits, and logging with a practised response. Steps 1 and 2 take a morning. Start there.',
  View: TakeHomeView,
  steps: [],
};

const CASE = [
  { figure: '$4.99M', says: 'is what the average breach costs', source: 'IBM 2026' },
  { figure: '31%', says: 'of breaches start with an exploited vulnerability, which is what step 2 is for', source: 'Verizon DBIR 2026' },
  { figure: '1 morning', says: 'is what steps 1 and 2 take', source: 'This talk' },
];

function CaseView() {
  return (
    <>
      <SceneTitle>For your manager</SceneTitle>
      <ul className="case">
        {CASE.map((line, index) => (
          <li key={line.figure} id={`case-${index}`} style={index === 0 ? undefined : { opacity: 0 }}>
            <b>{line.figure}</b>
            <span>{line.says}<small>{line.source}</small></span>
          </li>
        ))}
      </ul>
    </>
  );
}

const forYourManager: Scene = {
  id: 'close-case',
  title: 'For your manager',
  notes: 'And when you take this back to your manager, or your client, this is the case in three lines. A breach costs about five million dollars on average.',
  View: CaseView,
  steps: [
    { notes: 'About a third of them start with an exploited vulnerability, which is what step 2 is for.', build: (tl) => { show(tl, '#case-1'); } },
    { notes: 'And the first two steps take a morning. That is not a hard sell.', build: (tl) => { show(tl, '#case-2'); } },
  ],
};

function ThanksView() {
  return (
    <>
      <div className="thanks">
        <h1>Thank you</h1>
        <p>The checklist, the code and every source:</p>
        <p className="thanks-handle">@bendechrai</p>
      </div>
      <figure className="thanks-qr">
        <QrCode text={TAKE_HOME_URL} label="QR code for the checklist and sources" />
      </figure>
    </>
  );
}

const thanks: Scene = {
  id: 'close-thanks',
  title: 'Thank you',
  notes: 'Thank you. The QR code has the checklist, the demo app and every source I quoted. Questions.',
  View: ThanksView,
  steps: [],
};

export const closingScenes = { takeHome, forYourManager, thanks };
