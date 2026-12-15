// TC_SALE_308: Patient doctor at save
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-144 (Ajay row 144)
//   - Group: Patient/doctor (chemist)
//   - Manual steps: Mandatory at save → leave blank → save
//   - Needs: chemist account
// Expected:
//   - Validation should appear at save
// Destructive: yes
// spec-hash: bc58045e8fd9d73a
import { test, expect } from '../../lib/fixtures';

test('Patient doctor at save → in QA Chemist → set Patient & Doctor Name Y-must N-not necessary… → set Ask patient start and save ? = Save → open Sale Bill → save → Validation should appear at save', { tag: ['@TC_SALE_308', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_308', createsData: true });
  await app.useCompany('QA Chemist');
  // CR 4028
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = Yes');
  // CR 2371
  await app.setSetting('Ask patient start and save ? = Save');
  await app.openScreen('sale_bill');
  // Bill Date (closes Set Transaction Preferences popup)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account fills in
  await app.press('Enter');
  await app.sleep(2);
  // Cash Account preselected
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Past party
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor does not stop on patient at start
  await app.assertNotVisible('[formcontrolname="PatientName"]:focus');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_Item_GST12
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(3);
  // Pick QA_Item_GST12
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12' });
  await app.sleep(2);
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(1.5);
  // Take the first (FIFO) batch
  await app.press('Enter', { note: 'Take the first (FIFO) batch' });
  await app.sleep(2);
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  await app.sleep(1);
  // Line 1 shows QA_Item_GST12
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")])[1]');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Bill not saved
  await app.assertNoText('Sale Bill Saved Successfully');
  await app.screenshot('TC_SALE_308_blocked');
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.clickText('QA_PAT_A', { insideModal: true });
  await app.sleep(1.5);
  // Save (first F10 may stop on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again: Mode Of Payment opens
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Save in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  // App confirms the save
  await app.waitText('Sale Bill Saved Successfully');
  await app.screenshot('TC_SALE_308');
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
