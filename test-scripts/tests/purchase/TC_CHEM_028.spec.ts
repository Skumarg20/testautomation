// TC_CHEM_028: Expiry date format dd/MM/yyyy: purchase batch window asks a full date   (P2; registry setting 176)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Pharma Distribution (sheet). The expiry date format is a bill setting (Sale bill gear > Advance Setting >
// 'Expiry & MFG' > Configure): the spec reads it first and puts it back in a finally block (sheet step 12), because the
// fixture puts back only Control Room rows.
// Test data the script makes itself: a NEW supplier (QA_Supp_CHEM_028_<time>), a fresh Party Bill No. (QA-PB-<time>) and a
// NEW batch name (N028<time>) instead of the fixed QA_B_NEW1 (one run's batch must not mix with another's); the sale
// side uses the QA customer QA_Party_Debtor (as sales/TC_CHEM_017, passed in this company); nothing is sold.
// Selectors: gear #aControlRoomSetting, last tab = Advance Setting, 'Expiry & MFG4' Configure, Save #btn-Save from
// sales/TC_CHEM_017 (passed 20-Nov); purchase batch flow and sale batch window from purchase/TC_CHEM_145 (live 11-Dec);
// print preview text read with lib/barcodeSteps.previewPdf. TODO live: the format box of the Expiry & MFG window (refs:
// "UNVERIFIED: the format field label"), how a full date is typed in the expiry cell, the Current Stock Status screen
// (path of reports/TC_CPUR_199, never run) and the purchase list's print button.
// Destructive: saves a purchase bill in QA Pharma Distribution (deleted at the end).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';

const ITEM = 'QA_BATCH_ITEM';
const CUSTOMER = 'QA_Party_Debtor';
const FULL = '31/12/2027';
const FORMAT_BOX = 'xpath=(//ngb-modal-window//*[contains(translate(normalize-space(text()),"FORMAT","format"),"format")]/following::select[1])[1]';
const batchRow = (b: string) => `//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${b}"]]`;

/** Alt+N new Sale Bill, Enter on Date, QA_Party_Debtor in 'Select Party' (sales/TC_CHEM_017). */
async function newSaleBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+N', { note: 'New Sale Bill' });
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.press('Enter', { note: 'Date -> party list' });
  await app.waitText('Select Party');
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${CUSTOMER}"]`, { insideModal: true, note: `Party ${CUSTOMER}` });
  await app.press('Enter');
  await app.sleep(3);
}

/** Bill Settings gear > Advance Setting > Expiry & MFG > Configure: expiry date format = `want` (an option starting so); saved.
 *  Returns the option it had. */
async function setFormat(app: App, want: RegExp): Promise<string> {
  await app.click('#aControlRoomSetting', { note: 'Bill Settings gear icon' });
  await app.sleep(2.5);
  await app.click('xpath=(//tabs//ul/li)[last()]', { note: "'Advance Setting' tab" });
  await app.sleep(2);
  await app.click('xpath=//*[starts-with(normalize-space(),"Expiry & MFG")]/ancestor::*[.//button[normalize-space()="Configure"]][1]//button[normalize-space()="Configure"]', { note: "Configure on the 'Expiry & MFG' card" });
  await app.waitText('Expiry Date Required?');
  await app.sleep(1.5);
  const box = app.page.locator(FORMAT_BOX).first();
  const options = await box.evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
  const was = await box.evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text?.trim() ?? '').catch(() => '');
  await app.note(`Expiry date format: '${was}' of ${JSON.stringify(options)}`);
  const pick = options.find((o) => want.test(o.replace(/\s+/g, '')));
  expect(pick, `the format box offers ${want}`).toBeTruthy();
  await app.select(FORMAT_BOX, pick!, { insideModal: true, note: `Expiry date format = ${pick}` });
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true, note: 'Save the Expiry & MFG settings' });
  await app.sleep(3);
  await app.press('Escape', { optional: true, note: 'Close the settings panel' });
  await app.sleep(2);
  return was;
}

