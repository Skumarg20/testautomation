// TC_CPUR_088: F11 in Invoice No. opens the Import Bill window   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: Alt+P / 'Select Party' / 'Start Manual Entry' / Invoice No. input[id^="txtentryNo"] (placeholder 'F11 -
// Import') from lib/purchaseSteps.ts and TC_CPUR_061; supplier creation in Select Party from
// lib/outstandingMoreSteps.createSupplier (live 14-Dec-2026).
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_088_<time>) in the place of the sheet's QA_Supplier.
// Data notes: company QA GST Billing General (os.COMPANY). The Import Bill window only opens; nothing is imported or saved.
// Destructive: creates a supplier; the bill is left unsaved.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';

const IMPORT_WIN = 'xpath=(//ngb-modal-window[contains(.,"Import")])[last()]';

test('F11 in Invoice No. opens the Import Bill window → Alt+P → new supplier → Start Manual Entry → Invoice No., Enter, Enter → back in Invoice No. → F11 → Import Bill with Import From, Method Name, File Path, Show un-matched',
  { tag: ['@TC_CPUR_088', '@p2', '@purchase', '@import'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_088', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_088');
  const inv = os.freshName('QA088');

  await test.step('1. Log in and open the QA company', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step('2. Press Alt+P (or Purchase > Bill, then Create / F2) to open a new Purchase Bill', async () => {
    await pur.home(app);
    await app.press('Alt+p', { note: 'Alt+P: new Purchase Bill' });
    await app.waitText('Select Party');
    await app.sleep(2);
  });

  await test.step('3-4. In the Select Party list type QA_Supplier in the search box and press Enter; click Start Manual Entry', async () => {
    await omore.createSupplier(app, supplier);         // the new supplier of this run
    await pur.pickParty(app, supplier);                 // Enter, 'Start Manual Entry' when asked
    await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  });

  await test.step('5. In Invoice No. type a new supplier invoice no. (e.g. QA-2411-01) and press Enter; press Enter again to keep Invoice Date = today', async () => {
    await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.press('Enter', { note: 'Invoice Date: today' });
    await app.sleep(2);
    await pur.closePendingWindow(app);
  });

  await test.step('6. Click back into Invoice No. and press F11', async () => {
    await app.click('input[id^="txtentryNo"]', { note: 'Invoice No.' });
    await app.press('F11', { target: 'input[id^="txtentryNo"]' });
    await app.waitText('Import');
    await app.sleep(2);
    const text = (await app.page.locator(IMPORT_WIN).innerText()).replace(/\s+/g, ' ');
    await app.note(`Import window: ${text.slice(0, 400)}`);
    await app.screenshot('TC_CPUR_088');
    expect(text, "'Import Bill' window opens").toMatch(/Import Bill/i);
    expect(text, 'it has Import From').toMatch(/Import From/i);
    expect(text, 'it has Method Name').toMatch(/Method Name/i);
    expect(text, 'it has File Path').toMatch(/File Path/i);
    expect(text, 'it has Show un-matched').toMatch(/Show Un-?Match/i);
  });

  await pur.leaveBill(app);
});
