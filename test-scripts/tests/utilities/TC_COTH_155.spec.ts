// TC_COTH_155: Other Apps icon opens a sibling product without signing in again   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Header icon 'Other Apps' (SSO_v1.0.pptx slide 5) is found by its title / aria-label / tooltip text (never recorded).
// The product list is the block that appears after the click; its first product entry is clicked. The product may open
// in this tab or in a new one: the script follows whichever shows it.
// "Already signed in (no login screen)": the product's page has no password box and its URL has no 'login' / 'signin'.
// QUESTION: the product list markup and which products the test login may open are not documented (UNVERIFIED);
// the script takes the first product offered.
// Company: QA GST Billing General (os.COMPANY). Test data: none. Not destructive (the product is only opened).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const ICON = 'xpath=(//*[@title="Other Apps" or @aria-label="Other Apps" or @data-original-title="Other Apps" or normalize-space(text())="Other Apps"])[1]';

test('Other Apps icon opens a sibling product without signing in again',
  { tag: ['@TC_COTH_155', '@p3', '@utilities', '@header'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_155', createsData: false });
  const page = app.page;
  let products: { text: string; i: number }[] = [];
  let product: Page | null = null;
  let home = '';

  await test.step("1. Click the 'Other Apps' icon at the top right of the header", async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    home = page.url();
    await page.evaluate(() => document.querySelectorAll('a, button, li, div, span').forEach((e) => e.setAttribute('data-qa-pre', '1')));
    await app.click(ICON, { note: "Header icon 'Other Apps'" });
    await app.sleep(2);
  });

  await test.step('2. Read the product list', async () => {
    // entries that appeared after the click (no data-qa-pre mark), visible, with a short text
    products = await page.evaluate(() => ([...document.querySelectorAll('a, button, li, div, span')] as HTMLElement[])
      .filter((e) => !e.hasAttribute('data-qa-pre') && e.getClientRects().length && e.childElementCount <= 3)
      .map((e, i) => { e.setAttribute('data-qa-app', String(i)); return { text: (e.innerText || '').replace(/\s+/g, ' ').trim(), i }; })
      .filter((x) => x.text && x.text.length < 40 && !/^other apps$/i.test(x.text)));
    await app.note(`Other Apps list: ${JSON.stringify(products.map((p) => p.text))}`);
    await app.screenshot('TC_COTH_155_list');
    expect(products.length, 'the product list opens').toBeGreaterThan(0);
  });

  await test.step('3. Click one product', async () => {
    if (app.failed) return;
    const popup = page.context().waitForEvent('page', { timeout: 20000 }).catch(() => null);
    await app.click(`[data-qa-app="${products[0].i}"]`, { note: `Product '${products[0].text}'` });
    product = await popup;
    if (!product) product = page;
    await product.waitForLoadState('domcontentloaded', { timeout: 30000 }).catch(() => undefined);
    await product.waitForTimeout(5000);
  });

  await test.step('4. Look at the page that opens', async () => {
    if (app.failed || !product) return;
    const p = product as Page;
    await app.note(`product page: ${p.url()}`);
    await p.screenshot({ path: `${app.outDir}/TC_COTH_155_product.png` }).catch(() => undefined);
    expect(p.url(), 'the chosen product opened (not the MargBooks dashboard)').not.toBe(home);
    expect(p.url(), 'no login screen').not.toMatch(/log-?in|sign-?in/i);
    expect(await p.locator('input[type="password"]:visible').count(), 'already signed in: no password box').toBe(0);
    if (p !== page) { await p.close(); await page.bringToFront(); }
  });

  await page.evaluate(() => document.querySelectorAll('[data-qa-pre],[data-qa-app]').forEach((e) => { e.removeAttribute('data-qa-pre'); e.removeAttribute('data-qa-app'); })).catch(() => undefined);
  if (page.url() !== home) await app.goto('/dashboard');
  await os.home(app);
});
