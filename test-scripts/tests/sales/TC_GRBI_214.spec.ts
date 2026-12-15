// TC_GRBI_214: Counter Sale merge customer 1 into customer 2 moves all lines to customer 2
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, counter-sale, positive, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Counter Sale = Yes
//   - Data: counter sale lines for customers 1 and 2
//   - Manual steps: Counter Sale -> Merge -> From 1, To 2 -> F10 (Save)
//   - KB: careportal:297032#2 ('Save to merge the customer id ... Customer No. 1 will get replaced with the Customer No. 2'), pos-counter-sale.md 7.2 (MergeCustomer F10 ok, Esc close; parent calls CounterSale/UpdateCustomerID)
// Expected:
//   - All lines of customer 1 now show customer 2; customer 1 has no lines left
// Destructive: yes
// spec-hash: abe6e2066608514f
import { test, expect } from '../../lib/fixtures';

test('Counter Sale merge customer 1 into customer 2 moves all lines to customer 2 → in QA Billing General → set Counter Sale = Yes → All lines of customer 1 now show customer 2; customer 1 has no lines…', { tag: ['@TC_GRBI_214', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_214', createsData: true });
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
  // Leave the empty next line
  await app.press('Escape');
  // No: stay in Counter Sale (lines are stored)
  await app.clickText('No', { insideModal: true });
  await app.sleep(1);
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
  // Customer 1's line now shows customer 2
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]]//div[@col-id="Customer" and normalize-space(.)="2"]');
  // Customer 1 has no lines left
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="Customer" and normalize-space(.)="1"]');
  await app.screenshot('TC_GRBI_214');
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
