/**
 * A live demo as a scene: the real Ticketbox, in two browsers side by side, against the real
 * server. Browser A is the victim (Alice, or Sam from the helpdesk); browser B is Eve. A demo that
 * only needs Eve has her browser alone.
 *
 * Opening a demo sets the server's fix switches to "every step before this one is done", so each
 * demo starts from where the talk is. The button in the header opens the code with the bug in it, and
 * a switch that fixes it, in the app as well: run the attack, fix the code, run it again.
 *
 * "Behind the scenes" swaps browser A for what the server saw: each request, the SQL it ran, the
 * headers it sent back, and what reached Eve's collector, which comes first when a step fills it.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { fixedThrough, STEPS, type Exchange, type FixId, type Inspection } from '@ticketbox/shared';
import type { Scene } from '@talk/engine';
import { Scope, useShared } from '@talk/engine';
import { usePolling } from '@talk/engine';
import { CODE } from './code.ts';
import './demo.css';
import './ticketbox.css';

type Pane = 'a' | 'b';

interface Fill { field: string; text: string }

/** A shortcut on a browser's toolbar: go to a page, or send a form, as the presenter would type it. */
export interface Move {
  label: string;
  pane: Pane;
  path: string;
  /** Sent as a form POST to `path`, as if typed into the page and submitted. */
  form?: Record<string, string>;
  /**
   * Type this into the page's field of that name and stop: the presenter presses the page's own
   * button. `path` is a page with the field, opened first if the browser is somewhere without it.
   */
  fill?: Fill;
  /** Load `path` from Eve's site, a different origin, rather than from Ticketbox (step 1). */
  site?: 'eve';
}

export interface DemoPlan {
  step: number;
  /** Whose browser each is, for the label above it. Leave `a` out for a demo that only needs Eve's. */
  who: { a?: string; b: string };
  /** Where a browser starts, if not at Ticketbox's sign-in page. */
  start?: Partial<Record<Pane, string>>;
  moves: Move[];
}

const SAM = { email: 'sam@ticketbox.test', password: 'staff-only-please' };
const ALICE = { email: 'alice@example.com', password: 'correct-horse-battery' };
const EVE = { email: 'eve@example.net', password: 'eve-was-here' };

/** Moves every demo can use. */
export const signIn = {
  alice: (pane: Pane): Move => ({ label: 'Sign in as Alice', pane, path: '/login', form: ALICE }),
  sam: (pane: Pane): Move => ({ label: 'Sign in as Sam', pane, path: '/login', form: SAM }),
  eve: (pane: Pane): Move => ({ label: 'Sign in as Eve', pane, path: '/login', form: EVE }),
};

/** Eve's site lives on another origin; the server says which. Asked once. */
let eveOriginAsked: Promise<string | null> | null = null;
function useEveOrigin(): string | null {
  const [origin, setOrigin] = useState<string | null>(null);
  useEffect(() => {
    eveOriginAsked ??= fetch('/api/eve-origin').then((response) => response.json()).then((body: { origin: string | null }) => body.origin).catch(() => null);
    void eveOriginAsked.then(setOrigin);
  }, []);
  return origin;
}

async function setFixes(fixes: Partial<Record<FixId, boolean>>): Promise<void> {
  await fetch('/api/fixes', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(fixes) });
}

/** Put the text in the page's field, and bring the field's form into view. False if the page has no such field. */
function fillIn(frame: HTMLIFrameElement | null, { field, text }: Fill): boolean {
  const page = frame?.contentWindow;
  try {
    const input = page?.document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`main [name="${field}"]`);
    if (!page || !input) return false;
    input.value = text;
    // Scroll the page itself: scrollIntoView would move the stage around the frame as well.
    const below = (input.form ?? input).getBoundingClientRect().bottom + 24 - page.innerHeight;
    if (below > 0) page.scrollBy(0, below);
    return true;
  } catch {
    return false; // Another origin's page.
  }
}

