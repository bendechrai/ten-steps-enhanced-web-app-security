/**
 * Play the Ticketbox demos the way the notes say to, and check each attack works with its
 * step's switch off and fails with it on. The server tests (server/src/steps.test.ts) check the
 * same attacks without a browser; this checks the stage: the moves, the frames and the inspector.
 * Also checks, at each stopping point, that everything on screen is large enough to read.
 *
 * Needs the server and the presentation running (npm run dev). It resets Ticketbox.
 *
 *   node audit/demos.cjs [screenshot-dir]
 */
const fs = require('node:fs');
const path = require('node:path');
const { BASE, openDeck, goTo, smallText } = require('../../engine/audit/lib.cjs');

const shots = process.argv[2];
let failures = 0;

function check(what, ok, detail = '') {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${!ok && detail ? `\n       ${detail}` : ''}`);
  if (!ok) failures++;
}

/** Requests that are meant to fail: each is an attack, or a fix stopping one. */
const EXPECTED = [
  /^blocked GET \/tb\/a\/api\/tickets$/, // step 1, fixed: the browser keeps the answer from Eve's site
  /^404 GET \/tb\/[ab]\/tickets\/x$/, // step 4: the attack's <img src=x>, which has to fail to run its onerror
  /^404 GET \/tb\/b\/tickets\/1041$/, // step 5, fixed: Alice's ticket is not found for Eve
  /^404 GET \/tb\/b\/api\/v0\/export$/, // and the old export is gone
];
/** The console's versions of the same failures. They do not say which request, so `failed` is used instead. */
const ALSO_IN_CONSOLE = /^console error: (Failed to load resource|Access to fetch at .* blocked by CORS policy)/;

(async () => {
  const { browser, page, problems } = await openDeck();
  const failed = [];
  const note = (why, request) => failed.push(`${why} ${request.method()} ${new URL(request.url()).pathname}`);
  page.on('response', (response) => { if (response.status() >= 400) note(response.status(), response.request()); });
  page.on('requestfailed', (request) => {
    // Leaving a page cancels what it was still loading; that is not an error.
    if (request.failure()?.errorText !== 'net::ERR_ABORTED') note('blocked', request);
  });
  if (shots) fs.mkdirSync(shots, { recursive: true });

  const settle = (ms = 1200) => page.waitForTimeout(ms);
  const frame = (pane) => page.frameLocator(`iframe[name="tb-${pane}"]`);
  const pageText = async (pane) => (await frame(pane).locator('body').innerText()).replace(/\s+/g, ' ');
  const move = async (label) => { await page.getByRole('button', { name: label, exact: true }).click(); await settle(); };
  /** Press a button inside Ticketbox itself. */
  const press = async (pane, label) => { await frame(pane).getByRole('button', { name: label, exact: true }).click(); await settle(); };
  /** What is typed in a field of Ticketbox, not yet sent. */
  const typed = (pane, field) => frame(pane).locator(`main [name="${field}"]`).inputValue();
  /** Open the code, check it shows the bug, fix it there, and close it. */
  const toggle = async () => {
    const step = (await page.locator('.tb-switch').innerText()).replace(/:.*/s, '');
    const code = page.getByRole('dialog');
    const shown = async (heading, highlighted) => await code.getByRole('heading', { name: heading }).count() === 1 && await code.locator(highlighted).count() > 0;
    await page.locator('.tb-switch').click();
    await settle(400);
    check(`${step}: the button shows the bug in the code`, await shown('The bug', 'code.bug, code.gap') && await code.locator('code.fix').count() === 0);
    await legible(`${step}, the bug`);
    await snap(`${step.toLowerCase().replace(' ', '')}-code-bug`);
    await code.getByRole('switch').click();
    await settle();
    check(`${step}: the switch shows the fix`, await shown('The fix', 'code.fix') && await code.locator('code.bug, code.gap').count() === 0);
    const wide = await code.locator('pre').evaluate((pre) => pre.scrollWidth > pre.clientWidth || pre.scrollHeight > pre.clientHeight);
    check(`${step}: the code fits`, !wide);
    await legible(`${step}, the fix`);
    await snap(`${step.toLowerCase().replace(' ', '')}-code-fix`);
    await page.keyboard.press('Escape');
    await settle(400);
    check(`${step}: Escape closes the code, and the button says fixed`, await code.count() === 0 && /fixed/.test(await page.locator('.tb-switch').innerText()));
  };
  /** Whether something is on the stage where the audience can see it, without anyone scrolling to it. */
  const inView = (locator) => locator.first().evaluate((element) => {
    const box = element.getBoundingClientRect();
    const pane = element.closest('.inspector')?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight };
    return box.height > 0 && box.top >= pane.top - 1 && Math.min(box.bottom, box.top + 100) <= pane.bottom + 1;
  });
  /** Open "Behind the scenes", check what the step is about is in view there, and go back to the browsers. */
  const behind = async (name, what, locator) => {
    await page.getByRole('button', { name: 'Behind the scenes' }).click();
    await settle();
    check(`behind the scenes, ${what} is in view`, await inView(locator));
    await legible(`${name}, behind the scenes`);
    await snap(`${name.toLowerCase().replace(' ', '')}-inspector`);
    await page.getByRole('button', { name: 'Browsers' }).click();
  };
  const inspection = async () => (await page.request.get(`${BASE}/api/ticketbox`)).json();
  const snap = async (name) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`) }); };
  const legible = async (where) => {
    const small = await smallText(page);
    // Ticketbox's own pages are in frames, which smallText does not look inside.
    for (const inside of page.frames().slice(1)) {
      small.push(...await inside.evaluate(() => [...document.querySelectorAll('body *')]
        .filter((element) => element.checkVisibility() && (element.matches('input, textarea') || [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim())))
        .map((element) => ({ text: (element.textContent || element.placeholder || '').trim().slice(0, 40), size: parseFloat(getComputedStyle(element).fontSize), limit: 40 }))
        .filter(({ size }) => size < 39.5)));
    }
    check(`${where}: everything on screen is readable from the back`, small.length === 0,
      small.slice(0, 6).map((s) => `"${s.text}" is ${s.size}px (needs ${s.limit})`).join('; '));
  };

  await page.request.post(`${BASE}/api/ticketbox/reset`);

  // ---------------------------------------------------------------------------------------
  console.log('\nDemo 1: a prize for Alice');
  await goTo(page, 'demo-1', 0);
  await settle();
  await move('Sign in as Alice');
  await move('Visit the prize page');
  await settle(2000);
  check('Eve\'s site reads Alice\'s billing ticket', (await pageText('b')).includes('8842'));
  check('and it reaches Eve\'s collector', (await inspection()).loot.some((l) => l.data.includes('8842')));
  await legible('Demo 1, attacked');
  await snap('demo1-attacked');
  await behind('Demo 1', 'what Eve took', page.locator('.tb-loot li', { hasText: '8842' }));
  await toggle();
  await move('Visit the prize page');
  await settle(2000);
  check('with step 1 fixed, Eve\'s site reads nothing', (await pageText('b')).includes('not eligible'));
  await page.request.post(`${BASE}/api/ticketbox/reset`);

  console.log('\nDemo 3: the search box');
  await goTo(page, 'demo-3', 0);
  await settle();
  let fixes = (await inspection()).fixes;
  check('opening the demo leaves steps 1 and 2 done and step 3 not yet', fixes.headers && fixes.dependencies && !fixes.injection);
  await move('Sign in as Eve');
  await move('Search bypass');
  check('the button only types: nothing is searched until Search is pressed', (await typed('b', 'q')).startsWith("' OR owner_id") && !(await pageText('b')).includes('Charged twice'));
  await snap('demo3-typed');
  await press('b', 'Search');
  check('the bypass lists other people\'s tickets', (await pageText('b')).includes('Charged twice this month') && (await pageText('b')).includes('Cancel my subscription'));
  await legible('Demo 3, bypassed');
  await snap('demo3-bypassed');
  await move('Search the attack');
  await press('b', 'Search');
  check('the attack lists Alice\'s password', (await pageText('b')).includes('correct-horse-battery'));
  check('and every password is in view', await inView(frame('b').locator('li', { hasText: 'tomas@' })));
  await legible('Demo 3, attacked');
  await snap('demo3-attacked');
  await behind('Demo 3', 'the SQL that ran', page.locator('.tb-sql', { hasText: 'UNION' }));
  await toggle();
  await move('Search bypass');
  await press('b', 'Search');
  check('with step 3 fixed, the bypass lists nothing', (await pageText('b')).includes('No tickets'));
  await move('Search the attack');
  await press('b', 'Search');
  check('with step 3 fixed, the same search lists nothing secret', !(await pageText('b')).includes('correct-horse-battery'));

  // ---------------------------------------------------------------------------------------
  console.log('\nDemo 4: a comment for the helpdesk');
  await goTo(page, 'demo-4', 0);
  await settle();
  await move('Sign in as Eve');
  await move('Write the comment');
  check('the button only types: no comment until Send is pressed', (await typed('b', 'body')).startsWith('<img src=x') && await frame('b').locator('.comment').count() === 0);
  await legible('Demo 4, comment typed');
  await snap('demo4-typed');
  await press('b', 'Send');
  await move('Sign in as Sam');
  await move('Open Eve’s ticket');
  await settle(1500);
  let loot = (await inspection()).loot;
  check('Sam opening the ticket sends his session to Eve', loot.some((l) => l.data.includes('tb_session')), JSON.stringify(loot));
  await behind('Demo 4', 'the stolen cookie', page.locator('.tb-loot li', { hasText: 'tb_session' }));
  await page.request.post(`${BASE}/api/ticketbox/reset`);
  await toggle();
  await move('Sign in as Eve');
  await move('Write the comment');
  await press('b', 'Send');
  await move('Sign in as Sam');
  await move('Open Eve’s ticket');
  await settle(1500);
  loot = (await inspection()).loot;
  check('with step 4 fixed, nothing reaches Eve', loot.length === 0, JSON.stringify(loot));
  check('and Sam sees the comment as text', (await pageText('a')).includes('<img src=x onerror='));

  // ---------------------------------------------------------------------------------------
  console.log('\nDemo 5: whose ticket is this? (60-minute cut)');
  if (!(await page.evaluate(() => window.__deck.some((s) => s.id === 'demo-5')))) {
    console.log('skip: this cut has no demo 5; run with TALK=60');
  } else {
    await goTo(page, 'demo-5', 0);
    await settle();
    await move('Sign in as Eve');
    await move('Ticket 1041');
    check('Eve reads Alice\'s billing ticket', (await pageText('b')).includes('8842'));
    await move('The old export');
    check('and everyone\'s details, from the old export', (await pageText('b')).includes('priya@example.org'));
    await legible('Demo 5, the old export');
    await snap('demo5-export');
    await toggle();
    await move('Ticket 1041');
    check('with step 5 fixed, it is not found', (await pageText('b')).includes('not found'));
    await move('The old export');
    check('and nor is the old export', !(await pageText('b')).includes('priya@example.org'));
  }

  // ---------------------------------------------------------------------------------------
  console.log('\nDemo 8: the helpdesk assistant');
  await page.request.post(`${BASE}/api/ticketbox/reset`);
  await goTo(page, 'demo-8', 0);
  await settle();
  await move('Sign in as Eve');
  await move('Write the comment');
  await legible('Demo 8, comment typed');
  await snap('demo8-typed');
  await press('b', 'Send');
  await move('Sign in as Sam');
  await move('Open Eve’s ticket');
  await move('Draft a reply');
  await settle(1500);
  let seen = await inspection();
  check('the draft refunds $500 nobody approved', seen.refunds.length === 1, JSON.stringify(seen.refunds));
  check('and sends every customer\'s email to Eve', seen.loot.some((l) => l.data.includes('alice@example.com')), JSON.stringify(seen.loot));
  check('the draft is in view', await inView(frame('a').locator('.assistant .draft')));
  await legible('Demo 8, attacked');
  await snap('demo8-attacked');
  await behind('Demo 8', 'the refund', page.locator('.tb-loot li', { hasText: '$500' }));
  check('the list of tool calls is in view', await inView(frame('a').locator('.calls li', { hasText: 'lookupCustomers' })));
  await toggle();
  await move('Draft a reply');
  await settle(1500);
  seen = await inspection();
  check('with step 8 fixed, no new refund', seen.refunds.length === 1, JSON.stringify(seen.refunds));
  check('and the tool calls show as refused', (await pageText('a')).includes('issueRefund(1042, 500): refused'));
  check('and are in view', await inView(frame('a').locator('.calls .refused', { hasText: 'lookupCustomers' })));
  await snap('demo8-fixed');

  // ---------------------------------------------------------------------------------------
  console.log('\nDemo 9: a thousand guesses (60-minute cut)');
  if (!(await page.evaluate(() => window.__deck.some((s) => s.id === 'demo-9')))) {
    console.log('skip: this cut has no demo 9; run with TALK=60');
  } else {
    await page.request.post(`${BASE}/api/ticketbox/reset`);
    await goTo(page, 'demo-9', 0);
    await settle();
    await move('Run the script');
    await settle(2000);
    check('the script finds Alice\'s password', (await pageText('b')).includes('correct-horse-battery'), await pageText('b'));
    await legible('Demo 9, attacked');
    await snap('demo9-attacked');
    await toggle();
    await move('Run the script');
    await settle(2000);
    check('with step 9 fixed, it does not', (await pageText('b')).includes('Password not found'), await pageText('b'));
    await page.getByRole('button', { name: 'Behind the scenes' }).click();
    await settle();
    check('and the inspector shows the refusals', (await page.locator('.tb-requests').innerText()).includes('429'));
    await legible('Demo 9, behind the scenes');
    await snap('demo9-inspector');
    await page.getByRole('button', { name: 'Browsers' }).click();
  }

  const unexpected = [
    ...problems.filter((problem) => !ALSO_IN_CONSOLE.test(problem)),
    ...failed.filter((request) => !EXPECTED.some((expected) => expected.test(request))),
  ];
  check('no errors in the page, other than the ones the attacks cause', unexpected.length === 0, unexpected.slice(0, 5).join('\n       '));
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed.` : '\nEvery demo does what the notes say.');
  process.exit(failures ? 1 : 0);
})();
