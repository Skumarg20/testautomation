// TC_CHEM_113: Counter Sale in a Chemist company bills at M.R.P. by default (CR 292 = 3 for type 5)
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, counter-sale, rates, defaults, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Counter Sale = Yes (crawl: Chemist Yes, Pharma No); Default Billing Rate for Counter Sale (CR 292) at company default
//   - Manual steps: Sale > Counter Sale -> item -> batch -> qty 1
//   - KB: registry:setting:292 (base ^^^^^^5 A-Rate; business type 5 = ^^^^^^3 M.R.P.); ContRoomSettingCounterSale field DefaultBillingRateCounter
// Expected:
//   - Counter sale rate = MRP of the batch
// Destructive: yes
// spec-hash: 2c853296479c97a9
import { test, expect } from '../../lib/fixtures';

test('Counter Sale in a Chemist company bills at M.R.P. by default (CR 292 = 3 for ty… → in QA Chemist → set Counter Sale = Yes → pick QA_BATCH_ITEM → save → Counter sale rate = MRP of the batch', { tag: ['@TC_CHEM_113', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_113', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Counter Sale = Yes'] });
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
  // Item list
  await app.press('Enter');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_BATCH_ITEM"]', { insideModal: true });
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QA_B_A"]', { insideModal: true });
  // Batch QA_B_A, qty 1
  await app.press('Enter', { note: 'Batch QA_B_A, qty 1' });
  await app.sleep(3);
  // Rate = batch MRP 100.00 (not Rate A 85)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="itemLinkID" and contains(.,"QA_BATCH_ITEM")]]//div[@col-id="Amount" and contains(.,"100.00")]', { note: 'Rate = batch MRP 100.00 (not Rate A 85)' });
  await app.screenshot('TC_CHEM_113');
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
