// TC_CHEM_013: Narco/Sch-H Item Billing option is visible on the ledger only when the setting is Yes
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, settings, ledger, narcotic, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Narco/Sch-H Item Billing Required? (CR 102, key isNarco) = Yes, then = No
//   - Manual steps: Master > Ledger > Create > Others (Other Info) tab
//   - KB: registry:setting:102 sourceComment 'Ledger Master Other Info Narco/Sch-H item Billing on/off only visible in pharma case'
// Expected:
//   - With Yes: the ledger Other Info shows a Narco/Sch-H item billing on/off option
//   - With No: the option is hidden
// Destructive: yes
// spec-hash: 16e0fb367cd19ce0
import { test, expect } from '../../lib/fixtures';

test('Narco/Sch-H Item Billing option is visible on the ledger only when the setting… → in QA Pharma Distribution → With Yes: the ledger Other Info shows a Narco/Sch-H item billing on/o…', { tag: ['@TC_CHEM_013', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_013', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['key isNarco) = Yes', 'then = No'] });
  // Precondition: key isNarco) = Yes
  await app.ensureSetting('key isNarco) = Yes', { optionalEnv: true });
  // Precondition: then = No
  await app.ensureSetting('then = No', { optionalEnv: true });
  await app.ensureSetting('Narco/Sch-H Item Billing Required? = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.press('Alt+l');
  await app.sleep(5);
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Others tab
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(2);
  // + Add Details (Other Info)
  await app.click('#btnOthers');
  await app.waitText('Narco/Sch-H Item Billing');
  await app.sleep(1.5);
  await app.assertOptions('#ddlNarcoSchHItemBilling', 'Allow All | Ban Both | Ban Narco | Ban Sch-H1 | Ban Sch-H2');
  await app.screenshot('TC_CHEM_013_yes');
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Escape');
  await app.sleep(1);
  // Close without saving
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
  // Discard? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Narco/Sch-H Item Billing Required? = No');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.press('Alt+l');
  await app.sleep(5);
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(2);
  await app.click('#btnOthers', { optional: true });
  await app.sleep(2);
  // Field hidden with No
  await app.assertNotVisible('#ddlNarcoSchHItemBilling');
  await app.assertNoText('Narco/Sch-H Item Billing');
  await app.screenshot('TC_CHEM_013_no');
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Escape');
  await app.cleanup(async () => {
    // Close without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    // Discard? -> Yes (when asked)
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.setSetting('Narco/Sch-H Item Billing Required? = Yes');
  });
});
