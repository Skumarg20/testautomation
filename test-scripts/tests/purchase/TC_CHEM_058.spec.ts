// TC_CHEM_058: Brk/Exp Issue item index can be set to Schedule H1/Narco   (P3; registry setting 246 brkExpIssueIndex)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Chemist (sheet). Control Room setting 246 'brkExpIssueIndex' = 13 (Schedule H1/Narco), then 0 (No); the
// fixture puts the old value back (sheet step 6 "restore setting 246").
// Setting label: the KB places the 16 'Index on' values in the 'Index Billing On' Configure window of the Control Room
// (control_room.yaml, ContRoomSettingIndexBillingOn); the row / field captions are TODO live.
// Test data the script makes itself: a NEW Schedule H1 item (QA_H1_058_<time>, Create Item as masters/TC_CHEM_124:
// Schedule Drug = Schedule H1) and a NEW supplier (QA_Supp_CHEM_058_<time>) whose purchase bill puts 5 of it and 5 of the
// normal item QA_BATCH_ITEM in stock (new batches, expiry 12/2028).
// QUESTION: the sheet does not say how the index shows in the item list ("grouped or shown first"; refs: UNVERIFIED). The
// spec asserts that the item list shows the index Schedule H1/Narco (its caption in the 'Select Item' window) with 13,
// and not with 0. What exactly marks an indexed list on screen?
// Destructive: saves a purchase bill and an item in QA Chemist; both are deleted at the end. No Brk/Exp Issue is saved.
import { test } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const NORMAL = 'QA_BATCH_ITEM';
const SETTING = 'Index Billing On > Brk/Exp Issue';
const SEARCH = 'xpath=//ngb-modal-window//input[@id="SearchBox"]';
const BILL_DETAILS = '//ngb-modal-window[contains(.,"Bill Details")]';
const INDEX_CAPTION = 'xpath=//ngb-modal-window[contains(.,"Select Item")]//*[contains(normalize-space(text()),"Schedule H1") or contains(normalize-space(text()),"Narco")]';
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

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

/** Clean-up: Item List -> the item's delete button -> Yes (every step optional). */
async function deleteItem(app: App, item: string): Promise<void> {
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

/** Purchase line `row`: `item`, NEW batch `batch` (12/2028), `qty` at 50, MRP 80. */
async function line(app: App, row: number, item: string, batch: string, qty: number): Promise<void> {
  await pur.pickItemAt(app, row, item);
  if (await app.page.locator(`#txt-batchLinkID-${row}`).first().isVisible().catch(() => false)) {
    await app.fill(`#txt-batchLinkID-${row}`, batch, { insideModal: true, note: `Line ${row + 1}: new batch ${batch}` });
    await app.press('Enter', { target: `#txt-batchLinkID-${row}` });
    await app.sleep(2);
    await pur.expiry(app, '1228', 'Enter');
  }
  await pur.cellAt(app, row, 'quantity', qty);
  await pur.cellAt(app, row, 'free', 0);
  await pur.cellAt(app, row, 'salePurchaseRate', 50);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: `#txt-discount1-${row}`, optional: true, note: 'No item discount' });
  await app.fill('#txtmrp', 80, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'Batch Details: MRP 80 (new batch)' });
  for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
  await app.sleep(1.5);
}

/** Purchase > Brk/Exp Issue (+), the supplier, Bill Details Manual OK, Enter in the item column: 'Select Item' open. */
async function issueItemList(app: App, supplier: string): Promise<void> {
  await pur.home(app);
  await app.openScreen('purchase_brk_exp');
  await app.sleep(2);
  await app.assertText('Brk/Exp Issue');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
  await app.waitText('Select Party');
  await app.fill(SEARCH, supplier, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(supplier)}])[1]`, { insideModal: true, note: `Party ${supplier}` });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Bill Details');
  await app.select(`xpath=(${BILL_DETAILS}//select)[1]`, 'Manual', { insideModal: true, note: 'Bill Details: Manual' });
  await app.click(`xpath=${BILL_DETAILS}//button[translate(normalize-space(),"ok","OK")="OK"]`, { insideModal: true, note: 'Bill Details: OK' });
  await app.sleep(2);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true, note: 'Item column' });
  await app.press('Enter', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Enter in the item column' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list (when Enter did not)' });
  await app.waitText('Select Item');
  await app.sleep(2);
}

test('Brk/Exp Issue item index can be set to Schedule H1/Narco',
  { tag: ['@TC_CHEM_058', '@p3', '@purchase', '@brkexp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_058', createsData: true });
  const h1 = os.freshName('QA_H1_058');
  const supplier = os.freshName('QA_Supp_CHEM_058');
  const inv = os.freshName('P058').replace('_', '-');
  let itemMade = false;

  try {
    // Preconditions 1-3: company; one Schedule H1 item and one normal item in stock (the setting is step 1)
    await app.useCompany('QA Chemist');
    await td.ensureItem(app, NORMAL);
    await createH1Item(app, h1);
    itemMade = true;
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, supplier);
    await pur.billHeader(app, inv);
    await line(app, 0, h1, os.freshName('H058').replace('_', ''), 5);
    await line(app, 1, NORMAL, os.freshName('N058').replace('_', ''), 5);
    await pur.savePurchaseBill(app);
    await app.assertText('Purchase Bill saved successfully!');
    await pur.leaveBill(app);

    await test.step("1. Change the setting: Control Room: Dashboard > Settings icon > Control Room > Configure, type the setting name in the search box, set the value, press Esc and answer 'Yes' to Save Changes", async () => {
      await pur.home(app);
      await app.setSetting(`${SETTING} = Schedule H1/Narco`);
    });

    await test.step('2. Open Purchase > Brk/Exp Issue and click Create (+)', async () => {
      await pur.home(app);
      await app.openScreen('purchase_brk_exp');
      await app.sleep(2);
      await app.assertText('Brk/Exp Issue');
      await pur.leaveBill(app);   // the full path (party, Bill Details) is opened again in steps 3-4
    });

    await test.step('3-4. Pick QA_SUPPLIER; in Bill Details choose Manual and click OK; press Enter in the item column to open the item list', async () => {
      await issueItemList(app, supplier);
    });

    await test.step('5. Look at how the item list is indexed / grouped', async () => {
      await app.screenshot('TC_CHEM_058_index_h1');
      await app.assertVisible(INDEX_CAPTION, { note: 'The item list opens indexed on Schedule H1/Narco' });
    });

    await test.step('6. Press Esc, discard the entry and restore setting 246', async () => {
      await pur.leaveBill(app);
      // Expected 2: with value 0 (No) the list opens without an index
      await app.setSetting(`${SETTING} = No`);
      await issueItemList(app, supplier);
      await app.screenshot('TC_CHEM_058_index_no');
      await app.assertNotVisible(INDEX_CAPTION, { note: 'With No the list opens without an index' });
      await pur.leaveBill(app);
      // the old value of setting 246 is put back by the fixture (it remembers the value before step 1)
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await pur.deleteBill(app, inv);
      if (itemMade) await deleteItem(app, h1);
      await os.home(app);
    });
  }
});
