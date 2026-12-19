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
 * If docs/take-home.md moves, change it here too, or the QR code will 404.
 */
export const TAKE_HOME_URL = 'https://github.com/bendechrai/ten-steps-enhanced-web-app-security/blob/main/docs/take-home.md';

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

/** The four questions from the hook (opening.tsx), in the same words, each with its answer. */
const CASE = [
  { asked: 'Are we secure?', says: 'Not yet, but we know what to check', source: 'The ten steps' },
  { asked: 'What happens if we’re not?', says: 'The average breach costs $4.99M', source: 'IBM, Cost of a Data Breach Report 2026' },
  { asked: 'Where do we start?', says: 'Steps 1 and 2. 31% of breaches start with an exploited vulnerability', source: 'Verizon, Data Breach Investigations Report 2026' },
  { asked: 'What will it cost?', says: 'A morning for steps 1 and 2, then a few days for each step this sprint', source: 'Estimates from this talk' },
];

function CaseView() {
  return (
    <>
      <SceneTitle>Four questions, <em>four answers</em></SceneTitle>
      <ul className="case">
        {CASE.map((line, index) => (
          <li key={line.asked} id={`case-${index}`} style={index === 0 ? undefined : { opacity: 0 }}>
            <b>{line.asked}</b>
            <span>{line.says}<small>{line.source}</small></span>
          </li>
        ))}
      </ul>
    </>
  );
}

const forYourManager: Scene = {
  id: 'close-case',
  title: 'Four questions, four answers',
  notes: 'Remember the four questions your manager, or your client, walked over with? Now you can answer them. Are we secure? Not yet, and that is an honest answer, because now it comes with a list of ten things to check.',
  View: CaseView,
  steps: [
    { notes: 'What happens if we are not? A breach costs about five million dollars on average.', build: (tl) => { show(tl, '#case-1'); } },
    { notes: 'Where do we start? Steps 1 and 2. About a third of breaches start with an exploited vulnerability, and step 2 is for the ones that already have a patch.', build: (tl) => { show(tl, '#case-2'); } },
    { notes: 'And what will it cost? A morning for the first two, then a few days for each step this sprint. Next to five million dollars, that is not a hard sell.', build: (tl) => { show(tl, '#case-3'); } },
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
