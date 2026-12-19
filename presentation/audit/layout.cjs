/**
 * Open every step of every scene, and check that nothing runs off the slide and that no two
 * blocks on it overlap. The legibility audit only measures how large text is.
 *
 *   node audit/layout.cjs        (TALK=60 for the longer cut)
 */
const { openDeck, goTo } = require('../../engine/audit/lib.cjs');

/** Blocks that each need a space of their own. */
const BLOCKS = '.scene-title, .step-head, .step-hole, .step-people, .code-card, .step-check, .checklist, .takehome-band, .case li, .thanks, .thanks-qr';

(async () => {
  const { browser, page, scenes } = await openDeck();
  let states = 0;
  let bad = 0;
  for (const scene of scenes) {
    const last = Array.isArray(scene.steps) ? scene.steps.length : Number(scene.steps ?? 0);
    for (let step = 0; step <= last; step++) {
      await goTo(page, scene.id, step);
      await page.waitForTimeout(500);
      states++;
      const found = await page.evaluate((blocks) => {
        const stage = document.querySelector('.stage');
        const edge = stage.getBoundingClientRect();
        const problems = [];
        const words = (element) => (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
        const visible = (element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

        const walker = document.createTreeWalker(document.querySelector('.scene'), NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          // The demos' "Behind the scenes" scrolls, on purpose.
          if (!node.textContent.trim() || !visible(node.parentElement) || node.parentElement.closest('.inspector')) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const box = range.getBoundingClientRect();
          if (box.width && (box.bottom > edge.bottom + 1 || box.right > edge.right + 1 || box.left < edge.left - 1 || box.top < edge.top - 1)) {
            problems.push(`off the slide: "${words(node)}"`);
          }
        }

        const shown = [...stage.querySelectorAll(blocks)].filter(visible);
        shown.forEach((one, index) => {
          for (const other of shown.slice(index + 1)) {
            if (one.contains(other) || other.contains(one)) continue;
            const a = one.getBoundingClientRect();
            const b = other.getBoundingClientRect();
            const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (wide > 1 && high > 1) problems.push(`overlapping by ${Math.round(high)}px: "${words(one)}" and "${words(other)}"`);
          }
        });
        return problems;
      }, BLOCKS);
      if (found.length) bad++;
      for (const problem of found) console.log(`${scene.id}, step ${step}: ${problem}`);
    }
  }
  await browser.close();
  console.log(`${states} states checked, ${bad} with something off the slide or overlapping.`);
  process.exit(bad ? 1 : 0);
})();
