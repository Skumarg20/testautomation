// TC_GRBI_218: Convert all counter sale transactions of the day to one Sale Bill (merge, then F7 / customer 1)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, counter-sale, conversion, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Counter Sale = Yes
//   - Data: counter sale lines for customers 1, 2 and 3
//   - Manual steps: Merge 2 -> 1 and 3 -> 1 -> Convert to Bill -> customer id 1 -> Save; (variant) in Bill Conversion press F7 for all
//   - KB: careportal:297032#3 (Case 2: convert whole day counter sale; first merge all transactions to customer id 1), pos-counter-sale.md 7.2 (BillConvertion host keys: F10 convert, F7 all, Esc close)
// Expected:
//   - One Sale Bill contains all counter sale lines of the day
//   - After save Counter Sale has no pending lines
// Destructive: yes
// spec-hash: bb6d8bf14cadec51
import { test, expect } from '../../lib/fixtures';

test('Convert all counter sale transactions of the day to one Sale Bill (merge, then… → in QA Billing General → set Counter Sale = Yes → save → One Sale Bill contains all counter sale lines of the day', { tag: ['@TC_GRBI_218', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_218', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Counter Sale = Yes'] });
  // Precondition: Counter Sale = Yes
  await app.ensureSetting('Counter Sale = Yes', { optionalEnv: true });
  // Counter Sale on
  await app.setSetting('Counter Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Counter Sale (Alt+A)
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // Customer 1
  await app.press('Enter', { target: '#txt-Customer-0' });
  await app.sleep(1);
  // Enter on Barcode opens the item list
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  // Take QA_Item_GST12 (qty 1)
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-Customer-1' });
  // Customer 2
  await app.press('2', { target: '#txt-Customer-1' });
  await app.press('Enter', { target: '#txt-Customer-1' });
  await app.sleep(1);
  // Enter on Barcode opens the item list
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  // Take QA_Item_GST5 (qty 1)
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-Customer-2' });
  // Customer 3
  await app.press('3', { target: '#txt-Customer-2' });
  await app.press('Enter', { target: '#txt-Customer-2' });
  await app.sleep(1);
  // Enter on Barcode opens the item list
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  // Take QA_Item_GST12 (qty 1)
  await app.press('Enter');
  await app.sleep(3);
  // Leave the empty next line
  await app.press('Escape');
  // No: stay in Counter Sale (lines are stored)
  await app.clickText('No', { insideModal: true });
  await app.sleep(1);
  // Merge
  await app.press('F8');
  await app.waitText('Merge Customer Number');
  // Enter Customer Id 2
  await app.fill('#fromCustId', '2', { insideModal: true });
  // Replace with CustId 1
  await app.fill('#toCustId', '1', { insideModal: true });
  // Save
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(3);
  // Merge window closes
  await app.assertNotVisible('#toCustId');
  // Merge
  await app.press('F8');
  await app.waitText('Merge Customer Number');
  // Enter Customer Id 3
  await app.fill('#fromCustId', '3', { insideModal: true });
  // Replace with CustId 1
  await app.fill('#toCustId', '1', { insideModal: true });
  // Save
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(3);
  // Merge window closes
  await app.assertNotVisible('#toCustId');
  // All lines now customer 1
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="Customer" and (normalize-space(.)="2" or normalize-space(.)="3")]');
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  // Customer Id 1
  await app.fill('#fromCustId', '1', { insideModal: true });
  // Load the customer into a sale bill
  await app.click('#btn-Save', { insideModal: true });
  await app.waitText('Sale Bill 1');
  await app.sleep(4);
  // Third line loaded
  await app.assertVisible('xpath=//div[@row-index="2"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.screenshot('TC_GRBI_218_bill');
  // Save the bill
  await app.press('F10');
  await app.waitText('Select Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Reopen Counter Sale
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // No pending lines after conversion
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item")]');
  await app.screenshot('TC_GRBI_218');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
