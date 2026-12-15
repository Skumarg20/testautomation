// TC_MSTR_018: Save with Product empty
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/item-master-crud.md IM-13 (KB onedrive_processed_data.csv#a24e37ef (red icon on empty Product))
//   - Group: J08 Item master CRUD
// Expected:
//   - Not saved; Product shows a red error icon. Message text UNVERIFIED
// Destructive: yes
// spec-hash: 2e46b82bc805d577
import { test, expect } from '../../lib/fixtures';

test('Save with Product empty → in QA Billing General → Not saved; Product shows a red error icon. Message text UNVERIFIED', { tag: ['@TC_MSTR_018', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_018', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Save all empty
  await app.click('#btnSave');
  await app.sleep(2);
  // Product flagged
  await app.assertVisible('xpath=//input[@id="txtProduct"][contains(@class,"ng-invalid")]');
  await app.assertText('Product is required');
  await app.assertNoText('Record saved successfully');
  // Unit 1st
  await app.click('#unit');
  await app.sleep(1);
  // PCS
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  // Unit in Decimal
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on HSN/SAC
  await app.assertVisible('#hsn:focus');
  // HSN list
  await app.press('Space');
  await app.sleep(2);
  // Take 12345678
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#hsn', '12345678');
  // Tax Category: GST Sale - 12%
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press(' ');
  await app.press('S');
  await app.press('a');
  await app.press('l');
  await app.press('e');
  await app.press(' ');
  await app.press('-');
  await app.press(' ');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  // Cursor on Company
  await app.assertVisible('#txtcompName:focus');
  // Company: Others
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await app.click('#btnSave');
  await app.sleep(2);
  await app.assertVisible('xpath=//input[@id="txtProduct"][contains(@class,"ng-invalid")]');
  // Still not saved
  await app.assertText('Create Item');
  await app.screenshot('TC_MSTR_018');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