/** The browser draws a bare JSON answer (step 5's old export) far too small for a room: show the same text at the stage's size. */
function enlargeJson(frame: HTMLIFrameElement | null): void {
  try {
    const page = frame?.contentDocument;
    if (page?.contentType !== 'application/json') return;
    const text = page.createElement('pre');
    text.textContent = page.querySelector('pre')?.textContent ?? '';
    Object.assign(text.style, { margin: '24px', font: '40px/1.3 ui-monospace, monospace', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' });
    page.body.replaceChildren(text);
  } catch {
    // Another origin's page.
  }
}

/** Bring the assistant's draft into view, if the page has one: it sits below the comments, off the bottom of the frame. */
function showDraft(frame: HTMLIFrameElement | null): void {
  const page = frame?.contentWindow;
  try {
    const draft = page?.document.querySelector('.assistant .draft')?.closest('.assistant');
    if (page && draft) page.scrollBy(0, draft.getBoundingClientRect().top - 24);
  } catch {
    // Another origin's page.
  }
}

function Browser({ pane, who, moves, start = '/login' }: { pane: Pane; who: string; moves: Move[]; start?: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [path, setPath] = useShared(`path-${pane}`, start);
  const [typed, setTyped] = useState(path);
  const name = `tb-${pane}`;
  /** What a button last typed, shared so the notes window's button types on the stage too. */
  const [filled, setFilled] = useShared<{ move: Fill; path: string; at: number } | null>(`filled-${pane}`, null);
  const handled = useRef(filled?.at);
  /** Text waiting for the page with its field to load. */
  const waiting = useRef<Fill | null>(null);

  useEffect(() => setTyped(path), [path]);

  const eve = useEveOrigin();

  // Keep the address bar honest when a link or form inside the page moves it. Eve's site is
  // another origin, so its address cannot be read: the bar keeps the one we sent it to.
  const onLoad = useCallback(() => {
    enlargeJson(frame.current);
    if (waiting.current) fillIn(frame.current, waiting.current);
    else showDraft(frame.current);
    waiting.current = null;
    let here: string;
    try {
      const location = frame.current?.contentWindow?.location;
      if (!location || location.origin !== window.location.origin) return;
      here = location.pathname.replace(new RegExp(`^/tb/${pane}`), '') + location.search;
    } catch {
      return;
    }
    if (here && here !== path) setPath(here);
  }, [pane, path, setPath]);

  /** A Ticketbox path, one of Eve's own pages (step 9), an empty tab, or a whole address on another origin. */
  const src = (to: string) => (/^(https?:\/\/|\/eve\/|about:blank$)/.test(to) ? to : `/tb/${pane}${to}`);

  const go = (to: string) => {
    setPath(to);
    if (frame.current) frame.current.src = src(to);
  };

  useEffect(() => {
    if (!filled || filled.at === handled.current) return;
    handled.current = filled.at;
    if (fillIn(frame.current, filled.move)) return;
    waiting.current = filled.move;
    go(filled.path);
  });

  const run = (move: Move) => {
    if (move.fill) return setFilled({ move: move.fill, path: move.path, at: Date.now() });
    if (move.site === 'eve') return eve ? go(`${eve}${move.path}`) : undefined;
    if (!move.form) return go(move.path);
    // A real form, aimed at this browser's frame, so the browser handles cookies and redirects.
    const form = document.createElement('form');
    form.method = 'post';
    form.action = src(move.path);
    form.target = name;
    for (const [key, value] of Object.entries(move.form)) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = value;
      form.append(input);
    }
    document.body.append(form);
    form.submit();
    form.remove();
  };

  return (
    <section className="tb-browser">
      <div className="tb-chrome">
        <span className="tb-who">{who}</span>
        <form className="tb-address" onSubmit={(event) => { event.preventDefault(); go(typed.startsWith('/') || /^https?:\/\//.test(typed) ? typed : `/${typed}`); }}>
          <input aria-label={`Address in ${who}'s browser`} value={typed} onChange={(event) => setTyped(event.target.value)} spellCheck={false} />
        </form>
      </div>
      {moves.length > 0 && (
        <div className="tb-moves">
          {moves.map((move) => <button key={move.label} type="button" className="ghost" onClick={() => run(move)}>{move.label}</button>)}
        </div>
      )}
      <iframe ref={frame} name={name} title={`${who}'s browser`} src={src(path)} onLoad={onLoad} />
    </section>
  );
}

/** The last few requests, newest first, with their SQL and the headers that matter. */
function Requests({ exchanges }: { exchanges: Exchange[] }) {
  const shown = exchanges.filter((exchange) => !exchange.path.endsWith('/assets/app.css')).slice(0, 6);
  if (shown.length === 0) return <p className="muted">No requests yet.</p>;
  return (
    <ol className="tb-requests">
      {shown.map((exchange) => (
        <li key={exchange.id}>
          <div className="tb-line">
            <b>{exchange.pane.toUpperCase()}</b> {exchange.method} {exchange.path}
            <span className={exchange.status >= 400 ? 'tb-status bad' : 'tb-status'}>{exchange.status}</span>
          </div>
          {exchange.sql.map((sql, index) => <code key={index} className="tb-sql">{sql}</code>)}
        </li>
      ))}
    </ol>
  );
}

function Inspector({ step }: { step: number }) {
  const load = useCallback(async () => (await fetch('/api/ticketbox')).json() as Promise<Inspection>, []);
  const { data } = usePolling(load, 800);
  if (!data) return <section className="inspector tb-inspector"><p className="muted">Asking the server…</p></section>;
  const requests = (
    <>
      <h2>What the server saw</h2>
      <Requests exchanges={data.exchanges} />
    </>
  );
  // In the steps where Eve takes something away with her, that is what the audience came to see.
  const collects = [1, 4, 8].includes(step);
  return (
    <section className="inspector tb-inspector">
      {!collects && requests}
      {step === 8 && (
        <>
          <h2>Refunds issued</h2>
          {data.refunds.length === 0
            ? <p className="muted">None.</p>
            : <ol className="tb-loot">{data.refunds.slice(-3).reverse().map((refund) => <li key={refund.id}><code>${refund.amount} on #{refund.ticketId}, by the {refund.issuedBy}</code></li>)}</ol>}
        </>
      )}
      {collects && (
        <>
          <h2>Eve&rsquo;s collector</h2>
          {data.loot.length === 0
            ? <p className="muted">Nothing yet.</p>
            : <ol className="tb-loot">{data.loot.slice(0, 3).map((loot) => <li key={loot.id}><code>{loot.data}</code></li>)}</ol>}
          {requests}
        </>
      )}
      <h2>Steps done</h2>
      <ol className="tb-fixes">
        {STEPS.filter((s) => s.number <= step).map((s) => (
          <li key={s.number} className={data.fixes[s.fix] ? 'on' : 'off'}>{s.number}</li>
        ))}
      </ol>
    </section>
  );
}

/** The code behind this step: the bug, and a switch that fixes it here and in the app. */
function CodeModal({ step, fixed, setFixed, close }: { step: number; fixed: boolean; setFixed: (next: boolean) => void; close: () => void }) {
  const change = CODE[step];

  // Before the deck hears it: Escape there opens the outline.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      close();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [close]);

  return (
    <div className="tb-shade" onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section className="tb-code" role="dialog" aria-modal="true" aria-label={`Step ${step}: the code`}>
        <header>
          <h2>{fixed ? 'The fix' : 'The bug'}</h2>
          <button type="button" role="switch" aria-checked={fixed} className="tb-toggle" onClick={() => setFixed(!fixed)}>
            <span className="tb-track" aria-hidden="true" />Fixed
          </button>
          <button type="button" className="ghost" onClick={close}>Close</button>
        </header>
        <pre>
          {change.lines.filter((line) => line.in === 'both' || (line.in === 'fix') === fixed).map((line, index) => (
            <code key={index} className={line.in}>{line.text || ' '}</code>
          ))}
        </pre>
        <p>{fixed ? change.fix : change.bug}</p>
        <small>Simplified from the real code</small>
      </section>
    </div>
  );
}

function TicketboxDemo({ id, heading, plan }: { id: string; heading: string; plan: DemoPlan }) {
  const step = STEPS[plan.step - 1];
  const [fixed, setFixed] = useShared('fixed', false);
  const [inspecting, setInspecting] = useShared('inspecting', false);
  const [reading, setReading] = useShared('reading', false);
  const close = useCallback(() => setReading(false), [setReading]);
  // Leaving the demo closes the code, so coming back starts at the browsers.
  useEffect(() => close, [close]);

  // Every step before this one is done; this one is as the switch says.
  useEffect(() => {
    void setFixes({ ...fixedThrough(plan.step - 1), [step.fix]: fixed });
  }, [plan.step, step.fix, fixed]);

  // Step 1: what Eve's site managed to read, it hands to the stage, which files it in her collector.
  const eve = useEveOrigin();
  useEffect(() => {
    if (!eve) return undefined;
    const listen = (event: MessageEvent) => {
      if (event.origin !== eve || typeof event.data?.eve !== 'string') return;
      void fetch('/eve/collect', { method: 'POST', body: `From Eve's site: ${event.data.eve}` });
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, [eve]);

  const reset = async () => {
    await fetch('/api/ticketbox/reset', { method: 'POST' });
    await setFixes({ ...fixedThrough(plan.step - 1), [step.fix]: fixed });
  };

  return (
    <div className="demo tb-demo">
      <header className="demo-header">
        <h1 className="grow">{heading}</h1>
        <button type="button" className={fixed ? 'tb-switch on' : 'tb-switch'} aria-haspopup="dialog" onClick={() => setReading(true)}>
          Step {plan.step}: {fixed ? 'fixed' : 'not yet'}
        </button>
        {inspecting && <button type="button" className="ghost" onClick={() => void reset()}>Reset</button>}
        <button type="button" className="ghost" aria-pressed={inspecting} onClick={() => setInspecting(!inspecting)}>
          {inspecting ? 'Browsers' : 'Behind the scenes'}
        </button>
      </header>
      <div className="demo-body tb-body">
        {/* Both browsers stay mounted, so neither loses its page when one is tucked away. */}
        {plan.who.a && (
          <div className={inspecting ? 'tb-slot tucked' : 'tb-slot'}>
            <Scope.Provider value={`${id}/a`}>
              <Browser pane="a" who={plan.who.a} start={plan.start?.a} moves={plan.moves.filter((move) => move.pane === 'a')} />
            </Scope.Provider>
          </div>
        )}
        <div className="tb-slot">
          <Scope.Provider value={`${id}/b`}>
            <Browser pane="b" who={plan.who.b} start={plan.start?.b} moves={plan.moves.filter((move) => move.pane === 'b')} />
          </Scope.Provider>
        </div>
        {inspecting && <Inspector step={plan.step} />}
      </div>
      {reading && <CodeModal step={plan.step} fixed={fixed} setFixed={setFixed} close={close} />}
    </div>
  );
}

function Demo({ id, heading, plan }: { id: string; heading: string; plan: DemoPlan }) {
  return (
    <Scope.Provider value={id}>
      <TicketboxDemo id={id} heading={heading} plan={plan} />
    </Scope.Provider>
  );
}

/** A live Ticketbox demo as a scene. Its id starts with "demo-", so followers get the watch view. */
export function ticketboxScene(id: string, heading: string, plan: DemoPlan, notes?: string): Scene {
  return { id, title: heading, notes, View: () => <Demo id={id} heading={heading} plan={plan} />, steps: [] };
}
