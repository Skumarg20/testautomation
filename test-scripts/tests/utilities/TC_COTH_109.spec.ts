// TC_COTH_109: Explore More on Payroll, Data Sharing, Marg Mart, MargLabz, Open API opens an external site in a new tab   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: route /other/other-product (OthersComponent; handlers MargHrLink -> LoginUser/LoginHrExpert, EcodSecure,
// MargMart, openApi, marglabz - others.component.ts:20-101). The 'Explore More' of a card is found as the only
// 'Explore More' inside the smallest block holding the card name (names compared without spaces / case).
// "Note the new tab's site": the new tab's URL must leave the MargBooks app host (an external product site).
// QUESTION: the card captions on screen may differ from the sheet's names (code-kb: 'Payroll Software', 'API',
// 'Marg Labz', 'Your Personal Ecommerce Portal (MargMart)'); the sheet's names are used.
// Company: QA GST Billing General (os.COMPANY). Test data: none. Not destructive (nothing is saved in MargBooks; the
// product sites are only opened and closed).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

/** Marks the 'Explore More' of the card `name` with data-qa-explore and returns its selector ('' when not found). */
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

const appHost = (page: Page) => new URL(page.url()).host;

test('Explore More on Payroll, Data Sharing, Marg Mart, MargLabz, Open API opens an external site in a new tab',
  { tag: ['@TC_COTH_109', '@p3', '@utilities', '@other_products'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_109', createsData: false });
  const page = app.page;
  let host = '';

  async function openAndClose(name: string): Promise<void> {
    if (app.failed) return;
    const sel = await exploreMore(app, name);
    expect(sel, `card '${name}' has an 'Explore More' button`).not.toBe('');
    const popup = page.context().waitForEvent('page', { timeout: 30000 }).catch(() => null);
    await app.click(sel, { note: `Explore More on ${name}` });
    const tab = await popup;
    expect(tab, `'Explore More' on ${name} opens a new tab`).not.toBeNull();
    await tab!.waitForLoadState('domcontentloaded', { timeout: 30000 }).catch(() => undefined);
    for (let w = 0; w < 20 && /^about:blank$/.test(tab!.url()); w++) await tab!.waitForTimeout(500);
    const url = tab!.url();
    await app.note(`${name}: new tab ${url}`);
    expect(url, `${name}: the new tab has a site`).toMatch(/^https?:\/\//);
    expect(new URL(url).host, `${name}: the new tab is the product's own site, not the MargBooks app`).not.toBe(host);
    await tab!.close();
    await page.bringToFront();
    await app.sleep(1);
  }

  await test.step('1. Open Other Products', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    host = appHost(page);
    await app.goto('/other/other-product', { note: 'Other Products' });
    await app.sleep(4);
    expect(page.url(), 'Other Products is open').toMatch(/\/other-product/);
  });

  await test.step("2. Click 'Explore More' on Payroll; note the new tab's site, close it", async () => {
    await openAndClose('Payroll');
  });

  await test.step('3. Repeat for Data Sharing, Marg Mart, MargLabz and Open API', async () => {
    for (const n of ['Data Sharing', 'Marg Mart', 'MargLabz', 'Open API']) await openAndClose(n);
  });

  await test.step('4. Return to the MargBooks tab and open any menu (e.g. Sale > Bill, then Esc)', async () => {
    if (app.failed) return;
    expect(page.url(), 'the MargBooks tab stays on Other Products').toMatch(/\/other-product/);
    await expect(page.getByText('Books From').first(), 'the MargBooks tab is still logged in (company header shown)').toBeVisible();
    await app.press('Alt+m', { note: 'Sale > Bill (Sale Bill List)' });
    await app.waitText('Sale Bill List');
    expect(page.url(), 'still logged in: the menu opens, no login page').not.toMatch(/login/i);
    await app.press('Escape');
    await app.sleep(1);
  });

  await os.home(app);
});
