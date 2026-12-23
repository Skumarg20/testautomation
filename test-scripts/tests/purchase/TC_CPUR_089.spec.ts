// TC_CPUR_089: Purchase import from Excel with a saved method maps items and loads the bill   (P1)
// Source: backend/config/case_details.json = the reviewer's 'Validated Manual Test Steps' (Ashutosh Solanki sheet,
// tab 15-12-2026, verdict 'Review - usable', no gaps). Steps below word for word.
// Rewritten 18-Dec-2026 (the old spec was test.fixme: no Excel file, no method). Live screens: lib/importSteps.ts header.
// Company: QA GST Billing General (os.COMPANY). Supplier QA_Supplier (created when missing).
// Test data the script makes itself:
//   - the Excel purchase file (Item Name / Qty / Rate: QA_Item_GST12 2 x 100, QA_Item_GST5 1 x 200) by lib/xlsxFile.ts;
//   - the import method 'QA_Purchase Import' (Utilities > Import Method, Purchase Bill -> Bill, Item Name / Qty / Rate
//     mapped) when it is missing (kept as QA data, like the other QA masters).
// LIVE: F11 opens 'Import Bill' only from an EMPTY Invoice No. (live 17-Dec-2026), so the number of step 5 is typed after
// the import. 'Import From: Purchase Import from Excel' = the EXCEL card of that window.
// Destructive: saves one purchase bill; it is deleted in clean-up.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as imp from '../../lib/importSteps';
import { writeXlsx } from '../../lib/xlsxFile';

const SUPPLIER = 'QA_Supplier';
const METHOD = 'QA_Purchase Import';
const LINES: [string, number, number][] = [['QA_Item_GST12', 2, 100], ['QA_Item_GST5', 1, 200]];

test('Purchase import from Excel with a saved method maps items and loads the bill',
  { tag: ['@TC_CPUR_089', '@p1', '@purchase', '@import'] }, async ({ app }) => {
  test.setTimeout(25 * 60_000);
  app.meta({ id: 'TC_CPUR_089', createsData: true });
  const inv = os.freshName('QA089').replace('_', '-');
  const file = writeXlsx('QA_Purchase_Import', [['Item Name', 'Qty', 'Rate'], ...LINES]);
  let saved = false;

  try {
    await test.step('1. Log in and open the QA company', async () => {
      await app.useCompany(os.COMPANY);
      // precondition 3: the import method 'QA_Purchase Import'
      await imp.ensureMethod(app, METHOD, file, { 'Item Name': imp.FIELD.item, Qty: imp.FIELD.qty, Rate: imp.FIELD.rate });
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
      await app.note(`Invoice No. ${inv} is typed after the import (F11 works only from an empty Invoice No.)`);
    });

    await test.step("6-11. In Invoice No. press F11; Import From: 'Purchase Import from Excel'; Method Name: 'QA_Purchase Import'; File Path: pick the Excel file; Show un-matched: All; click Save", async () => {
      await imp.f11ExcelImport(app, METHOD, file, 'All');
    });

    await test.step("12. In 'Item Mapping' press Enter on each un-mapped item and select the QA_ item, then click Save", async () => {
      await app.waitText('Mapping');
      const win = (await app.page.locator('ngb-modal-window').allInnerTexts().catch(() => [] as string[])).join(' ');
      await app.note(`Item Mapping: ${win.replace(/\s+/g, ' ').slice(0, 400)}`);
      await app.screenshot('TC_CPUR_089_item_mapping');
      for (const [item] of LINES) expect(win, `Item Mapping lists the file item ${item}`).toContain(item);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(),"Save") or contains(normalize-space(),"Proceed") or contains(normalize-space(),"F10")]', { insideModal: true, note: 'Item Mapping: Save' });
      await app.sleep(5);
    });

    await test.step('13. Check the grid, press F10 and save', async () => {
      for (let i = 0; i < LINES.length; i++) {
        const [item, qty, rate] = LINES[i];
        await app.assertVisible(`xpath=//div[@row-index="${i}"]//div[@col-id="itemLinkID"][contains(normalize-space(),"${item}")]`, { note: `Line ${i + 1}: ${item}` });
        const q = os.num(await app.page.locator(`xpath=(//div[@row-index="${i}"]//div[@col-id="quantity"])[1]`).innerText());
        const r = os.num(await app.page.locator(`xpath=(//div[@row-index="${i}"]//div[@col-id="salePurchaseRate"])[1]`).innerText());
        await app.note(`Line ${i + 1}: ${item} qty ${q} rate ${r}`);
        expect([q, r], `Line ${i + 1} has the file qty and rate`).toEqual([qty, rate]);
      }
      await app.screenshot('TC_CPUR_089_grid');
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
      await app.press('Enter');
      await app.sleep(1.5);
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      expect(await toasts(), 'Bill saves').toMatch(/saved successfully/i);
      saved = true;
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (saved) await pur.deleteBill(app, inv); else await pur.leaveBill(app);
    });
  }
});
