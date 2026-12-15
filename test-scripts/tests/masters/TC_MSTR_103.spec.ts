// TC_MSTR_103: Create a customer from the sale bill without leaving the billing screen
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md CU-02 (KB careportal_enriched_v5.csv#b58668e6)
//   - Group: Customer master (Master > Other Master > Customer)
// Expected:
//   - Customer created inline and attached to the bill
// Destructive: yes
// spec-hash: 54a98853024a570d
import { test, expect } from '../../lib/fixtures';

test('Create a customer from the sale bill without leaving the billing screen → in QA Billing General → set Customer & Patient Master = Yes → Customer created inline and attached to the bill', { tag: ['@TC_MSTR_103', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_103', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // baseline No; runner restores
  await app.setSetting('Customer & Patient Master = Yes');
  await app.assertSetting('Customer Name = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.openScreen('sale_bill');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Cash Account
  await app.press('Enter');
  await app.sleep(2);
  // Customer Mobile
  await app.click('xpath=//label[contains(normalize-space(),"Mobile")]/following::input[1]');
  // new mobile
  await app.fill('xpath=//label[contains(normalize-space(),"Mobile")]/following::input[1]', '{{mobile}}', { saveAs: 'mob1' });
  await app.press('Enter');
  await app.sleep(2);
  // Create (F2) in the not-found popup
  await app.press('F2', { optional: true });
  await app.sleep(2);
  // create popup opens over the bill
  await app.waitText('Create Patient');
  // Patient Name (runner fills the Create Patient window and saves)
  await app.fill('txtptname', 'QA_BillCust_103_{now}');
  await app.sleep(2);
  // name on the bill
  await app.assertText('QA_BillCust_103_');
  // still on the billing screen
  await app.assertText('Invoice Value');
  await app.screenshot('TC_MSTR_103');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
