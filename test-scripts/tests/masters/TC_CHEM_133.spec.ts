// TC_CHEM_133: Salt Required? in Create Item settings shows / hides the Salt field and renames it
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, salt, masters, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Master > Inventory Master > Item > Create -> Settings icon -> 'Salt Required ?' = Yes, Rename = 'QA Salt' -> Esc; then set No
//   - KB: careportal:296645 (enable/disable Salt in item master; Rename option; Esc saves)
// Expected:
//   - Yes: Create Item shows a field labelled 'QA Salt' to pick a salt. No: the field is hidden
// Destructive: yes
// spec-hash: 268646ce7ad08513
import { test, expect } from '../../lib/fixtures';

test('Salt Required? in Create Item settings shows / hides the Salt field and renames… → in QA Chemist → Yes: Create Item shows a field labelled \'QA Salt\' to pick a salt. No…', { tag: ['@TC_CHEM_133', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_133', createsData: false });
  await app.useCompany('QA Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Settings (Item Setting panel)
  await app.click('#aControlRoomSetting');
  await app.waitText('Item Setting');
  await app.sleep(1);
  await app.readValue('xpath=//label[contains(normalize-space(),"Salt Required")]/following::select[1]', 'salt_orig');
  // Salt Required ? = Yes
  await app.select('xpath=//label[contains(normalize-space(),"Salt Required")]/following::select[1]', 'Yes');
  // Rename
  await app.click('xpath=//label[contains(normalize-space(),"Salt Required")]/following::input[1]', { insideModal: true });
  await app.press('Control+a');
  await app.press('Q');
  await app.press('A');
  await app.press(' ');
  await app.press('S');
  await app.press('a');
  await app.press('l');
  await app.press('t');
  await app.press('Tab');
  await app.sleep(1);
  // Esc closes the panel and keeps the change
  await app.press('Escape');
  await app.sleep(3);
  // Yes: field labelled QA Salt
  await app.assertVisible('xpath=//label[contains(normalize-space(),"QA Salt")]');
  await app.screenshot('TC_CHEM_133_yes');
  await app.click('#aControlRoomSetting');
  await app.waitText('Item Setting');
  await app.sleep(1);
  // Salt Required ? = No
  await app.select('xpath=//label[contains(normalize-space(),"Salt Required")]/following::select[1]', 'No');
  await app.press('Escape');
  await app.sleep(3);
  // No: salt field hidden
  await app.assertNotVisible('xpath=//label[contains(normalize-space(),"QA Salt")]');
  await app.screenshot('TC_CHEM_133_no');
  await app.cleanup(async () => {
    await app.click('#aControlRoomSetting');
    await app.waitText('Item Setting');
    await app.sleep(1);
    await app.select('xpath=//label[contains(normalize-space(),"Salt Required")]/following::select[1]', '{ctx.salt_orig}');
    await app.click('xpath=//label[contains(normalize-space(),"Salt Required")]/following::input[1]', { insideModal: true });
    await app.press('Control+a');
    await app.press('S');
    await app.press('a');
    await app.press('l');
    await app.press('t');
    await app.press('Tab');
    await app.sleep(1);
    await app.press('Escape');
    await app.sleep(2);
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
