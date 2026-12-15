// TC_CHEM_046: Pharma company with Allow Modifications and Deletion in Sale = No cannot edit or delete a bill
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:pharma, settings, edit, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Allow Modifications and Deletion in Sale = No (crawl value of the Pharma company)
//   - Manual steps: Sale > Bill list -> open an existing bill -> try Modify and Delete
//   - Open question: exact message when modification is not allowed. Re-check 2026-11-17: registry:setting:4374 (added in migration 16.5, default ^^^^^^F) has no Angular or backend reader in the KB (status PARTIALLY VERIFIED, 0 refs); no careportal / design doc describes it
// Expected:
//   - Modify / Delete is refused
// Destructive: yes
// spec-hash: 63c313ce151d3ef3
import { test, expect } from '../../lib/fixtures';

test('Pharma company with Allow Modifications and Deletion in Sale = No cannot edit o… → in QA Pharma Distribution → set Allow Modifications and Deletion in Sale = No → Modify / Delete is refused', { tag: ['@TC_CHEM_046', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_046', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Allow Modifications and Deletion in Sale = No'] });
  // Precondition: Allow Modifications and Deletion in Sale = No
  await app.ensureSetting('Allow Modifications and Deletion in Sale = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.setSetting('Allow Modifications and Deletion in Sale = No');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // First saved bill
  await app.readValue('xpath=(//div[@role="row" and @row-index="0"]//div[@col-id="entryNo"])[1]', 'bno');
  await app.click('xpath=(//div[@role="row" and @row-index="0"]//div[@col-id="entryNo"])[1]');
  await app.sleep(1);
  // Modify (edit)
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//action/button[contains(@class,"edit")]');
  await app.sleep(3);
  // Bill does not open for edit
  await app.assertNotVisible('xpath=//*[normalize-space()="Invoice Value"]');
  await app.screenshot('TC_CHEM_046_edit');
  await app.clickText('Ok', { optional: true, insideModal: true });
  await app.sleep(1);
  // Row menu
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(1);
  // Delete refused (not offered / disabled)
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//*[contains(@class,"dropdown-item") and normalize-space()="Delete" and not(contains(@class,"disabled"))]');
  await app.press('Escape');
  await app.sleep(1);
  // Bill stays in the list
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]');
  await app.screenshot('TC_CHEM_046');
});
