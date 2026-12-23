// TC_COTH_153: History icon lists recently opened screens or records and opens one   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Panel: HomeLayoutComponent.openRecentHistory slides in '.recentHistoryPanel .itemControl' (homelayout.component.ts:1385,
// code-kb). The header icon is found by its title / aria-label / tooltip text 'History' (never recorded).
// Screens: Sale > Bill list = Alt+M, marker 'Sale Bill List'; Item list = Alt+I, marker 'Item List' (screens.json).
// An entry is a visible leaf text in the panel; the Sale list entry matches /sale/i, the Item list entry /item/i.
// QUESTION: list order and click behaviour are UNVERIFIED in the sheet; asserted as the sheet expects (newest first).
// Company: QA GST Billing General (os.COMPANY). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const ICON = 'xpath=(//*[@title="History" or @title="Recent History" or @aria-label="History" or @data-original-title="History" or normalize-space(text())="History"])[1]';
const PANEL = '.recentHistoryPanel .itemControl';

/** The panel's entries top to bottom (visible leaf texts, the panel title left out). */
async function entries(app: App): Promise<string[]> {
  return app.page.evaluate((sel) => {
    const p = document.querySelector(sel) as HTMLElement | null;
    if (!p) return [] as string[];
    return ([...p.querySelectorAll('*')] as HTMLElement[])
      .filter((e) => e.childElementCount === 0 && e.getClientRects().length && (e.innerText || '').trim())
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
      .map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim())
      .filter((t) => !/^(recent )?history$/i.test(t));
  }, PANEL);
}

test('History icon lists recently opened screens or records and opens one',
  { tag: ['@TC_COTH_153', '@p3', '@utilities', '@header'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_153', createsData: false });
  let list: string[] = [];
  let saleAt = -1;

  await test.step('1. Open Sale > Bill (Sale list) and close it', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    await app.press('Alt+m', { note: 'Sale > Bill (Sale list)' });
    await app.waitText('Sale Bill List');
    await app.sleep(2);
    await os.home(app);
  });

  await test.step('2. Open Master > Inventory Master > Item (Item list) and close it', async () => {
    await app.press('Alt+i', { note: 'Item list' });
    await app.waitText('Item List');
    await app.sleep(2);
    await os.home(app);
  });

  await test.step("3. Click the 'History' icon in the header", async () => {
    await app.click(ICON, { note: "Header icon 'History'" });
    await app.sleep(2);
    await app.assertVisible(PANEL, { note: 'the History panel is open' });
    await app.screenshot('TC_COTH_153');
  });

  await test.step('4. Read the list order', async () => {
    list = await entries(app);
    await app.note(`history entries: ${JSON.stringify(list)}`);
    const itemAt = list.findIndex((t) => /item/i.test(t));
    saleAt = list.findIndex((t) => /sale/i.test(t));
    expect(itemAt, 'the Item list is listed').toBeGreaterThanOrEqual(0);
    expect(saleAt, 'the Sale list is listed').toBeGreaterThanOrEqual(0);
    expect(itemAt, 'newest first: Item list above Sale list').toBeLessThan(saleAt);
  });

  await test.step('5. Click the Sale list entry', async () => {
    if (app.failed) return;
    const text = list[saleAt];
    await app.click(`xpath=(//*[contains(@class,"recentHistoryPanel")]//*[not(*)][normalize-space()=${JSON.stringify(text)}])[1]`, { note: `History entry '${text}'` });
    await app.sleep(3);
    await app.waitText('Sale Bill List', { note: 'clicking the entry opens the Sale list' });
  });

  await os.home(app);
});
