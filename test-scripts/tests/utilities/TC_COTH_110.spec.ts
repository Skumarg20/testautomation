// TC_COTH_110: Marg Analytics Explore More with pop-ups blocked asks to allow pop-ups   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: /other/other-product, card Marg Analytics -> gotoAnalyticsWindow -> POST Analytics/configbi (others.component.ts:57).
// "Pop-ups blocked": Playwright's Chromium always allows pop-ups, so the block is made the way a browser shows it to
// the page: window.open returns null (what a blocked pop-up returns). "Allow pop-ups" puts the real window.open back.
// QUESTION: confirm on the first run that the app's 'Please Allow PopUp First' check is the window.open result (the
// code was not read line by line); if the app checks something else this emulation does not reach it.
// Company: QA GST Billing General (os.COMPANY). Test data: none. Not destructive (the analytics link is only opened).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

/** Marks the 'Explore More' of the card `name` (only one inside its card) and returns its selector ('' when none). */
async function exploreMore(app: App, name: string): Promise<string> {
  const key = name.replace(/\W+/g, '_');
  const ok = await app.page.evaluate(([n, k]) => {
    const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase();
    const all = ([...document.querySelectorAll('body *')] as HTMLElement[]).filter((e) => e.getClientRects().length);
    const cards = all.filter((e) => norm(e.innerText || '').includes(norm(n)) && ((e.innerText || '').match(/explore more/gi) || []).length === 1);
    const card = cards.find((c) => !cards.some((o) => o !== c && c.contains(o))) ?? cards[0];
    if (!card) return false;
    const btn = ([...card.querySelectorAll('button, a, span, div')] as HTMLElement[])
      .filter((e) => /^\s*explore more\s*$/i.test(e.innerText || '')).pop();
    if (!btn) return false;
    btn.setAttribute('data-qa-explore', k);
    return true;
  }, [name, key]);
  return ok ? `[data-qa-explore="${key}"]` : '';
}

test('Marg Analytics Explore More with pop-ups blocked asks to allow pop-ups',
  { tag: ['@TC_COTH_110', '@p3', '@utilities', '@other_products'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_110', createsData: false });
  const page = app.page;
  const opened: string[] = [];
  const onPage = (p: import('@playwright/test').Page) => { opened.push(p.url()); };
  page.context().on('page', onPage);

  try {
    await test.step('1. Open Other Products', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      await app.goto('/other/other-product', { note: 'Other Products' });
      await app.sleep(4);
      expect(page.url(), 'Other Products is open').toMatch(/\/other-product/);
      // pop-ups blocked for the site (see the header): window.open gives null, as a blocked pop-up does
      await page.evaluate(() => {
        const w = window as unknown as { __qaOpen?: typeof window.open };
        w.__qaOpen = window.open;
        window.open = () => null;
      });
    });

    await test.step("2. Click 'Explore More' on Marg Analytics", async () => {
      const sel = await exploreMore(app, 'Marg Analytics');
      expect(sel, "card 'Marg Analytics' has an 'Explore More' button").not.toBe('');
      await app.click(sel, { note: 'Explore More on Marg Analytics (pop-ups blocked)' });
      await app.sleep(5);
    });

    await test.step('3. Read the message', async () => {
      if (app.failed) return;
      await app.screenshot('TC_COTH_110_blocked');
      await expect(page.getByText(/Please Allow Pop-?Up First/i).first(), "message 'Please Allow PopUp First'").toBeVisible({ timeout: 15000 });
      expect(opened, 'no tab opens while pop-ups are blocked').toEqual([]);
      await app.click('xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnYes"])[1]', { optional: true, insideModal: true, note: 'Close the message' });
    });

    await test.step("4. Allow pop-ups for the site and click 'Explore More' on Marg Analytics again", async () => {
      if (app.failed) return;
      await page.evaluate(() => {
        const w = window as unknown as { __qaOpen?: typeof window.open };
        if (w.__qaOpen) window.open = w.__qaOpen;
      });
      const popup = page.context().waitForEvent('page', { timeout: 30000 }).catch(() => null);
      const sel = await exploreMore(app, 'Marg Analytics');
      await app.click(sel, { note: 'Explore More on Marg Analytics (pop-ups allowed)' });
      const tab = await popup;
      expect(tab, 'with pop-ups allowed the analytics link opens in a new tab').not.toBeNull();
      await tab!.waitForLoadState('domcontentloaded', { timeout: 30000 }).catch(() => undefined);
      await app.note(`Marg Analytics tab: ${tab!.url()}`);
      expect(tab!.url(), 'the new tab has the analytics link').toMatch(/^https?:\/\//);
      await tab!.close();
      await page.bringToFront();
    });
  } finally {
    page.context().off('page', onPage);
    await page.evaluate(() => {
      const w = window as unknown as { __qaOpen?: typeof window.open };
      if (w.__qaOpen) window.open = w.__qaOpen;
    }).catch(() => undefined);
  }
  await os.home(app);
});
