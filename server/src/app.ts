/**
 * The talk's server: the presenter's remote and devices, the fix switches, and Ticketbox itself.
 *
 *   /tb/a, /tb/b   Ticketbox, the deliberately vulnerable helpdesk, in two "browsers".
 *   /eve           Eve's collector, where stolen data lands, Eve's site for step 1 (see `eve.ts`), and
 *                  Eve's sign-in script for step 9 (see `eve-script.ts`).
 *   /api/fixes     Which of the ten fixes are on. The demo scenes set these.
 *   /api/ticketbox What the inspector shows: tables, requests and their SQL, Eve's haul.
 *
 * Once a stage has been opened, everything except the remote and the device check answers only
 * the presenter's devices and those the presenter lets in (see `devices.ts`). So the vulnerable
 * app is only vulnerable for the people on stage, not for anyone who finds the address.
 */
import { Hono } from 'hono';
import { STEPS, type Fixes, type Inspection } from '@ticketbox/shared';
import { createEveScript } from './eve-script.ts';
import { eveOrigin, evePage, isEveReadingTickets } from './eve.ts';
import { createRemote, Devices } from '@talk/engine/server';
import { createCollector, createTicketbox } from './ticketbox/app.ts';
import { FixSwitches } from './ticketbox/fixes.ts';
import { Store } from './ticketbox/store.ts';

/** Parts of the API that are not the demo, and so are open to every copy of the talk. */
const NOT_THE_DEMO = ['/api/device', '/api/remote', '/api/health', '/eve/site'];

export function createApp(store = new Store(), devices: Devices = new Devices(), fixes = new FixSwitches()): Hono {
  const app = new Hono();

  app.onError((error, c) => {
    console.error(error);
    return c.json({ error: 'Internal server error' }, 500);
  });

  app.get('/api/health', (c) => c.json({ ok: true }));
  app.route('/api/device', devices.routes());

  const gate = async (c: Parameters<Parameters<typeof app.use>[1]>[0], next: () => Promise<void>) => {
    const open = NOT_THE_DEMO.some((prefix) => c.req.path === prefix || c.req.path.startsWith(`${prefix}/`));
    // Step 1's demo: Eve's site, on another origin, never has the presenter's device cookie.
    if (open || devices.allows(c) || isEveReadingTickets(c)) return next();
    return c.json({ error: 'The demos are being driven from the stage' }, 403);
  };
  app.use('/api/*', gate);
  app.use('/tb/*', gate);
  app.use('/eve/*', gate);

  // ---- Fix switches --------------------------------------------------------------------------

  app.get('/api/fixes', (c) => c.json({ fixes: fixes.current }));
  app.put('/api/fixes', async (c) => {
    const body = (await c.req.json().catch(() => null)) as Partial<Fixes> | null;
    if (!body || typeof body !== 'object') return c.json({ error: 'Send an object of fix names and true or false' }, 400);
    return c.json({ fixes: fixes.set(body) });
  });

  // ---- Behind the scenes ---------------------------------------------------------------------

  app.get('/api/ticketbox', (c) => {
    const inspection: Inspection = {
      fixes: fixes.current,
      users: store.users(),
      tickets: store.tickets(),
      comments: store.comments(),
      exchanges: store.exchanges,
      loot: store.loot,
      refunds: store.refunds(),
    };
    return c.json(inspection);
  });

  app.post('/api/ticketbox/reset', (c) => {
    store.reset();
    fixes.set(Object.fromEntries(STEPS.map((step) => [step.fix, false])));
    return c.json({ ok: true });
  });

  // ---- The demo app, and Eve ----------------------------------------------------------------

  app.route('/tb', createTicketbox(store, fixes));
  // Step 1: Eve's site, and where the stage finds it.
  app.get('/api/eve-origin', (c) => c.json({ origin: eveOrigin(c) }));
  app.get('/eve/site', (c) => c.html(evePage(c)));
  app.route('/eve', createCollector(store));
  // Step 9: Eve's script, which signs in to Ticketbox a thousand times.
  app.route('/eve', createEveScript(store, (path, init) => app.request(path, init)));

  // ---- Presenter remote: relays slide position and next/back between the stage and a phone ----

  app.route('/api/remote', createRemote({ onListener: (c, role) => devices.connect(c, role), isPresenter: (c) => devices.owns(c), onFinished: () => devices.finish() }));

  return app;
}
