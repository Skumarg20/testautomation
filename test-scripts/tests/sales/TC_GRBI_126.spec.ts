// TC_GRBI_126: Supermarket company: Barcode Required dropdown shows 'mrp wise' instead of 'Batch wise'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, settings, barcode, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: company of business type 17
//   - Manual steps: Control Room > search 'Barcode' > Barcode Management = Yes > Configure -> open 'Barcode Required'
//   - KB: Helper.services.ts:6080,7548 (bustype 17 rewrites 'Batch wise' to 'mrp wise', CFG-35); 09 doc 2.1 (options 0 Master wise, 1 Batch wise, 2 Multiple, 3 No, 4 Parameter wise, 5 Serial wise)
// Expected:
//   - Options include 'mrp wise' and not 'Batch wise'
// Destructive: yes
// spec-hash: 5a7751249bea3e4c
import { test, expect } from '../../lib/fixtures';

test('Supermarket company: Barcode Required dropdown shows \'mrp wise\' instead of \'Bat… → in QA Grocery → set Barcode Management = Yes → Options include \'mrp wise\' and not \'Batch wise\'', { tag: ['@TC_GRBI_126', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_126', createsData: true });
  await app.useCompany('QA Grocery');
  // Parent of Barcode Required (runner restores)
  await app.setSetting('Barcode Management = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Settings
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  // Control Room > Configure
  await app.click('xpath=//*[normalize-space()="Control Room"]/ancestor::*[.//button[contains(normalize-space(),"Configure")]][1]//button[contains(normalize-space(),"Configure")]');
  await app.waitText('All Options');
  await app.sleep(2);
  // Search 'Barcode Required'
  await app.fill('xpath=//input[@placeholder="Search"]', 'Barcode Required');
  await app.sleep(2);
  // Barcode Required dropdown
  await app.assertVisible('select#ddl474');
  // Supermarket: 'mrp wise' offered
  await app.assertOptions('select#ddl474', 'mrp wise');
  // 'Batch wise' not listed
  await app.assertNotVisible('select#ddl474:has(option:text-is("Batch wise"))', { note: '\'Batch wise\' not listed' });
  await app.screenshot('TC_GRBI_126');
  // Leave Control Room without changes
  await app.press('Escape');
  await app.sleep(1.5);
  // Do not save (if asked)
  await app.click('#btnNo', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
});
