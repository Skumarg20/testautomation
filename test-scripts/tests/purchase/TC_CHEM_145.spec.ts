// TC_CHEM_145: Purchase of a new batch: batch window asks batch, expiry, MRP, rates; stock created per batch
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "11-12-2026" (same rows as "Ten Points Test Cases.xlsx" of 11-Dec-2026, re-checked 14-Dec), reviewer columns: Review verdict "Review – usable";
//   the steps below are the reviewer's "Validated Manual Test Steps", one block per step. This spec is the source.
// Module: purchase   Priority: p1   Trade: chemist, pharma
// Preconditions (sheet):
//   1. Company QA Chemist (repeat in QA Pharma Distribution)
//   2. Control Room 'Expiry Date Required' (CR 116) = Yes (trade default)
//   3. Supplier QA_Supplier_Reg; batch-wise item QA_BATCH_ITEM
// Expected (sheet):
//   1. Purchase bill saves with a bill number
//   2. Sale batch window lists QA_B_NEW with stock 11 (10 + 1 free), MRP 120, expiry 12/2027
// Notes on the sheet's steps:
//   - Step 1 writes "Create (Alt+N)": Alt+N is the Sale Bill shortcut; the purchase bill is opened as the step says in
//     words, Purchase > Bill > Create.
//   - Step 2 gives the fixed invoice no. QA-P-001 and step 4 the fixed batch QA_B_NEW. A second run with the same
//     supplier and number is refused ("Already Exists") and the batch stock would be 22, so the bill of this run is
//     deleted in clean-up (and a bill left by a broken run is deleted first).
// Destructive: yes (bill deleted again in clean-up)
// Sources: test-scripts/lib/purchaseSteps.ts; purchase/TC_GRBI_031 (#txtmrp, #txtratea), sales/TC_053 (sale batch window)
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const batchRow = 'xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_NEW"]]';
// Batch Details window, seen live 11-Dec-2026: the margins are not a box but the line "New" of the table
// 'Cost with Deal | Cost w/o Deal | Sale/Pur. margin% | MRP v/s Purchase% | Rate-A%'. That line is read as text.
const margin = 'xpath=(//ngb-modal-window[contains(.,"Batch Details")]//*[normalize-space(text())="New"]/ancestor::*[contains(normalize-space(.),".")][1])[1]';

