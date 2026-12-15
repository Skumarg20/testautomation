// TC_CMAS_013: D.L. No. Required? = Yes makes the Licence Info D.L. No. field required for a party
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, settings, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > D.L. No. Required? = Yes (CR 91, applies to business type 1 rows in the registry)
//   - Manual steps: Ledger -> Create -> Sundry Debtors party without D.L. No. -> Save
//   - KB: control-room-registry.md part-5 (85 DL heading, 91 D.L. No. Required?); registry setting 85 (DL Heading) (re-checked)
//   - Open question: re-checked KB - registry 85/91 only; no message text and no rule on which groups are checked.
// Expected:
//   - Save refused until D.L. No. is filled; with No the party saves without it
// Destructive: yes
// spec-hash: 586afbf26b015870
import { test, expect } from '../../lib/fixtures';

test('D.L. No. Required? = Yes makes the Licence Info D.L. No. field required for a p… → in QA Chemist → set D.L. No. Required? = Yes → Save refused until D.L. No. is filled; with No the party saves withou…', { tag: ['@TC_CMAS_013', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_013', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['D.L. No. Required? = Yes'] });
  // Precondition: D.L. No. Required? = Yes
  await app.ensureSetting('D.L. No. Required? = Yes', { optionalEnv: true });
  await app.setSetting('D.L. No. Required? = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  await app.fill('#txtlegername', 'QA_DL_013_{now}');
  await app.click('#ddlstation');
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Save without D.L. No.
  await app.press('F10');
  await app.sleep(2);
  // Refused
  await app.assertNoText('Record Saved Successfully');
  // Licence Info tab
  await app.click('xpath=//a[contains(normalize-space(),"Licence")]');
  await app.sleep(1);
  // D.L. No.
  await app.fill('xpath=(//input[contains(@id,"DL") or contains(@id,"dl") or contains(@formcontrolname,"dl")])[1]', 'QA-DL-0001');
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.screenshot('TC_CMAS_013');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Ledger list
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(3);
    // Search QA_DL_013_{now}
    await app.fill('input[placeholder="Search here.."]', 'QA_DL_013_{now}');
    await app.sleep(3);
    // Click the ledger row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_DL_013_{now}"]]');
    // Delete on that row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_DL_013_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
