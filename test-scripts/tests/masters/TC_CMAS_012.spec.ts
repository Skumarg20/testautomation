// TC_CMAS_012: Mobile Number Mandatory in Ledger = Yes makes mobile required
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, negative, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Mobile Number Mandatory in Ledger = Yes (CR 4552)
//   - Manual steps: Ledger -> Create -> QA_NoMob, Sundry Debtors, no mobile -> Save
//   - KB: control-room-registry.md (4552 Mobile Number Mandatory in Ledger); LedgerMaster/MobileValidationLedger API (re-checked)
//   - Open question: re-checked KB - registry 4552 and MobileValidationLedger API only; no message text or doc for a missing mobile number.
// Expected:
//   - Save refused until a mobile number is entered; with the setting No the ledger saves without mobile
// Destructive: yes
// spec-hash: 133a9d834fd4bfc5
import { test, expect } from '../../lib/fixtures';

test('Mobile Number Mandatory in Ledger = Yes makes mobile required → in QA Billing General → Save refused until a mobile number is entered; with the setting No th…', { tag: ['@TC_CMAS_012', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_012', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Mobile Number Mandatory in Ledger = Yes'] });
  // Precondition: Mobile Number Mandatory in Ledger = Yes
  await app.ensureSetting('Mobile Number Mandatory in Ledger = Yes', { optionalEnv: true });
  await app.setSetting('Mobile Number Mandatory in Ledger = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Party name
  await app.fill('#txtlegername', 'QA_NoMob_012_{now}');
  await app.readValue('#txtlegername', 'pty');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  // Save with no mobile
  await app.press('F10');
  await app.sleep(2);
  await app.assertNoText('Record Saved Successfully');
  // Form stays open
  await app.assertVisible('#txtlegername');
  await app.screenshot('TC_CMAS_012_refused');
  // Mobile
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Save the party
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  await app.setSetting('Mobile Number Mandatory in Ledger = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Party name
  await app.fill('#txtlegername', 'QA_NoMob2_012_{now}');
  await app.readValue('#txtlegername', 'pty');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  // Save the party
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  await app.screenshot('TC_CMAS_012');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    // Ledger list (Alt+L)
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(2);
    // Search QA_NoMob_012_{now}
    await app.fill('input[placeholder="Search here.."]', 'QA_NoMob_012_{now}');
    await app.sleep(3);
    // Delete QA_NoMob_012_{now} (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_NoMob_012_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Search QA_NoMob2_012_{now}
    await app.fill('input[placeholder="Search here.."]', 'QA_NoMob2_012_{now}');
    await app.sleep(3);
    // Delete QA_NoMob2_012_{now} (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_NoMob2_012_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
