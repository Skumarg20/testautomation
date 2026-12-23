// TC_CPUR_063: Modifying a purchase bill without changes keeps the invoice value unchanged   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: QA Billing General. 'Multi Unit Required In Purchase' is a ONE-WAY setting (lib/controlRoom.ts ONE_WAY), so
// the spec does not set it: it ASSERTS the precondition = Yes. Live 15-Dec-2026 (TC_CPUR_048) QA_Item_GST12 showed a
// 'Unit-2' and a PCS column in QA Billing General, i.e. the company has multi unit on and the item has a second unit.
// If the setting is No there, the test fails at step 1 (it is not skipped).
// Test data the script makes itself: the precondition bill (QA_Item_GST12, 2 in the higher unit (Unit-2), Rate 100) with a
// fresh Invoice No. (P063-<time>); supplier QA_Supplier (sheet) / item QA_Item_GST12 created when missing (testData).
// The Unit-2 column is found by its header text (/Unit-?2/; TODO live: its col-id).
// Destructive: saves and re-saves (modify) one purchase bill, deleted in clean-up.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import { EnvironmentNotReady } from '../../lib/errors';

const COMPANY = 'QA Billing General';
const SUPPLIER = 'QA_Supplier';
// 19-Dec-2026 run 1: QA_Item_GST12 has no second unit in QA Billing General (the Unit-2 cell took no entry, no
// #txt-unitFromEnteredValue-0 editor), so the case uses its own two-unit item, made when missing (td.ensureUnit2Item).
const ITEM = 'QA_Item_U2_063';

/** col-id of the bill grid column whose header text matches `re` ('' when none). */
async function colIdOf(app: App, re: RegExp): Promise<string> {
  const heads = await app.page.evaluate(() => ([...document.querySelectorAll('.ag-header-cell')] as HTMLElement[])
    .filter((h) => !h.closest('ngb-modal-window') && h.getClientRects().length)
    .map((h) => [h.getAttribute('col-id') || '', (h.innerText || '').replace(/\s+/g, ' ').trim()] as [string, string]));
  await app.note(`Grid columns: ${heads.map(([c, t]) => `${c}=${t}`).join(', ')}`);
  return heads.find(([, t]) => re.test(t))?.[0] ?? '';
}

const cellText = async (app: App, row: number, col: string) =>
  (await app.page.locator(`.ag-row[row-index="${row}"] .ag-cell[col-id="${col}"]`).first().innerText().catch(() => '')).trim();

const listAmount = async (app: App, inv: string) =>
  os.num(await app.page.locator(`${pur.billRow(inv)}//div[@col-id="totaliteminvoice"]`).first().innerText().catch(() => ''));

const invoiceValueNow = async (app: App) => os.num(await app.page.locator(
  'xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")]')
  .first().innerText().catch(() => ''));

