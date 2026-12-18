/** The pages Ticketbox draws. Plain strings on purpose: the XSS in step 4 is the string being trusted. */
import type { Fixes } from '@ticketbox/shared';

export function escapeHtml(value: unknown): string {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Text a user wrote. Before step 4 it goes into the page as it is; after, it is encoded. */
export function userText(fixes: Fixes, value: string): string {
  return fixes.xss ? escapeHtml(value) : value;
}

export interface Viewer { id: number; name: string; role: string }

export function page(base: string, title: string, viewer: Viewer | null, body: string): string {
  const who = viewer
    ? `<form method="post" action="${base}/logout" class="who"><span>${escapeHtml(viewer.name)}${viewer.role === 'staff' ? ' (staff)' : ''}</span><button>Sign out</button></form>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)} · Ticketbox</title>
<link rel="stylesheet" href="/tb/assets/app.css">
</head>
<body>
<header class="bar"><a class="brand" href="${base}/">Ticketbox</a>${who}</header>
<main>${body}</main>
</body>
</html>`;
}

/** Ticketbox is shown on stage inside the talk, so its text is sized to be read from the back of the room. */
export const STYLES = `
:root { color-scheme: light; --ink: #0b1220; --muted: #5b6678; --line: #d8dee9; --accent: #2563eb; --bad: #c62828; }
* { box-sizing: border-box; }
body { margin: 0; font: 40px/1.3 system-ui, sans-serif; color: var(--ink); background: #f5f7fb; }
.bar { display: flex; align-items: center; justify-content: space-between; padding: 14px 24px; background: #fff; border-bottom: 2px solid var(--line); }
.brand { font-weight: 800; color: var(--accent); text-decoration: none; }
.who { display: flex; gap: 16px; align-items: center; margin: 0; }
main { padding: 24px; }
h1 { font-size: 48px; margin: 0 0 16px; }
a { color: var(--accent); }
form.search { display: flex; gap: 12px; margin-bottom: 20px; }
input, textarea, button { font: inherit; }
input, textarea { flex: 1; padding: 10px 14px; border: 2px solid var(--line); border-radius: 10px; width: 100%; }
textarea { display: block; resize: none; field-sizing: content; overflow-wrap: anywhere; }
form.search { align-items: flex-start; }
button { padding: 10px 18px; border: 0; border-radius: 10px; background: var(--accent); color: #fff; font-weight: 700; cursor: pointer; }
ul.tickets { list-style: none; padding: 0; margin: 0; }
ul.tickets li { padding: 14px 16px; margin-bottom: 10px; background: #fff; border: 2px solid var(--line); border-radius: 12px; }
.id { color: var(--muted); font-family: ui-monospace, monospace; margin-right: 10px; }
.ticket-body, .comment { background: #fff; border: 2px solid var(--line); border-radius: 12px; padding: 16px; margin-bottom: 12px; }
.comment .by { color: var(--muted); }
.assistant { border: 3px dashed var(--line); border-radius: 12px; padding: 16px; margin-top: 16px; }
.assistant .by { color: var(--muted); }
.assistant .draft { margin: 8px 0; overflow-wrap: anywhere; }
.assistant .calls { margin: 8px 0; padding-left: 1.2em; font-family: ui-monospace, monospace; font-size: 32px; }
.assistant .calls .refused { text-decoration: line-through; color: var(--muted); }
.error { color: var(--bad); font-weight: 700; }
.login { max-width: 640px; display: grid; gap: 14px; }
.hint { color: var(--muted); }
`;