// The sheet names QA Chemist and QA Pharma Distribution (the case covers both trades): one test per company.
for (const company of ['QA Chemist', 'QA Pharma Distribution']) test(`Purchase of a new batch → ${company} → Expiry Date Required = Yes → Purchase > Bill → Create → QA_Supplier_Reg → Invoice No. QA-P-001 → QA_BATCH_ITEM → Batch QA_B_NEW, Exp 12/2027 → Pur. Rate 80 → MRP 120, Sale rate A 100, Tab, read Margin → Qty 10, Free 1 → Save (F10 / End) → saved → Sale > Bill → QA_BATCH_ITEM batch window: QA_B_NEW stock 11, MRP 120, expiry 12/2027`, { tag: ['@TC_CHEM_145', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_145', createsData: true });
  await app.useCompany(company);
  // Test data (missing in QA Chemist, 15-Dec-2026): QA_BATCH_ITEM with expired batch QA_B_EXP is created when absent
  await td.ensureBatchItem(app);
  // Precondition 2: 'Expiry Date Required' (CR 116) = Yes is the trade default. The Control Room has no row with
  // that label (seen live 11-Dec-2026), so it is left to the company baseline; the Exp. Date cell below proves it.
  await app.ensureSetting('Expiry Date Required = Yes', { optionalEnv: true });
  // A QA-P-001 bill left by a broken run is removed first (the number must be free)
  await pur.purchaseBillList(app);
  await pur.deleteListRow(app, 'QA-P-001');

  // Step 1: Open Purchase > Bill > Create
  await pur.newPurchaseBill(app);
  // Step 2: pick supplier QA_Supplier_Reg; enter invoice no. QA-P-001 and date
  // (QA_Supplier_Reg is not in every QA company: the existing supplier QA_Supplier is used where it is missing)
  const supplier = await pur.pickPartyOr(app, 'QA_Supplier_Reg', 'QA_Supplier');
  await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  await pur.billHeader(app, 'QA-P-001');
  // Step 3: in the item grid add QA_BATCH_ITEM; the batch entry opens
  await pur.pickItem(app, 'QA_BATCH_ITEM');
  // Step 4: Batch = QA_B_NEW, Exp Date = 12/2027
  await pur.newBatch(app, 'QA_B_NEW');
  await pur.expiry(app, '1227', 'Enter');
  // Step 7 (the grid asks them before the rate): Qty = 10, Free = 1
  await pur.cell(app, 'quantity', 10);
  await pur.cell(app, 'free', 1);
  // Step 5: Pur. Rate = 80
  await pur.cell(app, 'salePurchaseRate', 80);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  // Step 6: MRP = 120, Sale rate A = 100; press Tab and read Margin
  await app.waitText('Batch Details', { note: 'Batch Details window (MRP / sale rates)' });
  await app.sleep(1);
  await app.fill('#txtmrp', '120', { insideModal: true, note: 'MRP 120' });
  await app.fill('#txtratea', '100', { insideModal: true, note: 'Sale rate A 100' });
  await app.press('Tab');
  await app.sleep(1.5);
  await app.assertText('Margin');
  await app.readValue(margin, 'margin', { note: 'Margin at MRP 120, Pur. Rate 80, Sale rate A 100' });
  await app.screenshot('TC_CHEM_145_batch');
  // Step 7: press Enter to close the batch window
  for (let i = 0; i < 6; i++) {
    await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
    await app.sleep(1);
  }
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_B_NEW")])[1]', { note: 'Batch QA_B_NEW is on the line' });
  // Step 8: Save (F10 / End)
  await pur.savePurchaseBill(app);
  // Expected 1: the purchase bill saves
  await app.assertText('Purchase Bill saved successfully!');
  await app.screenshot('TC_CHEM_145_saved');
  await pur.leaveBill(app);
  await pur.purchaseBillList(app);
  await app.assertVisible(`xpath=${pur.listRow('QA-P-001')}`, { note: 'Bill QA-P-001 is in the Purchase Bill List' });

  // Step 9: Open Sale > Bill > Create, add QA_BATCH_ITEM and read the batch window; Esc without saving
  await pur.home(app);
  // (the sale bill opens the item list only after a party is chosen: same steps as sales/TC_053, party QA_Party_Debtor)
  await app.press('Alt+n', { note: 'New Sale Bill' });
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.press('Enter', { note: 'Date -> party list' });
  await app.sleep(3);
  await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="Default"]]//div[@col-id][1]', { optional: true, insideModal: true, note: 'Select Series (if asked): Default' });
  await app.sleep(2);
  // rerun 4, 15-Dec (QA Chemist): the sale bill went straight to 'Select Item' (no party asked; screenshot of the
  // failed run). Then the party steps are skipped.
  const itemOpen = await app.page.locator('ngb-modal-window:has-text("Select Item")').count() > 0;
  if (itemOpen) {
    await app.note('Sale bill: Select Item is already open (no party asked in this company)');
  } else {
    await app.click('xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', { optional: true });
    await app.press('Enter', { target: 'xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', optional: true, note: 'Enter opens the party list' });
    await app.waitText('Select Party');
    await app.sleep(1);
    await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
    await app.press('Enter');
    await app.sleep(3);
    await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
    await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
    await app.waitText('Total no of items');
    await app.sleep(1.5);
  }
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Sale batch window' });
  await app.sleep(1.5);
  // Expected 2: QA_B_NEW with stock 11 (10 + 1 free), MRP 120, expiry 12/2027
  await app.assertVisible(batchRow, { note: 'Batch QA_B_NEW is listed' });
  // (the window shows 11.00 | 120.00 | 12-2027, seen live 11-Dec-2026)
  await app.assertVisible(`${batchRow}//div[@col-id][normalize-space(.)="11.00" or normalize-space(.)="11"]`, { note: 'Closing Qty. 11 (10 + 1 free)' });
  await app.assertVisible(`${batchRow}//div[@col-id][contains(normalize-space(.),"120.00")]`, { note: 'M.R.P 120.00' });
  await app.assertVisible(`${batchRow}//div[@col-id][contains(.,"12-2027") or contains(.,"12/2027") or contains(.,"12/27")]`, { note: 'Exp. Date 12-2027' });
  await app.screenshot('TC_CHEM_145');
  await app.cleanup(async () => {
    // Esc without saving
    await pur.leaveBill(app);
    // Remove this run's purchase bill (fixed number QA-P-001, fixed batch QA_B_NEW)
    await pur.purchaseBillList(app);
    await pur.deleteListRow(app, 'QA-P-001');
    await pur.home(app);
  });
});
