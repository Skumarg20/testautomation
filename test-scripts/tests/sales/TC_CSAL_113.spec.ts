// TC_CSAL_113: Counter Sale converts a customer id's entries into one Sale Bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, counter-sale, conversion, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Counter Sale = Yes
//   - Data: two counter sale entries with customer id 1
//   - Manual steps: Counter Sale -> Convert to Bill -> customer id 1 -> Save -> Cash ledger -> Save
//   - KB: careportal:297032; pos-counter-sale.md 7.2
// Expected:
//   - Sale Bill contains both entries; counter entries are marked converted
// Destructive: yes
// spec-hash: 4ad3e8295f782765
import { test, expect } from '../../lib/fixtures';

test('Counter Sale converts a customer id\'s entries into one Sale Bill → in QA Billing General → set Counter Sale = Yes → save → Sale Bill contains both entries; counter entries are marked converted', { tag: ['@TC_CSAL_113', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_113', createsData: true });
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
  // Customer 1
  await app.press('1', { target: '#txt-Customer-1' });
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
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  // Customer Id 1
  await app.fill('#fromCustId', '1', { insideModal: true });
  // Load the customer into a sale bill
  await app.click('#btn-Save', { insideModal: true });
  await app.waitText('Sale Bill 1');
  await app.sleep(4);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Both customer-1 entries in the bill
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.screenshot('TC_CSAL_113_bill');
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
  // Converted entries not offered again
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item")]');
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  await app.fill('#fromCustId', '99', { insideModal: true });
  await app.click('#btn-Save', { insideModal: true });
  await app.waitText('Customer Id 99 not found!');
  await app.screenshot('TC_CSAL_113');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
