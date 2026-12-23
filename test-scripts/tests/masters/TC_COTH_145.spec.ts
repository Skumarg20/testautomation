// TC_COTH_145: Alt+L opens the Ledger list and Alt+I the Item list   (P2; company QA Billing General)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it only waited for the titles; this one also checks that
// the screen is the same one the menu opens (its route, from lib/data/screens.json 'item' and backend/knowledge
// masters_admin.yaml sidebar: Ledger = /partymaster/list, Item = /item-master/list) and that no browser action happened.
// Test data: none (read only). The lists may be empty or not: the case only checks which screen opens.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Alt+L opens the Ledger list and Alt+I the Item list',
  { tag: ['@TC_COTH_145', '@p2', '@masters', '@shortcut'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_145', createsData: false });
  const page = app.page;
  const pagesBefore = page.context().pages().length;
  const host = () => new URL(page.url()).host;
  let appHost = '';

  await test.step('1. Open the dashboard (Alt+H)', async () => {
    await app.useCompany('QA Billing General');
    await os.home(app);
    appHost = host();
  });

  await test.step('2. Click an empty area of the dashboard so no field has focus', async () => {
    await page.mouse.click(5, Math.round((page.viewportSize()?.height ?? 700) - 5));
    await page.evaluate(() => { const e = document.activeElement as HTMLElement | null; if (e && e !== document.body) e.blur(); });
    const focused = await page.evaluate(() => (document.activeElement?.tagName || '').toLowerCase());
    expect(focused, 'no text box has the focus').not.toMatch(/^(input|textarea|select)$/);
  });

  await test.step('3-4. Press Alt+L; read the title of the screen that opens (expect Ledger list)', async () => {
    await app.press('Alt+L', { note: 'Alt+L' });
    await app.waitText('Ledger Master');
    await app.sleep(2);
    expect(new URL(page.url()).pathname, 'Alt+L opened Master > Accounts Master > Ledger (/partymaster/list)').toMatch(/\/partymaster\/list/i);
    expect(host(), 'no browser action: still in MargBooks').toBe(appHost);
    expect(page.context().pages().length, 'no browser action: no new tab or window').toBe(pagesBefore);
    await app.screenshot('TC_COTH_145_L');
  });

  await test.step('5. Press Esc to close it and return to the dashboard', async () => {
    await app.press('Escape');
    await app.sleep(2);
    await os.home(app);
    expect(new URL(page.url()).pathname, 'back on the dashboard').toMatch(/^\/dashboard/);
  });

  await test.step('6-7. Press Alt+I; read the title of the screen that opens (expect Item list)', async () => {
    await page.evaluate(() => { const e = document.activeElement as HTMLElement | null; if (e && e !== document.body) e.blur(); });
    await app.press('Alt+I', { note: 'Alt+I' });
    await app.waitText('Item List');
    await app.sleep(2);
    expect(new URL(page.url()).pathname, 'Alt+I opened Master > Inventory Master > Item (/item-master/list)').toMatch(/\/item-master\/list/i);
    expect(host(), 'no browser action: still in MargBooks').toBe(appHost);
    expect(page.context().pages().length, 'no browser action: no new tab or window').toBe(pagesBefore);
    await app.screenshot('TC_COTH_145_I');
  });

  await test.step('8. Press Esc to close it and return to the dashboard', async () => {
    await app.press('Escape');
    await app.sleep(2);
    await os.home(app);
    expect(new URL(page.url()).pathname, 'back on the dashboard').toMatch(/^\/dashboard/);
  });
});
