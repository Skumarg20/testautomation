// TC_SALE_311: pat- doc at -start
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-207 (Ajay row 207)
//   - Group: Patient/doctor (chemist)
//   - Manual steps: make pat-doc mandatory and start->fill party->press enter
//   - Needs: chemist account
// Expected:
//   - focus should come on patient doctore and should not move without filling
// Destructive: yes
// spec-hash: 1983ebf625778936
import { test, expect } from '../../lib/fixtures';

test('pat- doc at -start → in QA Chemist → set Patient & Doctor Name Y-must N-not necessary… → focus should come on patient doctore and should not move without fill…', { tag: ['@TC_SALE_311', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_311', createsData: false });
  await app.useCompany('QA Chemist');
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = Yes');
  await app.setSetting('Ask patient start and save ? = Start');
  await app.openScreen('sale_bill');
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Leave party
  await app.press('Enter');
  await app.sleep(2);
  // Cursor comes to Patient right after the party
  await app.assertVisible('[formcontrolname="PatientName"]:focus');
  // Enter with Patient empty
  await app.press('Enter');
  await app.sleep(2);
  // Cursor does not move to the grid
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode" or @col-id="itemLinkID"][contains(@class,"ag-cell-focus")]');
  await app.screenshot('TC_SALE_311_empty');
  // Close a warning/list if shown
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.waitText('CASH Patient');
  // Fill the patient (QA_PAT_A may not exist)
  await app.clickText('CASH Patient', { insideModal: true });
  await app.assertValue('[formcontrolname="DoctorName"]', 'CASH Doctor');
  await app.screenshot('TC_SALE_311');
  await app.cleanup(async () => {
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close the party list of the next bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
