// TC_GRBI_212: Counter Sale (multi customers): lines for customer 1 and customer 2 are kept separately
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, counter-sale, positive, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Counter Sale = Yes
//   - Data: three items with stock
//   - Manual steps: Alt+A -> customer no. 1: add item A Qty 2 -> customer no. 2: add items B and C -> close and reopen Counter Sale
//   - KB: careportal:297032 (Counter Sale process, customer numbers), pos-counter-sale.md 7.1 (persistent per-user grid; each line carries a Customer id, written to CounterSale table immediately, GET CounterSale/List on load), table dbo.CounterSale (Customer column)
// Expected:
//   - After reopening, the grid still shows item A under customer 1 and items B, C under customer 2
// Destructive: yes
// spec-hash: 9cc2c93dd04d094a
import { test, expect } from '../../lib/fixtures';

test('Counter Sale (multi customers): lines for customer 1 and customer 2 are kept se… → in QA Billing General → After reopening, the grid still shows item A under customer 1 and ite…', { tag: ['@TC_GRBI_212', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_212', createsData: true });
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
  // Customer 1 line stored
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]]//div[@col-id="Amount" and contains(.,"100.00")]');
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
  // Customer 2
  await app.press('2', { target: '#txt-Customer-2' });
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
  // Line 1 = customer 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="Customer" and normalize-space(.)="1"]');
  // Line 2 = customer 2
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="Customer" and normalize-space(.)="2"]');
  // Line 3 = customer 2
  await app.assertVisible('xpath=//div[@row-index="2"]//div[@col-id="Customer" and normalize-space(.)="2"]');
  await app.screenshot('TC_GRBI_212_before');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Reopen Counter Sale
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // After reopening: item A still under customer 1
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]]//div[@col-id="Customer" and normalize-space(.)="1"]');
  // Item B under customer 2
  await app.assertVisible('xpath=//div[@row-index="1"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]]//div[@col-id="Customer" and normalize-space(.)="2"]');
  // Item C under customer 2
  await app.assertVisible('xpath=//div[@row-index="2"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]]//div[@col-id="Customer" and normalize-space(.)="2"]');
  await app.screenshot('TC_GRBI_212_after');
  // Merge
  await app.press('F8');
  await app.waitText('Merge Customer Number');
  // Enter Customer Id 1
  await app.fill('#fromCustId', '1', { insideModal: true });
  // Replace with CustId 2
  await app.fill('#toCustId', '2', { insideModal: true });
  // Save
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(3);
  // Merge window closes
  await app.assertNotVisible('#toCustId');
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  // Customer Id 2
  await app.fill('#fromCustId', '2', { insideModal: true });
  // Load the customer into a sale bill
  await app.click('#btn-Save', { insideModal: true });
  await app.waitText('Sale Bill 1');
  await app.sleep(4);
  // Save the bill
  await app.press('F10');
  // Saved: print popup
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
