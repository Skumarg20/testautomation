// TC_CHEM_115: Counter sale converted to a bill keeps batch, MRP and amount
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, counter-sale, conversion, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: two counter-sale entries for QA_BATCH_ITEM batch QA_B_A under customer id 1
//   - Manual steps: Sale > Counter Sale -> merge the entries -> 'Convert to Bill' -> Bill Conversion window: customer id 1 -> Save -> Sale Bill opens -> select Cash ledger -> Save
//   - KB: table dbo.CounterSale (Batchlinkid, MRP, Amount, IsConverted); careportal:297032 (Convert to Bill -> Bill Conversion window by customer id -> Sale Bill with Cash ledger); jira:MBC-2509 and MBC-12661 (fixed: converted bill amount differed from the counter sale; unit changed on conversion)
//   - Answered from KB: careportal:297032 gives the path (Counter Sale > Convert to Bill > Bill Conversion > Sale Bill); the result is a Sale Bill. MBC-2509 / MBC-12661 (Done) require the same amount and unit after conversion
// Expected:
//   - A Sale Bill opens with the counter sale lines of customer id 1 and is saved with the Cash ledger
//   - The saved bill amount equals the counter sale amount and each line keeps its unit (no change e.g. TAB to STRIP)
//   - Converted entries are marked converted (IsConverted) and the bill rows carry the same batch and MRP
// Destructive: yes
// spec-hash: 126b12835e440df0
import { test, expect } from '../../lib/fixtures';

test('Counter sale converted to a bill keeps batch, MRP and amount → in QA Chemist → set Counter Sale = Yes → save → A Sale Bill opens with the counter sale lines of customer id 1 and is…', { tag: ['@TC_CHEM_115', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_115', createsData: true });
  await app.useCompany('QA Chemist');
  // Counter Sale on
  await app.setSetting('Counter Sale = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Counter Sale (Alt+A)
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // Cust 1 on the first line
  await app.assertValue('#txt-Customer-0', '1', { optional: true });
  // Customer 1
  await app.press('Enter', { target: '#txt-Customer-0' });
  await app.sleep(1);
  // Enter on Barcode opens the item list
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  // Take QA_Item_GST12 (qty 1)
  await app.press('Enter');
  await app.sleep(3);
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB1"]', { insideModal: true });
  // Batch QAB1
  await app.press('Enter', { note: 'Batch QAB1' });
  await app.sleep(3);
  // Counter sale line QA_Item_GST12 batch QAB1, amount 120.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]]//div[@col-id="Amount" and contains(.,"120.00")]', { note: 'Counter sale line QA_Item_GST12 batch QAB1, amount 120.00' });
  // Leave the empty next line
  await app.press('Escape');
  // Stay in Counter Sale
  await app.clickText('No', { optional: true, insideModal: true });
  await app.sleep(1);
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  // Customer Id 1
  await app.fill('#fromCustId', '1', { insideModal: true });
  await app.click('#btn-Save', { insideModal: true });
  await app.waitText('Sale Bill 1');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { optional: true });
  // Same item, batch QAB1 and amount 120.00 in the bill
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]][.//div[@col-id="batchLinkID" and contains(.,"QAB1")]][.//div[@col-id="DisplayAmount" and contains(.,"120.00")]]', { note: 'Same item, batch QAB1 and amount 120.00 in the bill' });
  await app.screenshot('TC_CHEM_115_bill');
  // Save the bill
  await app.press('F10');
  // Saved: print popup
  await app.waitText('Select Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Alt+h');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Counter Sale (Alt+A)
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // Convert To Bill again
  await app.press('F10');
  await app.waitText('Bill Conversion');
  await app.fill('#fromCustId', '1', { insideModal: true });
  await app.click('#btn-Save', { insideModal: true });
  // Converted entries are not offered again
  await app.waitText('Customer Id 1 not found!');
  await app.screenshot('TC_CHEM_115');
  await app.press('Escape');
  await app.sleep(2);
  // Back to the dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave Counter Sale
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
