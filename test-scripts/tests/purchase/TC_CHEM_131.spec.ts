// TC_CHEM_131: Purchase of a Schedule H1 item appears in the Schedule H1 report (Purchase view)   (P2; jira MBC-4139)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Chemist (sheet).
// Test data the script makes itself: a NEW Schedule H1 item (QA_H1_131_<time>, Create Item as masters/TC_CHEM_124 with
// Schedule Drug = Schedule H1) in place of QA_SCHH1_ITEM, a NEW supplier (QA_Supp_CHEM_131_<time>) in place of
// QA_Supplier_Reg, and a NEW batch name (H131<time>) in place of QA_H1_B2 (one run's batch must not add to another's
// stock). QUESTION: the sheet's supplier has a DL No.; the new supplier is made without one (Create Ledger of
// lib/outstandingMoreSteps.createSupplier has no DL box) - is a DL No. needed for the report row?
// Expiry 'a year ahead' = 12/2027 (today 16-Dec-2026).
// Selectors: purchase batch flow from purchase/TC_CHEM_145 (live 11-Dec); sale batch window ('Closing Qty.') of
// TC_CHEM_145 for the batch stock; Schedule H1 report URL, Date Filter (#fromDateFilter / #toDateFilter / #btn-Ok) from
// reports/TC_CHEM_098. TODO live: the Sale / Purchase choice of the report (refs: UNVERIFIED label).
// Destructive: saves an item and a purchase bill in QA Chemist; both are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const CUSTOMER = 'QA_Party_Debtor';
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
const batchRow = (b: string) => `//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${b}"]]`;

/** Item List > Create Item: the mandatory fields as masters/TC_CHEM_124 types them, Schedule Drug = Schedule H1; saved. */
async function createH1Item(app: App, item: string): Promise<void> {
  await pur.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit');
  await app.sleep(1);
  for (const ch of 'PCS') await app.press(ch);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.select('#scheduleDrugLinkid', 'Schedule H1', { note: 'Schedule Drug = Schedule H1' });
  await app.assertValue('#scheduleDrugLinkid', 'Schedule H1');
  await app.click('#btnSave', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await pur.home(app);
}

/** Sale > Bill > Create (QA_Party_Debtor when a party is asked) -> `item` -> the sale batch window (TC_CHEM_145 steps). */
async function saleBatchWindow(app: App, item: string): Promise<void> {
  await pur.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill' });
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.press('Enter', { note: 'Date -> party list' });
  await app.sleep(3);
  await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="Default"]]//div[@col-id][1]', { optional: true, insideModal: true, note: 'Select Series (if asked): Default' });
  await app.sleep(2);
  if (!(await app.page.locator('ngb-modal-window:has-text("Select Item")').count())) {
    await app.click('xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', { optional: true });
    await app.press('Enter', { target: 'xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', optional: true, note: 'Enter opens the party list' });
    await app.waitText('Select Party');
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${CUSTOMER}"]`, { insideModal: true, note: `Pick ${CUSTOMER}` });
    await app.press('Enter');
    await app.sleep(3);
    await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
    await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
    await app.waitText('Total no of items');
    await app.sleep(1.5);
  }
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Sale batch window' });
  await app.sleep(1.5);
}

test('Purchase of a Schedule H1 item appears in the Schedule H1 report (Purchase view)',
  { tag: ['@TC_CHEM_131', '@p2', '@purchase', '@schedule-h1'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_131', createsData: true });
  const item = os.freshName('QA_H1_131');
  const supplier = os.freshName('QA_Supp_CHEM_131');
  const inv = os.freshName('P131').replace('_', '-');
  const batch = os.freshName('H131').replace('_', '');
  let itemMade = false;
  let saved = false;

  try {
    await app.useCompany('QA Chemist');
    await createH1Item(app, item);
    itemMade = true;

    await test.step('1. Purchase > Bill > Create; supplier QA_Supplier_Reg', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, supplier);
      await pur.billHeader(app, inv);
    });

    await test.step('2. Add QA_SCHH1_ITEM; new batch QA_H1_B2, expiry a year ahead, MRP 100, Qty 10', async () => {
      await pur.pickItem(app, item);
      await pur.newBatch(app, batch);
      await pur.expiry(app, '1227', 'Enter');
      await pur.cell(app, 'quantity', 10);
      await pur.cell(app, 'free', 0);
      await pur.cell(app, 'salePurchaseRate', 60);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
      await app.waitText('Batch Details', { note: 'Batch Details window (new batch)' });
      await app.fill('#txtmrp', 100, { insideModal: true, note: 'MRP 100' });
      for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Batch ${batch} is on the line` });
    });

    await test.step('3. Press F10 to save', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully!');
      saved = true;
      await pur.leaveBill(app);
      // Expected 1: batch created with stock 10 (sale batch window, nothing sold)
      await saleBatchWindow(app, item);
      await app.assertVisible(`xpath=${batchRow(batch)}`, { note: `Batch ${batch} is created` });
      expect(os.num(await app.readValue(`xpath=(${batchRow(batch)}//div[@col-id])[2]`, 'closing', { note: `Closing Qty. of ${batch}` })), `batch ${batch} has stock 10`).toBe(10);
      await pur.leaveBill(app);
    });

    await test.step('4. Report > Inventory Report > Schedule H1 Report', async () => {
      await os.home(app);
      await app.goto('/report/narcotic/n-scheduleh1');
      await app.waitText('Schedule H1');
      await app.sleep(3);
    });

    await test.step('5. Select Purchase (Sale / Purchase option); Date = today; OK', async () => {
      // TODO live: the Sale / Purchase choice (a select or a radio labelled Purchase)
      const sel = 'xpath=(//select[option[normalize-space()="Purchase"]])[1]';
      if (await app.page.locator(sel).count()) await app.select(sel, 'Purchase', { note: 'Sale / Purchase = Purchase' });
      else await app.clickText('Purchase', { note: 'Sale / Purchase = Purchase' });
      await app.sleep(2);
      await app.press('Alt+D');
      await app.waitText('Date Filter');
      await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
      await app.fill('input#toDateFilter', '{today}', { insideModal: true });
      await app.click('#btn-Ok', { insideModal: true });
      await app.sleep(3);
      await app.screenshot('TC_CHEM_131_report');
      const row = `xpath=//div[@role="row"][.//div[@role="gridcell"][normalize-space()="${item}"]]`;
      await app.assertVisible(row, { note: `The Purchase view lists ${item}` });
      const text = (await app.page.locator(row).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      await app.note(`Report row: ${text}`);
      expect(text, `the row shows batch ${batch}`).toContain(batch);
      expect(text, 'the row shows qty 10').toMatch(/(^|\s)10(\.00)?(\s|$)/);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
      if (itemMade) {
        await pur.home(app);
        await app.press('Alt+i', { optional: true });
        await app.sleep(3);
        await app.fill('input[placeholder="Search here.."]', item, { optional: true });
        await app.sleep(3);
        await app.click(itemRow(item), { optional: true });
        await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(3);
      }
      await os.home(app);
    });
  }
});
