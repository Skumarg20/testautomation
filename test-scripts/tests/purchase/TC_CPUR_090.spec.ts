// TC_CPUR_090: Opening the file picker without Import From / method warns 'Select import From and create new method name!'   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: Alt+P / 'Select Party' / 'Start Manual Entry' / Invoice No. input[id^="txtentryNo"] from lib/purchaseSteps.ts;
// supplier creation from lib/outstandingMoreSteps.createSupplier (live 14-Dec-2026); the warning text from
// codekb marg-setup-module/import-backup-migration.md 3.6 (AlertMsg.importtypeSelect).
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_090_<time>) in the place of the sheet's QA_Supplier.
// Data notes: company QA GST Billing General (os.COMPANY). The file picker is caught with Playwright's 'filechooser'
// event: it must not fire.
// Destructive: creates a supplier; the bill is left unsaved.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';

const IMPORT_WIN = '(//ngb-modal-window[contains(.,"Import")])[last()]';

test("Opening the file picker without Import From / method warns 'Select import From and create new method name!' → Alt+P → new supplier → Invoice No. → F11 → Import From and Method Name empty → File Path → warning, no file picker",
  { tag: ['@TC_CPUR_090', '@p3', '@purchase', '@import'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_090', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_090');
  const inv = os.freshName('QA090');
  let picker = false;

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
    await omore.createSupplier(app, supplier);
    await pur.pickParty(app, supplier);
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

  await test.step('6. In Invoice No. press F11', async () => {
    await app.click('input[id^="txtentryNo"]', { note: 'Invoice No.' });
    await app.press('F11', { target: 'input[id^="txtentryNo"]' });
    await app.sleep(4);
    // live 17-Dec-2026 (runs A1 / probe 2): with a typed Invoice No. F11 does nothing; from an EMPTY Invoice No. it opens
    // 'Import Bill' (Select File Format). The number typed in step 5 is cleared and F11 pressed again (noted in the log).
    if (!(await os.seen(app, 'Import Bill'))) {
      await app.note('F11 with a typed Invoice No. opened nothing: Invoice No. cleared, F11 again');
      await app.fill('input[id^="txtentryNo"]', '', { note: 'Invoice No. emptied' });
      await app.press('F11', { target: 'input[id^="txtentryNo"]' });
    }
    await app.waitText('Import Bill');
    await app.sleep(2);
  });

  await test.step('7. Leave Import From and Method Name empty', async () => {
    // live 17-Dec-2026: 'Import From' is now the 'Select File Format' row (MARG TO MARG / EXCEL / CSV / GST Standard);
    // nothing is picked there and no Method Name is given
    const state = await app.page.locator(`xpath=${IMPORT_WIN}`).innerText().catch(() => '');
    await app.note(`Import Bill window: ${state.replace(/\s+/g, ' ').slice(0, 300)}`);
    await app.screenshot('TC_CPUR_090_import_bill');
  });

  await test.step('8. Click File Path', async () => {
    app.page.once('filechooser', () => { picker = true; });
    const toasts = os.watchToasts(app);
    const area = `xpath=(${IMPORT_WIN}//*[contains(normalize-space(text()),"Select File to Upload") or contains(normalize-space(text()),"File Path")])[1]`;
    if (await app.page.locator(area).count()) {
      await app.click(area, { insideModal: true, note: 'File Path / Select File to Upload' });
    } else {
      await app.note("No File Path / upload area before an import format is picked: 'Proceed | F10' pressed (the only way on)");
      await app.click(`xpath=${IMPORT_WIN}//button[@id="btn-Save"]`, { insideModal: true, note: 'Proceed | F10' });
    }
    await app.sleep(2.5);
    await app.screenshot('TC_CPUR_090');
    const said = `${await toasts()} ${await app.page.locator('ngb-modal-window').allInnerTexts().then((a) => a.join(' '), () => '')}`;
    await app.note(`After the click: ${said.replace(/\s+/g, ' ').slice(0, 300)}`);
    expect(said, "Warning 'Select import From and create new method name!'").toMatch(/Select import From and create new method name/i);
    expect(picker, 'the file picker does not open').toBe(false);
  });

  await pur.leaveBill(app);
});
