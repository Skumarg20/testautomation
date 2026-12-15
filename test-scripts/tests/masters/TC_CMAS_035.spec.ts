// TC_CMAS_035: Allow Ledger Modification = No blocks editing a ledger
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, negative, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Allow Ledger Modification = No (pharma value)
//   - Manual steps: Ledger -> QA_ party -> F3 -> change mobile -> Update
//   - KB: settings crawl only; behaviour not described in the KB; careportal:296760#1 (re-checked)
//   - Open question: re-checked KB - careportal:296760 covers ledger create/modify/delete, nothing on 'Allow Ledger Modification'; behaviour with No is not documented.
// Expected:
//   - Ledger change is not allowed (record the message); with Yes it saves
// Destructive: yes
// spec-hash: 90271ebc704b40cd
import { test, expect } from '../../lib/fixtures';

test('Allow Ledger Modification = No blocks editing a ledger → in QA Billing General → set Allow Ledger Modification = Yes → save → Ledger change is not allowed (record the message); with Yes it saves', { tag: ['@TC_CMAS_035', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_035', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Allow Ledger Modification = No'] });
  // Precondition: Allow Ledger Modification = No
  await app.ensureSetting('Allow Ledger Modification = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Allow first, to create the party
  await app.setSetting('Allow Ledger Modification = Yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(5);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Ledger Name
  await app.fill('#txtlegername', 'QA_Mod035_{now}');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}');
  // Save the party
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Setting = No
  await app.setSetting('Allow Ledger Modification = No');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Mod035_{now}');
  await app.sleep(3);
  // Select the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Mod035_{now}"]]', { note: 'Select the ledger row' });
  // Edit/F3 on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Mod035_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Mod035_{now}');
  await app.click('#txtMobile');
  await app.press('Control+a');
  // Mobile 9000000002
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob1' });
  // Update
  await app.press('F10');
  await app.sleep(3);
  await app.screenshot('TC_CMAS_035_no');
  // No: not saved
  await app.assertNoText('Record Updated Successfully');
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Setting = Yes
  await app.setSetting('Allow Ledger Modification = Yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Mod035_{now}');
  await app.sleep(3);
  // Select the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Mod035_{now}"]]', { note: 'Select the ledger row' });
  // Edit/F3 on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Mod035_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Mod035_{now}');
  await app.click('#txtMobile');
  await app.press('Control+a');
  // Mobile 9000000002
  await app.fill('#txtMobile', '{ctx.mob1}');
  // Update
  await app.press('F10');
  await app.sleep(3);
  // Yes: saved
  await app.assertText('Record Updated Successfully');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
