// TC_CSAL_120: Default counter sale billing rate is A-Rate, M.R.P. for Chemist
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, settings, defaults, counter-sale, ai-script, not-run-yet, conf:low
// Preconditions:
//   - KB: registry setting 180 CSdefaultBillingRate (base 5 = A-Rate; business type 5 = 3 M.R.P.)
// Expected:
//   - Chemist: counter sale picks MRP; other trades: Rate A
// Destructive: yes
// spec-hash: 5f06966126c01d07
import { test, expect } from '../../lib/fixtures';

test('Default counter sale billing rate is A-Rate, M.R.P. for Chemist → in QA Chemist → set Counter Sale = Yes → in QA Billing General → Chemist: counter sale picks MRP; other trades: Rate A', { tag: ['@TC_CSAL_120', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_120', createsData: false });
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
  // QA Chemist: counter sale rate = M.R.P. 120 (amount 120.00 for qty 1)
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]]//div[@col-id="Amount" and contains(.,"120.00")]');
  await app.screenshot('TC_CSAL_120_chemist');
  // Back to the dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave Counter Sale
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.useCompany('QA Billing General');
  await app.assertSetting('Counter Sale = Yes');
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
  // QA Billing General: counter sale rate = Rate A 100 (amount 100.00)
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]]//div[@col-id="Amount" and contains(.,"100.00")]');
  await app.screenshot('TC_CSAL_120_billing');
  // Back to the dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave Counter Sale
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
