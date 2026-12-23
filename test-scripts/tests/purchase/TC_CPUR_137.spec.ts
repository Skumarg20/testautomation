// TC_CPUR_137: Purchase return with multi-unit items saves the same qty and value as entered   (P2)
// Source: backend/config/case_details.json = the reviewer's 'Validated Manual Test Steps' (Ashutosh Solanki sheet,
// tab 15-12-2026, verdict 'Review - usable', no gaps). Steps below word for word.
// Written 17-Dec-2026 (the 16-Dec conversion skipped it: 'Multi Unit in Purchase' is one-way).
// Company: QA Grocery (the sheet's company).
// Setting: 'Multi Unit Required In Purchase' = Yes (CR 4317). It is a ONE-WAY setting (lib/controlRoom.ts ONE_WAY: the
// company's data is converted and it cannot be put back), so app.ensureSetting does NOT change it: when the company has
// No the step stops with SettingLocked. Live 17-Dec-2026 (probe): No in QA Grocery and QA GST Billing General (and in
// every QA baseline). The case then needs a QA company made for multi-unit, or ALLOW_ONE_WAY_SETTINGS=1 by the owner.
// Test data the script makes itself (ensure = only when absent): item QA_MU_Box10 (Unit PCS, Unit-2 BOX, 1 BOX = 10 PCS,
// as purchase/TC_GRBI_165 createBoxItem) and its stock of at least 2 boxes (a purchase bill QA-DATA-MU10-<time> of
// 3 BOX when the stock is short); supplier QA_Supplier created when missing.
// Grid ids for the two units: unitFromEnteredValue (BOX) / unitToEnteredValue (PCS) (TC_GRBI_165 / TC_SALE_314).
// Destructive: saves one purchase return (deleted in clean-up); may save a stock purchase bill (kept as test data).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as cr from '../../lib/controlRoom';

const COMPANY = 'QA Grocery';
const SUPPLIER = 'QA_Supplier';
const ITEM = 'QA_MU_Box10';
const PER_BOX = 10;

/** Item QA_MU_Box10 with Unit PCS / Unit-2 BOX, conversion 10; created only when absent. */
async function ensureBoxItem(app: App): Promise<void> {
  await pur.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', ITEM, { note: `Search ${ITEM}` });
  await app.sleep(3);
  if (await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${ITEM}"]]`).count()) {
    await app.note(`TEST DATA: item ${ITEM} is there`);
    await pur.home(app);
    return;
  }
  await app.note(`TEST DATA: item ${ITEM} is missing: creating it (PCS, BOX = ${PER_BOX} PCS)`);
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', ITEM);
  await app.click('#unit');
  await app.fill('#unit', 'PCS');
  await app.press('Enter');
  await app.click('#secUnit');
  await app.fill('#secUnit', 'BOX');
  await app.press('Enter');
  await app.click('#txtunitConversion');
  await app.press('Control+a');
  await app.fill('#txtunitConversion', String(PER_BOX));
  await app.assertValue('#txtunitConversion', String(PER_BOX));
  await app.click('#hsn');
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('#txtcompName');
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Take the first company' });
  await app.sleep(1.5);
  await app.fill('#txtmrp', '600', { optional: true });
  await app.fill('#txtprate', '400', { optional: true, note: 'Purchase rate 400 per BOX' });
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await pur.home(app);
}

/** One number cell of a unit column on line `row`. */
async function unitCell(app: App, row: number, col: 'unitFromEnteredValue' | 'unitToEnteredValue', v: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note: col === 'unitFromEnteredValue' ? 'BOX' : 'PCS' });
  await app.press('Control+a', { target: `#txt-${col}-${row}` });
  await app.fill(`#txt-${col}-${row}`, v, { note: `${col === 'unitFromEnteredValue' ? 'BOX' : 'PCS'} ${v}` });
  await app.press('Enter', { target: `#txt-${col}-${row}` });
  await app.sleep(1.5);
}

/** Stock at least 2 boxes: a purchase bill of 3 BOX when short. */
async function ensureStock(app: App): Promise<void> {
  const st = (await td.itemStock(app, ITEM)) ?? 0;
  if (st >= 2 * PER_BOX) return;
  const inv = `QA-DATA-MU10-${Date.now().toString().slice(-6)}`;
  await app.note(`TEST DATA: ${ITEM} stock ${st} < ${2 * PER_BOX}: buying 3 BOX (${inv})`);
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
  await pur.pickItemAt(app, 0, ITEM);
  await unitCell(app, 0, 'unitFromEnteredValue', 3);
  await unitCell(app, 0, 'unitToEnteredValue', 0);
  await pur.cellAt(app, 0, 'free', 0);
  await pur.cellAt(app, 0, 'salePurchaseRate', 400);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully');
  await pur.leaveBill(app);
}

