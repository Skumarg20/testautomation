// TC_CHEM_088: M.R Required In Sale? = Yes shows the MR field on the sale bill; No hides it
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, mr, settings, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: M.R.Master (CR 56) = Yes; M.R Required In Sale? (CR 4027, key MrfromSale) = Yes then No (crawl: Chemist Yes, Pharma No)
//   - Manual steps: Sale > Bill -> Create
//   - KB: 13-configuration-and-number-series.md 2.4 (MR master switches CR 56, 4027, 4439); transaction-flow.md 7ae gate
// Expected:
//   - Yes: MR field (mrName) shown in the bill header. No: hidden
// Destructive: yes
// spec-hash: 44067c2a7e2ee6d4
import { test, expect } from '../../lib/fixtures';

test('M.R Required In Sale? = Yes shows the MR field on the sale bill; No hides it → in QA Chemist → set M.R.Master = Yes → Yes: MR field (mrName) shown in the bill header. No: hidden', { tag: ['@TC_CHEM_088', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_088', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['M.R.Master = Yes', 'key MrfromSale) = Yes'] });
  // Precondition: M.R.Master = Yes
  await app.ensureSetting('M.R.Master = Yes', { optionalEnv: true });
  // Precondition: key MrfromSale) = Yes
  await app.ensureSetting('key MrfromSale) = Yes', { optionalEnv: true });
  // M.R. master on
  await app.setSetting('M.R.Master = Yes');
  await app.setSetting('M.R Required In Sale? = Yes');
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Yes: M.R. field on the bill
  await app.assertVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CHEM_088_on');
  // Close the bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]');
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.setSetting('M.R Required In Sale? = No');
  await app.openScreen('sale_bill');
  await app.sleep(3);
  await app.assertVisible('[formcontrolname="ledgerName"]');
  // No: M.R. field hidden
  await app.assertNotVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CHEM_088_off');
  // Close the empty bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(3);
});
