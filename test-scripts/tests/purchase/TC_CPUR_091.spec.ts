// TC_CPUR_091: Import method saved without a Quantity column warns 'Quantity is required.'   (P3)
// Source: backend/config/case_details.json = the reviewer's 'Validated Manual Test Steps' (Ashutosh Solanki sheet,
// tab 15-12-2026, verdict 'Review - usable', no gaps). Steps below word for word.
// Written 18-Dec-2026 from the live probes of the Import screens (lib/importSteps.ts header).
// Company: QA GST Billing General (os.COMPANY); its 'Multi Unit Required In Purchase' is No (QA baseline), as the
// precondition asks - the check is read, not changed.
// LIVE DIFFERENCE (18-Dec-2026): F11 in Invoice No. opens 'Import Bill' (Select File Format: MARG TO MARG / EXCEL / CSV /
// GST Standard) and it has no 'create new method' there; a new import method is made in Utilities > Import Method
// (/setup/importmethod, Method Name: F2 - Create New). Steps 1-6 are done on the bill as written; steps 7-10 on that page.
// Test data the script makes itself: an Excel file (Item Name, Qty, Rate) written by lib/xlsxFile.ts; a new method name
// QA091_<time> (it must NOT be saved).
// Expected: warning 'Quantity is required.'; the method is not saved.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as imp from '../../lib/importSteps';
import * as cr from '../../lib/controlRoom';
import { writeXlsx } from '../../lib/xlsxFile';

const SUPPLIER = 'QA_Supplier';

test("Import method saved without a Quantity column warns 'Quantity is required.'",
  { tag: ['@TC_CPUR_091', '@p3', '@purchase', '@import'] }, async ({ app }) => {
  test.setTimeout(20 * 60_000);
  app.meta({ id: 'TC_CPUR_091', createsData: false });
  const method = os.freshName('QA091');
  const inv = os.freshName('QA091').replace('_', '-');
  // the case is 'an import method saved WITHOUT a Quantity column': the file has no Qty column (live 18-Dec-2026, run 2: a
  // 'Qty' header is mapped to 'Item Qty' by the app itself, so it could not be left unmapped)
  const file = writeXlsx('QA_CPUR_091', [['Item Name', 'Rate'], ['QA_Item_GST12', 100], ['QA_Item_GST5', 200]]);
  let said = '';

  await test.step('1. Log in and open the QA company', async () => {
    await app.useCompany(os.COMPANY);
    const mu = await cr.readSetting(app.page, 'Multi Unit Required In Purchase');
    await app.note(`Precondition: Multi Unit Required In Purchase = ${mu.value}`);
    expect(String(mu.value).trim(), "precondition 'Multi Unit Required In Purchase' = No").toBe('No');
  });

  await test.step('2. Press Alt+P (or Purchase > Bill, then Create / F2) to open a new Purchase Bill', async () => {
    await pur.newPurchaseBill(app);
  });

  await test.step('3. In the Select Party list type QA_Supplier in the search box and press Enter', async () => {
    await td.pickOrCreateSupplier(app, SUPPLIER);
  });

  await test.step("4. In 'How would you like to create your purchase bill?' click 'Start Manual Entry'", async () => {
    await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER);
  });

  await test.step('5. In Invoice No. type a new supplier invoice no. (e.g. QA-2411-01) and press Enter; press Enter again to keep Invoice Date = today', async () => {
    await pur.billHeader(app, inv);
  });

  await test.step('6. In Invoice No. press F11', async () => {
    await app.click('input[id^="txtentryNo"]', { note: 'Invoice No.' });
    await app.press('F11', { target: 'input[id^="txtentryNo"]' });
    await app.sleep(3);
    if (!(await os.seen(app, 'Import Bill'))) {
      await app.note('F11 with a typed Invoice No. opened nothing: Invoice No. emptied, F11 again (live 17-Dec-2026)');
      await app.fill('input[id^="txtentryNo"]', '', { note: 'Invoice No. emptied' });
      await app.press('F11', { target: 'input[id^="txtentryNo"]' });
    }
    await app.waitText('Import Bill');
    const w = (await app.page.locator('ngb-modal-window').allInnerTexts().catch(() => [] as string[])).join(' ');
    await app.note(`Import Bill window: ${w.replace(/\s+/g, ' ').slice(0, 300)} - no 'create new method' here; the method is made in Utilities > Import Method`);
    await app.screenshot('TC_CPUR_091_import_bill');
    await pur.leaveBill(app);
  });

  await test.step("7. Import From: 'Purchase Import from Excel'", async () => {
    await imp.openImportMethod(app);
  });

  await test.step('8. Create a new method', async () => {
    await imp.newMethodName(app, method);
    await imp.importDetails(app, { importTo: 'Bill', row: 1, col: 'A' });
    const up = await imp.chooseFile(app, file);
    expect(up.picker, 'the file picker opens for the Excel file').toBe(true);
    await app.sleep(3);
    const rows = await imp.mappingRows(app);
    await app.screenshot('TC_CPUR_091_mapping');
    expect(rows.map((r) => r[1]), 'the Excel columns are listed in Product Mapping').toEqual(expect.arrayContaining(['Item Name', 'Rate']));
  });

  await test.step('9. Map item and rate but leave Quantity unmapped', async () => {
    await imp.mapColumn(app, 'Item Name', /^(item name|product name|item|product)$/i);
    await imp.mapColumn(app, 'Rate', /^(purchase rate|rate|item rate|p\.? ?rate)$/i);
    const mapped = await imp.mappingRows(app);
    await app.screenshot('TC_CPUR_091_mapped');
    expect(mapped.some((r) => /qty|quantity/i.test(r[2])), 'Quantity is not mapped').toBe(false);
  });

  await test.step('10. Click Save', async () => {
    said = await imp.saveMethod(app);
    await app.screenshot('TC_CPUR_091');
    expect(said, "Warning 'Quantity is required.'").toMatch(/Quantity is required/i);
  });

  await test.step('The method is not saved', async () => {
    await pur.home(app);
    expect(await imp.methodExists(app, method), `method ${method} is not saved`).toBe(false);
    await pur.home(app);
  });
});