test('Modifying a purchase bill without changes keeps the invoice value unchanged',
  { tag: ['@TC_CPUR_063', '@p2', '@purchase', '@edit'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_063', createsData: true });
  const inv = os.freshName('P063').replace('_', '-');
  let unit2 = '';
  let first = 0;
  let qty2 = '';
  const amounts: number[] = [];

  /** Steps 3-7 once: find the row, Edit icon, F10 with no change, Bill Adjustment Save, the list Amount. */
  const modifyAndSave = async (round: number) => {
    await pur.findBill(app, inv);
    await app.click(`${pur.billRow(inv)}//div[@col-id="tmp_LedgerName"]`, { note: `Focus row ${inv}` });
    await app.click(`${pur.billRow(inv)}//button[contains(@class,"edit")]`, { note: 'Edit icon' });
    await app.sleep(5);
    await app.assertValue('input[id^="txtentryNo"]', inv, { note: `Bill ${inv} is open for modify` });
    expect(await cellText(app, 0, unit2), `round ${round}: the quantity stays in the higher unit (Unit-2 = ${qty2})`).toBe(qty2);
    expect(await invoiceValueNow(app), `round ${round}: Invoice Value inside the bill unchanged`).toBe(first);
    await pur.savePurchaseBill(app);
    await app.assertText('Updated Successfully');
    await pur.leaveBill(app);
    await pur.findBill(app, inv);
    const a = await listAmount(app, inv);
    await app.note(`Round ${round}: list Amount ${a}`);
    amounts.push(a);
  };

  try {
    await test.step('Precondition: Multi Unit Required In Purchase = Yes; a saved purchase bill with the item entered in the higher unit; note its Invoice Value', async () => {
      await app.useCompany(COMPANY);
      await app.assertSetting('Multi Unit Required In Purchase = Yes');   // one-way setting: not changed
      const made = await td.ensureUnit2Item(app, ITEM, 10, 'BOX');
      if (made === 'no-unit2') {
        throw new EnvironmentNotReady(`Test data: a two-unit item (${ITEM}, PCS / BOX 10) cannot be made in ${COMPANY}: Create Item shows no Unit-2 (#secUnit). The setting that shows it is one-way, so it is not changed by the test.`);
      }
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await pur.billHeader(app, inv);
      await pur.pickItemAt(app, 0, ITEM);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: keep / new (only in a batch-wise company)' });
      // the Unit-2 column: col-id unitFromEnteredValue (purchase/TC_CPUR_050; its header shows the unit name, e.g. BOX),
      // else the header text Unit-2
      unit2 = await colIdOf(app, /unit-?\s*2/i);
      if (await app.page.locator('.ag-header-cell[col-id="unitFromEnteredValue"]').count()) unit2 = 'unitFromEnteredValue';
      expect(unit2, 'the item has a second unit (a Unit-2 column)').not.toBe('');
      await app.click(`xpath=(//div[@row-index="0"]//div[@col-id="${unit2}"])[1]`, { note: 'Unit-2 (higher unit) cell' });
      await app.sleep(1);
      await app.press('Control+a', { target: `#txt-${unit2}-0` });
      await app.fill(`#txt-${unit2}-0`, 2, { note: '2 in the higher unit' });
      await app.press('Enter', { target: `#txt-${unit2}-0` });
      await app.sleep(1.5);
      await pur.cellAt(app, 0, 'salePurchaseRate', 100);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.fill('#txtmrp', 150, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'Batch Details: M.R.P. 150 (only for a new batch)' });
      await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details: Enter' });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter' });
      await app.sleep(1.5);
      // live 20-Dec-2026 (run 2, TC_CPUR_063_precondition.png): BOX 2 / Rate 100 typed, the Disc CELL selected (no editor box
      // open), Amount and Bill Value still 0 - the line is not finished. Enter on the selected cell finishes the line
      // (the focus moves to the next line), then the amount is worked out.
      if (!(await app.page.locator('#txt-itemLinkID-1:focus').count())) {
        await app.press('Enter', { note: 'Disc cell: Enter (finish line 1)' });
        await app.sleep(2);
      }
      qty2 = await cellText(app, 0, unit2);
      // probe 19-Dec-2026: Unit-2 took 2 but Invoice Value read 0 - keep a picture and the footer text to tell a real 0
      // (rate not applied to the BOX quantity) from a wrong read of the footer.
      await app.screenshot('TC_CPUR_063_precondition');
      const footerText = ((await app.page.locator('body').innerText().catch(() => '')).match(/(Goods Value|Bill Value|Invoice Value)[\s\S]{0,40}/g) || []).map((t) => t.replace(/\s+/g, ' ')).join(' | ');
      await app.note(`Footer text: ${footerText || '(not found)'}; line 1: ${await cellText(app, 0, 'DisplayAmount')}`);
      first = await invoiceValueNow(app);
      await app.note(`Precondition bill: Unit-2 ${qty2}, Invoice Value ${first}`);
      expect(first, 'the precondition bill has a value').toBeGreaterThan(0);
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      await pur.leaveBill(app);
      await pur.findBill(app, inv);
      expect(await listAmount(app, inv), 'the saved bill is listed with its Invoice Value').toBe(first);
    });

    await test.step("1-6. Open Purchase > Bill (the Purchase Bill List); use the Date Filter so the test bill's date is included and click Apply; type the bill's Invoice No. in the search box to find the row; click the Edit icon on the row (or press Enter and F3) to modify the bill; do not change anything; press F10 and press Enter on the Bill Value confirmation; save the Bill Adjustment window if it opens", async () => {
      await modifyAndSave(1);
    });

    await test.step("7. Note the bill's Amount in the list", async () => {
      expect(amounts[0], 'Invoice Value / list Amount identical after the first save').toBe(first);
    });

    await test.step('8. Repeat the modify-and-save two more times', async () => {
      await modifyAndSave(2);
      await modifyAndSave(3);
      await app.screenshot('TC_CPUR_063');
      expect(amounts, 'Invoice Value / list Amount is identical after each of the three saves').toEqual([first, first, first]);
      // the quantity and unit after the third save
      await pur.openBill(app, inv);
      expect(await cellText(app, 0, unit2), 'Quantity and unit of the item stay as entered (no conversion to the lower unit)').toBe(qty2);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.deleteBill(app, inv);   // every delete step is optional
    });
  }
});