test('Expiry date format dd/MM/yyyy: purchase batch window asks a full date',
  { tag: ['@TC_CHEM_028', '@p2', '@purchase', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_028', createsData: true });
  const supplier = os.freshName('QA_Supp_CHEM_028');
  const pb = os.freshName('QA-PB').replace('_', '-');
  const batch = os.freshName('N028').replace('_', '');
  let original = '';
  let saved = false;

  try {
    await app.useCompany('QA Pharma Distribution');
    await td.ensureItem(app, ITEM);

    await test.step("1. Press Alt+N (new Sale Bill); press Enter on Date and pick party QA_Party_Debtor in 'Select Party'", async () => {
      await newSaleBill(app);
    });

    await test.step('2-4. Click the Bill Settings gear icon on the bill (top right); open the \'Advance Setting\' tab and click Configure on the \'Expiry & MFG\' card; set the expiry date format = dd/MM/yyyy; save the window; leave the bill', async () => {
      original = await setFormat(app, /^dd\/MM\/yyyy$/i);
      await pur.leaveBill(app);
    });

    await test.step('5. Open Purchase > Bill > Create; enter Entry Date; pick supplier QA_Supplier', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, supplier);
    });

    await test.step('6. Type Party Bill No. QA-PB-<date>', async () => {
      await pur.billHeader(app, pb);
    });

    await test.step('7. In Product type QA_BATCH_ITEM and pick it; the batch window opens', async () => {
      await pur.pickItem(app, ITEM);
      await app.assertVisible('#txt-batchLinkID-0', { note: 'Batch cell' });
    });

    await test.step('8. Batch: QA_B_NEW1; MRP: 100; Purchase Rate: 70; Qty: 1', async () => {
      await pur.newBatch(app, batch);
      // Qty / Rate / MRP follow the expiry in the grid (TC_CHEM_145 order): typed in step 9
    });

    await test.step('9. Expiry: type 31/12/2027; press F10 and save', async () => {
      // TODO live: a full date typed as digits ddMMyyyy in the expiry cell
      await pur.expiry(app, '31122027', 'Enter');
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="expiryDate"][contains(normalize-space(.),"${FULL}")])[1]`, { note: `The purchase asks a full date and keeps ${FULL}` });
      await pur.cell(app, 'quantity', 1);
      await pur.cell(app, 'free', 0);
      await pur.cell(app, 'salePurchaseRate', 70);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
      await app.waitText('Batch Details', { note: 'Batch Details window (new batch)' });
      await app.fill('#txtmrp', 100, { insideModal: true, note: 'MRP 100' });
      for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully!');
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('10. New Sale Bill: pick QA_BATCH_ITEM and look at the Exp. Date of QA_B_NEW1 in the batch window', async () => {
      await newSaleBill(app);
      await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', ITEM, { insideModal: true });
      await app.sleep(2);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.waitText('Closing Qty.', { note: 'Sale batch window' });
      await app.sleep(1.5);
      await app.screenshot('TC_CHEM_028_sale_batch');
      await app.assertVisible(`xpath=${batchRow(batch)}//div[@col-id][contains(normalize-space(.),"${FULL}")]`, { note: `Sale batch window: ${batch} Exp. Date ${FULL}` });
      await pur.leaveBill(app);
    });

    await test.step('11. Open the current stock report for QA_BATCH_ITEM and print the purchase bill; read the expiry', async () => {
      // Current stock report (Reports > Inventory Report > Current Stock Status, reports/TC_CPUR_199): TODO live
      await os.home(app);
      await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Reports' });
      await app.clickText('Inventory Report');
      await app.clickText('Current Stock Status');
      await app.sleep(3);
      await app.click('xpath=//ngb-modal-window//button[translate(normalize-space(),"ok","OK")="OK"]', { optional: true, insideModal: true, note: 'Company selection: Ok (when asked)' });
      await app.sleep(3);
      await app.fill('input[placeholder="Search here.."] >> visible=true', ITEM, { optional: true, note: `Search ${ITEM}` });
      await app.sleep(3);
      await app.screenshot('TC_CHEM_028_stock_report');
      await app.assertVisible(`xpath=//div[@role="row"][contains(.,"${batch}")][contains(.,"${FULL}")]`, { note: `Current stock report: ${batch} with expiry ${FULL}` });
      // Print of the purchase bill: Purchase Bill List -> the row's print button -> Select Format -> Preview
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', pb, { optional: true, note: `Search ${pb}` });
      await app.sleep(2.5);
      await app.click(`${pur.billRow(pb)}//button[contains(@class,"print")]`, { note: 'Print button of the bill' });
      await app.waitText('Select Format');
      await app.click('xpath=(//ngb-modal-window[contains(.,"Select Format")]//button[contains(normalize-space(),"Preview")])[1]', { insideModal: true, note: 'Preview' });
      await app.sleep(6);
      const pdf = await bc.previewPdf(app.page);
      await app.note(`Purchase print preview text: ${JSON.stringify(pdf.text.slice(0, 600))}`);
      expect(pdf.text, `the invoice print shows the expiry as ${FULL}`).toContain(FULL);
      await bc.closeWindows(app);
    });

    await test.step('12. Restore the format to MM/YYYY', async () => {
      await newSaleBill(app);
      await setFormat(app, /^MM\/yyyy$/i);
      original = '';
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (original && !/^dd\/MM\/yyyy$/i.test(original.replace(/\s+/g, ''))) {
        // the format is put back to what it had before the test
        await newSaleBill(app);
        await setFormat(app, new RegExp(`^${original.replace(/\s+/g, '').replace(/\//g, '\\/')}$`, 'i'));
        await pur.leaveBill(app);
      }
      if (saved) await pur.deleteBill(app, pb);
      await os.home(app);
    });
  }
});
