// TC_GRBI_210: Counter Sale = Yes enables Alt+A; Counter Sale is No by default for Supermarket and Billing
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, counter-sale, settings, keyboard, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Counter Sale (CR 4103): check the default, then set Yes
//   - Manual steps: In a new Supermarket company read CR 4103; press Alt+A; set 4103 = Yes, refresh, press Alt+A again
//   - KB: registry setting 4103 (default ^^^^^^F for business types 3 and 17, T only for 5), 02-frontend-architecture.md F-35 (Alt+A counter sale gated by CR 4103), careportal:304692 (Counter Sale Alt + A)
// Expected:
//   - Default value of Counter Sale is No for business types 3 and 17
//   - With No, Alt+A does not open Counter Sale; with Yes, Alt+A opens the Counter Sale window
// Destructive: yes
// spec-hash: 5eaf4ee4820de985
import { test, expect } from '../../lib/fixtures';

test('Counter Sale = Yes enables Alt+A; Counter Sale is No by default for Supermarket… → in QA Grocery → set Counter Sale = Yes → Default value of Counter Sale is No for business types 3 and 17', { tag: ['@TC_GRBI_210', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_210', createsData: false });
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Default No for Supermarket
  await app.assertSetting('Counter Sale = No');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Alt+A with Counter Sale = No
  await app.press('Alt+A');
  await app.sleep(5);
  // Counter Sale does not open
  await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"Counter Sale [Multi Customers]")]');
  await app.screenshot('TC_GRBI_210_no');
  await app.setSetting('Counter Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Alt+A with Counter Sale = Yes
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  await app.assertText('Counter Sale [Multi Customers]');
  await app.screenshot('TC_GRBI_210_yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Put back
    await app.setSetting('Counter Sale = No');
  });
});
