// TC_CHEM_045: Delete a saved multi-batch sale bill restores stock of each batch
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Allow Modifications and Deletion in Sale = Yes (Chemist crawl Yes; Pharma crawl No)
//   - Data: bill from TC_CHEM_044
//   - Manual steps: Sale > Bill list -> select the bill -> Delete -> confirm
//   - Data used: QA_BATCH_ITEM batches QA_B_OK and QA_B_3M (QA_B_A / QA_B_B of the case do not exist; TC_053 lists the batches)
//   - Check: the item total stock (Item list Opening column, as TC_CSAL_144/093); the batch window Closing Qty. column id is not recorded, so per-batch stock is not read
// Expected:
//   - Batch stock back to QA_B_A = 10, QA_B_B = 10
// Sources: TC_053 (pharma bill, batch search), TC_CSAL_144 (stock read, list delete), TC_040 (save)
// Status: not run yet (written 2026-12-11 from passing siblings)
import { test } from '../../lib/fixtures';

test('Delete a multi-batch sale bill → QA Pharma Distribution → Allow Modifications and Deletion in Sale = Yes → bill QA_BATCH_ITEM batch QA_B_OK + batch QA_B_3M → save → delete from the Invoice List → item stock back to its value before the bill', { tag: ['@TC_CHEM_045', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_045', createsData: true });
  // Open the QA test company QA Pharma Distribution (the library puts it back to its baseline first)
  await app.useCompany('QA Pharma Distribution');
  // Control Room: Allow Modifications and Deletion in Sale = Yes for this test (QA baseline No: no Delete; put back after it)
  await app.ensureSetting('Allow Modifications and Deletion in Sale = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list: stock of QA_BATCH_ITEM
  await app.press('Alt+i');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM');
  await app.sleep(3);
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_BATCH_ITEM"]]//div[@col-id="Opening"]', 's0', { note: 'Stock of QA_BATCH_ITEM' });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+n: new document
  await app.press('Alt+n');
  await app.waitText('Party Name');
  // Date -> party list
  await app.press('Enter');
  // Select Series (if asked): Default
  await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="Default"]]//div[@col-id][1]', { optional: true, insideModal: true, note: 'Select Series (if asked): Default' });
  // Party Name (only when the party list did not open by itself)
  await app.click('xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', { optional: true });
  await app.press('Enter', { target: 'xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', optional: true, note: 'Enter opens the party list' });
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  // Bill number of this bill
  await app.readValue('input[formcontrolname="entryNo"]', 'bno');
  // Product cell, row 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_BATCH_ITEM")]');
  // Take QA_BATCH_ITEM
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  // Type QA_B_OK in the batch window search (TC_053)
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('_');
  await app.press('O');
  await app.press('K');
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]');
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(1.5);
  // Near-expiry confirmation, if shown: Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.2);
  // Keep the rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.2);
  // 'Update Change Rate', if shown: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  // Product cell, row 2
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-1', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_BATCH_ITEM")]');
  // Take QA_BATCH_ITEM
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  await app.sleep(1.5);
  // Click batch QA_B_3M and take it (as TC_055, which passes; typing the batch name did not select it, 11-Dec-2026)
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName"][normalize-space()="QA_B_3M"]', { insideModal: true, note: 'Click batch QA_B_3M' });
  await app.sleep(1);
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(1.5);
  // Near-expiry confirmation, if shown: Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.press('Control+a', { target: '#txt-quantity-1' });
  // Qty 1
  await app.fill('#txt-quantity-1', '1');
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1.2);
  // Keep the rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.sleep(1.2);
  // 'Update Change Rate', if shown: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  // F10 until the Mode Of Payment window
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE (unpaid: party balance)' });
  // App 4.3.617.b shows no Print window after this save
  await app.waitText('Select Format', { optional: true, timeoutMs: 10000 });
  await app.press('Escape');
  await app.sleep(3);
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // The bill took 1 from each batch: stock = before - 2
  await app.press('Alt+i');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_BATCH_ITEM"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0-2}"]', { note: 'The bill took 1 from each batch: stock = before - 2' });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Sale bill list
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][normalize-space()="{ctx.bno}"]');
  // Three-dot menu of the row -> Delete (TC_CSAL_144)
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//*[contains(@class,"dropdown-item") and normalize-space()="Delete"]');
  await app.waitText('Do you want to delete this');
  await app.assertText('{ctx.bno}');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // Bill removed from the list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Stock of both batches is back: item stock = value before the bill
  await app.press('Alt+i');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_BATCH_ITEM"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0}"]', { note: 'Stock of both batches is back: item stock = value before the bill' });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
