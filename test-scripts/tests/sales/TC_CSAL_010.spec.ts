// TC_CSAL_010: Default of 'Ask Party in Retail Billing' is Don't Ask for Billing, Chemist and Grocery companies
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:billing, trade:chemist, trade:grocery, settings, defaults, passed
// Preconditions:
//   - Data: a freshly created company of the trade (or one whose Control Room was never changed)
//   - Manual steps: Settings > Control Room > search 'Ask Party in Retail Billing'
//   - KB: registry setting 2370 (byBusinessType 3, 5, 17 = 0 Don't Ask; base = 1 Ask; values 0 Don't Ask, 1 Ask, 2 Ask on Spacebar)
//   - Note: the crawled Chemist company shows 'Ask on Spacebar' because it was changed by the user
//   - Company: QA Billing General (Billing trade); the setting was not changed by the verifier scripts in this company (assumed never changed)
// Expected:
//   - Default value is 'Don't Ask' for business types 3, 5, 17
// spec-hash: 1671c773ca011af2
import { test, expect } from '../../lib/fixtures';

test('Default of \'Ask Party in Retail Billing\' is Don\'t Ask for Billing, Chemist and… → in QA Billing General → Default value is \'Don\'t Ask\' for business types 3, 5, 17', { tag: ['@TC_CSAL_010', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_010', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Billing (General) trade: default Don't Ask
  await app.assertSetting('Ask Party in Retail Billing #1 = Don\'t Ask');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // No Select Party popup
  await app.assertNotVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Select Party"]]', { note: 'No Select Party popup' });
  // Bill starts on Cash Account
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
});