const lineText = async (app: App) => app.page.locator('xpath=//div[contains(@class,"ag-row")][@row-index="0"]').first().innerText().catch(() => '');
const cellText = async (app: App, col: string) => (await app.page.locator(`xpath=(//div[@row-index="0"]//div[@col-id="${col}"])[1]`).innerText().catch(() => '')).trim();
const valOf = async (app: App, sel: string) => (await app.page.locator(sel).first().inputValue().catch(() => '')).trim();

test('Purchase return with multi-unit items saves the same qty and value as entered',
  { tag: ['@TC_CPUR_137', '@p2', '@purchase', '@return', '@multiunit'] }, async ({ app }) => {
  test.setTimeout(20 * 60_000);
  app.meta({ id: 'TC_CPUR_137', createsData: true });
  let dn = '';
  let saved = false;
  let stock0 = 0;
  let lineValue = '';

  try {
    await test.step('Precondition: QA Grocery, Multi Unit Required In Purchase = Yes, QA_Supplier, a multi-unit item (1 box = 10 pcs) with stock of at least 2 boxes; note the stock', async () => {
      await app.useCompany(COMPANY);
      // one-way setting: read, never changed by the tool (live 17-Dec-2026: ensureSetting only logs SKIP for it)
      const mu = await cr.readSetting(app.page, 'Multi Unit Required In Purchase');
      await app.note(`Multi Unit Required In Purchase = ${mu.value}`);
      if (String(mu.value).trim() !== 'Yes') {
        throw new Error(`BLOCKED (test data): 'Multi Unit Required In Purchase' is ${mu.value} in ${COMPANY}. It is a one-way setting `
          + '(it converts the company data and cannot be put back), so the script does not switch it on. Needs a QA company with it = Yes.');
      }
      await ensureBoxItem(app);
      await ensureStock(app);
      stock0 = (await td.itemStock(app, ITEM)) ?? 0;
      await app.note(`Stock before: ${stock0} PCS`);
    });

    await test.step('1. Open Purchase > Return, click Create', async () => {
      await om.purchaseList(app, 'Return', true);
      await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
      await app.waitText('Select Party');
    });

    await test.step('2. Select QA_Supplier, Debit Note no., Enter; Bill Details: Manual, Ok', async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.waitText('Bill Details');
      await app.select('#returnOfBill', 'Manual');
      await app.click('role=button:Ok', { insideModal: true });
      await app.sleep(2);
      dn = `DN${Date.now().toString().slice(-7)}`;
      await app.fill('[formcontrolname="entryNo"]', dn, { note: `Dr. Note No. ${dn}` });
    });

    await test.step('3. Pick the multi-unit item; Qty 1 box + 3 pcs; rate as in the master', async () => {
      await pur.pickItemAt(app, 0, ITEM);
      await unitCell(app, 0, 'unitFromEnteredValue', 1);
      await unitCell(app, 0, 'unitToEnteredValue', 3);
      await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: none' });
      await app.sleep(1);
      await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate as in the master' });
      await app.sleep(1.5);
      await app.press('Enter', { target: '#txt-discount1-0', optional: true });
      await app.sleep(1.5);
    });

    await test.step('4. Note the line value; click Save', async () => {
      lineValue = await cellText(app, 'amount');
      await app.note(`Line: ${(await lineText(app)).replace(/\s+/g, ' ')}; value ${lineValue}`);
      expect(os.num(lineValue), 'the line has a value').toBeGreaterThan(0);
      await app.screenshot('TC_CPUR_137_entered');
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      expect(await toasts(), 'the return is saved').toMatch(/saved successfully/i);
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('5. Reopen the return from the list', async () => {
      await om.purchaseList(app, 'Return');
      await app.fill('#SearchBox >> visible=true', dn, { optional: true, note: `Search ${dn}` });
      await app.sleep(2.5);
      await app.click(`xpath=${pur.listRow(dn)}//div[@col-id][1]`, { note: `Row ${dn}` });
      await app.press('Enter', { note: 'Enter: open the return' });
      await app.sleep(4);
      await app.screenshot('TC_CPUR_137_reopened');
    });

    await test.step('6. Read qty and value; read the item stock', async () => {
      const box = os.num(await valOf(app, '#txt-unitFromEnteredValue-0') || await cellText(app, 'unitFromEnteredValue'));
      const pcs = os.num(await valOf(app, '#txt-unitToEnteredValue-0') || await cellText(app, 'unitToEnteredValue'));
      const v = await cellText(app, 'amount');
      await app.note(`Reopened: ${box} BOX + ${pcs} PCS, value ${v}`);
      expect([box, pcs], 'Reopened return shows 1 box + 3 pcs').toEqual([1, 3]);
      expect(os.num(v), 'with the same value').toBe(os.num(lineValue));
      await pur.leaveBill(app);
      const stock1 = (await td.itemStock(app, ITEM)) ?? 0;
      expect(stock0 - stock1, 'Stock falls by 13 pcs').toBe(PER_BOX + 3);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved && dn) {
        await om.purchaseList(app, 'Return');
        await pur.deleteListRow(app, dn);
      }
    });
  }
});
