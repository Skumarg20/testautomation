// TC_CHEM_063: Chemist credit bill to a named party does not force the patient name
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, patient, boundary, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Patient & Doctor Name = Yes
//   - Data: party QA_PARTY (Sundry Debtors, not cash)
//   - KB: transaction-flow.md :10527 (patient required only for the cash ledger)
// Expected:
//   - Bill saves without a patient name
// Destructive: yes
// spec-hash: 5c716d2ea9d030c4
import { test, expect } from '../../lib/fixtures';

test('Chemist credit bill to a named party does not force the patient name → in QA Chemist → set Patient & Doctor Name Y-must N-not necessary… → pick QA_Item_GST12 → save → Bill saves without a patient name', { tag: ['@TC_CHEM_063', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_063', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Patient & Doctor Name = Yes'] });
  // Precondition: Patient & Doctor Name = Yes
  await app.ensureSetting('Patient & Doctor Name = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // runner restores
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Opens Select Item
  await app.press('Enter', { note: 'Opens Select Item' });
  await app.waitText('Select Item');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  // First batch
  await app.press('Enter', { note: 'First batch' });
  await app.sleep(1.5);
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Save with Patient Name empty
  await app.press('F10');
  await app.sleep(2);
  // No required-field error on Patient Name
  await app.assertNoText('Patient Name is required');
  // Mode of Payment SAVE, if asked
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  // Bill saved
  await app.waitText('Select Format');
  await app.screenshot('TC_CHEM_063');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.cleanup(async () => {
    // Leave the bill / popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
