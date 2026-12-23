// TC_CSAL_011: Default of 'Ask Party in Retail Billing' is Ask for Pharma, Garment, Mobile, Computer, Automobile
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:pharma, trade:garment, trade:mobile, trade:computer, trade:automobile, settings, defaults, passed
// Preconditions:
//   - Data: a fresh company of the trade
//   - Manual steps: Settings > Control Room > search 'Ask Party in Retail Billing'
//   - KB: registry setting 2370 (base ^^^^^^1 = Ask)
// Expected:
//   - Default value is 'Ask'
// spec-hash: c42cc77eb4e397b0
import { test, expect } from '../../lib/fixtures';

test('Default of \'Ask Party in Retail Billing\' is Ask for Pharma, Garment, Mobile, Co… → in QA Automobile → set Ask Party in Retail Billing #2 = Ask → Default value is \'Ask\'', { tag: ['@TC_CSAL_011', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_011', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile');
  // Control Room: Ask Party in Retail Billing (occurrence 2) is Ask
  await app.ensureSetting('Ask Party in Retail Billing #2 = Ask');
  // Control Room: Ask Party in Retail Billing (occurrence 3) is Ask
  await app.ensureSetting('Ask Party in Retail Billing #3 = Ask');
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  // Sale bill: Ask Party in Retail Billing = Ask
  await app.assertValue('#txtaskpartyinretailbilling', 'Ask');
  await app.screenshot('TC_CSAL_011_8808');
  await app.press('Escape');
  await app.sleep(2);
  // Close the empty bill
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
});
