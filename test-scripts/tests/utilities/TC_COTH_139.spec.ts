// TC_COTH_139: Ctrl+H opens Settings from any screen   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Shortcut: careportal 304692 (Settings Ctrl + H). Item List: Alt+I, marker 'Item List', URL /item-master/list
// (lib/data/screens.json; lib/testData.ts ensureItem). The list is clicked on its grid header (not a text box).
// "The browser's own History page does not open": no new tab / page opens and the app's URL does not change.
// Company: QA GST Billing General (os.COMPANY). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Ctrl+H opens Settings from any screen',
  { tag: ['@TC_COTH_139', '@p3', '@utilities', '@shortcut'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_139', createsData: false });
  const page = app.page;
  let url = '';
  let pages = 0;

  await test.step('1. Press Alt+I (or Master > Inventory Master > Item) to open the Item list', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    await app.press('Alt+i', { note: 'Item List (Alt+I)' });
    await app.waitText('Item List');
    await app.sleep(2);
  });

  await test.step('2. Click on the list (not inside a text box)', async () => {
    await app.click('xpath=(//div[contains(@class,"ag-header-cell")])[1]', { note: 'Click the list (grid header)' });
    await app.sleep(1);
    const tag = await page.evaluate(() => document.activeElement?.tagName || '');
    expect(tag, 'the cursor is not in a text box').not.toMatch(/^(INPUT|TEXTAREA)$/);
    url = page.url();
    pages = page.context().pages().length;
  });

  await test.step('3. Press Ctrl+H', async () => {
    await app.press('Control+h', { note: 'Ctrl+H' });
    await app.sleep(2);
  });

  await test.step('4. Look at the window that opens', async () => {
    await app.waitText('Dashboard Setting', { note: "'Dashboard Setting' window opens" });
    await app.screenshot('TC_COTH_139');
    await expect(page.getByText('Item List').first(), "the 'Dashboard Setting' window is over the Item list").toBeAttached();
    expect(page.context().pages().length, "the browser's own History page does not open (no new tab)").toBe(pages);
    expect(page.url(), 'the app did not navigate away (no browser History page)').toBe(url);
  });

  await test.step('5. Press Esc', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await app.assertNoText('Dashboard Setting', { note: 'Esc closes it' });
    await app.assertText('Item List', { note: 'the Item list is still shown' });
    expect(page.url(), 'still on the Item list').toBe(url);
  });

  await os.home(app);
});
