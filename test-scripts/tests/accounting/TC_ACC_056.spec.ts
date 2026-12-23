// TC_ACC_056: Create purchase bill with direct entry and store order
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "11-12-2026" (same rows as "Ten Points Test Cases.xlsx" of 11-Dec-2026, re-checked 14-Dec), reviewer columns: Review verdict "Review – usable";
//   the steps below are the reviewer's "Validated Manual Test Steps", one block per step. This spec is the source.
// Module: accounting   Priority: p2   Trade: all
// Preconditions (sheet):
//   - Company QA Pharma Distribution (batch + expiry trade), admin user
//   - Party 'Cash Account'; batch item QA_Item_GST12
//   - Note the item's current stock before the bill
// Expected (sheet):
//   1. Success toast 'Purchase Bill saved successfully!'
//   2. Item stock rises by 150 (Qty 100 + Free 50) in the new batch
//   3. The bill is listed in Purchase > Bill with its Invoice No.; it is kept (not deleted)
//   4. Footer invoice value = 100 x 100 plus the item's tax (no discount). QA Pharma Distribution is the company
//      without GST: the bill's Tax Info shows CGST 0.00% / SGST 0.00% for QA_Item_GST12 (seen on screen 11-Dec-2026),
//      so Bill Value = 10,000.00 + 0 = 10,000.00. In a GST company the same bill would be 11,200.00.
// Destructive: yes (the bill is kept, as the case says; Invoice No. and batch are new on every run)
// Sources: test-scripts/lib/purchaseSteps.ts; purchase/TC_CPUR_075 (list, stock column), backend/knowledge/purchase.yaml (fields, messages)
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

test('Create purchase bill by direct entry → QA Pharma Distribution → note QA_Item_GST12 stock → Purchase > Bill → Create/F2 → Cash Account → Start Manual Entry → Invoice No. new → QA_Item_GST12 → new batch, expiry 04/2027 → Qty 100, Free 50, Rate 100 → F10 / End Save → "Purchase Bill saved successfully!" → stock up by 150 → bill in the list → bill value 10,000.00 (no GST in this company)', { tag: ['@TC_ACC_056', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_056', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  // Precondition 3: note the item's current stock
  await pur.readItemStock(app, 'QA_Item_GST12', 's');

  // Step 1: Open Purchase > Bill and press Create/F2 (the 'Select Party' window opens by itself)
  await pur.newPurchaseBill(app);
  // Step 2: search 'Cash Account' and click it.  Step 3: Start Manual Entry, if the popup shows
  await pur.pickParty(app, 'Cash Account');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Step 4: Entry Date = today.  Step 5: new unique Invoice No., Invoice Date = today.  Step 6: close a pending window
  await pur.billHeader(app, 'QA-A056-{now}');
  // Step 7: grid row 1, Product = QA_Item_GST12, Enter
  await pur.pickItem(app, 'QA_Item_GST12');
  // Step 8: Batch = a new batch name (this run's timestamp), Enter; Expiry 04/2027, Tab
  await pur.newBatch(app, '{now}');
  await pur.expiry(app, '0427', 'Tab');
  // Step 9: Qty = 100, Free = 50, Rate = 100 (Enter after each); 'Update Change Rate' -> Don't Store
  await pur.cell(app, 'quantity', 100);
  await pur.cell(app, 'free', 50);
  await pur.cell(app, 'salePurchaseRate', 100);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  await app.sleep(1.5);
  // Step 10: the price window (MRP / sale rate), if it asks: keep the item's prices
  for (let i = 0; i < 4; i++) {
    await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details window: keep the prices' });
    await app.sleep(1);
  }
  // Expected 4: footer value = 100 x 100 + the item's tax; the tax on this bill is 0.00 (Tax Info), so 10,000.00
  await app.assertVisible('xpath=//*[normalize-space()="Goods Value"]/following::*[contains(translate(normalize-space(.),",",""),"10000.00")][1]', { note: 'Goods Value 10,000.00 (100 x 100)' });
  await app.assertText('CGST 0.00%', { note: 'Tax Info: CGST 0.00% (company without GST)' });
  await app.assertVisible('xpath=(//*[normalize-space(text())="Bill Value"]/following::*[contains(translate(normalize-space(.),",",""),"10000.00")])[1]', { note: 'Bill Value 10,000.00' });
  await app.screenshot('TC_ACC_056_bill');
  // Step 11: 'F10 / End Save' (Bill Discount, Bill Value, again), Save in the save window
  await pur.savePurchaseBill(app);
  // Expected 1: success toast
  await app.assertText('Purchase Bill saved successfully!');
  await app.screenshot('TC_ACC_056_saved');
  await pur.leaveBill(app);
  // Expected 2: item stock rises by 150 (100 + 50 free)
  await pur.assertItemStock(app, 'QA_Item_GST12', 's', 150);
  // Expected 3: the bill is listed in Purchase > Bill with its Invoice No. (and stays there)
  await pur.purchaseBillList(app);
  await app.waitText('QA-A056-{now}');
  await app.screenshot('TC_ACC_056');
  await app.cleanup(async () => {
    await pur.leaveBill(app);
  });
});
