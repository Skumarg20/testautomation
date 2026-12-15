// TC_CSAL_031: Alt+C opens Sale Challan and Alt+A opens Counter Sale
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, keyboard, passed
// Preconditions:
//   - Settings: Sale Challan = Yes, Counter Sale = Yes
//   - Manual steps: Dashboard -> Alt+C; back -> Alt+A
//   - KB: careportal:304692
//   - Setting: Sale Challan = No by default here; the steps set it to Yes and put it back to No at the end. Counter Sale = Yes (checked).
// Expected:
//   - Alt+C opens Sale Challan; Alt+A opens Counter Sale
// Destructive: yes
// spec-hash: 00d6e3f31f6202aa
import { test, expect } from '../../lib/fixtures';

test('Alt+C opens Sale Challan and Alt+A opens Counter Sale → in QA Billing General → set Sale Challan = Yes → set Sale Challan = No → Alt+C opens Sale Challan; Alt+A opens Counter Sale', { tag: ['@TC_CSAL_031', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_031', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Sale Challan = Yes', 'Counter Sale = Yes', 'the steps set it to Yes and put it back to No at the end. Counter Sale = Yes'] });
  // Precondition: Sale Challan = Yes
  await app.ensureSetting('Sale Challan = Yes', { optionalEnv: true });
  // Precondition: Counter Sale = Yes
  await app.ensureSetting('Counter Sale = Yes', { optionalEnv: true });
  // Precondition: the steps set it to Yes and put it back to No at the end. Counter Sale = Yes
  await app.ensureSetting('the steps set it to Yes and put it back to No at the end. Counter Sale = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Turn Sale Challan on for the case
  await app.setSetting('Sale Challan = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.assertSetting('Counter Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(3);
  // Alt+C from the dashboard
  await app.press('Alt+C');
  await app.waitText('Challan No.');
  await app.sleep(3);
  // Sale Challan form is open
  await app.assertText('Sale Challan 1');
  // Close it
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(3);
  // Alt+A from the dashboard
  await app.press('Alt+A');
  // Counter Sale screen is open
  await app.waitText('Counter Sale [Multi Customers]');
  await app.screenshot('TC_CSAL_031');
  // Back to the dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave Counter Sale (Transaction data will be loss -> Yes)
  await app.click('#btnYes', { insideModal: true });
  await app.cleanup(async () => {
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Put Sale Challan back to No
    await app.setSetting('Sale Challan = No');
    await app.assertSetting('Sale Challan = No');
  });
});
