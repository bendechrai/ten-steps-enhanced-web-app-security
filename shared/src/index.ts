/**
 * The ten steps, shared by the slides and the Ticketbox server. Each step's fix is a switch on the
 * server: the scenes turn it on, and the diff on screen is the code that the switch runs.
 */

export type FixId =
  | 'headers' | 'dependencies' | 'injection' | 'xss' | 'access'
  | 'sessions' | 'secrets' | 'ai' | 'rateLimit' | 'logging';

export type Act = 1 | 2 | 3;

/** How long a step takes a team that starts on Monday morning. The take-home groups the steps by it. */
export type Effort = 'Monday' | 'This sprint' | 'This quarter';

export interface Step {
  number: number;
  fix: FixId;
  act: Act;
  /** As it reads on the checklist. */
  title: string;
  owasp: string;
  /** The effort band on the slide, in Ben's words. */
  takes: string;
  effort: Effort;
  /** How AI helps with this step, or, for step 8, the step itself. */
  ai: string;
}

export const ACTS: Record<Act, string> = {
  1: 'Lock the doors',
  2: 'Fix the code',
  3: 'Watch the new doors',
};

export const STEPS: Step[] = [
  {
    number: 1, fix: 'headers', act: 1, title: 'Send security headers, and stop CORS *',
    owasp: 'A02 Security Misconfiguration', takes: 'Minutes', effort: 'Monday',
    ai: 'Have an agent draft a CSP from the resources the app really loads, then run it in report-only mode first',
  },
  {
    number: 2, fix: 'dependencies', act: 1, title: 'Patch dependencies automatically, and gate the pipeline',
    owasp: 'A03 Software Supply Chain Failures', takes: 'An hour', effort: 'Monday',
    ai: 'AI triages which alerts reach your code; the same CI gates check every change, whoever or whatever wrote it',
  },
  {
    number: 3, fix: 'injection', act: 2, title: 'Validate input at the edge, and parameterise queries',
    owasp: 'A05 Injection', takes: 'A day', effort: 'This sprint',
    ai: 'Have an agent write schemas from your routes, and turn the attack payloads into tests',
  },
  {
    number: 4, fix: 'xss', act: 2, title: 'Encode output, and lock down the browser',
    owasp: 'A05 Injection (XSS)', takes: 'A day', effort: 'This sprint',
    ai: 'An AI security review on every pull request, with a human approving',
  },
  {
    number: 5, fix: 'access', act: 2, title: 'Check access on every request, shadow APIs included',
    owasp: 'A01 Broken Access Control', takes: 'Days', effort: 'This sprint',
    ai: 'Have an agent list every route and who may call it, then diff that against the code',
  },
  {
    number: 6, fix: 'sessions', act: 2, title: 'Harden sign-in and sessions',
    owasp: 'A07 Authentication Failures', takes: 'Days', effort: 'This sprint',
    ai: 'Passkeys and session rules are mostly configuration; AI writes the migration and its tests',
  },
  {
    number: 7, fix: 'secrets', act: 2, title: 'Keep secrets and sensitive data out of reach',
    owasp: 'A04 Cryptographic Failures', takes: 'Days', effort: 'This sprint',
    ai: 'Secret scanning on every push; AI maps where personal data flows',
  },
  {
    number: 8, fix: 'ai', act: 3, title: 'Treat your AI features as untrusted input and output',
    owasp: 'LLM01, LLM05, LLM06', takes: 'Days', effort: 'This quarter',
    ai: 'Prompt injection, output handling, least-privilege tools, and evals in CI',
  },
  {
    number: 9, fix: 'rateLimit', act: 3, title: 'Rate-limit, and defend against bots and DDoS',
    owasp: 'LLM10 Unbounded Consumption', takes: 'Days', effort: 'This quarter',
    ai: 'The same limits protect your AI endpoints from a runaway token bill',
  },
  {
    number: 10, fix: 'logging', act: 3, title: 'Log, alert, and practise the response',
    owasp: 'A09 Security Logging and Alerting Failures', takes: 'Ongoing', effort: 'This quarter',
    ai: 'AI summarises the incident timeline; your logs must never hold secrets from prompts',
  },
];

export type Fixes = Record<FixId, boolean>;

export const NO_FIXES: Fixes = Object.fromEntries(STEPS.map((step) => [step.fix, false])) as Fixes;

/** Every fix up to and including step `n`: the state of the app once step `n` is done. */
export function fixedThrough(n: number): Fixes {
  return Object.fromEntries(STEPS.map((step) => [step.fix, step.number <= n])) as Fixes;
}

// ---- What the server's inspector endpoint returns ------------------------------------------

export interface User { id: number; email: string; name: string; role: 'customer' | 'staff'; password: string }
export interface Ticket { id: number; ownerId: number; subject: string; body: string; createdAt: string }
export interface Comment { id: number; ticketId: number; authorId: number; body: string; createdAt: string }

/** One request the app answered, as the inspector shows it. */
export interface Exchange {
  id: number;
  at: string;
  pane: string;
  method: string;
  path: string;
  status: number;
  /** The SQL the request ran, exactly as the database received it. */
  sql: string[];
  responseHeaders: Record<string, string>;
}

/** Money the helpdesk assistant gave back (step 8). */
export interface Refund { id: number; ticketId: number; amount: number; issuedBy: string; createdAt: string }

/** Something Eve's collector received. */
export interface Loot { id: number; at: string; from: string; data: string }

export interface Inspection {
  fixes: Fixes;
  users: User[];
  tickets: Ticket[];
  comments: Comment[];
  exchanges: Exchange[];
  loot: Loot[];
  refunds: Refund[];
}
