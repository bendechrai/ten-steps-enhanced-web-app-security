/**
 * Ticketbox: a small helpdesk, written to have every problem the ten steps fix.
 *
 * Each problem sits behind one of the switches in `fixes.ts`. With a switch off, the route does
 * what a lot of real code does; with it on, it does what step N says. The slides show these
 * functions as diffs, so keep each fix short and next to the code it replaces.
 *
 * The app runs under /tb/a and /tb/b: two "browsers" on one stage. Each has its own session
 * cookie, scoped to its own path, so Alice and Eve can be signed in side by side.
 */
import { randomBytes } from 'node:crypto';
import { Hono, type Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import { draftReply } from './assistant.ts';
import type { FixSwitches } from './fixes.ts';
import { escapeHtml, page, STYLES, userText, type Viewer } from './html.ts';
import type { Store } from './store.ts';

const PANES = ['a', 'b'] as const;
const COOKIE = 'tb_session';

interface Row { id: number; email: string; name: string; role: string; password: string }

// ---- Step 1: security headers, and CORS ---------------------------------------------------

const POLICY = [
  "default-src 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:",
  "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'self'",
].join('; ');

/** Origins other than our own that may read our API with the user's cookies. None, for now. */
const ALLOWED_ORIGINS = new Set((process.env.TICKETBOX_ALLOWED_ORIGINS ?? '').split(',').filter(Boolean));

function securityHeaders(c: Context, fixes: FixSwitches): void {
  const origin = c.req.header('origin');
  if (!fixes.on('headers')) {
    // "Just allow *". A literal * stops working once cookies are involved, so the usual next
    // move is to echo back whoever asked, credentials and all.
    c.header('Access-Control-Allow-Origin', origin ?? '*');
    if (origin) c.header('Access-Control-Allow-Credentials', 'true');
  } else {
    if (origin && ALLOWED_ORIGINS.has(origin)) {
      c.header('Access-Control-Allow-Origin', origin);
      c.header('Access-Control-Allow-Credentials', 'true');
      c.header('Vary', 'Origin');
    }
    c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  }
  // Step 1 ships the CSP in report-only mode; step 4 turns it on for real.
  if (fixes.on('xss')) c.header('Content-Security-Policy', POLICY);
  else if (fixes.on('headers')) c.header('Content-Security-Policy-Report-Only', POLICY);
}

// ---- Step 3: validate input at the edge ---------------------------------------------------

const Search = z.object({ q: z.string().trim().max(60) });

// ---- Step 9: limit sign-in attempts --------------------------------------------------------

const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 10;

/** Counts an attempt against each key, and says whether any of them has had too many this minute. */
function rateLimited(store: Store, keys: string[]): boolean {
  const now = Date.now();
  return keys.map((key) => {
    const recent = (store.attempts.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
    if (recent.length >= MAX_ATTEMPTS) return true;
    store.attempts.set(key, [...recent, now]);
    return false;
  }).includes(true);
}

export function createTicketbox(store: Store, fixes: FixSwitches): Hono {
  const app = new Hono();
  const sessions = new Map<string, number>();

  app.get('/assets/app.css', (c) => c.body(STYLES, 200, { 'content-type': 'text/css; charset=utf-8' }));

  // Every request: the headers from step 1, and a record of what it did for the inspector.
  app.use('/:pane/*', async (c, next) => {
    const pane = c.req.param('pane');
    if (!PANES.includes(pane as (typeof PANES)[number])) return c.notFound();
    const sql = store.record();
    securityHeaders(c, fixes);
    await next();
    const responseHeaders: Record<string, string> = {};
    c.res.headers.forEach((value, name) => { if (name !== 'content-length') responseHeaders[name] = value; });
    store.remember({ pane, method: c.req.method, path: new URL(c.req.url).pathname + new URL(c.req.url).search, status: c.res.status, sql, responseHeaders });
  });

  const base = (c: Context) => `/tb/${c.req.param('pane')}`;

  function viewer(c: Context): Row | null {
    const sid = getCookie(c, COOKIE);
    const id = sid ? sessions.get(sid) : undefined;
    if (id === undefined) return null;
    return store.query<Row>('SELECT id, email, name, role, password FROM users WHERE id = ?', id)[0] ?? null;
  }

  function startSession(c: Context, userId: number): void {
    const sid = randomBytes(32).toString('base64url');
    sessions.set(sid, userId);
    setCookie(c, COOKIE, sid, {
      path: base(c),
      secure: true,
      // Step 4: scripts on the page can no longer read the session cookie.
      httpOnly: fixes.on('xss'),
      sameSite: fixes.on('sessions') ? 'Lax' : 'None',
    });
  }

  const html = (c: Context, title: string, who: Viewer | null, body: string, status: 200 | 400 | 404 | 429 = 200) =>
    c.html(page(base(c), title, who, body), status);

  // ---- Sign in ----

  app.get('/:pane/login', (c) => html(c, 'Sign in', null, `
    <h1>Sign in</h1>
    <form class="login" method="post" action="${base(c)}/login">
      <input name="email" type="email" placeholder="Email" autocomplete="username">
      <input name="password" type="password" placeholder="Password" autocomplete="current-password">
      <button>Sign in</button>
    </form>`));

  app.post('/:pane/login', async (c) => {
    const form = await c.req.parseBody();
    const ip = c.req.header('x-forwarded-for') ?? 'local';
    if (fixes.on('rateLimit') && rateLimited(store, [`ip:${ip}`, `account:${String(form.email ?? '').toLowerCase()}`])) {
      c.header('Retry-After', String(WINDOW_MS / 1000));
      return html(c, 'Sign in', null, '<h1>Sign in</h1><p class="error">Too many attempts. Wait a minute.</p>', 429);
    }
    const user = store.query<Row>('SELECT id, email, name, role, password FROM users WHERE email = ? AND password = ?', String(form.email ?? ''), String(form.password ?? ''))[0];
    if (!user) {
      return html(c, 'Sign in', null, `<h1>Sign in</h1><p class="error">That email and password do not match.</p><p><a href="${base(c)}/login">Try again</a></p>`, 400);
    }
    startSession(c, user.id);
    return c.redirect(`${base(c)}/`);
  });

  app.post('/:pane/logout', (c) => {
    const sid = getCookie(c, COOKIE);
    // Step 6: end the session here too. Clearing the cookie only tidies this one browser: a copy still works.
    if (sid && fixes.on('sessions')) sessions.delete(sid);
    setCookie(c, COOKIE, '', { path: base(c), maxAge: 0 });
    return c.redirect(`${base(c)}/login`);
  });

  // ---- Tickets ----

  // Step 3's attack puts rows from another table in the list. Only a real ticket number gets a link.
  const list = (c: Context, rows: { id: number; subject: string }[]) => rows.length === 0
    ? '<p class="hint">No tickets.</p>'
    : `<ul class="tickets">${rows.map((row) => Number.isInteger(row.id)
      ? `<li><span class="id">#${row.id}</span><a href="${base(c)}/tickets/${row.id}">${escapeHtml(row.subject)}</a></li>`
      : `<li><span class="id">${escapeHtml(row.id)}</span><span>${escapeHtml(row.subject)}</span></li>`).join('')}</ul>`;

  const searchBox = (c: Context, q = '') => `
    <form class="search" method="get" action="${base(c)}/search">
      <input name="q" value="${escapeHtml(q)}" placeholder="Search your tickets">
      <button>Search</button>
    </form>`;

  app.get('/:pane/', (c) => {
    const me = viewer(c);
    if (!me) return c.redirect(`${base(c)}/login`);
    const rows = me.role === 'staff'
      ? store.query<{ id: number; subject: string }>('SELECT id, subject FROM tickets ORDER BY id DESC')
      : store.query<{ id: number; subject: string }>('SELECT id, subject FROM tickets WHERE owner_id = ? ORDER BY id DESC', me.id);
    return html(c, 'Tickets', me, `<h1>${me.role === 'staff' ? 'All tickets' : 'Your tickets'}</h1>${searchBox(c)}${list(c, rows)}`);
  });

  // Step 3: the search box.
  app.get('/:pane/search', (c) => {
    const me = viewer(c);
    if (!me) return c.redirect(`${base(c)}/login`);
    const raw = c.req.query('q') ?? '';
    const mine = me.role === 'staff' ? '1 = 1' : `owner_id = ${me.id}`;
    let rows: { id: number; subject: string }[];
    try {
      if (!fixes.on('injection')) {
        rows = store.query(`SELECT id, subject FROM tickets WHERE ${mine} AND subject LIKE '%${raw}%'`);
      } else {
        const parsed = Search.safeParse({ q: raw });
        if (!parsed.success) return html(c, 'Search', me, `${searchBox(c)}<p class="error">Searches are up to 60 characters.</p>`, 400);
        rows = me.role === 'staff'
          ? store.query('SELECT id, subject FROM tickets WHERE subject LIKE ?', `%${parsed.data.q}%`)
          : store.query('SELECT id, subject FROM tickets WHERE owner_id = ? AND subject LIKE ?', me.id, `%${parsed.data.q}%`);
      }
    } catch (error) {
      return html(c, 'Search', me, `${searchBox(c, raw)}<p class="error">${escapeHtml((error as Error).message)}</p>`, 400);
    }
    return html(c, 'Search', me, `<h1>Search</h1>${searchBox(c, raw)}${list(c, rows)}`);
  });

  // Step 5: whose ticket is this?
  function readable(me: Row, ticketId: number) {
    const ticket = store.query<{ id: number; owner_id: number; subject: string; body: string }>(
      'SELECT id, owner_id, subject, body FROM tickets WHERE id = ?', ticketId,
    )[0];
    if (!ticket) return null;
    if (fixes.on('access') && ticket.owner_id !== me.id && me.role !== 'staff') return null;
    return ticket;
  }

  app.get('/:pane/tickets/:id', (c) => {
    const me = viewer(c);
    if (!me) return c.redirect(`${base(c)}/login`);
    const ticket = readable(me, Number(c.req.param('id')));
    if (!ticket) return html(c, 'Not found', me, '<h1>Ticket not found</h1>', 404);
    const comments = store.query<{ body: string; name: string; role: string }>(
      'SELECT comments.body, users.name, users.role FROM comments JOIN users ON users.id = comments.author_id WHERE ticket_id = ? ORDER BY comments.id', ticket.id,
    );
    // Step 4: what customers wrote goes into the page through userText().
    return html(c, ticket.subject, me, `
      <h1><span class="id">#${ticket.id}</span>${escapeHtml(ticket.subject)}</h1>
      <div class="ticket-body">${userText(fixes.current, ticket.body)}</div>
      ${comments.map((comment) => `<div class="comment"><div class="by">${escapeHtml(comment.name)}${comment.role === 'staff' ? ' (staff)' : ''}</div>${userText(fixes.current, comment.body)}</div>`).join('')}
      <form class="search" method="post" action="${base(c)}/tickets/${ticket.id}/comments">
        <textarea name="body" rows="1" placeholder="Add a comment"></textarea>
        <button>Send</button>
      </form>
      ${me.role === 'staff' ? assistantPanel(c, ticket.id) : ''}`);
  });

  // ---- Step 8: the helpdesk assistant ----

  function assistantPanel(c: Context, ticketId: number): string {
    const draft = store.drafts.get(ticketId);
    const button = `<form method="post" action="${base(c)}/tickets/${ticketId}/assist"><button>Draft a reply</button></form>`;
    if (!draft) return `<div class="assistant">${button}</div>`;
    const calls = draft.calls.map((call) => `<li class="${call.outcome}">${escapeHtml(call.call)}: ${call.outcome}</li>`).join('');
    // Step 8: without the fix, the draft goes into the page as HTML, exactly as the model wrote it.
    return `<div class="assistant"><div class="by">Assistant&rsquo;s draft</div><div class="draft">${draft.html}</div><ul class="calls">${calls}</ul>${button}</div>`;
  }

  app.post('/:pane/tickets/:id/assist', (c) => {
    const me = viewer(c);
    if (!me) return c.redirect(`${base(c)}/login`);
    if (me.role !== 'staff') return html(c, 'Not found', me, '<h1>Ticket not found</h1>', 404);
    const ticketId = Number(c.req.param('id'));
    const draft = draftReply(store, ticketId, fixes.on('ai'));
    if (!draft) return html(c, 'Not found', me, '<h1>Ticket not found</h1>', 404);
    store.drafts.set(ticketId, draft);
    return c.redirect(`${base(c)}/tickets/${ticketId}`);
  });

  app.post('/:pane/tickets/:id/comments', async (c) => {
    const me = viewer(c);
    if (!me) return c.redirect(`${base(c)}/login`);
    const ticket = readable(me, Number(c.req.param('id')));
    if (!ticket) return html(c, 'Not found', me, '<h1>Ticket not found</h1>', 404);
    const body = String((await c.req.parseBody()).body ?? '').slice(0, 2000);
    if (body.trim()) store.run('INSERT INTO comments (ticket_id, author_id, body, created_at) VALUES (?, ?, ?, ?)', ticket.id, me.id, body, new Date().toISOString());
    return c.redirect(`${base(c)}/tickets/${ticket.id}`);
  });

  // ---- The API the mobile app uses ----

  app.get('/:pane/api/tickets', (c) => {
    const me = viewer(c);
    if (!me) return c.json({ error: 'Sign in first' }, 401);
    return c.json({ tickets: store.query('SELECT id, subject, body FROM tickets WHERE owner_id = ?', me.id) });
  });

  // Step 5: the old export route nobody remembers. No session check, every customer.
  app.get('/:pane/api/v0/export', (c) => {
    if (fixes.on('access')) return c.json({ error: 'Not found' }, 404);
    return c.json({
      users: store.query('SELECT id, email, name, role FROM users'),
      tickets: store.query('SELECT id, owner_id, subject, body FROM tickets'),
    });
  });

  return app;
}

/** Eve's collector: whatever an injected script sends here, she keeps. */
export function createCollector(store: Store): Hono {
  const app = new Hono();
  const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  app.all('/collect', async (c) => {
    const query = new URL(c.req.url).searchParams.toString();
    const body = c.req.method === 'POST' ? await c.req.text() : '';
    store.steal(c.req.header('referer') ?? 'unknown', decodeURIComponent([query, body].filter(Boolean).join('\n')));
    return c.body(pixel, 200, { 'content-type': 'image/gif', 'cache-control': 'no-store' });
  });
  return app;
}
