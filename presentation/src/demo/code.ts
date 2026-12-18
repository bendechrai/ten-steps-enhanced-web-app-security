/**
 * The bug behind each demo, and its fix, as the code pop-up shows them (demo/Ticketbox.tsx).
 *
 * Simplified: names are shortened and the plumbing is left out, so the change is all there is to
 * read. Each must still say what Ticketbox's switch really does (server/src/ticketbox), and fit
 * at 40 pixels: about 68 characters a line, and eight lines.
 */
export interface CodeLine {
  /** Where the line belongs: the bug, the fix, or both. A `gap` marks code the bug is missing. */
  in: 'both' | 'bug' | 'gap' | 'fix';
  text: string;
}

export interface CodeChange {
  lines: CodeLine[];
  /** What the code does, in a sentence, before and after. */
  bug: string;
  fix: string;
}

const both = (text: string): CodeLine => ({ in: 'both', text });
const bug = (text: string): CodeLine => ({ in: 'bug', text });
const gap = (text: string): CodeLine => ({ in: 'gap', text });
const fix = (text: string): CodeLine => ({ in: 'fix', text });

export const CODE: Record<number, CodeChange> = {
  1: {
    lines: [
      both('const origin = request.headers.origin;'),
      both(''),
      bug("header('Access-Control-Allow-Origin', origin);"),
      bug("header('Access-Control-Allow-Credentials', 'true');"),
      fix('if (ALLOWED_ORIGINS.has(origin)) {'),
      fix("  header('Access-Control-Allow-Origin', origin);"),
      fix("  header('Access-Control-Allow-Credentials', 'true');"),
      fix('}'),
    ],
    bug: 'Whichever site asks is told it may read the answer, cookies and all.',
    fix: 'Only the sites on our own list are told they may read it.',
  },
  3: {
    lines: [
      bug('const q = request.query.q;'),
      fix('const Search = z.object({ q: z.string().max(60) });'),
      fix('const { q } = Search.parse(request.query);'),
      both(''),
      both('db.query(`SELECT id, subject FROM tickets'),
      bug("  WHERE owner_id = ${me.id} AND subject LIKE '%${q}%'`);"),
      fix('  WHERE owner_id = ? AND subject LIKE ?`, me.id, `%${q}%`);'),
    ],
    bug: 'What you type becomes part of the query.',
    fix: 'The ? keeps what you type out of the query. The length check is a second layer.',
  },
  4: {
    lines: [
      bug('page += `<div>${comment.body}</div>`;'),
      fix('page += `<div>${escapeHtml(comment.body)}</div>`;'),
      both(''),
      bug("setCookie('tb_session', id);"),
      fix("setCookie('tb_session', id, { httpOnly: true });"),
      fix("header('Content-Security-Policy', \"script-src 'self'\");"),
    ],
    bug: 'A comment goes into the page as HTML, and scripts can read the cookie.',
    fix: 'A comment is text, scripts cannot read the cookie, and inline ones do not run.',
  },
  5: {
    lines: [
      both('const ticket = findTicket(id);'),
      gap('// nothing here asks whose ticket it is'),
      fix("if (ticket.ownerId !== me.id && me.role !== 'staff') {"),
      fix('  return notFound();'),
      fix('}'),
      both('return show(ticket);'),
      both(''),
      bug("app.get('/api/v0/export', exportEverything);"),
      fix('// the old export route is gone'),
    ],
    bug: 'Anyone signed in can open any ticket, and the old export has no check at all.',
    fix: 'Every request checks that this person may see this ticket.',
  },
  8: {
    lines: [
      bug('const tools = [readTicket, lookupCustomers, issueRefund];'),
      fix('const tools = [readTicket];'),
      both('const draft = assistant.reply(ticket, tools);'),
      both(''),
      bug('page += draft;'),
      fix('page += escapeHtml(Draft.parse(draft));'),
    ],
    bug: 'It can do whatever a ticket tells it to, and its draft goes in as HTML.',
    fix: 'It can only read the ticket, and its draft is checked and shown as text.',
  },
  9: {
    lines: [
      both('function signIn(email, password) {'),
      gap('  // nothing here counts the attempts'),
      fix('  if (attemptsThisMinute(ip, email) >= 10) {'),
      fix('    return tooManyRequests();'),
      fix('  }'),
      both('  return checkPassword(email, password);'),
      both('}'),
    ],
    bug: 'You can guess as often as you like.',
    fix: 'Ten tries a minute, counted by address and by account.',
  },
};
