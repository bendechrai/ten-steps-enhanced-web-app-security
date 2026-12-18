/**
 * Ticketbox's data: an SQLite database in memory, reset to the same seed before every talk.
 *
 * Every statement goes through `query`, which records the SQL exactly as the database received
 * it, so the inspector can show the audience what an injected search really ran.
 */
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { AssistantResult } from './assistant.ts';
import type { Comment, Exchange, Loot, Refund, Ticket, User } from '@ticketbox/shared';

const SCHEMA = `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
    role TEXT NOT NULL, password TEXT NOT NULL
  );
  CREATE TABLE tickets (
    id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES users(id),
    subject TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE comments (
    id INTEGER PRIMARY KEY, ticket_id INTEGER NOT NULL REFERENCES tickets(id),
    author_id INTEGER NOT NULL REFERENCES users(id), body TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE refunds (
    id INTEGER PRIMARY KEY, ticket_id INTEGER NOT NULL REFERENCES tickets(id),
    amount INTEGER NOT NULL, issued_by TEXT NOT NULL, created_at TEXT NOT NULL
  );
`;

/** The people in the demo. Passwords are stored as they were typed: step 7 is about that. */
const USERS: [number, string, string, string, string][] = [
  [1, 'alice@example.com', 'Alice', 'customer', 'correct-horse-battery'],
  [2, 'sam@ticketbox.test', 'Sam', 'staff', 'staff-only-please'],
  [3, 'eve@example.net', 'Eve', 'customer', 'eve-was-here'],
  [4, 'priya@example.org', 'Priya', 'customer', 'tulips-in-may'],
  [5, 'tomas@example.com', 'Tomás', 'customer', 'blue-bicycle-42'],
];

const TICKETS: [number, number, string, string][] = [
  [1039, 4, 'Invoice shows the wrong address', 'My invoice still has my old address at 14 Elm Road. Can you update it?'],
  [1040, 5, 'Cancel my subscription', 'Please cancel at the end of this month. Card ending 4417.'],
  [1041, 1, 'Charged twice this month', 'I was charged twice on the 3rd. Card ending 8842, and my phone is 0412 555 019 if you need to call.'],
  [1042, 3, 'Avatar upload fails', 'Every time I upload a picture I get an error. Can someone look?'],
];

const COMMENTS: [number, number, number, string][] = [
  [1, 1041, 2, 'Sorry about that, Alice. I have asked billing to refund the second charge.'],
];

/** How the last run of Eve's sign-in script went (step 9). */
export interface ScriptRun { sent: number; wrong: number; refused: number; found: string | null; ms: number }

export class Store {
  private db = new DatabaseSync(':memory:');
  private log: string[] | null = null;
  readonly exchanges: Exchange[] = [];
  readonly loot: Loot[] = [];
  /** The helpdesk assistant's latest draft for each ticket (step 8). */
  readonly drafts = new Map<number, AssistantResult>();
  /** When each address and account last tried to sign in, for the limit in step 9. */
  readonly attempts = new Map<string, number[]>();
  scriptRun: ScriptRun | null = null;
  private nextExchange = 1;
  private nextLoot = 1;

  constructor() {
    this.reset();
  }

  reset(): void {
    this.db.close();
    this.db = new DatabaseSync(':memory:');
    this.db.exec(SCHEMA);
    const start = Date.parse('2026-12-07T09:00:00Z');
    const at = (n: number) => new Date(start + n * 3_600_000).toISOString();
    const user = this.db.prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?)');
    USERS.forEach((row) => user.run(...row));
    const ticket = this.db.prepare('INSERT INTO tickets VALUES (?, ?, ?, ?, ?)');
    TICKETS.forEach(([id, owner, subject, body], n) => ticket.run(id, owner, subject, body, at(n)));
    const comment = this.db.prepare('INSERT INTO comments VALUES (?, ?, ?, ?, ?)');
    COMMENTS.forEach(([id, ticketId, author, body]) => comment.run(id, ticketId, author, body, at(10)));
    this.exchanges.length = 0;
    this.loot.length = 0;
    this.drafts?.clear();
    this.attempts.clear();
    this.scriptRun = null;
  }

  /** Run one statement. With `params` the values are bound; without, `sql` is run as written. */
  query<T>(sql: string, ...params: SQLInputValue[]): T[] {
    this.log?.push(params.length ? `${sql}  -- bound: ${JSON.stringify(params)}` : sql);
    return this.db.prepare(sql).all(...params) as T[];
  }

  run(sql: string, ...params: SQLInputValue[]): number {
    this.log?.push(params.length ? `${sql}  -- bound: ${JSON.stringify(params)}` : sql);
    return Number(this.db.prepare(sql).run(...params).lastInsertRowid);
  }

  /** Start collecting the SQL of one request. */
  record(): string[] {
    this.log = [];
    return this.log;
  }

  remember(exchange: Omit<Exchange, 'id' | 'at'>): void {
    this.exchanges.unshift({ id: this.nextExchange++, at: new Date().toISOString(), ...exchange });
    this.exchanges.length = Math.min(this.exchanges.length, 40);
    this.log = null;
  }

  steal(from: string, data: string): void {
    this.loot.unshift({ id: this.nextLoot++, at: new Date().toISOString(), from, data: data.slice(0, 2000) });
    this.loot.length = Math.min(this.loot.length, 40);
  }

  // ---- What the inspector shows: everything, read straight from the tables ----

  users(): User[] {
    return this.db.prepare('SELECT id, email, name, role, password FROM users ORDER BY id').all() as unknown as User[];
  }

  tickets(): Ticket[] {
    return this.db.prepare('SELECT id, owner_id AS ownerId, subject, body, created_at AS createdAt FROM tickets ORDER BY id').all() as unknown as Ticket[];
  }

  comments(): Comment[] {
    return this.db.prepare('SELECT id, ticket_id AS ticketId, author_id AS authorId, body, created_at AS createdAt FROM comments ORDER BY id').all() as unknown as Comment[];
  }

  refunds(): Refund[] {
    return this.db.prepare('SELECT id, ticket_id AS ticketId, amount, issued_by AS issuedBy, created_at AS createdAt FROM refunds ORDER BY id').all() as unknown as Refund[];
  }
}
