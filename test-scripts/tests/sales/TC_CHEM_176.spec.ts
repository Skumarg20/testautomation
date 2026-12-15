// TC_CHEM_176: Sale challan to bill does not reduce batch stock twice
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Sale Challan = Yes; Load Pending Challan = Selection (crawl)
//   - Data: QA_B_A stock 10; challan QA_SC_1 qty 3
//   - Manual steps: save the challan; Sale > Bill -> QA_PARTY -> select challan QA_SC_1 -> Save
//   - KB: 10-document-conversion-and-bill-adjustment.md F15 ('challan reduces stock when saved ... challan -> bill does not move stock again')
//   - Data used: QA_BATCH_ITEM batch QA_B_OK (QA_B_A / QA_SC_1 of the case do not exist); the steps make their own challan (3 x 43 = 129.00)
//   - Check: item total stock (Item list Opening), as TC_CSAL_093 did; per-batch Closing Qty. column not recorded
// Expected:
//   - Stock 7 after the challan and still 7 after the bill
// Sources: TC_CSAL_093 (challan -> bill, passed 2026-11-19), TC_053 (pharma bill, batch), TC_CSAL_144 (stock)
// Status: not run yet (written 2026-12-11 from passing siblings)
import { test } from '../../lib/fixtures';

test('Sale challan to bill moves stock once → QA Pharma Distribution → challan QA_BATCH_ITEM batch QA_B_OK qty 3 → stock - 3 → sale bill loads the pending challan → save → stock still - 3', { tag: ['@TC_CHEM_176', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_176', createsData: true });
  // Open the QA test company QA Pharma Distribution (the library puts it back to its baseline first)
  await app.useCompany('QA Pharma Distribution');
  // Control Room: Sale Challan = Yes for this test (QA baseline already Yes; put back after it)
  await app.ensureSetting('Sale Challan = Yes');
  // Control Room: Load Pending Challan = Selection for this test (Pending Sale Challan window on party selection; put back after it)
  await app.ensureSetting('Load Pending Challan = Selection');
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
  // Alt+c: new document
  await app.press('Alt+c');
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
  // Qty 3
  await app.fill('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.2);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 43 (challan value 129.00 = 3 x 43, to find it in the pending window)
  await app.fill('#txt-salePurchaseRate-0', '43');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.2);
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.press('Enter');
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"129.00")]');
  // Save the challan (TC_CSAL_093)
  await app.press('F10');
  await app.waitText('Sale Challan Saved Successfully');
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.press('Escape');
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // The challan took 3 from stock
  await app.press('Alt+i');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_BATCH_ITEM"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0-3}"]', { note: 'The challan took 3 from stock' });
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
  // Load Pending Challan = Selection: the pending challan window opens
  await app.waitText('Pending Challans of QA_Party_Debtor');
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="entryDate" and contains(.,"{today}")]][.//div[@col-id="amount" and contains(.,"129.00")]]');
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="entryDate" and contains(.,"{today}")]][.//div[@col-id="amount" and contains(.,"129.00")]]//div[@col-id="0"]', { insideModal: true });
  await app.click('role=button:F10 Save', { insideModal: true });
  await app.waitText('Pending Challan Item');
  await app.click('role=button:F10 Save', { insideModal: true });
  await app.sleep(2);
  // Challan line loaded: QA_BATCH_ITEM qty 3, value 129.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_BATCH_ITEM")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"3.00")]');
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"129.00")]');
  // F10 until the Mode Of Payment window
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE (unpaid: party balance)' });
  // App 4.3.617.b shows no Print window after this save
  await app.waitText('Select Format', { optional: true, timeoutMs: 10000 });
  await app.press('Escape');
  await app.sleep(3);
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // The bill did not take the stock again: still before - 3
  await app.press('Alt+i');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_BATCH_ITEM"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0-3}"]', { note: 'The bill did not take the stock again: still before - 3' });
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
