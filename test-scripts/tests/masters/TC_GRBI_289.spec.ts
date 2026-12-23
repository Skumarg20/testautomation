// TC_GRBI_289: Master > Sales Promotions menu opens the scheme list for a Grocery company   (P2; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Settings: Sales Promotions (CR 4161, QA Grocery baseline No) = Yes with ensureSetting; the fixture puts it back.
// Screens / selectors: side-menu search 'Sales Prom' > 'Master / Sales Promotions' and the heading 'Scheme Management'
// (masters/TC_GRBI_295, passed 19-Nov-2026); route /mstr/scheme/list (sheet, KBM 6.1).
// QUESTION: the Edit / View / Delete icons of the Action column are drawn per scheme row; the QA company may have no scheme,
// so the spec asserts the Action column header and, when a row is listed, its Edit / View / Delete buttons.
// Test data: none (read-only).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Grocery';

test('Master > Sales Promotions menu opens the scheme list for a Grocery company',
  { tag: ['@TC_GRBI_289', '@p2', '@masters', '@schemes'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_289', createsData: false });

  await test.step('1. Open the left menu Master', async () => {
    await app.useCompany(CO);
    await app.ensureSetting('Sales Promotions = Yes', { note: 'precondition (put back by the fixture)' });
    await os.home(app);
    await app.hover('#lft-dropdown', { note: 'Left menu' });
    await app.sleep(1);
    await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true, note: 'Menu search: Sales Prom' });
    await app.sleep(2);
    await app.assertVisible('xpath=//p[normalize-space()="Master / Sales Promotions"]', { note: 'Master > Sales Promotions is in the menu' });
  });

  await test.step('2. Click Sales Promotions', async () => {
    await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true, note: 'Sales Promotions' });
    await app.waitText('Scheme Management');
    await app.sleep(3);
    expect(new URL(app.page.url()).pathname, 'the scheme list opens (route /mstr/scheme/list)').toMatch(/\/mstr\/scheme\/list/i);
  });

  await test.step('3. Look at the page header, the search bar, the filters and the list columns', async () => {
    await app.screenshot('TC_GRBI_289');
    await app.assertVisible('xpath=//input[contains(translate(@placeholder,"SEARCH","search"),"search")][not(ancestor::ngb-modal-window)][not(@id="controlRoomSearchField")]', { note: 'a Search bar' });
    await app.assertVisible('xpath=//*[normalize-space(text())="Status"][not(ancestor::ngb-modal-window)]', { note: 'a Status filter' });
    await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Action")]', { note: 'an Action column' });
    await app.assertVisible('xpath=//button[contains(normalize-space(.),"Create")]', { note: 'a Create button' });
    const rows = app.failed ? 0 : await app.page.locator('xpath=//div[contains(@class,"ag-center-cols-container")]//div[@role="row"][@row-index]').count();
    await app.note(`Schemes listed: ${rows}`);
    if (rows > 0) {
      const btns = await app.page.locator('xpath=(//div[@role="row"][@row-index="0"])//button').evaluateAll((bs) =>
        bs.map((b) => `${b.getAttribute('title') || ''} ${b.id} ${b.className} ${(b as HTMLElement).innerText}`.toLowerCase()).join(' '));
      for (const a of ['edit', 'view', 'delete']) expect(btns, `the Action column has ${a} on a scheme row`).toContain(a);
    }
    await os.home(app);
  });
});
