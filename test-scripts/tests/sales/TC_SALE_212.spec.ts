// TC_SALE_212: Verify the 'MR Required' setting after enabling or disabling it, and ensure it is working properly
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-067 (Sale checklist row 67)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Data: M.R. ledger QA_MR_1 (group Creditors(Field Staff))
//   - Settings: M.R.Master = Yes, M.R Required In Sale? = Yes then No (the steps set them; M.R.Master is put back to No)
// Expected:
//   - With M.R Required In Sale? = Yes the sale bill has an M.R. field and an M.R. can be picked with Space (Select MR)
//   - With M.R Required In Sale? = No the sale bill has no M.R. field
// Destructive: yes
// spec-hash: 642cee98cce443e6
import { test, expect } from '../../lib/fixtures';

test('Verify the \'MR Required\' setting after enabling or disabling it, and ensure it… → in QA Pharma Distribution → With M.R Required In Sale? = Yes the sale bill has an M.R. field and…', { tag: ['@TC_SALE_212', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_212', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['M.R.Master = Yes', 'M.R Required In Sale? = Yes'] });
  // Precondition: M.R.Master = Yes
  await app.ensureSetting('M.R.Master = Yes', { optionalEnv: true });
  // Precondition: M.R Required In Sale? = Yes
  await app.ensureSetting('M.R Required In Sale? = Yes', { optionalEnv: true });
  // M.R. master on (needed for the M.R. list)
  await app.setSetting('M.R.Master = Yes');
  // Enable: M.R. required in sale
  await app.setSetting('M.R Required In Sale? = Yes');
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Enabled: the bill has an M.R. field
  await app.assertVisible('[formcontrolname="mrName"]');
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // M.R. field
  await app.click('[formcontrolname="mrName"]');
  // Space opens the M.R. list
  await app.press('Space');
  await app.waitText('Select MR');
  // QA_MR_1 (an M.R. ledger, group Creditors(Field Staff))
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_MR_1"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // M.R. is on the bill
  await app.assertValue('[formcontrolname="mrName"]', 'QA_MR_1');
  await app.screenshot('TC_SALE_212_on');
  // Close button of the bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]');
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // Disable: M.R. required in sale
  await app.setSetting('M.R Required In Sale? = No');
  await app.openScreen('sale_bill');
  await app.sleep(3);
  await app.assertVisible('[formcontrolname="ledgerName"]');
  // Disabled: no M.R. field on the bill
  await app.assertNotVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_SALE_212_off');
  // Close the empty bill (no question asked)
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]');
  await app.sleep(3);
  // Bill closed
  await app.assertNotVisible('[formcontrolname="ledgerName"]');
  // Put M.R. master back
  await app.setSetting('M.R.Master = No');
});
