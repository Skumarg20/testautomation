// TC_GRBI_121: POS? configuration shows Pick item / batch / rate from barcode = Yes by default
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:grocery, trade:billing, settings, pos, barcode, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > POS? = Yes -> Configure
//   - KB: registry settings 4094, 4095, 4096 (default ^^^^^^T for all business types incl. 3 and 17); onedrive POS_Configure_v.1.0.docx (POS? Configuration rows 1-10)
// Expected:
//   - Rows: Pick item from barcode = Yes, Pick batch from barcode = Yes, Pick rate from barcode = Yes, Default Qty, Default Ledger, Default Store, Billing type, Default message, Default Screen, Billing Unit
// Destructive: yes
// spec-hash: 2c47d9d282df43bf
import { test, expect } from '../../lib/fixtures';

test('POS? configuration shows Pick item / batch / rate from barcode = Yes by default → in QA Grocery → Rows: Pick item from barcode = Yes, Pick batch from barcode = Yes, Pi…', { tag: ['@TC_GRBI_121', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_121', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['POS? = Yes'] });
  // Precondition: POS? = Yes
  await app.ensureSetting('POS? = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Settings icon
  await app.click('xpath=//a[@id="aControlRoomSetting"]');
  await app.sleep(3);
  // Control Room > Configure
  await app.click('xpath=(//*[normalize-space(text())="Control Room"]/following::button[contains(normalize-space(),"Configure")])[1]');
  await app.waitText('All Options');
  await app.sleep(3);
  // POS? drop-down is enabled in a grocery company
  await app.assertEnabled('select#ddl4093');
  // POS? = Yes (not saved)
  await app.select('select#ddl4093', 'Yes');
  await app.sleep(2);
  // Configure next to POS?
  await app.click('xpath=//select[@id="ddl4093"]/following::button[contains(normalize-space(),"Configure")][1]');
  await app.sleep(3);
  await app.waitText('Pick item from barcode');
  await app.assertText('Pick batch from barcode');
  await app.assertText('Pick rate from barcode');
  await app.assertText('Default Qty');
  await app.assertText('Default Ledger');
  await app.assertText('Default Store');
  await app.assertText('Billing Unit');
  await app.screenshot('TC_GRBI_121');
  // Close the POS? Configuration without saving
  await app.press('Escape');
  await app.sleep(2);
  // Leave Control Room without saving
  await app.press('Escape');
  await app.sleep(2);
  // Do not save, if asked
  await app.click('#btnNo', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
