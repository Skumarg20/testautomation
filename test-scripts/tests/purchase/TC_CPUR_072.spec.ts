// TC_CPUR_072: Alt+P opens the purchase entry window from anywhere   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY), as for every purchase case of this chunk ("any QA test company").
// Test data: none (the bills are closed with Esc, Yes; nothing is saved).
// Screens: Alt+P new Purchase Bill (TC_CPUR_037 / TC_CPUR_054, passed); Sale > Bill list Alt+M (outstandingSteps.saleBillList,
// live-verified); the entry window's route /transaction (sheet).
// Destructive: no.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

/** Alt+P -> the new Purchase Bill entry window (/transaction) with the Select Party list. */
async function altP(app: App, from: string): Promise<void> {
  await app.press('Alt+p', { note: `Alt+P from ${from}` });
  await app.sleep(2);
  // some companies ask 'How would you like to create your purchase bill?' first (TC_CPUR_009, passed)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true, ifText: 'How would you like', unlessText: 'Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.screenshot(`TC_CPUR_072_${from.replace(/\W+/g, '_')}`);
  expect(new URL(app.page.url()).pathname, `from ${from}: the entry window /transaction opens`).toContain('/transaction');
  // a Purchase Bill (not a sale bill): its header has the supplier's Invoice Date box txtisInvoiceDate<n> (backend/knowledge/purchase.yaml)
  expect(await app.page.locator('input[id^="txtisInvoiceDate"]').count(), `from ${from}: it is a Purchase Bill (Invoice Date box)`).toBeGreaterThan(0);
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]', { note: `from ${from}: the Select Party list is open` });
}

test('Alt+P opens the purchase entry window from anywhere',
  { tag: ['@TC_CPUR_072', '@p3', '@purchase', '@keyboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_072', createsData: false });

  try {
    await test.step('1. Log in and stay on the Dashboard', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      expect(new URL(app.page.url()).pathname, 'on the Dashboard').toContain('/dashboard');
    });

    await test.step('2. Press Alt+P', async () => {
      await altP(app, 'the Dashboard');
    });

    await test.step('3. Close the bill (Esc, Yes), open Sale > Bill list and press Alt+P again', async () => {
      await pur.leaveBill(app);
      await os.saleBillList(app);
      expect(new URL(app.page.url()).pathname, 'on the Sale > Bill list').not.toContain('/transaction');
      await altP(app, 'the Sale Bill list');
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
    });
  }
});
