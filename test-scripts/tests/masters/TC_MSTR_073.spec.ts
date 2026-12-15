// TC_MSTR_073: Modify a ledger: Edit icon, change a field, Update
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-06 (KB careportal_enriched_v5.csv#f6bd22bb)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - Message "Record Updated Successfully"; the list and the next reopen show the new value
// Destructive: yes
// spec-hash: 47715b96c431be6d
import { test, expect } from '../../lib/fixtures';

test('Modify a ledger: Edit icon, change a field, Update → in QA Billing General → pick QA_Cust073_ → save → Message "Record Updated Successfully"; the list and the next reopen s…', { tag: ['@TC_MSTR_073', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_073', createsData: true });
  await app.useCompany('QA Billing General');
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
  await app.fill('#txtlegername', 'QA_Cust073_{now}');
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
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Cust073_{now}');
  await app.sleep(3);
  // Select the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust073_{now}"]]', { note: 'Select the ledger row' });
  // Edit/F3 on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust073_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Cust073_{now}');
  await app.readValue('#txtMobile', 'mob073');
  await app.click('xpath=//label[contains(normalize-space(),"City")]/following::input[1]');
  await app.press('Control+a');
  // City: Pune
  await app.fill('xpath=//label[contains(normalize-space(),"City")]/following::input[1]', 'Pune');
  // Update (#btn-Update)
  await app.click('#btn-Update');
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Cust073_{now}');
  await app.sleep(3);
  // Select the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust073_{now}"]]', { note: 'Select the ledger row' });
  // Edit/F3 on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust073_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Cust073_{now}');
  // City kept
  await app.assertValue('xpath=//label[contains(normalize-space(),"City")]/following::input[1]', 'Pune');
  // Other fields unchanged
  await app.assertValue('#txtMobile', '{ctx.mob073}');
  await app.assertValue('#ddlstation', 'Others');
  await app.screenshot('TC_MSTR_073');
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
