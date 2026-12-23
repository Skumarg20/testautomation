// TC_CPUR_098: 'Purchase Order' = No hides Purchase > Order; Yes shows it   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Setting: Control Room 'Purchase Order' (Yes at start, the precondition) set with app.setSetting, which saves and
// refreshes the page; the fixture puts it back after the test.
// Side menu: group toggles a[href^="#menu-3-"] (Purchase) and entries a[id^="menu-3-"][title=...] from
// lib/purchaseSteps.purchaseMenu (TC_CPUR_061 / TC_PUR_001, passed).
// Test data: none. Data notes: company QA GST Billing General (os.COMPANY).
// Destructive: changes one Control Room setting, put back by the fixture.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

const ENTRY = (title: string) => `xpath=//a[starts-with(@id,"menu-3-") and @title="${title}"]`;

/** Dashboard, then the side menu's Purchase group opened (the other group folded first). */
async function openPurchaseMenu(app: App): Promise<void> {
  await pur.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: fold the other group' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase' });
  await app.sleep(2);
  await app.assertVisible(ENTRY('Bill'), { note: 'The Purchase menu is open (Bill is shown)' });
}

test("'Purchase Order' = No hides Purchase > Order; Yes shows it → Control Room Purchase Order = No → Purchase menu has no Order → Purchase Order = Yes → Order is shown again",
  { tag: ['@TC_CPUR_098', '@p2', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_098', createsData: false });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Purchase Order = Yes', { note: "Precondition: 'Purchase Order' = Yes at start" });

  await test.step("1-2. Open Control Room > Configure and search 'Purchase Order'; set No; Esc, Save Changes Yes, refresh", async () => {
    await app.setSetting('Purchase Order = No', { note: 'Purchase Order = No (put back after the test)' });
  });

  await test.step('3. Open the Purchase menu', async () => {
    await openPurchaseMenu(app);
    await app.screenshot('TC_CPUR_098_no');
    expect(await app.page.locator(ENTRY('Order')).filter({ visible: true }).count(), 'No: Purchase > Order is hidden').toBe(0);
  });

  await test.step('4. Set Yes again', async () => {
    await app.setSetting('Purchase Order = Yes');
  });

  await test.step('5. Open the Purchase menu', async () => {
    await openPurchaseMenu(app);
    await app.screenshot('TC_CPUR_098_yes');
    await app.assertVisible(ENTRY('Order'), { note: 'Yes: Order is shown again' });
  });

  await os.home(app);
});
