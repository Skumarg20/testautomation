// TC_GRBI_215: Counter Sale merge with the same From and To customer shows a warning
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:grocery, trade:billing, counter-sale, negative, validation, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Counter Sale = Yes
//   - Manual steps: Counter Sale -> Merge -> From 2, To 2 -> F10; then leave To empty -> F10; then type a 5-digit id
//   - KB: pos-counter-sale.md 7.2 (MergeCustomer: fromCustId, toCustId required, maxLength 4; same id -> warning)
// Expected:
//   - Same id: a warning is shown and nothing is merged
//   - Empty To: the form is not submitted (required)
//   - More than 4 digits cannot be entered
// Destructive: yes
// spec-hash: c72a064dbdc20e73
import { test, expect } from '../../lib/fixtures';

test('Counter Sale merge with the same From and To customer shows a warning → in QA Billing General → set Counter Sale = Yes → pick QA_Item_GST12 → save → Same id: a warning is shown and nothing is merged', { tag: ['@TC_GRBI_215', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_215', createsData: true });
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
  await app.press('Control+A', { target: '#txt-Customer-0' });
  // Customer 2
  await app.press('2', { target: '#txt-Customer-0' });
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
  // Leave the empty next line
  await app.press('Escape');
  // No: stay in Counter Sale (lines are stored)
  await app.clickText('No', { insideModal: true });
  await app.sleep(1);
  // Merge
  await app.press('F8');
  await app.waitText('Merge Customer Number');
  await app.fill('#fromCustId', '2', { insideModal: true });
  await app.fill('#toCustId', '2', { insideModal: true });
  await app.click('#btn-Save', { insideModal: true });
  // Same id: warning
  await app.waitText('New Customerid And Replacing Customerid Is Same');
  // Window stays open, nothing merged
  await app.assertVisible('#toCustId');
  await app.screenshot('TC_GRBI_215_same');
  // Clear Replace with CustId
  await app.fill('#toCustId', '', { insideModal: true });
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(2);
  // Empty To: form not submitted
  await app.assertVisible('#toCustId');
  // Try 5 digits
  await app.fill('#fromCustId', '12345', { insideModal: true });
  // Only 4 digits can be typed
  await app.assertValue('#fromCustId', '1234');
  await app.screenshot('TC_GRBI_215');
  await app.press('Escape');
  await app.sleep(2);
  // Line still customer 2
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="Customer" and normalize-space(.)="2"]');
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
