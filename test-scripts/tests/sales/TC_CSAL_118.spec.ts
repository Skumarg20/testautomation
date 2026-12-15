// TC_CSAL_118: Default of Ask Party/Cash on Bill Conversion from Counter Sale is Cash for Billing and Chemist
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, settings, defaults, counter-sale, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: fresh company of each trade
//   - KB: registry setting 287 (0 ask party, 1 cash; business types 3 and 5 = 1)
// Expected:
//   - Billing and Chemist: Cash; other trades: Ask party
//   - With Ask party the conversion asks for a party; with Cash the Cash ledger is used
// Destructive: yes
// spec-hash: 0e903add82a94213
import { test, expect } from '../../lib/fixtures';

test('Default of Ask Party/Cash on Bill Conversion from Counter Sale is Cash for Bill… → in QA Billing General → in QA Chemist → in QA Grocery → Billing and Chemist: Cash; other trades: Ask party', { tag: ['@TC_CSAL_118', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_118', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.assertSetting('Ask Party/Cash on Bill Conversion from Counter Sale = Cash');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.useCompany('QA Chemist');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.assertSetting('Ask Party/Cash on Bill Conversion from Counter Sale = Cash');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.assertSetting('Ask Party/Cash on Bill Conversion from Counter Sale = Ask Party');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.useCompany('QA Billing General');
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
  // Cash: Cash ledger used directly
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.screenshot('TC_CSAL_118');
  await app.press('F10');
  await app.waitText('Select Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
